import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Scale, ShieldCheck, Truck } from 'lucide-react';
import { formatCurrency, isAdminPlaceholder } from '../config/store.config';
import { useStore } from '../data/StoreContext';

export const AboutPage: React.FC = () => {
  const { settings } = useStore();

  const entityConfigured = !isAdminPlaceholder(settings.store.legalEntityName);
  const addressConfigured = !isAdminPlaceholder(settings.store.businessAddress);
  const emailConfigured = !isAdminPlaceholder(settings.store.supportEmail);

  const breadcrumbJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: `About ${settings.store.name}`, item: '/about' },
      ],
    }),
    [settings.store.name]
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-zinc-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-800 font-medium">About {settings.store.name}</span>
      </nav>

      <header className="border-b border-zinc-200/80 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          About {settings.store.name}
        </h1>
        <p className="mt-3 text-base text-zinc-600 leading-relaxed">
          Focused US-market kitchen storefront built around one everyday precision tool—paired
          with honest specifications, transparent fulfillment routing, and original measuring guides.
        </p>
      </header>

      <section className="space-y-4 text-base text-zinc-700 leading-relaxed">
        <h2 className="font-display text-2xl font-bold text-zinc-900">
          Why a Single-Product Store
        </h2>
        <p>
          Most home cooks run into the same friction every week: a standard flat countertop scale
          requires pulling out a dish or ramekin just to weigh 3 grams of instant yeast or 15 grams
          of coffee beans, while traditional measuring spoons hide large weight swings caused by
          compacted flour or coarse salt crystals.
        </p>
        <p>
          {settings.store.name} centers on one tool—the{' '}
          <strong className="font-semibold text-zinc-900">{settings.product.name}</strong> (
          {settings.product.specs.maxCapacityG} g capacity, {settings.product.specs.precisionG} g
          display resolution, {settings.product.specs.modes}, removable spoon head, powered by{' '}
          {settings.product.specs.battery})—offered at{' '}
          <span className="font-mono tabular-nums font-medium text-zinc-900">
            {formatCurrency(
              settings.product.price,
              settings.store.currency,
              settings.store.locale
            )}
          </span>{' '}
          with clear care rules and practical educational guides.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-2">
          <Scale className="h-5 w-5 text-teal-700" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-900">No Invented Claims</h3>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Unconfirmed supplier specs, customer reviews, and ratings never appear publicly unless
            verified and configured in store settings.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-2">
          <ShieldCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-900">Manual Payment Gate</h3>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Every USDT or US Bank Transfer order undergoes human payment verification (typically
            within {settings.payments.verificationSlaHours} hours) prior to dispatch.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-2">
          <Truck className="h-5 w-5 text-teal-700" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-900">Clear Fulfillment Windows</h3>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Warehouse availability is checked upfront, with processing in{' '}
            {settings.fulfillment.processingDays[0]}–{settings.fulfillment.processingDays[1]}{' '}
            business days and {settings.fulfillment.customerFacingWindowBusinessDays[0]}–
            {settings.fulfillment.customerFacingWindowBusinessDays[1]} business day delivery
            counted from payment verification.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-6 space-y-3">
        <h2 className="text-base font-bold text-zinc-900">Editorial &amp; Safety Standards</h2>
        <ul className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              All measuring guides and gram-based recipes are authored by the HashiTech Editorial
              Team with explicit density notes (1 g ≈ 1 ml for water; oils and syrups differ).
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              All product guides emphasize everyday culinary use only—not medication, precious
              metals/jewelry, or commercial trade—and highlight CR2032 button-battery child safety.
            </span>
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-3">
        <h2 className="text-base font-bold text-zinc-900">Operator &amp; Contact Information</h2>
        <dl className="divide-y divide-zinc-200/70 text-sm">
          <div className="flex flex-col sm:flex-row sm:justify-between gap-1 py-2.5">
            <dt className="text-zinc-500">Storefront Brand</dt>
            <dd className="font-medium text-zinc-900">{settings.store.name}</dd>
          </div>
          <div className="flex flex-col sm:flex-row sm:justify-between gap-1 py-2.5">
            <dt className="text-zinc-500">Legal Entity</dt>
            <dd className="font-medium text-zinc-900">
              {entityConfigured
                ? settings.store.legalEntityName
                : 'Pending operator configuration in Admin Settings'}
            </dd>
          </div>
          <div className="flex flex-col sm:flex-row sm:justify-between gap-1 py-2.5">
            <dt className="text-zinc-500">Business Address</dt>
            <dd className="font-medium text-zinc-900">
              {addressConfigured
                ? settings.store.businessAddress
                : 'Pending operator configuration in Admin Settings'}
            </dd>
          </div>
          <div className="flex flex-col sm:flex-row sm:justify-between gap-1 py-2.5">
            <dt className="text-zinc-500">Support Email</dt>
            <dd className="font-medium text-zinc-900">
              {emailConfigured ? (
                <a
                  href={`mailto:${settings.store.supportEmail}`}
                  className="text-teal-800 hover:underline"
                >
                  {settings.store.supportEmail}
                </a>
              ) : (
                'Available via Contact Support form'
              )}
            </dd>
          </div>
        </dl>

        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            to="/contact"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            Contact Support
          </Link>
          <Link
            to="/product/kitchen-scale-measuring-spoon-scale"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <span>View Spoon Scale</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
};
