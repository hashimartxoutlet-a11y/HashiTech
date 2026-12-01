import React, { useEffect, useState } from 'react';
import { Check, Plus, Save, Trash2, Upload } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAdminAuth } from '../../data/AdminAuthContext';
import { useStore } from '../../data/StoreContext';
import { notificationService } from '../../lib/notifications';
import { US_STATES } from '../../lib/usStates';
import type { AdminSettings, UsdtNetwork } from '../../types/store';

export const AdminSettingsPage: React.FC = () => {
  const { settings, dataStore, refreshStore } = useStore();
  const { adminUser } = useAdminAuth();

  const [draft, setDraft] = useState<AdminSettings>(() => structuredClone(settings));
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [newTaxState, setNewTaxState] = useState('TX');
  const [newTaxRate, setNewTaxRate] = useState('6.25');

  useEffect(() => {
    setDraft(structuredClone(settings));
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUser) return;
    setErrorMsg(null);
    setSavedNotice(null);
    try {
      await dataStore.updateSettings(draft, {
        name: adminUser.email,
        role: 'admin',
      });
      await refreshStore();
      setSavedNotice('Settings saved and applied across the storefront.');
      setTimeout(() => setSavedNotice(null), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save settings.');
    }
  };

  const handleGalleryUpload = async (
    slotIndex: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const stored = await dataStore.uploadFile({
        name: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        dataUrl: reader.result,
      });
      setDraft((prev) => ({
        ...prev,
        gallerySlots: prev.gallerySlots.map((slot) =>
          slot.slotIndex === slotIndex
            ? { ...slot, fileId: stored.id, url: stored.dataUrl }
            : slot
        ),
      }));
    };
    reader.readAsDataURL(file);
  };

  const notificationLogs = notificationService.listSent();

  return (
    <AdminShell
      title="Store, Payment & Gallery Settings"
      subtitle="Single source of truth overrides for USDT wallets, US bank transfer details, legal entity fields, tax table, and product gallery slots."
    >
      <form onSubmit={handleSaveSettings} className="space-y-8">
        {errorMsg && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            {errorMsg}
          </p>
        )}
        {savedNotice && (
          <p className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-900 flex items-center gap-2">
            <Check className="h-4 w-4 text-teal-700" />
            {savedNotice}
          </p>
        )}

        {/* Store & Legal Identity */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900">Store &amp; Legal Entity</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="block font-medium text-zinc-600">Domain</label>
              <input
                type="text"
                value={draft.store.domain}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, store: { ...p.store, domain: e.target.value } }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Support Email</label>
              <input
                type="text"
                value={draft.store.supportEmail}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    store: { ...p.store, supportEmail: e.target.value },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Legal Entity Name</label>
              <input
                type="text"
                value={draft.store.legalEntityName}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    store: { ...p.store, legalEntityName: e.target.value },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Business Address</label>
              <input
                type="text"
                value={draft.store.businessAddress}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    store: { ...p.store, businessAddress: e.target.value },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Governing Law US State</label>
              <input
                type="text"
                value={draft.governingLawState}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, governingLawState: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
              />
            </div>
            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.store.freeShippingToCustomer}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      store: { ...p.store, freeShippingToCustomer: e.target.checked },
                    }))
                  }
                />
                <span>Free US Shipping to Customer</span>
              </label>
            </div>
          </div>
        </section>

        {/* Manual Payment Details */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-5">
          <h2 className="text-base font-semibold text-zinc-900">
            Manual Payment Destinations (Loaded Dynamically on Payment Screen)
          </h2>

          <div className="space-y-3 text-xs">
            <label className="flex items-center gap-2 font-semibold text-zinc-900">
              <input
                type="checkbox"
                checked={draft.payments.usdt.enabled}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    payments: {
                      ...p.payments,
                      usdt: { ...p.payments.usdt, enabled: e.target.checked },
                    },
                  }))
                }
              />
              Enable USDT Payments
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(['TRC20', 'ERC20', 'BEP20'] as UsdtNetwork[]).map((net) => (
                <div key={net}>
                  <label className="block font-medium text-zinc-600">
                    {net} Wallet Address
                  </label>
                  <input
                    type="text"
                    value={draft.payments.usdt.walletAddresses[net] ?? ''}
                    placeholder={`Enter ${net} USDT address`}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        payments: {
                          ...p.payments,
                          usdt: {
                            ...p.payments.usdt,
                            walletAddresses: {
                              ...p.payments.usdt.walletAddresses,
                              [net]: e.target.value,
                            },
                          },
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-200/80 pt-4 space-y-3 text-xs">
            <label className="flex items-center gap-2 font-semibold text-zinc-900">
              <input
                type="checkbox"
                checked={draft.payments.bank.enabled}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    payments: {
                      ...p.payments,
                      bank: { ...p.payments.bank, enabled: e.target.checked },
                    },
                  }))
                }
              />
              Enable US Bank Transfer
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block font-medium text-zinc-600">Account Holder</label>
                <input
                  type="text"
                  value={draft.payments.bank.details.accountHolder ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      payments: {
                        ...p.payments,
                        bank: {
                          ...p.payments.bank,
                          details: {
                            ...p.payments.bank.details,
                            accountHolder: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Bank Name</label>
                <input
                  type="text"
                  value={draft.payments.bank.details.bankName ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      payments: {
                        ...p.payments,
                        bank: {
                          ...p.payments.bank,
                          details: {
                            ...p.payments.bank.details,
                            bankName: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Routing Number</label>
                <input
                  type="text"
                  value={draft.payments.bank.details.routingNumber ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      payments: {
                        ...p.payments,
                        bank: {
                          ...p.payments.bank,
                          details: {
                            ...p.payments.bank.details,
                            routingNumber: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Account Number</label>
                <input
                  type="text"
                  value={draft.payments.bank.details.accountNumber ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      payments: {
                        ...p.payments,
                        bank: {
                          ...p.payments.bank,
                          details: {
                            ...p.payments.bank.details,
                            accountNumber: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Account Type</label>
                <input
                  type="text"
                  placeholder="Checking"
                  value={draft.payments.bank.details.accountType ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      payments: {
                        ...p.payments,
                        bank: {
                          ...p.payments.bank,
                          details: {
                            ...p.payments.bank.details,
                            accountType: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-600">Wire / Memo Notes</label>
                <input
                  type="text"
                  value={draft.payments.bank.details.wireInstructions ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      payments: {
                        ...p.payments,
                        bank: {
                          ...p.payments.bank,
                          details: {
                            ...p.payments.bank.details,
                            wireInstructions: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-zinc-200/80 pt-4 text-xs">
            <div>
              <label className="block font-medium text-zinc-600">Verification SLA (hours)</label>
              <input
                type="number"
                value={draft.payments.verificationSlaHours}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    payments: { ...p.payments, verificationSlaHours: Number(e.target.value) },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Payment Hold Window (hours)</label>
              <input
                type="number"
                value={draft.payments.paymentHoldHours}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    payments: { ...p.payments, paymentHoldHours: Number(e.target.value) },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Amount Tolerance (USD)</label>
              <input
                type="number"
                step="0.01"
                value={draft.payments.amountToleranceUsd}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    payments: { ...p.payments, amountToleranceUsd: Number(e.target.value) },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
              />
            </div>
          </div>
        </section>

        {/* Unconfirmed Product Specs */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900">
            Confirmed Supplier Specifications (Hidden on Storefront Until Confirmed)
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="block font-medium text-zinc-600">Battery Included?</label>
              <select
                value={
                  draft.product.specs.batteryIncluded === null
                    ? 'null'
                    : String(draft.product.specs.batteryIncluded)
                }
                onChange={(e) => {
                  const v = e.target.value;
                  setDraft((p) => ({
                    ...p,
                    product: {
                      ...p.product,
                      specs: {
                        ...p.product.specs,
                        batteryIncluded: v === 'null' ? null : v === 'true',
                      },
                    },
                  }));
                }}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900"
              >
                <option value="null">Unconfirmed (hidden on public page)</option>
                <option value="true">Yes (CR2032 included)</option>
                <option value="false">No (CR2032 not included)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Confirmed Material</label>
              <input
                type="text"
                placeholder="Leave blank until supplier confirms"
                value={draft.product.specs.material ?? ''}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    product: {
                      ...p.product,
                      specs: {
                        ...p.product.specs,
                        material: e.target.value.trim() || null,
                      },
                    },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Confirmed Unit Modes</label>
              <input
                type="text"
                placeholder="e.g. g / oz / ml (leave blank until confirmed)"
                value={draft.product.specs.unitModes ?? ''}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    product: {
                      ...p.product,
                      specs: {
                        ...p.product.specs,
                        unitModes: e.target.value.trim() || null,
                      },
                    },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Confirmed Certifications</label>
              <input
                type="text"
                placeholder="Leave blank unless documented"
                value={draft.product.specs.certifications ?? ''}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    product: {
                      ...p.product,
                      specs: {
                        ...p.product.specs,
                        certifications: e.target.value.trim() || null,
                      },
                    },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
              />
            </div>
          </div>
        </section>

        {/* Gallery 6 Slots */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900">
            Product Gallery (6 Slots — Neutral Placeholders Until Uploaded)
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {draft.gallerySlots.map((slot) => (
              <div
                key={slot.slotIndex}
                className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-4 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900">
                    Slot 0{slot.slotIndex + 1}: {slot.label}
                  </span>
                  {slot.url && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          gallerySlots: p.gallerySlots.map((s) =>
                            s.slotIndex === slot.slotIndex
                              ? { ...s, fileId: null, url: null }
                              : s
                          ),
                        }))
                      }
                      className="text-red-700 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Image URL (or upload below)"
                  value={slot.url ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      gallerySlots: p.gallerySlots.map((s) =>
                        s.slotIndex === slot.slotIndex
                          ? { ...s, url: e.target.value.trim() || null }
                          : s
                      ),
                    }))
                  }
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-zinc-900"
                />
                <input
                  type="text"
                  placeholder="Alt text"
                  value={slot.alt}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      gallerySlots: p.gallerySlots.map((s) =>
                        s.slotIndex === slot.slotIndex ? { ...s, alt: e.target.value } : s
                      ),
                    }))
                  }
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-zinc-900"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50">
                  <Upload className="h-3.5 w-3.5" />
                  Upload image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleGalleryUpload(slot.slotIndex, e)}
                    className="sr-only"
                  />
                </label>
              </div>
            ))}
          </div>
        </section>

        {/* Exclusive State Tax Table */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900">
            Manual State Tax Rate Table (Exclusive)
          </h2>
          <div className="flex flex-wrap items-end gap-2 text-xs">
            <div>
              <label className="block font-medium text-zinc-600">State</label>
              <select
                value={newTaxState}
                onChange={(e) => setNewTaxState(e.target.value)}
                className="mt-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900"
              >
                {US_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-zinc-600">Rate (%)</label>
              <input
                type="number"
                step="0.01"
                value={newTaxRate}
                onChange={(e) => setNewTaxRate(e.target.value)}
                className="mt-1 w-28 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const st = US_STATES.find((s) => s.code === newTaxState);
                if (!st) return;
                const rate = Number(newTaxRate) || 0;
                setDraft((p) => {
                  const filtered = p.taxRates.filter((r) => r.stateCode !== st.code);
                  return {
                    ...p,
                    taxRates: [...filtered, { stateCode: st.code, stateName: st.name, ratePct: rate }],
                  };
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3.5 py-2 font-semibold text-white hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add / Update State
            </button>
          </div>

          {draft.taxRates.length > 0 && (
            <ul className="divide-y divide-zinc-200/80 text-xs">
              {draft.taxRates.map((entry) => (
                <li key={entry.stateCode} className="flex items-center justify-between py-2">
                  <span>
                    <strong>{entry.stateCode}</strong> ({entry.stateName}) —{' '}
                    <span className="font-mono">{entry.ratePct}%</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        taxRates: p.taxRates.filter((r) => r.stateCode !== entry.stateCode),
                      }))
                    }
                    className="text-red-700 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* AdSense Feature Flag & ads.txt */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4 text-xs">
          <h2 className="text-base font-semibold text-zinc-900">AdSense Readiness &amp; ads.txt</h2>
          <label className="flex items-center gap-2 font-medium text-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.adSlotEnabled}
              onChange={(e) => setDraft((p) => ({ ...p, adSlotEnabled: e.target.checked }))}
            />
            <span>Enable AdSlot reservations on Guide &amp; Recipe pages (Default OFF until approved)</span>
          </label>
          <div>
            <label className="block font-medium text-zinc-600">/ads.txt Body</label>
            <textarea
              rows={3}
              value={draft.adsTxtContent}
              onChange={(e) => setDraft((p) => ({ ...p, adsTxtContent: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-zinc-900"
            />
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <Save className="h-4 w-4" />
            Save All Settings
          </button>
        </div>

        {/* Notification Stub Log */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-3">
          <h2 className="text-base font-semibold text-zinc-900">
            Notification Stub Log ({notificationLogs.length})
          </h2>
          <p className="text-xs text-zinc-500">
            Prototype template logs generated on order/payment events (not sent via live SMTP).
          </p>
          {notificationLogs.length === 0 ? (
            <p className="text-xs text-zinc-500">No notification stubs fired yet.</p>
          ) : (
            <ul className="divide-y divide-zinc-200/80 text-xs max-h-60 overflow-y-auto">
              {notificationLogs.slice(0, 15).map((n) => (
                <li key={n.id} className="py-2 space-y-0.5">
                  <div className="flex justify-between font-medium text-zinc-900">
                    <span>
                      [{n.event}] {n.orderNo} → {n.toEmail}
                    </span>
                    <span className="text-zinc-500">
                      {new Date(n.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-zinc-600">{n.subject}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </form>
    </AdminShell>
  );
};
