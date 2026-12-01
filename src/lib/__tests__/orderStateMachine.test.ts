import { describe, expect, it } from 'vitest';
import { PrototypeDataStore } from '../../data/PrototypeDataStore';
import type { Order, OrderStatus, VerificationRecord } from '../../types/store';
import {
  assertCanExportToCj,
  assertTransition,
  canTransition,
  isOrderHoldExpired,
  validateVerificationRecord,
} from '../orderStateMachine';

function makeOrder(overrides: Partial<Order> = {}): Order {
  const now = new Date().toISOString();
  const future = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
  return {
    id: 'ORD_1',
    orderNo: 'HT-261127-ABCD',
    paymentReferenceCode: 'HTREF-XYZ123',
    status: 'PENDING_PAYMENT_VERIFICATION',
    createdAt: now,
    updatedAt: now,
    holdExpiresAt: future,
    verifiedAt: null,
    email: 'buyer@example.com',
    phone: '555-0100',
    shippingAddress: {
      fullName: 'Alex Buyer',
      address1: '123 Main St',
      address2: '',
      city: 'Austin',
      state: 'TX',
      zip: '78701',
      countryCode: 'US',
    },
    items: [
      {
        variantId: 'white',
        variantLabel: 'White',
        variantSku: 'CJYD164583702BY-WHT',
        cjVid: null,
        quantity: 1,
        unitPriceUsd: 30.5,
        warehouseAssigned: 'CN',
      },
    ],
    subtotalUsd: 30.5,
    shippingUsd: 0,
    taxUsd: 0,
    totalUsd: 30.5,
    paymentMethod: 'usdt',
    usdtNetwork: 'TRC20',
    proof: null,
    verification: null,
    trackingNumber: null,
    cjOrderId: null,
    internalNotes: '',
    statusReason: null,
    ...overrides,
  };
}

function makeVerification(overrides: Partial<VerificationRecord> = {}): VerificationRecord {
  return {
    verifiedBy: 'admin@hashitech.test',
    verifiedAt: new Date().toISOString(),
    method: 'usdt',
    amountExpected: 30.5,
    amountReceived: 30.5,
    proofChecked: true,
    txidOrRef: '0xTXID123456',
    ...overrides,
  };
}

