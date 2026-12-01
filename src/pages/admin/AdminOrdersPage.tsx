import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { formatCurrency } from '../../config/store.config';
import { useStore } from '../../data/StoreContext';
import { ORDER_STATUS_LABELS } from '../../lib/orderStateMachine';
import type { Order, OrderStatus } from '../../types/store';

function getSlaBadge(createdAtIso: string, status: OrderStatus): {
  label: string;
  tone: 'neutral' | 'amber' | 'red';
} | null {
  if (status !== 'PENDING_PAYMENT_VERIFICATION' && status !== 'PAYMENT_NEEDS_INFO') {
    return null;
  }
  const ageHours = (Date.now() - new Date(createdAtIso).getTime()) / (1000 * 60 * 60);
  if (ageHours >= 24) {
    return { label: `${Math.floor(ageHours)}h (24h+ SLA)`, tone: 'red' };
  }
  if (ageHours >= 12) {
    return { label: `${Math.floor(ageHours)}h (12h+ SLA)`, tone: 'amber' };
  }
  return { label: `${Math.max(0, Math.floor(ageHours))}h`, tone: 'neutral' };
}

export const AdminOrdersPage: React.FC = () => {
  const { dataStore, variants, settings } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>('PENDING_PAYMENT_VERIFICATION');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [variantFilter, setVariantFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    const list = await dataStore.listOrders();
    setOrders(list);
    setLoading(false);
  }, [dataStore]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (methodFilter !== 'all' && order.paymentMethod !== methodFilter) return false;
      if (
        variantFilter !== 'all' &&
        !order.items.some((item) => item.variantId === variantFilter)
      ) {
        return false;
      }
      if (dateFilter && !order.createdAt.startsWith(dateFilter)) {
        return false;
      }
      if (query) {
        const matchesOrderNo = order.orderNo.toLowerCase().includes(query);
        const matchesEmail = order.email.toLowerCase().includes(query);
        const matchesRef = order.paymentReferenceCode.toLowerCase().includes(query);
        if (!matchesOrderNo && !matchesEmail && !matchesRef) return false;
      }
      return true;
    });

    // Oldest first for verification queue discipline
    return [...list].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [orders, statusFilter, methodFilter, variantFilter, dateFilter, searchQuery]);

  const pendingCount = orders.filter(
    (o) => o.status === 'PENDING_PAYMENT_VERIFICATION'
  ).length;
  const verifiedCount = orders.filter(
    (o) => o.status === 'VERIFIED_READY_FOR_FULFILLMENT'
  ).length;

  return (
    <AdminShell
      title="Order Verification Queue"
      subtitle="Default view shows Pending Payment Verification oldest first. SLA turns amber at 12h and red at 24h."
    >
      <div className="space-y-5">
        {/* Queue Summary Strip */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs text-zinc-500">Total Orders</p>
            <p className="mt-1 font-mono text-xl font-bold text-zinc-900 tabular-nums">
              {orders.length}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs text-zinc-500">Pending Verification</p>
            <p className="mt-1 font-mono text-xl font-bold text-amber-800 tabular-nums">
              {pendingCount}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs text-zinc-500">Verified Ready</p>
            <p className="mt-1 font-mono text-xl font-bold text-teal-800 tabular-nums">
              {verifiedCount}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200/80 bg-white p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500">Fulfillment Queue</p>
              <Link
                to="/admin/fulfillment"
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
              >
                Open Fulfillment <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label htmlFor="order-search" className="block text-xs font-medium text-zinc-600">
              Search Order # / Email / Ref
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400"
                aria-hidden="true"
              />
              <input
                id="order-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="HT-261127-... or email"
                className="w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm text-zinc-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-status" className="block text-xs font-medium text-zinc-600">
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs sm:text-sm text-zinc-900"
            >
              <option value="all">All Statuses</option>
              {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                <option key={st} value={st}>
                  {ORDER_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-method" className="block text-xs font-medium text-zinc-600">
              Payment Method
            </label>
            <select
              id="filter-method"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs sm:text-sm text-zinc-900"
            >
              <option value="all">All Methods</option>
              <option value="usdt">USDT</option>
              <option value="bank">US Bank Transfer</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="filter-variant" className="block text-xs font-medium text-zinc-600">
                Variant
              </label>
              <select
                id="filter-variant"
                value={variantFilter}
                onChange={(e) => setVariantFilter(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-2 text-xs text-zinc-900"
              >
                <option value="all">All</option>
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-date" className="block text-xs font-medium text-zinc-600">
                Date
              </label>
              <input
                id="filter-date"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-2 text-xs text-zinc-900"
              />
            </div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white">
          {loading ? (
            <div className="p-8 text-sm text-zinc-500">Loading orders...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-zinc-900">No matching orders</p>
              <p className="text-xs text-zinc-500">
                Adjust your status or search filters, or place a test order through Checkout.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-[#FAF8F5] text-xs font-semibold text-zinc-600">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method / Proof</th>
                  <th className="px-4 py-3">Status &amp; SLA</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/80">
                {filteredOrders.map((order) => {
                  const sla = getSlaBadge(order.createdAt, order.status);
                  return (
                    <tr key={order.id} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-mono font-semibold text-zinc-900">{order.orderNo}</p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {new Date(order.createdAt).toLocaleString(settings.store.locale, {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-zinc-900">{order.shippingAddress.fullName}</p>
                        <p className="text-xs text-zinc-500">{order.email}</p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-zinc-900">
                          {order.paymentMethod === 'usdt'
                            ? `USDT (${order.usdtNetwork ?? 'TRC20'})`
                            : 'US Bank Transfer'}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-zinc-500">
                          {order.proof ? `TX: ${order.proof.txidOrRef}` : 'No proof uploaded yet'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top space-y-1">
                        <p className="font-medium text-zinc-900">
                          {ORDER_STATUS_LABELS[order.status]}
                        </p>
                        {sla && (
                          <span
                            className={`inline-block rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${
                              sla.tone === 'red'
                                ? 'bg-red-100 text-red-900'
                                : sla.tone === 'amber'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-zinc-100 text-zinc-700'
                            }`}
                          >
                            SLA {sla.label}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top text-right font-mono font-semibold text-zinc-900 tabular-nums">
                        {formatCurrency(order.totalUsd, settings.store.currency, settings.store.locale)}
                      </td>
                      <td className="px-4 py-3.5 align-top text-right">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 whitespace-nowrap"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminShell>
  );
};
