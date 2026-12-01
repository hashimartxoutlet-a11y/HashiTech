import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { formatCurrency } from '../../config/store.config';
import { useAdminAuth } from '../../data/AdminAuthContext';
import { useStore } from '../../data/StoreContext';
import { notificationService } from '../../lib/notifications';
import { canTransition, ORDER_STATUS_LABELS } from '../../lib/orderStateMachine';
import type { AuditLogEntry, Order, StoredFile } from '../../types/store';

export const AdminOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { dataStore, settings } = useStore();
  const { adminUser } = useAdminAuth();

  const [order, setOrder] = useState<Order | null>(null);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [proofFile, setProofFile] = useState<StoredFile | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [amountReceived, setAmountReceived] = useState<string>('');
  const [txidOrRef, setTxidOrRef] = useState<string>('');
  const [proofChecked, setProofChecked] = useState<boolean>(false);
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [actionReason, setActionReason] = useState<string>('');
  const [internalNotes, setInternalNotes] = useState<string>('');

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [found, list, logs] = await Promise.all([
      dataStore.getOrderById(id),
      dataStore.listOrders(),
      dataStore.listAuditLogs(id),
    ]);
    setOrder(found);
    setAllOrders(list);
    setAuditLogs(logs);
    if (found) {
      setAmountReceived(String(found.verification?.amountReceived ?? found.totalUsd));
      setTxidOrRef(found.verification?.txidOrRef ?? found.proof?.txidOrRef ?? '');
      setProofChecked(found.verification?.proofChecked ?? false);
      setOverrideReason(found.verification?.overrideReason ?? '');
      setInternalNotes(found.internalNotes ?? '');
      if (found.proof?.fileId) {
        const f = await dataStore.getFile(found.proof.fileId);
        setProofFile(f);
      } else {
        setProofFile(null);
      }
    }
    setLoading(false);
  }, [id, dataStore]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const duplicateOrder = useMemo(() => {
    if (!order || !txidOrRef.trim()) return null;
    const norm = txidOrRef.trim().toLowerCase();
    return allOrders.find(
      (other) =>
        other.id !== order.id &&
        other.verification?.txidOrRef.trim().toLowerCase() === norm
    );
  }, [order, txidOrRef, allOrders]);

  const parsedReceived = Number(amountReceived);
  const tolerance = settings.payments.amountToleranceUsd ?? 0.5;
  const amountDiff =
    order && Number.isFinite(parsedReceived)
      ? Math.abs(parsedReceived - order.totalUsd)
      : 0;
  const exceedsTolerance = amountDiff > tolerance;

  const handleVerify = async () => {
    if (!order || !adminUser) return;
    setActionError(null);
    setActionSuccess(null);

    try {
      const updated = await dataStore.transitionOrderStatus(
        order.id,
        'VERIFIED_READY_FOR_FULFILLMENT',
        {
          actorName: adminUser.email,
          actorRole: 'admin',
          verification: {
            verifiedBy: adminUser.email,
            verifiedAt: new Date().toISOString(),
            method: order.paymentMethod,
            amountExpected: order.totalUsd,
            amountReceived: parsedReceived,
            proofChecked,
            txidOrRef: txidOrRef.trim(),
            overrideReason: exceedsTolerance ? overrideReason.trim() : undefined,
          },
        }
      );
      notificationService.send('verified', updated);
      setActionSuccess('Order verified and moved to Verified - Ready for Fulfillment.');
      await loadOrder();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  const handleNeedsInfo = async () => {
    if (!order || !adminUser) return;
    setActionError(null);
    setActionSuccess(null);
    if (!actionReason.trim()) {
      setActionError('Enter a note explaining what additional payment info is needed.');
      return;
    }
    try {
      const updated = await dataStore.transitionOrderStatus(order.id, 'PAYMENT_NEEDS_INFO', {
        actorName: adminUser.email,
        actorRole: 'admin',
        reason: actionReason.trim(),
      });
      notificationService.send('needs_info', updated, { reason: actionReason.trim() });
      setActionSuccess('Order moved to Payment Needs Info.');
      await loadOrder();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  const handleReject = async () => {
    if (!order || !adminUser) return;
    setActionError(null);
    setActionSuccess(null);
    if (!actionReason.trim()) {
      setActionError('A rejection reason is required.');
      return;
    }
    try {
      const updated = await dataStore.transitionOrderStatus(order.id, 'PAYMENT_REJECTED', {
        actorName: adminUser.email,
        actorRole: 'admin',
        reason: actionReason.trim(),
      });
      notificationService.send('rejected', updated, { reason: actionReason.trim() });
      setActionSuccess('Order marked Payment Rejected.');
      await loadOrder();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to reject order.');
    }
  };

  const handleSaveNotes = async () => {
    if (!order || !adminUser) return;
    setActionError(null);
    setActionSuccess(null);
    try {
      await dataStore.updateOrderNotes(order.id, internalNotes, {
        name: adminUser.email,
        role: 'admin',
      });
      setActionSuccess('Internal notes saved.');
      await loadOrder();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save notes.');
    }
  };

  return (
    <AdminShell
      title={order ? `Order ${order.orderNo}` : 'Order Detail'}
      subtitle={order ? `Status: ${ORDER_STATUS_LABELS[order.status]}` : undefined}
    >
      {loading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500">
          Loading order details...
        </div>
      ) : !order ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 space-y-3">
          <p className="text-sm font-medium text-zinc-900">Order not found.</p>
          <Link to="/admin/orders" className="text-xs font-semibold text-teal-800 hover:underline">
            Return to Order Queue
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Order Queue
            </Link>

            {order.status === 'VERIFIED_READY_FOR_FULFILLMENT' ? (
              <Link
                to="/admin/fulfillment"
                className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Go to CJ Export &amp; Fulfillment
              </Link>
            ) : (
              <button
                type="button"
                disabled
                title="CJ export is disabled until status is Verified - Ready for Fulfillment"
                className="rounded-lg bg-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-500 cursor-not-allowed"
              >
                CJ Export Disabled (Requires Verified Status)
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left column: Customer, Items, Proof Viewer */}
            <div className="lg:col-span-6 space-y-6">
              <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
                <h2 className="text-base font-semibold text-zinc-900">Customer &amp; Shipping</h2>
                <div className="text-sm text-zinc-700 space-y-1">
                  <p className="font-semibold text-zinc-900">{order.shippingAddress.fullName}</p>
                  <p>{order.email} · {order.phone}</p>
                  <p>{order.shippingAddress.address1}</p>
                  {order.shippingAddress.address2 && <p>{order.shippingAddress.address2}</p>}
                  <p>
                    {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                    {order.shippingAddress.zip} ({order.shippingAddress.countryCode})
                  </p>
                </div>

                <div className="border-t border-zinc-200/80 pt-3 space-y-2 text-sm">
                  {order.items.map((item) => (
                    <div key={item.variantSku} className="flex justify-between">
                      <span>
                        {item.variantLabel} ({item.variantSku}) × {item.quantity} [WH:{' '}
                        {item.warehouseAssigned}]
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(
                          item.unitPriceUsd * item.quantity,
                          settings.store.currency,
                          settings.store.locale
                        )}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-zinc-200/80 pt-2 font-bold text-zinc-900">
                    <span>Expected Total</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(order.totalUsd, settings.store.currency, settings.store.locale)}
                    </span>
                  </div>
                </div>
              </section>

              {/* Proof Viewer */}
              <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-zinc-900">Payment Proof Viewer</h2>
                  <span className="font-mono text-xs text-zinc-500">
                    Ref {order.paymentReferenceCode}
                  </span>
                </div>

                {!order.proof ? (
                  <p className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-4 text-xs text-zinc-600">
                    Customer has not submitted payment proof yet.
                  </p>
                ) : (
                  <div className="space-y-3 text-sm">
                    <dl className="divide-y divide-zinc-200/80 text-xs">
                      <div className="flex justify-between py-2">
                        <dt className="text-zinc-500">Method / Network</dt>
                        <dd className="font-mono font-medium text-zinc-900">
                          {order.proof.networkOrBank}
                        </dd>
                      </div>
                      <div className="flex justify-between py-2">
                        <dt className="text-zinc-500">TXID / Bank Conf</dt>
                        <dd className="font-mono font-medium text-zinc-900 break-all">
                          {order.proof.txidOrRef}
                        </dd>
                      </div>
                      <div className="flex justify-between py-2">
                        <dt className="text-zinc-500">Sender / Last 4</dt>
                        <dd className="font-medium text-zinc-900">
                          {order.proof.senderNameOrLast4}
                        </dd>
                      </div>
                      <div className="flex justify-between py-2">
                        <dt className="text-zinc-500">Submitted At</dt>
                        <dd className="text-zinc-900">
                          {new Date(order.proof.submittedAt).toLocaleString(settings.store.locale)}
                        </dd>
                      </div>
                    </dl>

                    {proofFile && (
                      <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-3 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-zinc-900">
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            {proofFile.name}
                          </span>
                          <a
                            href={proofFile.dataUrl}
                            download={proofFile.name}
                            className="font-semibold text-teal-800 hover:underline"
                          >
                            Download
                          </a>
                        </div>
                        {proofFile.mimeType.startsWith('image/') ? (
                          <img
                            src={proofFile.dataUrl}
                            alt={`Payment proof for ${order.orderNo}`}
                            className="max-h-72 w-full rounded-lg object-contain bg-white border border-zinc-200"
                          />
                        ) : (
                          <iframe
                            src={proofFile.dataUrl}
                            title={`PDF proof for ${order.orderNo}`}
                            className="h-64 w-full rounded-lg border border-zinc-200 bg-white"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* Right column: Verification Checklist & Internal Notes */}
            <div className="lg:col-span-6 space-y-6">
              <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-zinc-900">
                    Mandatory Verification Checklist
                  </h2>
                </div>

                {order.verification && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 text-xs text-teal-950 space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                      Verified by {order.verification.verifiedBy}
                    </p>
                    <p>
                      At {new Date(order.verification.verifiedAt).toLocaleString(settings.store.locale)} ·
                      Received {formatCurrency(order.verification.amountReceived)} · TXID{' '}
                      <span className="font-mono">{order.verification.txidOrRef}</span>
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ver-expected" className="block text-xs font-medium text-zinc-600">
                      Expected USD
                    </label>
                    <input
                      id="ver-expected"
                      type="text"
                      readOnly
                      value={order.totalUsd.toFixed(2)}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-sm text-zinc-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="ver-received" className="block text-xs font-medium text-zinc-700">
                      Amount Received USD *
                    </label>
                    <input
                      id="ver-received"
                      type="number"
                      step="0.01"
                      value={amountReceived}
                      onChange={(e) => setAmountReceived(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ver-txid" className="block text-xs font-medium text-zinc-700">
                    Confirmed TXID / Bank Reference * (checked for duplicates)
                  </label>
                  <input
                    id="ver-txid"
                    type="text"
                    value={txidOrRef}
                    onChange={(e) => setTxidOrRef(e.target.value)}
                    placeholder="TXID or bank trace number"
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs sm:text-sm text-zinc-900"
                  />
                  {duplicateOrder && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate TXID detected on order {duplicateOrder.orderNo}!
                    </p>
                  )}
                </div>

                {exceedsTolerance && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2 text-xs text-amber-950">
                    <p className="font-semibold">
                      Amount discrepancy (${amountDiff.toFixed(2)}) exceeds ${tolerance.toFixed(2)}{' '}
                      tolerance.
                    </p>
                    <p>
                      Move to Payment Needs Info, or enter a mandatory override reason below to
                      verify anyway:
                    </p>
                    <input
                      type="text"
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="Mandatory override reason..."
                      className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs text-zinc-900"
                    />
                  </div>
                )}

                <label className="flex items-start gap-2.5 text-xs text-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={proofChecked}
                    onChange={(e) => setProofChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded text-teal-700"
                  />
                  <span>
                    I have checked the payment proof, reference code ({order.paymentReferenceCode}),
                    and matched funds received in our wallet or bank statement.
                  </span>
                </label>

                <div>
                  <label htmlFor="action-reason" className="block text-xs font-medium text-zinc-700">
                    Reason / Message (required for Needs Info or Reject)
                  </label>
                  <input
                    id="action-reason"
                    type="text"
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder="e.g. Partial payment received or wrong network"
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs sm:text-sm text-zinc-900"
                  />
                </div>

                {actionError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    {actionError}
                  </p>
                )}
                {actionSuccess && (
                  <p className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900">
                    {actionSuccess}
                  </p>
                )}

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={
                      !canTransition(order.status, 'VERIFIED_READY_FOR_FULFILLMENT', 'admin')
                    }
                    onClick={handleVerify}
                    className="rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed"
                  >
                    Verify Payment
                  </button>
                  <button
                    type="button"
                    disabled={!canTransition(order.status, 'PAYMENT_NEEDS_INFO', 'admin')}
                    onClick={handleNeedsInfo}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Request More Info
                  </button>
                  <button
                    type="button"
                    disabled={!canTransition(order.status, 'PAYMENT_REJECTED', 'admin')}
                    onClick={handleReject}
                    className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-900 hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Reject Payment
                  </button>
                </div>
              </section>

              {/* Internal Notes */}
              <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-3">
                <h2 className="text-base font-semibold text-zinc-900">Internal Notes</h2>
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Add internal verification or supplier notes..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                />
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  Save Notes
                </button>
              </section>

              {/* Audit Log */}
              <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-3">
                <h2 className="text-base font-semibold text-zinc-900">Append-Only Audit Log</h2>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-zinc-500">No audit entries recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-zinc-200/80 text-xs">
                    {auditLogs.map((log) => (
                      <li key={log.id} className="py-2.5 space-y-0.5">
                        <div className="flex justify-between font-medium text-zinc-900">
                          <span className="font-mono">{log.action}</span>
                          <span className="text-zinc-500">
                            {new Date(log.timestamp).toLocaleString(settings.store.locale)}
                          </span>
                        </div>
                        <p className="text-zinc-600">
                          Actor: {log.actor} ({log.actorRole})
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
};
