import React, { useMemo, useState } from 'react';
import { AdminShell } from '../../components/AdminShell';
import { formatCurrency } from '../../config/store.config';
import { useStore } from '../../data/StoreContext';
import { calculateProfitMetrics, type ProfitInputs } from '../../lib/profitCalculator';
import { getVariantCost, getVariantPrice, resolveVariantRouting } from '../../lib/variantStock';

type ScenarioMode = 'reference' | 'stress' | 'custom';

export const AdminProfitPage: React.FC = () => {
  const { settings, variants } = useStore();
  const [scenario, setScenario] = useState<ScenarioMode>('reference');

  const buildScenarioInputs = (mode: 'reference' | 'stress'): ProfitInputs => {
    const isStress = mode === 'stress';
    return {
      price: settings.product.price,
      productCost: isStress
        ? settings.economics.stress.productCost
        : settings.economics.reference.productCost,
      shipping: isStress
        ? settings.economics.stress.shipping
        : settings.economics.reference.shipping,
      dutiesAllowance: settings.economics.buffers.dutiesAllowance,
      paymentPct: settings.economics.buffers.paymentPct,
      paymentFlat: settings.economics.buffers.paymentFlat,
      handlingFlat: settings.economics.buffers.handlingFlat,
      refundDefectPct: isStress
        ? settings.economics.buffers.stressRefundDefectPct
        : settings.economics.buffers.refundDefectPct,
      splitRefundDefect: false,
      refundRatePct: 0.02,
      defectRatePct: 0.02,
      cpa: settings.economics.targetCPA,
      targetNetMarginPct: settings.economics.targetNetMarginPct,
    };
  };

  const [inputs, setInputs] = useState<ProfitInputs>(() => buildScenarioInputs('reference'));

  const handleSelectScenario = (next: ScenarioMode) => {
    setScenario(next);
    if (next === 'reference' || next === 'stress') {
      setInputs(buildScenarioInputs(next));
    }
  };

  const updateInput = <K extends keyof ProfitInputs>(key: K, value: ProfitInputs[K]) => {
    setScenario('custom');
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const outputs = useMemo(() => calculateProfitMetrics(inputs), [inputs]);

  const tierStyle =
    outputs.marginTier === 'green'
      ? 'bg-emerald-100 text-emerald-900'
      : outputs.marginTier === 'amber'
      ? 'bg-amber-100 text-amber-900'
      : 'bg-red-100 text-red-900';

  const tierLabel =
    outputs.marginTier === 'green'
      ? 'Healthy (>= 25%)'
      : outputs.marginTier === 'amber'
      ? 'Watch (10–25%)'
      : 'Low / Negative (< 10%)';

  return (
    <AdminShell
      title="Unit Economics & Profit Calculator"
      subtitle="Compare Reference ($1.85 + $5.46), Stress ($5.12 + $12.26), or Custom assumptions across all 8 variants."
    >
      <div className="space-y-8">
        {/* Scenario Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-xl bg-white border border-zinc-200 p-1">
            {(['reference', 'stress', 'custom'] as ScenarioMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleSelectScenario(mode)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                  scenario === mode
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <span className={`rounded px-3 py-1.5 font-mono text-xs font-semibold ${tierStyle}`}>
            Net Margin Status: {tierLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4 text-xs">
            <h2 className="text-base font-semibold text-zinc-900">Assumptions</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-zinc-600">Selling Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={inputs.price}
                  onChange={(e) => updateInput('price', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Product Cost ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={inputs.productCost}
                  onChange={(e) => updateInput('productCost', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Shipping Cost ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={inputs.shipping}
                  onChange={(e) => updateInput('shipping', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Duties Allowance ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={inputs.dutiesAllowance}
                  onChange={(e) => updateInput('dutiesAllowance', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Payment Fee (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={(inputs.paymentPct * 100).toFixed(2)}
                  onChange={(e) => updateInput('paymentPct', Number(e.target.value) / 100)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Payment Flat ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={inputs.paymentFlat}
                  onChange={(e) => updateInput('paymentFlat', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Handling Flat ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={inputs.handlingFlat}
                  onChange={(e) => updateInput('handlingFlat', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Target CPA ($)</label>
                <input
                  type="number"
                  step="0.5"
                  value={inputs.cpa}
                  onChange={(e) => updateInput('cpa', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
            </div>

            <div className="border-t border-zinc-200/80 pt-3 space-y-3">
              <label className="flex items-center gap-2 cursor-pointer text-zinc-800">
                <input
                  type="checkbox"
                  checked={Boolean(inputs.splitRefundDefect)}
                  onChange={(e) => updateInput('splitRefundDefect', e.target.checked)}
                />
                <span>Split into Refund Rate (% of price) + Defect Rate (% of landed cost)</span>
              </label>

              {inputs.splitRefundDefect ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-zinc-600">Refund Rate (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={((inputs.refundRatePct ?? 0) * 100).toFixed(2)}
                      onChange={(e) => updateInput('refundRatePct', Number(e.target.value) / 100)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-600">Defect Rate (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={((inputs.defectRatePct ?? 0) * 100).toFixed(2)}
                      onChange={(e) => updateInput('defectRatePct', Number(e.target.value) / 100)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-zinc-600">
                      Refund / Defect Allowance (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={(inputs.refundDefectPct * 100).toFixed(2)}
                      onChange={(e) =>
                        updateInput('refundDefectPct', Number(e.target.value) / 100)
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-600">
                      Target Net Margin (%)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={(inputs.targetNetMarginPct * 100).toFixed(1)}
                      onChange={(e) =>
                        updateInput('targetNetMarginPct', Number(e.target.value) / 100)
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
                <p className="text-xs text-zinc-500">Landed Cost</p>
                <p className="mt-1 font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {formatCurrency(outputs.landedCost)}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
                <p className="text-xs text-zinc-500">Gross Margin</p>
                <p className="mt-1 font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {formatCurrency(outputs.grossMarginUsd)}{' '}
                  <span className="text-xs font-normal text-zinc-500">
                    ({(outputs.grossMarginPct * 100).toFixed(1)}%)
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
                <p className="text-xs text-zinc-500">Contribution Before Ads</p>
                <p className="mt-1 font-mono text-xl font-bold text-teal-800 tabular-nums">
                  {formatCurrency(outputs.contributionBeforeAdsUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
                <p className="text-xs text-zinc-500">
                  Net Profit @ {formatCurrency(inputs.cpa)} CPA
                </p>
                <p
                  className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                    outputs.netProfitAtCpaUsd >= 0 ? 'text-zinc-900' : 'text-red-700'
                  }`}
                >
                  {formatCurrency(outputs.netProfitAtCpaUsd)}{' '}
                  <span className="text-xs font-normal text-zinc-500">
                    ({(outputs.netMarginPctAtCpa * 100).toFixed(1)}%)
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
                <p className="text-xs text-zinc-500">Break-Even CPA</p>
                <p className="mt-1 font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {formatCurrency(outputs.breakEvenCpaUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
                <p className="text-xs text-zinc-500">Break-Even ROAS</p>
                <p className="mt-1 font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {outputs.breakEvenRoas ? `${outputs.breakEvenRoas.toFixed(2)}x` : 'N/A'}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
                <p className="text-xs text-zinc-500">
                  Max CPA for {(inputs.targetNetMarginPct * 100).toFixed(0)}% Net
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {formatCurrency(outputs.maxCpaForTargetMarginUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 sm:col-span-2">
                <p className="text-xs text-zinc-500">
                  Min Price for {(inputs.targetNetMarginPct * 100).toFixed(0)}% Net @{' '}
                  {formatCurrency(inputs.cpa)} CPA
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-zinc-900 tabular-nums">
                  {outputs.minPriceForTargetMarginUsd
                    ? formatCurrency(outputs.minPriceForTargetMarginUsd)
                    : 'Not achievable'}
                </p>
              </div>
            </div>

            {/* Per-Variant Breakdown */}
            <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-[#FAF8F5] font-semibold text-zinc-600">
                    <th className="px-4 py-3">Variant</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Cost + Ship</th>
                    <th className="px-4 py-3 text-right">Contrib.</th>
                    <th className="px-4 py-3 text-right">Net @ CPA</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/80">
                  {variants.map((v) => {
                    const routing = resolveVariantRouting(v, settings);
                    const vPrice = getVariantPrice(v, settings);
                    const vCost =
                      scenario === 'stress'
                        ? v.costOverride ?? settings.economics.stress.productCost
                        : getVariantCost(v, settings);
                    const vShip =
                      scenario === 'stress'
                        ? v.shippingOverride ?? settings.economics.stress.shipping
                        : routing.shippingCost;

                    const m = calculateProfitMetrics({
                      ...inputs,
                      price: vPrice,
                      productCost: vCost,
                      shipping: vShip,
                    });

                    const chip =
                      m.marginTier === 'green'
                        ? 'bg-emerald-100 text-emerald-900'
                        : m.marginTier === 'amber'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-red-100 text-red-900';

                    return (
                      <tr key={v.id}>
                        <td className="px-4 py-2.5 font-medium text-zinc-900">
                          {v.label}{' '}
                          <span className="font-mono text-zinc-400">
                            ({routing.warehouse ?? 'OOS'})
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {formatCurrency(vPrice)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {formatCurrency(vCost + vShip)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {formatCurrency(m.contributionBeforeAdsUsd)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {formatCurrency(m.netProfitAtCpaUsd)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className={`inline-block rounded px-2 py-0.5 font-mono font-semibold ${chip}`}>
                            {(m.netMarginPctAtCpa * 100).toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