describe('orderStateMachine', () => {
  it('allows valid admin and customer transitions', () => {
    expect(canTransition('PENDING_PAYMENT_VERIFICATION', 'PAYMENT_NEEDS_INFO', 'admin')).toBe(true);
    expect(canTransition('PAYMENT_NEEDS_INFO', 'PENDING_PAYMENT_VERIFICATION', 'customer')).toBe(true);
    expect(
      canTransition('PENDING_PAYMENT_VERIFICATION', 'VERIFIED_READY_FOR_FULFILLMENT', 'admin')
    ).toBe(true);
    expect(canTransition('VERIFIED_READY_FOR_FULFILLMENT', 'SUBMITTED_TO_CJ', 'admin')).toBe(true);
    expect(canTransition('SUBMITTED_TO_CJ', 'SHIPPED', 'admin')).toBe(true);
    expect(canTransition('SHIPPED', 'DELIVERED', 'admin')).toBe(true);
  });

  it('blocks customers and system from verifying payment or advancing fulfillment', () => {
    expect(
      canTransition('PENDING_PAYMENT_VERIFICATION', 'VERIFIED_READY_FOR_FULFILLMENT', 'customer')
    ).toBe(false);
    expect(
      canTransition('PENDING_PAYMENT_VERIFICATION', 'VERIFIED_READY_FOR_FULFILLMENT', 'system')
    ).toBe(false);
    expect(canTransition('PENDING_PAYMENT_VERIFICATION', 'SUBMITTED_TO_CJ', 'admin')).toBe(false);
    expect(canTransition('PENDING_PAYMENT_VERIFICATION', 'SHIPPED', 'admin')).toBe(false);
    expect(() =>
      assertTransition('PENDING_PAYMENT_VERIFICATION', 'SUBMITTED_TO_CJ', 'admin')
    ).toThrow();
  });

  it('locks terminal states against transitions', () => {
    const terminals: OrderStatus[] = [
      'PAYMENT_REJECTED',
      'EXPIRED_CANCELLED',
      'REFUNDED',
      'CANCELLED',
    ];
    for (const status of terminals) {
      expect(canTransition(status, 'VERIFIED_READY_FOR_FULFILLMENT', 'admin')).toBe(false);
      expect(canTransition(status, 'PENDING_PAYMENT_VERIFICATION', 'admin')).toBe(false);
    }
  });

  it('enforces CJ export gate strictly for VERIFIED_READY_FOR_FULFILLMENT with verification record', () => {
    const nonExportable: OrderStatus[] = [
      'CREATED',
      'PENDING_PAYMENT_VERIFICATION',
      'PAYMENT_NEEDS_INFO',
      'PAYMENT_REJECTED',
      'EXPIRED_CANCELLED',
      'SUBMITTED_TO_CJ',
      'SHIPPED',
      'DELIVERED',
      'ON_HOLD_STOCK',
      'REFUND_REQUESTED',
      'REFUNDED',
      'CANCELLED',
    ];

    for (const status of nonExportable) {
      const order = makeOrder({ status, verification: makeVerification() });
      expect(() => assertCanExportToCj(order)).toThrow();
    }

    const unverifiedRecordOrder = makeOrder({
      status: 'VERIFIED_READY_FOR_FULFILLMENT',
      verification: null,
    });
    expect(() => assertCanExportToCj(unverifiedRecordOrder)).toThrow();

    const uncheckedProofOrder = makeOrder({
      status: 'VERIFIED_READY_FOR_FULFILLMENT',
      verification: makeVerification({ proofChecked: false }),
    });
    expect(() => assertCanExportToCj(uncheckedProofOrder)).toThrow();

    const validOrder = makeOrder({
      status: 'VERIFIED_READY_FOR_FULFILLMENT',
      verification: makeVerification(),
    });
    expect(() => assertCanExportToCj(validOrder)).not.toThrow();
  });

  it('rejects verification when amount discrepancy exceeds tolerance without overrideReason', () => {
    const order = makeOrder();
    expect(() =>
      validateVerificationRecord(
        makeVerification({ amountExpected: 30.5, amountReceived: 28.0 }),
        [order],
        order.id,
        0.5
      )
    ).toThrow(/tolerance/i);

    expect(() =>
      validateVerificationRecord(
        makeVerification({
          amountExpected: 30.5,
          amountReceived: 28.0,
          overrideReason: 'Customer covered difference via second transfer',
        }),
        [order],
        order.id,
        0.5
      )
    ).not.toThrow();
  });

  it('rejects duplicate TXID/reference across orders', () => {
    const orderA = makeOrder({
      id: 'ORD_A',
      orderNo: 'HT-261127-AAAA',
      status: 'VERIFIED_READY_FOR_FULFILLMENT',
      verification: makeVerification({ txidOrRef: 'TX-DUP-999' }),
    });
    const orderB = makeOrder({
      id: 'ORD_B',
      orderNo: 'HT-261127-BBBB',
    });

    expect(() =>
      validateVerificationRecord(
        makeVerification({ txidOrRef: 'tx-dup-999' }),
        [orderA, orderB],
        orderB.id,
        0.5
      )
    ).toThrow(/duplicate/i);
  });

  it('detects hold expiry only when unpaid/missing proof', () => {
    const expiredNoProof = makeOrder({
      holdExpiresAt: new Date(Date.now() - 1000).toISOString(),
      proof: null,
    });
    expect(isOrderHoldExpired(expiredNoProof)).toBe(true);

    const expiredWithProof = makeOrder({
      holdExpiresAt: new Date(Date.now() - 1000).toISOString(),
      proof: {
        txidOrRef: '0x123',
        networkOrBank: 'TRC20',
        senderNameOrLast4: '9912',
        fileId: null,
        fileName: null,
        submittedAt: new Date().toISOString(),
      },
    });
    expect(isOrderHoldExpired(expiredWithProof)).toBe(false);
  });

  it('enforces state machine and audit log end-to-end in PrototypeDataStore', async () => {
    const store = new PrototypeDataStore();
    const order = await store.createOrder({
      email: 'test@example.com',
      phone: '555-0199',
      shippingAddress: {
        fullName: 'Taylor Test',
        address1: '500 Oak Ave',
        address2: '',
        city: 'Seattle',
        state: 'WA',
        zip: '98101',
        countryCode: 'US',
      },
      items: [
        {
          variantId: 'black',
          variantLabel: 'Black',
          variantSku: 'CJYD164583702BY-BLK',
          cjVid: null,
          quantity: 1,
          unitPriceUsd: 30.5,
          warehouseAssigned: 'CN',
        },
      ],
      subtotalUsd: 30.5,
      shippingUsd: 0,
      taxUsd: 0,
      totalUsd: 30.5,
      paymentMethod: 'bank',
    });

    expect(order.status).toBe('PENDING_PAYMENT_VERIFICATION');
    expect(order.orderNo).toMatch(/^HT-\d{6}-[A-Z0-9]{4}$/);
    expect(order.paymentReferenceCode).toMatch(/^HTREF-[A-Z0-9]{6}$/);

    // Customer cannot verify own order
    await expect(
      store.transitionOrderStatus(order.id, 'VERIFIED_READY_FOR_FULFILLMENT', {
        actorName: 'test@example.com',
        actorRole: 'customer',
        verification: makeVerification({ method: 'bank' }),
      })
    ).rejects.toThrow();

    // Admin cannot skip to SUBMITTED_TO_CJ without verification
    await expect(
      store.transitionOrderStatus(order.id, 'SUBMITTED_TO_CJ', {
        actorName: 'admin',
        actorRole: 'admin',
      })
    ).rejects.toThrow();

    // Admin verifies with complete record
    const verified = await store.transitionOrderStatus(
      order.id,
      'VERIFIED_READY_FOR_FULFILLMENT',
      {
        actorName: 'admin@hashitech.test',
        actorRole: 'admin',
        verification: makeVerification({ method: 'bank', txidOrRef: 'BANK-CONF-771' }),
      }
    );
    expect(verified.status).toBe('VERIFIED_READY_FOR_FULFILLMENT');
    expect(verified.verifiedAt).not.toBeNull();

    const logs = await store.listAuditLogs(order.id);
    expect(logs.length).toBeGreaterThanOrEqual(2);
  });
});
