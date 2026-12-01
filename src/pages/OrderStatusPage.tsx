import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Package, Search, Truck } from 'lucide-react';
import { formatCurrency } from '../config/store.config';
import { useStore } from '../data/StoreContext';
import { ORDER_STATUS_LABELS } from '../lib/orderStateMachine';
import { computeEstimatedDeliveryWindow } from '../lib/variantStock';
import type { Order, OrderStatus } from '../types/store';

const MAIN_TIMELINE_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'PENDING_PAYMENT_VERIFICATION', label: 'Pending Payment Verification' },
  { key: 'VERIFIED_READY_FOR_FULFILLMENT', label: 'Verified - Ready for Fulfillment' },
  { key: 'SUBMITTED_TO_CJ', label: 'Submitted to Fulfillment' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
];

function getStepIndex(status: OrderStatus): number {
  const idx = MAIN_TIMELINE_STEPS.findIndex((s) => s.key === status);
  if (idx !== -1) return idx;
  if (status === 'PAYMENT_NEEDS_INFO') return 0;
  if (status === 'ON_HOLD_STOCK') return 1;
  return -1;
}

export const OrderStatusPage: React.FC = () => {
  const { dataStore, settings } = useStore();
  const [searchParams] = useSearchParams();

  const [orderNoInput, setOrderNoInput] = useState(searchParams.get('order') ?? '');
  const [emailInput, setEmailInput] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paramOrder = searchParams.get('order');
    if (paramOrder && !orderNoInput) {
      setOrderNoInput(paramOrder);
    }
  }, [searchParams, orderNoInput]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSearched(false);

    if (!orderNoInput.trim() || !emailInput.trim()) {
      setError('Enter both your order number and the email used at checkout.');
      return;
    }

    try {
      setLoading(true);
      const found = await dataStore.getOrderByNumberAndEmail(orderNoInput, emailInput);
      setOrder(found);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to look up order.');
    } finally {
      setLoading(false);
    }
  };

  const activeStepIndex = order ? getStepIndex(order.status) : -1;
  const deliveryWindow =
    order?.verifiedAt != null
      ? computeEstimatedDeliveryWindow(new Date(order.verifiedAt), settings)
      : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-zinc-900">Order Status</h1>
        <p className="mt-1.5 text-sm text-zinc-600">
          Enter your order number (e.g. <span className="font-mono">HT-261127-ABCD</span>) and
          checkout email address to view payment verification and shipping updates.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="rounded-2xl border border-zinc-200/80 bg-white p-6 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-5">
          <label htmlFor="lookup-order-no" className="block text-xs font-medium text-zinc-700">
            Order Number
          </label>
          <input
            id="lookup-order-no"
            type="text"
            required
            value={orderNoInput}
            onChange={(e) => setOrderNoInput(e.target.value)}
            placeholder="HT-261127-XXXX"
            className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 font-mono text-sm text-zinc-900"
          />
        </div>
        <div className="sm:col-span-5">
          <label htmlFor="lookup-email" className="block text-xs font-medium text-zinc-700">
            Checkout Email
          </label>
          <input
            id="lookup-email"
            type="email"
            required
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 min-h-[42px]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            {loading ? '...' : 'Look up'}
          </button>
        </div>
      </form>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {searched && !order && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 text-sm text-zinc-600">
          No matching order was found for that order number and email address. Please verify both
          fields and try again.
        </div>
      )}

      {order && (
        <div className="space-y-6">
          {/* Status Summary Card */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-5">
            <div className="flex flex-col gap-3 border-b border-zinc-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-xs text-zinc-500">
                  Order {order.orderNo} · Ref {order.paymentReferenceCode}
                </p>
                <h2 className="mt-1 text-xl font-bold text-zinc-900">
                  {ORDER_STATUS_LABELS[order.status]}
                </h2>
              </div>

              {(order.status === 'PENDING_PAYMENT_VERIFICATION' ||
                order.status === 'PAYMENT_NEEDS_INFO') && (
                <Link
                  to={`/payment/${order.orderNo}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  {order.proof ? 'View Payment & Proof' : 'Complete Payment & Upload Proof'}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>

            {order.statusReason && (
              <div className="rounded-xl border border-amber-300/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
                <strong>Status note:</strong> {order.statusReason}
              </div>
            )}

            {/* Timeline */}
            {activeStepIndex >= 0 ? (
              <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                {MAIN_TIMELINE_STEPS.map((step, idx) => {
                  const completed = idx <= activeStepIndex;
                  const current = idx === activeStepIndex;
                  return (
                    <li
                      key={step.key}
                      className={`rounded-xl border p-3.5 text-xs ${
                        current
                          ? 'border-teal-700 bg-teal-50/50 text-zinc-900'
                          : completed
                          ? 'border-zinc-300 bg-[#FAF8F5] text-zinc-900'
                          : 'border-zinc-200/80 bg-white text-zinc-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        {completed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                        )}
                        <span>0{idx + 1}</span>
                      </div>
                      <p className="mt-1.5 font-semibold leading-snug">{step.label}</p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-zinc-600">
                This order is currently in terminal or exception state:{' '}
                <strong>{ORDER_STATUS_LABELS[order.status]}</strong>.
              </p>
            )}

            {/* Tracking & Estimated Delivery */}
            <div className="grid grid-cols-1 gap-4 border-t border-zinc-200/80 pt-4 sm:grid-cols-2 text-sm">
              <div className="flex items-start gap-2.5">
                <Truck className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-zinc-500">Estimated Delivery</p>
                  {deliveryWindow ? (
                    <p className="mt-0.5 text-zinc-900">
                      {deliveryWindow.formattedRange} ({deliveryWindow.minBusinessDays}–
                      {deliveryWindow.maxBusinessDays} business days from verification)
                    </p>
                  ) : (
                    <p className="mt-0.5 text-zinc-700">
                      Estimated {settings.fulfillment.customerFacingWindowBusinessDays[0]}–
                      {settings.fulfillment.customerFacingWindowBusinessDays[1]} business days
                      begins after payment verification.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Package className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-zinc-500">Tracking Number</p>
                  <p className="mt-0.5 font-mono text-zinc-900">
                    {order.trackingNumber ?? 'Assigned after shipment'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Items & Totals */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
            <h3 className="text-base font-semibold text-zinc-900">Order Details</h3>
            <ul className="divide-y divide-zinc-200/80 text-sm">
              {order.items.map((item) => (
                <li key={item.variantSku} className="flex justify-between py-2.5">
                  <span className="text-zinc-700">
                    {settings.product.name} — {item.variantLabel} × {item.quantity}
                  </span>
                  <span className="font-mono font-medium text-zinc-900 tabular-nums">
                    {formatCurrency(
                      item.unitPriceUsd * item.quantity,
                      settings.store.currency,
                      settings.store.locale
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-zinc-200/80 pt-3 flex justify-between text-sm font-bold text-zinc-900">
              <span>Total Paid / Due</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(order.totalUsd, settings.store.currency, settings.store.locale)}
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              Shipping to: {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.zip} ({order.shippingAddress.countryCode})
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
