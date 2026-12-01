import type {
  ActorRole,
  Order,
  OrderStatus,
  VerificationRecord,
} from '../types/store';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  CREATED: 'Created',
  PENDING_PAYMENT_VERIFICATION: 'Pending Payment Verification',
  PAYMENT_NEEDS_INFO: 'Payment Needs Info',
  VERIFIED_READY_FOR_FULFILLMENT: 'Verified - Ready for Fulfillment',
  PAYMENT_REJECTED: 'Payment Rejected',
  EXPIRED_CANCELLED: 'Expired / Cancelled',
  SUBMITTED_TO_CJ: 'Submitted to Fulfillment',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  ON_HOLD_STOCK: 'On Hold (Stock)',
  REFUND_REQUESTED: 'Refund Requested',
  REFUNDED: 'Refunded',
  CANCELLED: 'Cancelled',
};

interface TransitionRule {
  to: OrderStatus;
  actors: ActorRole[];
}

const TRANSITION_GRAPH: Record<OrderStatus, TransitionRule[]> = {
  CREATED: [
    { to: 'PENDING_PAYMENT_VERIFICATION', actors: ['customer', 'system', 'admin'] },
    { to: 'CANCELLED', actors: ['customer', 'admin'] },
  ],
  PENDING_PAYMENT_VERIFICATION: [
    { to: 'PAYMENT_NEEDS_INFO', actors: ['admin'] },
    { to: 'VERIFIED_READY_FOR_FULFILLMENT', actors: ['admin'] },
    { to: 'PAYMENT_REJECTED', actors: ['admin'] },
    { to: 'EXPIRED_CANCELLED', actors: ['system', 'admin'] },
    { to: 'CANCELLED', actors: ['admin'] },
  ],
  PAYMENT_NEEDS_INFO: [
    { to: 'PENDING_PAYMENT_VERIFICATION', actors: ['customer', 'admin'] },
    { to: 'VERIFIED_READY_FOR_FULFILLMENT', actors: ['admin'] },
    { to: 'PAYMENT_REJECTED', actors: ['admin'] },
    { to: 'EXPIRED_CANCELLED', actors: ['system', 'admin'] },
    { to: 'CANCELLED', actors: ['admin'] },
  ],
  VERIFIED_READY_FOR_FULFILLMENT: [
    { to: 'SUBMITTED_TO_CJ', actors: ['admin'] },
    { to: 'ON_HOLD_STOCK', actors: ['admin'] },
    { to: 'REFUND_REQUESTED', actors: ['customer', 'admin'] },
    { to: 'CANCELLED', actors: ['admin'] },
  ],
  ON_HOLD_STOCK: [
    { to: 'VERIFIED_READY_FOR_FULFILLMENT', actors: ['admin'] },
    { to: 'REFUND_REQUESTED', actors: ['customer', 'admin'] },
    { to: 'REFUNDED', actors: ['admin'] },
    { to: 'CANCELLED', actors: ['admin'] },
  ],
  SUBMITTED_TO_CJ: [
    { to: 'SHIPPED', actors: ['admin'] },
    { to: 'ON_HOLD_STOCK', actors: ['admin'] },
    { to: 'REFUND_REQUESTED', actors: ['customer', 'admin'] },
  ],
  SHIPPED: [
    { to: 'DELIVERED', actors: ['admin', 'system'] },
    { to: 'REFUND_REQUESTED', actors: ['customer', 'admin'] },
  ],
  DELIVERED: [{ to: 'REFUND_REQUESTED', actors: ['customer', 'admin'] }],
  REFUND_REQUESTED: [
    { to: 'REFUNDED', actors: ['admin'] },
    { to: 'DELIVERED', actors: ['admin'] },
  ],
  PAYMENT_REJECTED: [],
  EXPIRED_CANCELLED: [],
  REFUNDED: [],
  CANCELLED: [],
};

export function canTransition(
  from: OrderStatus,
  to: OrderStatus,
  actor: ActorRole
): boolean {
  if (from === to) return false;
  const allowed = TRANSITION_GRAPH[from] ?? [];
  return allowed.some((rule) => rule.to === to && rule.actors.includes(actor));
}

export function assertTransition(
  from: OrderStatus,
  to: OrderStatus,
  actor: ActorRole
): void {
  if (!canTransition(from, to, actor)) {
    throw new Error(
      `Invalid status transition from ${from} to ${to} for actor ${actor}.`
    );
  }
}

export function validateVerificationRecord(
  verification: VerificationRecord | undefined | null,
  allOrders: Order[],
  currentOrderId: string,
  toleranceUsd: number
): void {
  if (!verification) {
    throw new Error('Verification record is required to verify payment.');
  }
  if (!verification.verifiedBy.trim()) {
    throw new Error('Verification record must include verifiedBy.');
  }
  if (!verification.verifiedAt.trim()) {
    throw new Error('Verification record must include verifiedAt.');
  }
  if (!verification.proofChecked) {
    throw new Error('Verification record must have proofChecked=true.');
  }
  if (!verification.txidOrRef.trim()) {
    throw new Error('Verification record must include txidOrRef.');
  }
  if (!Number.isFinite(verification.amountExpected) || verification.amountExpected <= 0) {
    throw new Error('Verification record must include a valid amountExpected.');
  }
  if (!Number.isFinite(verification.amountReceived) || verification.amountReceived <= 0) {
    throw new Error('Verification record must include a valid amountReceived.');
  }

  const normalizedTxid = verification.txidOrRef.trim().toLowerCase();
  const duplicate = allOrders.find(
    (other) =>
      other.id !== currentOrderId &&
      other.verification?.txidOrRef.trim().toLowerCase() === normalizedTxid
  );
  if (duplicate) {
    throw new Error(
      `Duplicate TXID/reference detected (already used on order ${duplicate.orderNo}).`
    );
  }

  const diff = Math.abs(verification.amountReceived - verification.amountExpected);
  if (diff > toleranceUsd && !verification.overrideReason?.trim()) {
    throw new Error(
      `Amount discrepancy ($${diff.toFixed(2)}) exceeds tolerance ($${toleranceUsd.toFixed(
        2
      )}). Move to PAYMENT_NEEDS_INFO or provide an explicit override reason.`
    );
  }
}

/**
 * Mandatory CJ fulfillment gate (Section 8):
 * CJ export / API submission MUST throw unless order status is
 * VERIFIED_READY_FOR_FULFILLMENT and a valid verification record exists.
 */
export function assertCanExportToCj(order: Order): void {
  if (order.status !== 'VERIFIED_READY_FOR_FULFILLMENT') {
    throw new Error(
      `CJ export blocked: order ${order.orderNo} status is ${order.status}. Only VERIFIED_READY_FOR_FULFILLMENT orders can be exported.`
    );
  }
  if (!order.verification || !order.verification.proofChecked) {
    throw new Error(
      `CJ export blocked: order ${order.orderNo} is missing a completed verification record.`
    );
  }
}

export function isOrderHoldExpired(order: Order, now = new Date()): boolean {
  if (
    order.status !== 'PENDING_PAYMENT_VERIFICATION' &&
    order.status !== 'PAYMENT_NEEDS_INFO'
  ) {
    return false;
  }
  // If the customer already submitted proof, keep in verification queue rather than auto-expiring
  if (order.proof !== null && order.status === 'PENDING_PAYMENT_VERIFICATION') {
    return false;
  }
  const expiresAt = new Date(order.holdExpiresAt);
  if (Number.isNaN(expiresAt.getTime())) return false;
  return now.getTime() > expiresAt.getTime();
}
