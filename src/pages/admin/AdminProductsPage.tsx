import React, { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAdminAuth } from '../../data/AdminAuthContext';
import { useStore } from '../../data/StoreContext';
import { calculateProfitMetrics } from '../../lib/profitCalculator';
import { getVariantCost, getVariantPrice, resolveVariantRouting } from '../../lib/variantStock';
import type { ProductVariant, StockStatus } from '../../types/store';

const STOCK_OPTIONS: { value: StockStatus; label: string }[] = [
  { value: 'in_stock', label: 'in_stock' },
  { value: 'low', label: 'low' },
  { value: 'out_of_stock', label: 'out_of_stock' },
  { value: 'not_stocked', label: 'not_stocked' },
];

export const AdminProductsPage: React.FC = () => {
  const { variants, settings, dataStore, refreshStore } = useStore();
  const { adminUser } = useAdminAuth();

  const [drafts, setDrafts] = useState<Record<string, ProductVariant>>({});
  const [savedId, setSavedId] = useState<string | null>(null);
  const [alertCounts, setAlertCounts] = useState<Record<string, number>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const map: Record<string, ProductVariant> = {};
    for (const v of variants) {
      map[v.id] = structuredClone(v);
    }
    setDrafts(map);
  }, [variants]);

  useEffect(() => {
    let active = true;
    dataStore.listStockAlerts().then((alerts) => {
      if (!active) return;
      const counts: Record<string, number> = {};
      for (const a of alerts) {
        counts[a.variantId] = (counts[a.variantId] ?? 0) + 1;
      }
      setAlertCounts(counts);
    });
    return () => {
      active = false;
    };
  }, [dataStore]);

  const updateDraft = (id: string, patch: Partial<ProductVariant>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  };

  const handleSaveVariant = async (id: string) => {
    if (!adminUser) return;
    setErrorMsg(null);
    const draft = drafts[id];
    if (!draft) return;
    try {
      await dataStore.updateVariant(id, draft, {
        name: adminUser.email,
        role: 'admin',
      });
      await refreshStore();
      setSavedId(id);
      setTimeout(() => setSavedId(null), 1800);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save variant.');
    }
  };

  return (
    <AdminShell
      title="Products & 8 Variants"
      subtitle="Edit color labels, hex swatches, SKUs, CJ VIDs, US/CN warehouse stock, and price/cost/shipping overrides. Live margin chip reflects target CPA."
    >
      <div className="space-y-4">
        {errorMsg && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            {errorMsg}
          </p>
        )}

        <div className="space-y-4">
          {variants.map((v) => {
            const draft = drafts[v.id] ?? v;
            const routing = resolveVariantRouting(draft, settings);
            const effPrice = getVariantPrice(draft, settings);
            const effCost = getVariantCost(draft, settings);
            const effShip = routing.shippingCost;

            const profit = calculateProfitMetrics({
              price: effPrice,
              productCost: effCost,
              shipping: effShip,
              dutiesAllowance: settings.economics.buffers.dutiesAllowance,
              paymentPct: settings.economics.buffers.paymentPct,
              paymentFlat: settings.economics.buffers.paymentFlat,
              handlingFlat: settings.economics.buffers.handlingFlat,
              refundDefectPct: settings.economics.buffers.refundDefectPct,
              cpa: settings.economics.targetCPA,
              targetNetMarginPct: settings.economics.targetNetMarginPct,
            });

            const chipClass =
              profit.marginTier === 'green'
                ? 'bg-emerald-100 text-emerald-900'
                : profit.marginTier === 'amber'
                ? 'bg-amber-100 text-amber-900'
                : 'bg-red-100 text-red-900';

            return (
              <div
                key={v.id}
                className="rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="h-6 w-6 rounded-full border border-zinc-300"
                      style={{ backgroundColor: draft.hex }}
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-sm font-bold text-zinc-900">{draft.label}</h2>
                      <p className="font-mono text-xs text-zinc-500">
                        Routed: {routing.available ? `${routing.warehouse} (${routing.stockLabel})` : 'Sold Out'}
                        {alertCounts[v.id] ? ` · ${alertCounts[v.id]} Notify-Me subscribers` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${chipClass}`}
                    >
                      Net ${profit.netProfitAtCpaUsd.toFixed(2)} ({(profit.netMarginPctAtCpa * 100).toFixed(1)}%)
                    </span>

                    <button
                      type="button"
                      onClick={() => handleSaveVariant(v.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      {savedId === v.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Save className="h-3.5 w-3.5" />
                          Save
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  <div>
                    <label className="block font-medium text-zinc-600">Color Label</label>
                    <input
                      type="text"
                      value={draft.label}
                      onChange={(e) => updateDraft(v.id, { label: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-zinc-600">Hex Swatch</label>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        type="color"
                        value={draft.hex}
                        onChange={(e) => updateDraft(v.id, { hex: e.target.value })}
                        className="h-9 w-11 rounded border border-zinc-300 bg-white p-0.5"
                      />
                      <input
                        type="text"
                        value={draft.hex}
                        onChange={(e) => updateDraft(v.id, { hex: e.target.value })}
                        className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-zinc-600">Variant SKU</label>
                    <input
                      type="text"
                      value={draft.variantSku}
                      onChange={(e) => updateDraft(v.id, { variantSku: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-zinc-600">CJ VID</label>
                    <input
                      type="text"
                      value={draft.cjVid ?? ''}
                      placeholder="Unassigned"
                      onChange={(e) =>
                        updateDraft(v.id, { cjVid: e.target.value.trim() || null })
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-zinc-600">US Warehouse Stock</label>
                    <select
                      value={draft.stock.US}
                      onChange={(e) =>
                        updateDraft(v.id, {
                          stock: { ...draft.stock, US: e.target.value as StockStatus },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-zinc-900"
                    >
                      {STOCK_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-zinc-600">CN Warehouse Stock</label>
                    <select
                      value={draft.stock.CN}
                      onChange={(e) =>
                        updateDraft(v.id, {
                          stock: { ...draft.stock, CN: e.target.value as StockStatus },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-zinc-900"
                    >
                      {STOCK_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-zinc-600">
                      Price Override (USD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder={settings.product.price.toFixed(2)}
                      value={draft.priceOverride ?? ''}
                      onChange={(e) =>
                        updateDraft(v.id, {
                          priceOverride: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-zinc-600">
                      Cost / Shipping Overrides
                    </label>
                    <div className="mt-1 grid grid-cols-2 gap-1.5">
                      <input
                        type="number"
                        step="0.01"
                        placeholder={`Cost ${settings.economics.reference.productCost}`}
                        value={draft.costOverride ?? ''}
                        onChange={(e) =>
                          updateDraft(v.id, {
                            costOverride: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="rounded-lg border border-zinc-300 px-2 py-2 font-mono text-zinc-900"
                        aria-label={`${draft.label} cost override`}
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder={`Ship ${settings.economics.reference.shipping}`}
                        value={draft.shippingOverride ?? ''}
                        onChange={(e) =>
                          updateDraft(v.id, {
                            shippingOverride:
                              e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="rounded-lg border border-zinc-300 px-2 py-2 font-mono text-zinc-900"
                        aria-label={`${draft.label} shipping override`}
                      />
                    </div>
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block font-medium text-zinc-600">Stock / Margin Note</label>
                  <input
                    type="text"
                    value={draft.note}
                    placeholder="Internal supplier or margin note..."
                    onChange={(e) => updateDraft(v.id, { note: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AdminShell>
  );
};
