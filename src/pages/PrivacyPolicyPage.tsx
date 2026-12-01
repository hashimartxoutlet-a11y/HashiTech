import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShieldCheck } from 'lucide-react';
import { useConsentPreferences } from '../components/ConsentBanner';
import { isAdminPlaceholder } from '../config/store.config';
import { useStore } from '../data/StoreContext';

export const PrivacyPolicyPage: React.FC = () => {
  const { settings } = useStore();
  const { consent, updateConsent, reopenBanner } = useConsentPreferences();
  const [savedFlag, setSavedFlag] = useState(false);

  const entityLabel = !isAdminPlaceholder(settings.store.legalEntityName)
    ? settings.store.legalEntityName
    : `${settings.store.name} ([ADMIN: set legal entity])`;
  const addressLabel = !isAdminPlaceholder(settings.store.businessAddress)
    ? settings.store.businessAddress
    : '[ADMIN: set business mailing address]';
  const emailLabel = !isAdminPlaceholder(settings.store.supportEmail)
    ? settings.store.supportEmail
    : '[ADMIN: set support email]';

  const breadcrumbJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'Privacy Policy', item: '/privacy-policy' },
      ],
    }),
    []
  );

  const handleToggleDoNotSell = (optOut: boolean) => {
    updateConsent({
      doNotSellOrShare: optOut,
      nonEssentialAllowed: optOut ? false : consent.nonEssentialAllowed,
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2000);
  };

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
        <span className="text-zinc-800 font-medium">Privacy Policy</span>
      </nav>

      <header className="border-b border-zinc-200/80 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-zinc-500">
          Effective Date: November 27, 2026 · Operator: {entityLabel} · United States
        </p>
        <p className="mt-3 rounded-xl border border-amber-300/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
          Compliance Notice: Review entity details, data retention windows, and state privacy
          disclosures with qualified legal counsel prior to live US commercial launch.
        </p>
      </header>

      <div className="space-y-8 text-sm text-zinc-700 leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">1. Information We Collect</h2>
          <p>
            When you browse {settings.store.name} or submit an order for the{' '}
            {settings.product.name}, we collect only the details needed to fulfill and verify your
            request:
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong className="font-semibold text-zinc-900">Order &amp; Contact Information:</strong>{' '}
              Full name, US shipping street address, city, state, ZIP code, email address, and phone
              number.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">
                Manual Payment Verification Details:
              </strong>{' '}
              Payment method (USDT network or US Bank Transfer), transaction hash (TXID) or transfer
              reference, sender name or last 4 digits, and uploaded screenshot/PDF payment receipts.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">
                Reviews, Support &amp; Stock Alerts:
              </strong>{' '}
              Product review submissions, optional photos, contact-form messages, and back-in-stock
              notification emails.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">Essential Browser Storage:</strong>{' '}
              Shopping bag contents and your cookie/privacy choice stored locally in your browser.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">2. How We Use Your Data</h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Calculating exclusive state tax estimates and shipping routing for your order.</li>
            <li>
              Manually verifying USDT or US bank payment receipts prior to releasing orders for
              fulfillment.
            </li>
            <li>
              Sharing your name, phone number, and US delivery address with our fulfillment partner
              (CJdropshipping and shipping carriers) solely to pack and deliver verified orders.
            </li>
            <li>
              Responding to returns, defect claims, customer support inquiries, and verified
              purchase review checks.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            3. Payment Proof &amp; Data Security
          </h2>
          <p>
            Uploaded payment proof images or PDFs are restricted to order-verification review and
            refund/dispute recordkeeping. Do not upload sensitive government IDs or unrelated
            financial statements when submitting payment proof—only the transaction confirmation
            showing amount, timestamp, and reference/TXID is needed.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            4. California (CCPA / CPRA) &amp; US State Privacy Rights
          </h2>
          <p>
            If you reside in California or another US state with consumer privacy statutes, you may
            have the right to:
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong className="font-semibold text-zinc-900">Know &amp; Access:</strong> Request
              the categories and specific pieces of personal information we hold about you.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">Delete:</strong> Request deletion of
              personal information, subject to legal tax, fraud-prevention, and transaction-record
              retention exceptions.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">Correct:</strong> Request correction
              of inaccurate shipping or contact data.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">
                Opt Out of Sale or Cross-Context Sharing:
              </strong>{' '}
              Direct us not to sell or share your personal information for targeted advertising, and
              receive non-discriminatory service when exercising privacy rights.
            </li>
          </ul>
          <p>
            We do not knowingly collect personal information from children under 13 (or under 16 for
            sale/sharing).
          </p>
        </section>

        <section
          id="your-privacy-choices"
          className="scroll-mt-24 rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-zinc-900">
            <ShieldCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold">
              5. Your Privacy Choices (Do Not Sell or Share)
            </h2>
          </div>
          <p className="text-xs text-zinc-700 leading-relaxed">
            Use the controls below to manage non-essential storage and opt out of any ad/analytics
            sharing. Currently, AdSense ad slots on {settings.store.name} are{' '}
            <strong className="font-semibold">
              {settings.adSlotEnabled ? 'enabled on guides/recipes' : 'disabled site-wide'}
            </strong>
            .
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleToggleDoNotSell(true)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                consent.doNotSellOrShare
                  ? 'bg-zinc-900 text-white'
                  : 'border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50'
              }`}
            >
              Opt Out — Do Not Sell or Share
            </button>
            <button
              type="button"
              onClick={() =>
                updateConsent({ nonEssentialAllowed: true, doNotSellOrShare: false })
              }
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                consent.responded && !consent.doNotSellOrShare && consent.nonEssentialAllowed
                  ? 'bg-teal-700 text-white'
                  : 'border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50'
              }`}
            >
              Allow Optional Analytics/Ads
            </button>
            <button
              type="button"
              onClick={reopenBanner}
              className="text-xs font-semibold text-teal-800 hover:underline"
            >
              Reopen Consent Banner
            </button>
          </div>

          <p className="text-xs text-zinc-600">
            Current preference:{' '}
            <strong className="font-medium text-zinc-900">
              {!consent.responded
                ? 'Not yet selected (non-essential blocked by default)'
                : consent.doNotSellOrShare
                ? 'Opted out (Essential storage only)'
                : 'Optional storage permitted'}
            </strong>
            {savedFlag && (
              <span className="ml-2 inline-flex items-center gap-1 text-teal-800 font-semibold">
                <Check className="h-3.5 w-3.5" aria-hidden="true" /> Saved
              </span>
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            6. Exercising Privacy Rights &amp; Contact
          </h2>
          <p>
            To submit an access, deletion, or correction request, contact {entityLabel} at{' '}
            <span className="font-medium text-zinc-900">{emailLabel}</span>, mail{' '}
            <span className="font-medium text-zinc-900">{addressLabel}</span>, or use our{' '}
            <Link to="/contact" className="font-semibold text-teal-800 hover:underline">
              Contact Us
            </Link>{' '}
            form.
          </p>
        </section>
      </div>
    </article>
  );
};
