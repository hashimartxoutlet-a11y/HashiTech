import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Mail, MapPin } from 'lucide-react';
import { isAdminPlaceholder } from '../config/store.config';
import { useStore } from '../data/StoreContext';

interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  topic: string;
  orderNo: string;
  message: string;
  createdAt: string;
}

const INQUIRY_STORAGE_KEY = 'hashitech_contact_inquiries_v1';

export const ContactPage: React.FC = () => {
  const { settings } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Order / Payment Verification');
  const [orderNo, setOrderNo] = useState('');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const emailConfigured = !isAdminPlaceholder(settings.store.supportEmail);
  const addressConfigured = !isAdminPlaceholder(settings.store.businessAddress);
  const entityConfigured = !isAdminPlaceholder(settings.store.legalEntityName);

  const breadcrumbJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'Contact Us', item: '/contact' },
      ],
    }),
    []
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !email.trim().includes('@') || message.trim().length < 10) {
      setErrorMsg('Please enter your name, a valid email address, and a brief message (at least 10 characters).');
      return;
    }

    const inquiry: ContactInquiry = {
      id: `INQ-${Date.now().toString(36).toUpperCase()}`,
      name: name.trim(),
      email: email.trim(),
      topic,
      orderNo: orderNo.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      const existingRaw = window.localStorage.getItem(INQUIRY_STORAGE_KEY);
      const existing: ContactInquiry[] = existingRaw ? JSON.parse(existingRaw) : [];
      window.localStorage.setItem(
        INQUIRY_STORAGE_KEY,
        JSON.stringify([inquiry, ...existing].slice(0, 50))
      );
    } catch {
      // Ignore storage fallback issues
    }

    setSubmittedRef(inquiry.id);
    setName('');
    setEmail('');
    setOrderNo('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-zinc-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-800 font-medium">Contact Us</span>
      </nav>

      <header className="border-b border-zinc-200/80 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Contact {settings.store.name} Support
        </h1>
        <p className="mt-3 text-base text-zinc-600 leading-relaxed max-w-2xl">
          Questions about manual payment verification, tracking updates, returns or defect claims,
          privacy rights, or submitting a kitchen video clip? Reach us below.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Direct Channels */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900">Support Channels</h2>

            <div className="flex items-start gap-3 text-sm">
              <Mail className="h-4 w-4 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-medium text-zinc-900">Support Email</p>
                <p className="text-zinc-600">
                  {emailConfigured ? (
                    <a
                      href={`mailto:${settings.store.supportEmail}`}
                      className="text-teal-800 hover:underline"
                    >
                      {settings.store.supportEmail}
                    </a>
                  ) : (
                    'Pending admin configuration in Admin Settings'
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-sm">
              <Clock className="h-4 w-4 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-medium text-zinc-900">Payment Verification Window</p>
                <p className="text-zinc-600">
                  Manual payment proofs are reviewed typically within{' '}
                  {settings.payments.verificationSlaHours} hours. Unpaid/unverified holds expire
                  after {settings.payments.paymentHoldHours} hours.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-sm">
              <MapPin className="h-4 w-4 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-medium text-zinc-900">Business &amp; Legal Notice</p>
                <p className="text-zinc-600">
                  {entityConfigured
                    ? settings.store.legalEntityName
                    : 'Legal entity pending admin configuration'}
                  <br />
                  {addressConfigured
                    ? settings.store.businessAddress
                    : 'Mailing address pending admin configuration'}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-5 space-y-2 text-xs text-zinc-700 leading-relaxed">
            <p className="font-semibold text-zinc-900">Checking an existing order?</p>
            <p>
              You can check real-time verification status, resubmit payment proof if marked Needs
              Info, or view tracking numbers on the Order Status page.
            </p>
            <Link
              to="/order-status"
              className="inline-block font-semibold text-teal-800 hover:underline pt-1"
            >
              Go to Order Status lookup &rarr;
            </Link>
          </div>
        </div>

        {/* Right: Contact Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-zinc-900">Send a Support Request</h2>

            {submittedRef && (
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-950 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Inquiry recorded (Reference: <span className="font-mono">{submittedRef}</span>)
                  </p>
                  <p className="mt-1 text-teal-900">
                    Prototype note: this inquiry is stored locally in your browser session. In
                    production, wire this form to your SMTP/helpdesk webhook
                    {emailConfigured ? ` (${settings.store.supportEmail})` : ''}.
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                {errorMsg}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700">Your Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                >
                  <option>Order / Payment Verification</option>
                  <option>Return or Defect Claim</option>
                  <option>Submit Kitchen UGC Clip</option>
                  <option>Privacy / CCPA Request</option>
                  <option>General Product Question</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Order Number (optional)
                </label>
                <input
                  type="text"
                  value={orderNo}
                  onChange={(e) => setOrderNo(e.target.value)}
                  placeholder="HT-20261127-..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">Message *</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Include order details, payment reference, or clip URL if submitting a video..."
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              />
            </div>

            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors"
            >
              Submit Inquiry
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
