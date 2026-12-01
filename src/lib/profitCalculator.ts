export interface ProfitInputs {
  price: number;
  productCost: number;
  shipping: number;
  dutiesAllowance: number;
  paymentPct: number;
  paymentFlat: number;
  handlingFlat: number;
  refundDefectPct: number;
  splitRefundDefect?: boolean;
  refundRatePct?: number;
  defectRatePct?: number;
  cpa: number;
  targetNetMarginPct: number;
}

export interface ProfitOutputs {
  landedCost: number;
  grossMarginUsd: number;
  grossMarginPct: number;
  paymentFeeUsd: number;
  refundDefectCostUsd: number;
  contributionBeforeAdsUsd: number;
  netProfitAtCpaUsd: number;
  netMarginPctAtCpa: number;
  breakEvenCpaUsd: number;
  breakEvenRoas: number | null;
  maxCpaForTargetMarginUsd: number;
  minPriceForTargetMarginUsd: number | null;
  marginTier: 'green' | 'amber' | 'red';
}

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateProfitMetrics(inputs: ProfitInputs): ProfitOutputs {
  const {
    price,
    productCost,
    shipping,
    dutiesAllowance,
    paymentPct,
    paymentFlat,
    handlingFlat,
    refundDefectPct,
    splitRefundDefect = false,
    refundRatePct = 0,
    defectRatePct = 0,
    cpa,
    targetNetMarginPct,
  } = inputs;

  const landedCost = roundCents(productCost + shipping + dutiesAllowance);
  const grossMarginUsd = roundCents(price - landedCost);
  const grossMarginPct = price > 0 ? grossMarginUsd / price : 0;

  const paymentFeeUsd = roundCents(price * paymentPct + paymentFlat);

  const refundDefectCostUsd = roundCents(
    splitRefundDefect
      ? price * refundRatePct + landedCost * defectRatePct
      : price * refundDefectPct
  );

  const contributionBeforeAdsUsd = roundCents(
    grossMarginUsd - paymentFeeUsd - handlingFlat - refundDefectCostUsd
  );

  const netProfitAtCpaUsd = roundCents(contributionBeforeAdsUsd - cpa);
  const netMarginPctAtCpa = price > 0 ? netProfitAtCpaUsd / price : 0;

  const breakEvenCpaUsd = contributionBeforeAdsUsd;
  const breakEvenRoas =
    contributionBeforeAdsUsd > 0 ? price / contributionBeforeAdsUsd : null;

  const maxCpaForTargetMarginUsd = roundCents(
    contributionBeforeAdsUsd - price * targetNetMarginPct
  );

  const effectiveRefundPctOnPrice = splitRefundDefect ? refundRatePct : refundDefectPct;
  const effectiveLandedMultiplier = splitRefundDefect ? 1 + defectRatePct : 1;
  const denominator = 1 - paymentPct - effectiveRefundPctOnPrice - targetNetMarginPct;
  const numerator =
    landedCost * effectiveLandedMultiplier + paymentFlat + handlingFlat + cpa;

  const minPriceForTargetMarginUsd = denominator > 0 ? numerator / denominator : null;

  let marginTier: 'green' | 'amber' | 'red' = 'red';
  if (netMarginPctAtCpa >= 0.25) {
    marginTier = 'green';
  } else if (netMarginPctAtCpa >= 0.1) {
    marginTier = 'amber';
  }

  return {
    landedCost,
    grossMarginUsd,
    grossMarginPct,
    paymentFeeUsd,
    refundDefectCostUsd,
    contributionBeforeAdsUsd,
    netProfitAtCpaUsd,
    netMarginPctAtCpa,
    breakEvenCpaUsd,
    breakEvenRoas,
    maxCpaForTargetMarginUsd,
    minPriceForTargetMarginUsd,
    marginTier,
  };
}
