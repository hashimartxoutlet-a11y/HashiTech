import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { computeEstimatedDeliveryWindow } from '../lib/variantStock';
import { useStore } from '../data/StoreContext';

export const ShippingPolicyPage: React.FC = () => {
  const { settings } = useStore();
  const [procMin, procMax] = settings.fulfillment.processingDays;
  const [delMin, delMax] = settings.fulfillment.customerFacingWindowBusinessDays;
  const sampleEstimate = useMemo(
    () => computeEstimatedDeliveryWindow(new Date(), settings),
    [settings]
  );

  const breadcrumbJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'Shipping Policy', item: '/shipping-policy' },
      ],
    }),
    []
  );

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-zinc-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-800 font-medium">Shipping Policy</span>
      </nav>

      <header className="border-b border-zinc-200/80 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Shipping Policy
        </h1>
        <p className="mt-2 text-xs text-zinc-500">
          United States Fulfillment · Transparent Warehouse Routing &amp; Verification-Anchored
          Timelines
        </p>
        <p className="mt-3 rounded-xl border border-amber-300/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
          Compliance Note: Confirm US import duties, Section 321 / customs classification, and carrier
          lithium-coin-battery (CR2032) disclosures with supplier/counsel before scaling volume.
        </p>
      </header>

      <div className="space-y-8 text-sm text-zinc-700 leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">1. Shipping Rates &amp; Coverage</h2>
          <p>
            {settings.store.freeShippingToCustomer
              ? 'Standard US shipping is free on all orders—no minimum purchase required.'
              : 'Standard US shipping rates are displayed transparently at checkout prior to payment.'}{' '}
            We currently ship to residential and commercial street addresses across the 50 US states
            and Washington, D.C.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            2. Processing Starts After Payment Verification
          </h2>
          <p>
            Because {settings.store.name} verifies manual payments (USDT and US Bank Transfer) prior
            to dispatch, <strong className="font-semibold text-zinc-900">all fulfillment timelines
            begin on the date your payment proof is verified</strong>—not the date checkout was
            submitted.
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong className="font-semibold text-zinc-900">Payment Verification Review:</strong>{' '}
              Typically within {settings.payments.verificationSlaHours} hours of submitting valid
              proof (unverified orders are held up to {settings.payments.paymentHoldHours} hours).
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">Warehouse Processing:</strong>{' '}
              <span className="tabular-nums">
                {procMin}–{procMax}
              </span>{' '}
              business days after payment verification.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">
                Estimated US Delivery Window:
              </strong>{' '}
              <span className="tabular-nums">
                {delMin}–{delMax}
              </span>{' '}
              business days counted from payment verification (for example, an order verified today
              would estimate arrival around{' '}
              <span className="font-medium text-zinc-900">{sampleEstimate.formattedRange}</span>).
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">3. Warehouse Routing</h2>
          <p>
            For each color variant, our system checks US warehouse stock first (
            <code className="font-mono text-xs">US</code>) and otherwise dispatches from our partner
            fulfillment warehouse (<code className="font-mono text-xs">CN</code>) via tracked US
            delivery lines. The assigned warehouse for your selected color is displayed on the
            product page prior to checkout.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            4. Tracking &amp; Delivery Issues
          </h2>
          <p>
            Once shipped, your tracking number is added to your order and accessible anytime on the{' '}
            <Link to="/order-status" className="font-semibold text-teal-800 hover:underline">
              Order Status
            </Link>{' '}
            page using your Order Number and checkout email. Please verify your US shipping address
            carefully at checkout—undeliverable packages returned due to an incorrect address may
            require reshipment fees.
          </p>
        </section>
      </div>
    </article>
  );
};
