import { describe, expect, it } from 'vitest';
import { DEFAULT_ADMIN_SETTINGS, STORE_CONFIG } from '../../config/store.config';
import { ALL_GUIDES, getGuideBySlug } from '../../content/guides';
import { ALL_RECIPES } from '../../content/recipes';
import type { Order, ProductVariant, VerificationRecord } from '../../types/store';
import { buildCjCsvForOrders, buildCjJsonPayload } from '../cjExport';
import { computeExclusiveStateTax, isValidUsZip } from '../usStates';
import {
  computeEstimatedDeliveryWindow,
  isVariantAvailable,
  resolveVariantRouting,
} from '../variantStock';

function makeVerifiedOrder(overrides: Partial<Order> = {}): Order {
  const now = new Date().toISOString();
  const verification: VerificationRecord = {
    verifiedBy: 'admin@hashitech.test',
    verifiedAt: now,
    method: 'usdt',
    amountExpected: 30.5,
    amountReceived: 30.5,
    proofChecked: true,
    txidOrRef: '0xVERIFY1234',
  };
  return {
    id: 'ORD_QA_1',
    orderNo: 'HT-261127-QA01',
    paymentReferenceCode: 'HTREF-QA0001',
    status: 'VERIFIED_READY_FOR_FULFILLMENT',
    createdAt: now,
    updatedAt: now,
    holdExpiresAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
    verifiedAt: now,
    email: 'qa@example.com',
    phone: '555-0142',
    shippingAddress: {
      fullName: 'Jordan QA, Jr.',
      address1: '742 Evergreen Terrace',
      address2: 'Apt 2B',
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
        cjVid: 'VID-WHT-01',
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
    verification,
    trackingNumber: null,
    cjOrderId: null,
    internalNotes: 'Verified manual TX',
    statusReason: null,
    ...overrides,
  };
}

describe('store invariants & QA checks', () => {
  it('routes US stock first, falls back to CN with cnStockLabel, and blocks 0-stock variants', () => {
    const usVariant: ProductVariant = {
      ...STORE_CONFIG.variants[0],
      stock: { US: 'in_stock', CN: 'in_stock' },
    };
    const usRoute = resolveVariantRouting(usVariant, STORE_CONFIG);
    expect(usRoute.available).toBe(true);
    expect(usRoute.warehouse).toBe('US');

    const cnRoute = resolveVariantRouting(STORE_CONFIG.variants[0], STORE_CONFIG);
    expect(cnRoute.available).toBe(true);
    expect(cnRoute.warehouse).toBe('CN');
    expect(cnRoute.stockLabel).toBe('In Large Stock');

    const soldOutVariant: ProductVariant = {
      ...STORE_CONFIG.variants[0],
      stock: { US: 'not_stocked', CN: 'out_of_stock' },
    };
    expect(isVariantAvailable(soldOutVariant, STORE_CONFIG)).toBe(false);
    expect(resolveVariantRouting(soldOutVariant, STORE_CONFIG).warehouse).toBeNull();
  });

  it('computes business-day delivery windows anchored to verification date (skipping weekends)', () => {
    // Friday Nov 27, 2026 -> 5 business days = Fri Dec 4; 12 business days = Tue Dec 15
    const friday = new Date(2026, 10, 27);
    const window = computeEstimatedDeliveryWindow(friday, STORE_CONFIG);
    expect(window.earliestDate.getDay()).not.toBe(0);
    expect(window.earliestDate.getDay()).not.toBe(6);
    expect(window.latestDate.getDay()).not.toBe(0);
    expect(window.latestDate.getDay()).not.toBe(6);
    expect(window.earliestDate.getDate()).toBe(4);
    expect(window.latestDate.getDate()).toBe(15);
  });

  it('validates US ZIP codes and computes exclusive state tax from AdminSettings table', () => {
    expect(isValidUsZip('78701')).toBe(true);
    expect(isValidUsZip('78701-1234')).toBe(true);
    expect(isValidUsZip('ABCDE')).toBe(false);
    expect(isValidUsZip('1234')).toBe(false);

    const rates = [{ stateCode: 'TX', stateName: 'Texas', ratePct: 6.25 }];
    expect(computeExclusiveStateTax(30.5, 'TX', rates)).toEqual({
      ratePct: 6.25,
      taxUsd: 1.91,
      isConfigured: true,
    });
    expect(computeExclusiveStateTax(30.5, 'OR', rates)).toEqual({
      ratePct: 0,
      taxUsd: 0,
      isConfigured: false,
    });
  });

  it('guards CJ CSV/JSON builders against unverified orders and escapes RFC-4180 CSV commas', () => {
    const unverified = makeVerifiedOrder({ status: 'PENDING_PAYMENT_VERIFICATION' });
    expect(() => buildCjCsvForOrders([unverified])).toThrow();
    expect(() => buildCjJsonPayload(unverified)).toThrow();

    const verified = makeVerifiedOrder();
    const csv = buildCjCsvForOrders([verified]);
    expect(csv).toContain('"Jordan QA, Jr."');
    expect(csv).toContain('CJYD164583702BY-WHT');

    const payload = buildCjJsonPayload(verified);
    expect(payload.orderNumber).toBe('HT-261127-QA01');
    expect(payload.shippingCountryCode).toBe('US');
    expect(payload.products[0]).toEqual({ vid: 'VID-WHT-01', quantity: 1 });
  });

  it('verifies all 7 SEO guides and 5 recipes have valid slugs and working relatedGuideSlugs', () => {
    expect(ALL_GUIDES).toHaveLength(7);
    expect(ALL_RECIPES).toHaveLength(5);

    const guideSlugs = new Set(ALL_GUIDES.map((g) => g.slug));
    expect(guideSlugs.size).toBe(7);

    for (const guide of ALL_GUIDES) {
      expect(guide.tldr.length).toBeGreaterThanOrEqual(2);
      expect(guide.sections.length).toBeGreaterThanOrEqual(3);
      for (const rel of guide.relatedGuideSlugs) {
        expect(getGuideBySlug(rel)).toBeDefined();
      }
    }

    for (const recipe of ALL_RECIPES) {
      expect(recipe.ingredients.length).toBeGreaterThanOrEqual(2);
      expect(recipe.steps.length).toBeGreaterThanOrEqual(2);
      for (const rel of recipe.relatedGuideSlugs) {
        expect(getGuideBySlug(rel)).toBeDefined();
      }
    }

    // AdSense must remain OFF by default
    expect(DEFAULT_ADMIN_SETTINGS.adSlotEnabled).toBe(false);
  });
});
