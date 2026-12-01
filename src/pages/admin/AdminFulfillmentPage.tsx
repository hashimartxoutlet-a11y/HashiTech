import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Check, Code, Copy, Download, Send, Truck, X } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAdminAuth } from '../../data/AdminAuthContext';
import { useStore } from '../../data/StoreContext';
import { buildCjCsvForOrders, buildCjJsonPayload } from '../../lib/cjExport';
import { notificationService } from '../../lib/notifications';
import { ORDER_STATUS_LABELS } from '../../lib/orderStateMachine';
import { isVariantAvailable } from '../../lib/variantStock';
import type { Order } from '../../types/store';

export const AdminFulfillmentPage: React.FC = () => {
  const { dataStore, variants, settings } = useStore();
  const { adminUser } = useAdminAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [jsonModalOrder, setJsonModalOrder] = useState<Order | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});
  const [cjOrderInputs, setCjOrderInputs] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    const list = await dataStore.listOrders();
    setOrders(list);
    setLoading(false);
  }, [dataStore]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const verifiedOrders = orders.filter(
    (o) => o.status === 'VERIFIED_READY_FOR_FULFILLMENT'
  );
  const submittedOrders = orders.filter((o) => o.status === 'SUBMITTED_TO_CJ');
  const shippedOrders = orders.filter((o) => o.status === 'SHIPPED');
  const onHoldOrders = orders.filter((o) => o.status === 'ON_HOLD_STOCK');

  const checkOrderStock = (order: Order): { ok: boolean; missingLabels: string[] } => {
    const missing: string[] = [];
    for (const item of order.items) {
      const variant = variants.find((v) => v.id === item.variantId);
      if (!variant || !isVariantAvailable(variant, settings)) {
        missing.push(item.variantLabel);
      }
    }
    return { ok: missing.length === 0, missingLabels: missing };
  };

  const handleDownloadCsv = (targetOrders: Order[]) => {
    setErrorMsg(null);
    try {
      const csv = buildCjCsvForOrders(targetOrders);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `hashitech-cj-export-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleHoldStock = async (order: Order) => {
    if (!adminUser) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await dataStore.transitionOrderStatus(order.id, 'ON_HOLD_STOCK', {
        actorName: adminUser.email,
        actorRole: 'admin',
        reason: 'Variant out of stock at fulfillment submit time.',
      });
      setSuccessMsg(`Order ${order.orderNo} moved to On Hold (Stock).`);
      await loadOrders();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to move order to stock hold.');
    }
  };

  const handleResumeFromHold = async (order: Order) => {
    if (!adminUser) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await dataStore.transitionOrderStatus(
        order.id,
        'VERIFIED_READY_FOR_FULFILLMENT',
        {
          actorName: adminUser.email,
          actorRole: 'admin',
          verification: order.verification ?? undefined,
          reason: 'Stock restored — resumed for fulfillment.',
        }
      );
      setSuccessMsg(`Order ${order.orderNo} restored to Verified - Ready for Fulfillment.`);
      await loadOrders();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to restore order.');
    }
  };

  const handleMarkSubmitted = async (order: Order) => {
    if (!adminUser) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    const stockCheck = checkOrderStock(order);
    if (!stockCheck.ok) {
      setErrorMsg(
        `Stock check failed for ${order.orderNo} (${stockCheck.missingLabels.join(
          ', '
        )} out of stock). Move to On Hold (Stock) or restock first.`
      );
      return;
    }
    try {
      await dataStore.transitionOrderStatus(order.id, 'SUBMITTED_TO_CJ', {
        actorName: adminUser.email,
        actorRole: 'admin',
        cjOrderId: cjOrderInputs[order.id]?.trim() || undefined,
      });
      setSuccessMsg(`Order ${order.orderNo} marked Submitted to Fulfillment.`);
      await loadOrders();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to mark submitted.');
    }
  };

  const handleMarkShipped = async (order: Order) => {
    if (!adminUser) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    const tracking = trackingInputs[order.id]?.trim();
    if (!tracking) {
      setErrorMsg(`Enter a tracking number for ${order.orderNo} before marking Shipped.`);
      return;
    }
    try {
      const updated = await dataStore.transitionOrderStatus(order.id, 'SHIPPED', {
        actorName: adminUser.email,
        actorRole: 'admin',
        trackingNumber: tracking,
      });
      notificationService.send('shipped', updated);
      setSuccessMsg(`Order ${order.orderNo} marked Shipped (Tracking: ${tracking}).`);
      await loadOrders();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to mark shipped.');
    }
  };

  const handleMarkDelivered = async (order: Order) => {
    if (!adminUser) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await dataStore.transitionOrderStatus(order.id, 'DELIVERED', {
        actorName: adminUser.email,
        actorRole: 'admin',
      });
      setSuccessMsg(`Order ${order.orderNo} marked Delivered.`);
      await loadOrders();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to mark delivered.');
    }
  };

  const jsonPreviewString = jsonModalOrder
    ? JSON.stringify(buildCjJsonPayload(jsonModalOrder), null, 2)
    : '';

  return (
    <AdminShell
      title="Fulfillment & CJdropshipping Export"
      subtitle="Only orders in Verified - Ready for Fulfillment can be exported to CSV or CJ JSON payload."
    >
      <div className="space-y-8">
        {errorMsg && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800">
            {errorMsg}
          </p>
        )}
        {successMsg && (
          <p className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs sm:text-sm text-teal-900">
            {successMsg}
          </p>
        )}

        {/* Ready for Fulfillment */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Verified — Ready for Fulfillment ({verifiedOrders.length})
              </h2>
              <p className="text-xs text-zinc-500">
                Verified against payment proof. Run stock check before exporting to CJ.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={verifiedOrders.length === 0}
                onClick={() => handleDownloadCsv(verifiedOrders)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export All Verified CSV
              </button>
              <button
                type="button"
                disabled
                title="Direct CJ API submission requires server-side CJ API credentials. Use CSV or JSON export above."
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-200 px-3.5 py-2 text-xs font-semibold text-zinc-500 cursor-not-allowed"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Send to CJ API (Manual CSV/JSON Active)
              </button>
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-zinc-500">Loading fulfillment queue...</p>
          ) : verifiedOrders.length === 0 ? (
            <p className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-4 text-xs text-zinc-600">
              No verified orders waiting for fulfillment. Verify pending orders in the{' '}
              <Link to="/admin/orders" className="font-semibold text-teal-800 underline">
                Order Queue
              </Link>
              .
            </p>
          ) : (
            <div className="divide-y divide-zinc-200/80">
              {verifiedOrders.map((order) => {
                const stock = checkOrderStock(order);
                return (
                  <div key={order.id} className="py-4 space-y-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="font-mono text-sm font-bold text-teal-800 hover:underline"
                        >
                          {order.orderNo}
                        </Link>
                        <span className="ml-2 text-xs text-zinc-600">
                          {order.shippingAddress.fullName} · {order.shippingAddress.city},{' '}
                          {order.shippingAddress.state} {order.shippingAddress.zip}
                        </span>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {order.items
                            .map((i) => `${i.variantLabel} (${i.variantSku}) × ${i.quantity} [${i.warehouseAssigned}]`)
                            .join(', ')}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadCsv([order])}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Export CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => setJsonModalOrder(order)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
                        >
                          <Code className="h-3.5 w-3.5" aria-hidden="true" />
                          Generate CJ Payload
                        </button>
                      </div>
                    </div>

                    {!stock.ok && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                          Stock alert: {stock.missingLabels.join(', ')} went 0-stock after
                          verification.
                        </span>
                        <button
                          type="button"
                          onClick={() => handleHoldStock(order)}
                          className="rounded bg-amber-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800"
                        >
                          Move to On Hold (Stock)
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Optional CJ Order ID"
                        value={cjOrderInputs[order.id] ?? ''}
                        onChange={(e) =>
                          setCjOrderInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-zinc-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleMarkSubmitted(order)}
                        className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                      >
                        Mark Submitted to CJ
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* On Hold Stock */}
        {onHoldOrders.length > 0 && (
          <section className="rounded-2xl border border-amber-300 bg-amber-50/40 p-6 space-y-3">
            <h2 className="text-base font-semibold text-zinc-900">
              On Hold — Stock ({onHoldOrders.length})
            </h2>
            <div className="divide-y divide-amber-200/80">
              {onHoldOrders.map((order) => (
                <div
                  key={order.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="font-mono font-bold text-zinc-900 hover:underline"
                    >
                      {order.orderNo}
                    </Link>{' '}
                    — {order.statusReason ?? ORDER_STATUS_LABELS[order.status]}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleResumeFromHold(order)}
                    className="rounded-lg bg-zinc-900 px-3 py-1.5 font-semibold text-white hover:bg-zinc-800"
                  >
                    Restore to Verified Ready
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Submitted to CJ -> Enter Tracking */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900">
            Submitted to CJ — Awaiting Tracking ({submittedOrders.length})
          </h2>
          {submittedOrders.length === 0 ? (
            <p className="text-xs text-zinc-500">No orders currently awaiting tracking numbers.</p>
          ) : (
            <div className="divide-y divide-zinc-200/80">
              {submittedOrders.map((order) => (
                <div
                  key={order.id}
                  className="py-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="text-xs">
                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="font-mono text-sm font-bold text-teal-800 hover:underline"
                    >
                      {order.orderNo}
                    </Link>
                    <p className="text-zinc-600">
                      {order.shippingAddress.fullName} · {order.email}
                      {order.cjOrderId ? ` · CJ ID: ${order.cjOrderId}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Enter tracking number..."
                      value={trackingInputs[order.id] ?? ''}
                      onChange={(e) =>
                        setTrackingInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-zinc-900"
                    />
                    <button
                      type="button"
                      onClick={() => handleMarkShipped(order)}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                    >
                      <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark Shipped
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Shipped Orders -> Mark Delivered */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900">
            Shipped Orders ({shippedOrders.length})
          </h2>
          {shippedOrders.length === 0 ? (
            <p className="text-xs text-zinc-500">No shipped orders in transit.</p>
          ) : (
            <div className="divide-y divide-zinc-200/80">
              {shippedOrders.map((order) => (
                <div
                  key={order.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-zinc-900">{order.orderNo}</span>
                    <span className="ml-2 text-zinc-600">
                      Tracking: <strong className="font-mono">{order.trackingNumber}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleMarkDelivered(order)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-semibold text-zinc-800 hover:bg-zinc-50"
                  >
                    Mark Delivered
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* CJ JSON Payload Modal */}
      {jsonModalOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="CJdropshipping JSON Payload"
        >
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900">
                  CJ Payload — {jsonModalOrder.orderNo}
                </h3>
                <p className="text-xs text-zinc-500">Verify field names against CJ developer docs before use.</p>
              </div>
              <button
                type="button"
                onClick={() => setJsonModalOrder(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <pre className="max-h-80 overflow-auto rounded-xl bg-zinc-900 p-4 font-mono text-xs text-zinc-100">
              {jsonPreviewString}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(jsonPreviewString);
                    setCopiedJson(true);
                    setTimeout(() => setCopiedJson(false), 1800);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                {copiedJson ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedJson ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
};
