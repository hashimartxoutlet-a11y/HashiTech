import { STORE_CONFIG } from '../../config/store.config';
import { calculateProfitMetrics } from '../profitCalculator';
import { describe, expect, it } from 'vitest';

describe('profitCalculator', () => {
  it('matches Reference scenario defaults ($23.19 gross, $20.86 contribution, $8.86 net at $12 CPA)', () => {
    const out = calculateProfitMetrics({
      price: STORE_CONFIG.product.price,
      productCost: STORE_CONFIG.economics.reference.productCost,
      shipping: STORE_CONFIG.economics.reference.shipping,
      dutiesAllowance: STORE_CONFIG.economics.buffers.dutiesAllowance,
      paymentPct: STORE_CONFIG.economics.buffers.paymentPct,
      paymentFlat: STORE_CONFIG.economics.buffers.paymentFlat,
      handlingFlat: STORE_CONFIG.economics.buffers.handlingFlat,
      refundDefectPct: STORE_CONFIG.economics.buffers.refundDefectPct,
      cpa: STORE_CONFIG.economics.targetCPA,
      targetNetMarginPct: STORE_CONFIG.economics.targetNetMarginPct,
    });

    expect(out.landedCost).toBeCloseTo(7.31, 2);
    expect(out.grossMarginUsd.toFixed(2)).toBe('23.19');
    expect(out.contributionBeforeAdsUsd.toFixed(2)).toBe('20.86');
    expect(out.netProfitAtCpaUsd.toFixed(2)).toBe('8.86');
    expect(out.marginTier).toBe('green');
  });

  it('matches Stress scenario defaults ($13.12 gross, $10.48 contribution, -$1.52 net at $12 CPA)', () => {
    const out = calculateProfitMetrics({
      price: STORE_CONFIG.product.price,
      productCost: STORE_CONFIG.economics.stress.productCost,
      shipping: STORE_CONFIG.economics.stress.shipping,
      dutiesAllowance: STORE_CONFIG.economics.buffers.dutiesAllowance,
      paymentPct: STORE_CONFIG.economics.buffers.paymentPct,
      paymentFlat: STORE_CONFIG.economics.buffers.paymentFlat,
      handlingFlat: STORE_CONFIG.economics.buffers.handlingFlat,
      refundDefectPct: STORE_CONFIG.economics.buffers.stressRefundDefectPct,
      cpa: STORE_CONFIG.economics.targetCPA,
      targetNetMarginPct: STORE_CONFIG.economics.targetNetMarginPct,
    });

    expect(out.landedCost).toBeCloseTo(17.38, 2);
    expect(out.grossMarginUsd.toFixed(2)).toBe('13.12');
    expect(out.contributionBeforeAdsUsd.toFixed(2)).toBe('10.48');
    expect(out.netProfitAtCpaUsd.toFixed(2)).toBe('-1.52');
    expect(out.marginTier).toBe('red');
  });

  it('computes minimum price for target net margin formula accurately', () => {
    const out = calculateProfitMetrics({
      price: 30.5,
      productCost: 1.85,
      shipping: 5.46,
      dutiesAllowance: 0,
      paymentPct: 0.02,
      paymentFlat: 0,
      handlingFlat: 0.5,
      refundDefectPct: 0.04,
      cpa: 12.0,
      targetNetMarginPct: 0.2,
    });

    // (1.85 + 5.46 + 0 + 0 + 0.50 + 12.00) / (1 - 0.02 - 0.04 - 0.20) = 19.81 / 0.74 = 26.77027...
    expect(out.minPriceForTargetMarginUsd).toBeCloseTo(26.77, 2);

    // Plugging minPrice back in should yield ~20% net margin
    const verify = calculateProfitMetrics({
      price: out.minPriceForTargetMarginUsd!,
      productCost: 1.85,
      shipping: 5.46,
      dutiesAllowance: 0,
      paymentPct: 0.02,
      paymentFlat: 0,
      handlingFlat: 0.5,
      refundDefectPct: 0.04,
      cpa: 12.0,
      targetNetMarginPct: 0.2,
    });
    expect(verify.netMarginPctAtCpa).toBeCloseTo(0.2, 3);
  });

  it('supports split refund rate (on price) and defect rate (on landed cost)', () => {
    const out = calculateProfitMetrics({
      price: 30.5,
      productCost: 1.85,
      shipping: 5.46,
      dutiesAllowance: 0,
      paymentPct: 0.02,
      paymentFlat: 0,
      handlingFlat: 0.5,
      refundDefectPct: 0.04,
      splitRefundDefect: true,
      refundRatePct: 0.02,
      defectRatePct: 0.03,
      cpa: 12.0,
      targetNetMarginPct: 0.2,
    });

    // refundDefectCost = roundCents(30.50 * 0.02 + 7.31 * 0.03) = roundCents(0.8293) = 0.83
    expect(out.refundDefectCostUsd).toBe(0.83);
  });
});
