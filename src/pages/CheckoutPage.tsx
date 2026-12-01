import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Minus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { formatCurrency } from '../config/store.config';
import { useStore } from '../data/StoreContext';
import { notificationService } from '../lib/notifications';
import { computeExclusiveStateTax, isValidUsStateCode, isValidUsZip, US_STATES } from '../lib/usStates';
import { getVariantPrice, isVariantAvailable, resolveVariantRouting } from '../lib/variantStock';
import type { OrderItem, PaymentMethod, UsdtNetwork } from '../types/store';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    variants,
    settings,
    dataStore,
    updateCartQuantity,
    removeFromCart,
    clearCart,
  } = useStore();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [zip, setZip] = useState('');

  const defaultMethod: PaymentMethod = settings.payments.usdt.enabled ? 'usdt' : 'bank';
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(defaultMethod);
  const [usdtNetwork, setUsdtNetwork] = useState<UsdtNetwork>(
    settings.payments.usdt.networks[0] ?? 'TRC20'
  );

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const lineItems = useMemo(() => {
    return cart
      .map((item) => {
        const variant = variants.find((v) => v.id === item.variantId);
        if (!variant) return null;
        const available = isVariantAvailable(variant, settings);
        const unitPrice = getVariantPrice(variant, settings);
        const routing = resolveVariantRouting(variant, settings);
        return {
          ...item,
          variant,
          available,
          unitPrice,
          lineTotal: unitPrice * item.quantity,
          routing,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart, variants, settings]);

  const subtotalUsd = lineItems.reduce((sum, l) => sum + l.lineTotal, 0);
  const shippingUsd = settings.store.freeShippingToCustomer
    ? 0
    : lineItems[0]?.routing.shippingCost ?? settings.fulfillment.perWarehouse.CN.shipping;

  const taxInfo = useMemo(
    () => computeExclusiveStateTax(subtotalUsd, stateCode, settings.taxRates),
    [subtotalUsd, stateCode, settings.taxRates]
  );

  const totalUsd = Math.round((subtotalUsd + shippingUsd + taxInfo.taxUsd) * 100) / 100;
  const hasOutOfStock = lineItems.some((l) => !l.available);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (lineItems.length === 0) {
      setFormError('Your bag is empty.');
      return;
    }
    if (hasOutOfStock) {
      setFormError('Please remove out-of-stock items before placing an order.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 7) {
      setFormError('Please enter a valid phone number for delivery updates.');
      return;
    }
    if (!fullName.trim() || !address1.trim() || !city.trim()) {
      setFormError('Please complete your full name, street address, and city.');
      return;
    }
    if (!isValidUsStateCode(stateCode)) {
      setFormError('Please select a valid US state.');
      return;
    }
    if (!isValidUsZip(zip)) {
      setFormError('Please enter a valid 5-digit US ZIP code (e.g. 78701 or 78701-1234).');
      return;
    }

    try {
      setSubmitting(true);
      const orderItems: OrderItem[] = lineItems.map((line) => ({
        variantId: line.variant.id,
        variantLabel: line.variant.label,
        variantSku: line.variant.variantSku,
        cjVid: line.variant.cjVid,
        quantity: line.quantity,
        unitPriceUsd: line.unitPrice,
        warehouseAssigned: line.routing.warehouse ?? 'CN',
      }));

      const created = await dataStore.createOrder({
        email: email.trim(),
        phone: phone.trim(),
        shippingAddress: {
          fullName: fullName.trim(),
          address1: address1.trim(),
          address2: address2.trim(),
          city: city.trim(),
          state: stateCode.trim().toUpperCase(),
          zip: zip.trim(),
          countryCode: 'US',
        },
        items: orderItems,
        subtotalUsd,
        shippingUsd,
        taxUsd: taxInfo.taxUsd,
        totalUsd,
        paymentMethod,
        usdtNetwork: paymentMethod === 'usdt' ? usdtNetwork : undefined,
      });

      notificationService.send('order_received', created);
      clearCart();
      navigate(`/payment/${created.orderNo}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (lineItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-zinc-900">Your bag is empty</h1>
          <p className="text-sm text-zinc-600">
            Select a color variant on the product page before checking out.
          </p>
          <div>
            <Link
              to="/product/kitchen-scale-measuring-spoon-scale"
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Shop Spoon Scale
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <Link
          to="/product/kitchen-scale-measuring-spoon-scale"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to product page
        </Link>
        <h1 className="mt-3 font-display text-3xl font-bold text-zinc-900">Checkout</h1>
        <p className="mt-1.5 text-sm text-zinc-600">
          US shipping only. Your order is not confirmed and will not ship until we verify your
          payment (typically within {settings.payments.verificationSlaHours} hours).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left column: Contact, US Address, Payment Method */}
        <div className="lg:col-span-7 space-y-6">
          {/* Contact */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900">1. Contact Information</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-email" className="block text-xs font-medium text-zinc-700">
                  Email address *
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>
              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-medium text-zinc-700">
                  Phone number *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(555) 012-3456"
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>
            </div>
          </section>

          {/* US Shipping Address */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">2. US Shipping Address</h2>
              <span className="text-xs text-zinc-500">United States (US) only</span>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-medium text-zinc-700">
                  Full name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jordan Smith"
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>

              <div>
                <label htmlFor="checkout-addr1" className="block text-xs font-medium text-zinc-700">
                  Street address *
                </label>
                <input
                  id="checkout-addr1"
                  type="text"
                  required
                  value={address1}
                  onChange={(e) => setAddress1(e.target.value)}
                  placeholder="123 Main Street"
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>

              <div>
                <label htmlFor="checkout-addr2" className="block text-xs font-medium text-zinc-700">
                  Apartment, suite, etc. (optional)
                </label>
                <input
                  id="checkout-addr2"
                  type="text"
                  value={address2}
                  onChange={(e) => setAddress2(e.target.value)}
                  placeholder="Apt 4B"
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="checkout-city" className="block text-xs font-medium text-zinc-700">
                    City *
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Austin"
                    className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-state" className="block text-xs font-medium text-zinc-700">
                    State *
                  </label>
                  <select
                    id="checkout-state"
                    required
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900"
                  >
                    <option value="">Select state</option>
                    {US_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="checkout-zip" className="block text-xs font-medium text-zinc-700">
                    ZIP code *
                  </label>
                  <input
                    id="checkout-zip"
                    type="text"
                    required
                    inputMode="numeric"
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    placeholder="78701"
                    className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 font-mono text-sm text-zinc-900"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Manual Payment Method */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900">
              3. Payment Method (Manual Verification)
            </h2>
            <p className="text-xs text-zinc-600 leading-relaxed">
              We accept manual USDT and US Bank Transfer payments. After placing your order, you
              will receive exact transfer instructions and upload your confirmation proof.
            </p>

            <div className="space-y-3" role="radiogroup" aria-label="Payment method">
              {settings.payments.usdt.enabled && (
                <div
                  className={`rounded-xl border p-4 transition-colors ${
                    paymentMethod === 'usdt'
                      ? 'border-teal-700 bg-teal-50/30'
                      : 'border-zinc-200 bg-white'
                  }`}
                >
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="usdt"
                      checked={paymentMethod === 'usdt'}
                      onChange={() => setPaymentMethod('usdt')}
                      className="mt-1 h-4 w-4 text-teal-700"
                    />
                    <div className="flex-1">
                      <span className="block text-sm font-semibold text-zinc-900">
                        USDT (Tether Stablecoin)
                      </span>
                      <span className="mt-0.5 block text-xs text-zinc-600">
                        Send exact USD amount in USDT. Network fees are paid by the sender.
                      </span>
                    </div>
                  </label>

                  {paymentMethod === 'usdt' && (
                    <div className="mt-3 pl-7">
                      <label
                        htmlFor="usdt-network"
                        className="block text-xs font-medium text-zinc-700"
                      >
                        Preferred network
                      </label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {settings.payments.usdt.networks.map((net) => (
                          <button
                            key={net}
                            type="button"
                            onClick={() => setUsdtNetwork(net)}
                            className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                              usdtNetwork === net
                                ? 'border-teal-700 bg-teal-700 text-white'
                                : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'
                            }`}
                          >
                            {net}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {settings.payments.bank.enabled && (
                <div
                  className={`rounded-xl border p-4 transition-colors ${
                    paymentMethod === 'bank'
                      ? 'border-teal-700 bg-teal-50/30'
                      : 'border-zinc-200 bg-white'
                  }`}
                >
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="bank"
                      checked={paymentMethod === 'bank'}
                      onChange={() => setPaymentMethod('bank')}
                      className="mt-1 h-4 w-4 text-teal-700"
                    />
                    <div className="flex-1">
                      <span className="block text-sm font-semibold text-zinc-900">
                        {settings.payments.bank.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-zinc-600">
                        ACH or domestic wire using your unique payment reference code.
                      </span>
                    </div>
                  </label>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right column: Order Summary */}
        <aside className="lg:col-span-5 rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-zinc-900">Order Summary</h2>

          <ul className="divide-y divide-zinc-200/80">
            {lineItems.map((line) => (
              <li key={line.variantId} className="py-3.5 first:pt-0 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-0.5 h-7 w-7 shrink-0 rounded-md border border-zinc-300"
                      style={{ backgroundColor: line.variant.hex }}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">
                        {settings.product.name}
                      </p>
                      <p className="text-xs text-zinc-600">
                        {line.variant.label} · {line.variant.variantSku}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {line.available
                          ? `${line.routing.stockLabel} · Ships from ${line.routing.warehouse}`
                          : 'Out of stock — remove item'}
                      </p>
                    </div>
                  </div>
                  <p className="font-mono text-sm font-medium text-zinc-900 tabular-nums">
                    {formatCurrency(line.lineTotal, settings.store.currency, settings.store.locale)}
                  </p>
                </div>

                <div className="flex items-center justify-between pl-10">
                  <div className="inline-flex items-center rounded-md border border-zinc-300 bg-white">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(line.variantId, line.quantity - 1)}
                      className="inline-flex h-8 w-8 items-center justify-center text-zinc-700 hover:bg-zinc-100"
                      aria-label={`Decrease ${line.variant.label} quantity`}
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-7 text-center font-mono text-xs tabular-nums">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(line.variantId, line.quantity + 1)}
                      className="inline-flex h-8 w-8 items-center justify-center text-zinc-700 hover:bg-zinc-100"
                      aria-label={`Increase ${line.variant.label} quantity`}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(line.variantId)}
                    className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t border-zinc-200/80 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span className="font-mono text-zinc-900 tabular-nums">
                {formatCurrency(subtotalUsd, settings.store.currency, settings.store.locale)}
              </span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>US Shipping</span>
              <span className="font-mono text-zinc-900 tabular-nums">
                {shippingUsd === 0
                  ? 'Free'
                  : formatCurrency(shippingUsd, settings.store.currency, settings.store.locale)}
              </span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>
                Estimated Tax{stateCode ? ` (${stateCode})` : ''}
              </span>
              <span className="font-mono text-zinc-900 tabular-nums">
                {formatCurrency(taxInfo.taxUsd, settings.store.currency, settings.store.locale)}
              </span>
            </div>
            {!taxInfo.isConfigured && (
              <p className="text-xs text-zinc-500">
                Tax table defaults to $0.00 until state sales-tax rates are configured in Admin
                Settings.
              </p>
            )}
            <div className="flex justify-between border-t border-zinc-200/80 pt-3 text-base font-bold text-zinc-900">
              <span>Total</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(totalUsd, settings.store.currency, settings.store.locale)}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-3.5 text-xs text-zinc-700 leading-relaxed flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" aria-hidden="true" />
            <span>
              Your order is not confirmed and will not ship until we verify your payment (typically
              within {settings.payments.verificationSlaHours} hours). Delivery window (
              {settings.fulfillment.customerFacingWindowBusinessDays[0]}–
              {settings.fulfillment.customerFacingWindowBusinessDays[1]} business days) starts after
              verification.
            </span>
          </div>

          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || hasOutOfStock}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-zinc-300 disabled:text-zinc-500 disabled:cursor-not-allowed transition-colors"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            {submitting
              ? 'Creating order...'
              : `Place order — ${formatCurrency(totalUsd, settings.store.currency, settings.store.locale)}`}
          </button>
        </aside>
      </form>
    </div>
  );
};
