import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { isAdminPlaceholder } from '../config/store.config';
import { useStore } from '../data/StoreContext';

export const RefundReturnPolicyPage: React.FC = () => {
  const { settings } = useStore();
  const emailLabel = !isAdminPlaceholder(settings.store.supportEmail)
    ? settings.store.supportEmail
    : '[ADMIN: set support email]';

  const breadcrumbJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Refund & Return Policy',
          item: '/refund-return-policy',
        },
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
        <span className="text-zinc-800 font-medium">Refund &amp; Return Policy</span>
      </nav>

      <header className="border-b border-zinc-200/80 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Refund &amp; Return Policy
        </h1>
        <p className="mt-2 text-xs text-zinc-500">
          {settings.policies.returnWindowDays}-Day Return Window ·{' '}
          {settings.policies.defectClaimDays}-Day Defect Claims · Manual USDT &amp; US Bank
          Refunds
        </p>
        <p className="mt-3 rounded-xl border border-amber-300/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
          Attorney Review Recommended: Confirm return-address logistics, crypto refund FX/network
          fee rules, and US state consumer refund timelines with counsel before launch.
        </p>
      </header>

      <div className="space-y-8 text-sm text-zinc-700 leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            1. {settings.policies.returnWindowDays}-Day Standard Return Window
          </h2>
          <p>
            You may request a return within{' '}
            <strong className="font-semibold text-zinc-900">
              {settings.policies.returnWindowDays} calendar days
            </strong>{' '}
            from the carrier delivery date. Returned units must be unused, clean, undamaged, and in
            their original packaging with the removable spoon head and included documentation.
          </p>
          <p>
            {settings.policies.returnShippingPaidBy === 'customer_unless_defective'
              ? 'Customer pays return shipping unless the unit arrived damaged or defective.'
              : 'Return shipping terms apply as specified at RMA approval.'}{' '}
            Please contact us before mailing any unit back so we can issue an authorized return
            reference and confirm the return receiving address.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            2. {settings.policies.defectClaimDays}-Day Damaged or Defective Item Claims
          </h2>
          <p>
            If your {settings.product.name} arrives damaged in transit, missing its spoon head, or
            unable to power on or tare properly, report the issue within{' '}
            <strong className="font-semibold text-zinc-900">
              {settings.policies.defectClaimDays} calendar days
            </strong>{' '}
            of delivery via{' '}
            <Link to="/contact" className="font-semibold text-teal-800 hover:underline">
              Contact Us
            </Link>{' '}
            (or {emailLabel}). Include:
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Your Order Number and checkout email address.</li>
            <li>
              Clear photo or short video showing the packaging label and the functional defect
              (e.g., error readout or shipping damage).
            </li>
          </ul>
          <p>
            Note: Water damage caused by submerging the electronic handle or LCD display in water or
            running the handle through a dishwasher is considered misuse and is not covered as a
            manufacturing defect.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            3. How USDT &amp; US Bank Transfer Refunds Work
          </h2>
          <p>
            Because orders are paid via manual USDT or US Bank Transfer rather than credit cards,
            approved refunds are issued manually after return receipt or approved defect/stock-hold
            cancellation:
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong className="font-semibold text-zinc-900">USDT Orders:</strong> Refunded in
              USDT to a matching network wallet address (TRC20, ERC20, or BEP20) confirmed in
              writing by you for your order email. Network transaction hash is logged and shared upon
              dispatch.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">US Bank Transfer Orders:</strong>{' '}
              Refunded via ACH/bank transfer to the originating US bank account details confirmed by
              the buyer. Standard US bank clearing typically takes 2–5 business days after
              initiation.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            4. Pre-Fulfillment Cancellations &amp; Payment Verification Rejections
          </h2>
          <p>
            If an order is cancelled prior to shipment (for example, due to out-of-stock hold
            resolution or verified duplicate/overpayment correction), any confirmed received funds
            are refunded through the same original payment channel.
          </p>
        </section>
      </div>
    </article>
  );
};
