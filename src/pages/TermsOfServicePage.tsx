import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { formatCurrency, isAdminPlaceholder } from '../config/store.config';
import { useStore } from '../data/StoreContext';

export const TermsOfServicePage: React.FC = () => {
  const { settings } = useStore();

  const entityLabel = !isAdminPlaceholder(settings.store.legalEntityName)
    ? settings.store.legalEntityName
    : `${settings.store.name} ([ADMIN: set legal entity])`;
  const lawState = !isAdminPlaceholder(settings.governingLawState)
    ? settings.governingLawState
    : '[ADMIN: set governing US state — attorney review recommended]';
  const emailLabel = !isAdminPlaceholder(settings.store.supportEmail)
    ? settings.store.supportEmail
    : '[ADMIN: set support email]';

  const breadcrumbJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'Terms of Service', item: '/terms-of-service' },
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
        <span className="text-zinc-800 font-medium">Terms of Service</span>
      </nav>

      <header className="border-b border-zinc-200/80 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-2 text-xs text-zinc-500">
          Effective Date: November 27, 2026 · Operator: {entityLabel} · United States
        </p>
        <p className="mt-3 rounded-xl border border-amber-300/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
          Attorney Review Recommended: Confirm governing state law, dispute/arbitration clauses,
          and crypto/bank transfer settlement terms with US counsel before accepting live orders.
        </p>
      </header>

      <div className="space-y-8 text-sm text-zinc-700 leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">1. Acceptance &amp; Eligibility</h2>
          <p>
            By accessing {settings.store.name} or placing an order for the{' '}
            {settings.product.name}, you confirm that you are at least 18 years old (or the age of
            majority in your US state) and agree to these Terms of Service alongside our{' '}
            <Link to="/shipping-policy" className="font-semibold text-teal-800 hover:underline">
              Shipping Policy
            </Link>
            ,{' '}
            <Link
              to="/refund-return-policy"
              className="font-semibold text-teal-800 hover:underline"
            >
              Refund &amp; Return Policy
            </Link>
            , and{' '}
            <Link to="/privacy-policy" className="font-semibold text-teal-800 hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            2. Manual Payment Verification &amp; Order Confirmation
          </h2>
          <p>
            Submitting checkout creates an unconfirmed order in{' '}
            <strong className="font-semibold text-zinc-900">Pending Payment Verification</strong>.
            Your order is <strong className="font-semibold text-zinc-900">not confirmed</strong>{' '}
            and will not enter fulfillment until our team verifies your submitted USDT or US Bank
            Transfer payment proof (typically within {settings.payments.verificationSlaHours}{' '}
            hours).
          </p>
          <p>
            Unpaid or unverified orders are held for up to {settings.payments.paymentHoldHours}{' '}
            hours. Orders lacking valid verifiable payment within that window may be expired and
            cancelled. For USDT transfers, you are responsible for selecting the matching blockchain
            network (e.g., TRC20, ERC20, or BEP20) and covering sender network fees; funds sent to
            the wrong network or address may be unrecoverable.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            3. Pricing, Taxes &amp; Availability
          </h2>
          <p>
            The base product price is{' '}
            <span className="font-mono tabular-nums font-medium text-zinc-900">
              {formatCurrency(
                settings.product.price,
                settings.store.currency,
                settings.store.locale
              )}
            </span>{' '}
            USD unless a variant override is displayed at checkout. Applicable state sales taxes (if
            configured for your shipping state) are added exclusively on top of the item subtotal at
            checkout. Out-of-stock variants cannot be purchased. If supplier stock changes between
            checkout and verification, we will place the order on hold and offer you a full refund
            or variant change.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            4. Product Intended Use &amp; Safety Disclaimers
          </h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong className="font-semibold text-zinc-900">Culinary Use Only:</strong> The{' '}
              {settings.product.name} ({settings.product.specs.maxCapacityG} g max capacity,{' '}
              {settings.product.specs.precisionG} g precision) is intended solely for home kitchen
              cooking and baking.{' '}
              <strong className="font-semibold text-zinc-900">
                Not intended for medication, precious metals/jewelry, or commercial trade use.
              </strong>
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">Care &amp; Water Safety:</strong>{' '}
              Detach the removable spoon head to clean it and dry completely before reattaching. Do
              not submerge the handle or LCD display in water or place the handle in a dishwasher.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">
                CR2032 Button-Battery Warning:
              </strong>{' '}
              Powered by {settings.product.specs.battery}. Keep button batteries out of reach of
              children and pets at all times; ingestion can cause severe internal burns and injury.
              Dispose of depleted batteries safely under local regulations.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            5. Limitation of Liability
          </h2>
          <p>
            To the fullest extent permitted by applicable US law, {entityLabel} shall not be liable
            for indirect, incidental, or consequential damages arising from product misuse (including
            submerging the electronic handle, medical dosing, commercial weighing, or improper
            battery handling). Our maximum aggregate liability for any purchased unit shall not
            exceed the amount paid by you for that order.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            6. Governing Law &amp; Support Contact
          </h2>
          <p>
            These Terms are governed by the laws of the State of{' '}
            <span className="font-medium text-zinc-900">{lawState}</span>, without regard to
            conflict-of-law principles. Direct questions to{' '}
            <span className="font-medium text-zinc-900">{emailLabel}</span> or via{' '}
            <Link to="/contact" className="font-semibold text-teal-800 hover:underline">
              Contact Us
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
};
