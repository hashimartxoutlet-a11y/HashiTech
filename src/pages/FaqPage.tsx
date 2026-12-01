import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Search } from 'lucide-react';
import { formatCurrency } from '../config/store.config';
import { useStore } from '../data/StoreContext';

interface FaqItem {
  category:
    | 'Measurement & Precision'
    | 'Cleaning & CR2032 Safety'
    | 'Payment & Verification'
    | 'Shipping & Returns';
  q: string;
  a: string;
}

export const FaqPage: React.FC = () => {
  const { settings } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);

  const faqs: FaqItem[] = useMemo(() => {
    const { specs } = settings.product;
    const [procMin, procMax] = settings.fulfillment.processingDays;
    const [delMin, delMax] = settings.fulfillment.customerFacingWindowBusinessDays;

    return [
      {
        category: 'Measurement & Precision',
        q: 'What is the maximum weight capacity and display precision?',
        a: `The ${settings.product.name} measures up to ${specs.maxCapacityG} g with ${specs.precisionG} g display precision, making it well suited for small-to-medium kitchen portions such as yeast, salt, coffee beans, spices, oils, and baking ingredients.`,
      },
      {
        category: 'Measurement & Precision',
        q: 'Can the spoon scale measure both dry and wet ingredients?',
        a: `Yes. It supports ${specs.modes}. You can scoop dry ingredients like flour, granulated sugar, loose tea, or cocoa powder directly from containers, as well as liquids like water, milk, olive oil, or honey. Keep liquids inside the spoon bowl rather than tipping toward the handle collar.`,
      },
      {
        category: 'Measurement & Precision',
        q: 'Do 10 grams of oil or honey equal 10 milliliters?',
        a: 'No. Note that 1 g ≈ 1 ml applies specifically to water. Other liquids differ by density: cooking oils are lighter (~0.91 g per ml), while honey and maple syrup are noticeably heavier (~1.33 to 1.42 g per ml).',
      },
      {
        category: 'Measurement & Precision',
        q: 'How should I hold the spoon scale for the cleanest reading?',
        a: 'Turn on the scale while holding the handle steady and horizontal (parallel to your countertop), tare to zero, scoop your ingredient without overflowing, and hold level again for 1–2 seconds until the digits settle. Tilting the handle upward or downward alters the force on the sensor and can skew readings.',
      },
      {
        category: 'Measurement & Precision',
        q: 'Is this spoon scale suitable for medication, jewelry, or commercial sales?',
        a: 'No. This product is designed strictly for everyday home kitchen cooking, baking, and beverage preparation. It is not intended for medication, precious metals or jewelry, or commercial legal-for-trade use.',
      },
      {
        category: 'Measurement & Precision',
        q: 'How can I check if my scale is reading accurately at home?',
        a: 'As a quick home sanity check, wipe a clean, dry modern US Jefferson nickel (specified by the US Mint at 5.000 g), zero the scale while held steady, and place the coin in the center of the spoon bowl. Expect ~5.0 g (+/- 0.1–0.2 g depending on coin wear and hand stillness).',
      },
      {
        category: 'Measurement & Precision',
        q: 'Which unit modes or materials are confirmed?',
        a: [
          specs.material
            ? `Confirmed material: ${specs.material}.`
            : 'Material details will be listed once confirmed in store specifications.',
          specs.unitModes
            ? `Confirmed unit modes: ${specs.unitModes}.`
            : 'Check the included printed product manual for exact unit-button modes on your unit.',
          'Package dimensions are approximately ' +
            `${specs.packageSizeMm.join(' × ')} mm (${specs.packageSizeIn} in).`,
        ].join(' '),
      },
      {
        category: 'Cleaning & CR2032 Safety',
        q: 'Can I wash the spoon scale in a dishwasher or submerge it in the sink?',
        a: 'Never put the handle in a dishwasher and do not submerge the handle or LCD display in water. Detach the removable spoon head to wash it in warm soapy water, rinse cleanly, and dry it completely before reattaching. Wipe the electronic handle and screen only with a barely damp soft cloth.',
      },
      {
        category: 'Cleaning & CR2032 Safety',
        q: 'What battery does the spoon scale use, and is a battery included?',
        a: `The scale is powered by ${specs.battery}. ${
          specs.batteryIncluded === null
            ? 'Whether a starter cell is pre-installed in the box is not specified here—check your package details upon arrival or keep a spare CR2032 handy.'
            : specs.batteryIncluded
            ? 'A starter CR2032 battery is included in the package.'
            : 'Battery is sold separately (not included in the package).'
        }`,
      },
      {
        category: 'Cleaning & CR2032 Safety',
        q: 'What safety precautions apply to the CR2032 button battery?',
        a: 'Keep CR2032 button batteries out of reach of children and pets at all times. Swallowing a coin cell can cause severe internal chemical burns in as little as 2 hours. Ensure the battery compartment door is securely closed, wrap depleted cells in non-conductive tape, and dispose of or recycle them properly according to local regulations. Seek emergency medical attention immediately if ingestion is suspected.',
      },
      {
        category: 'Payment & Verification',
        q: 'What payment methods does HashiTech accept?',
        a: 'HashiTech accepts manual payments via USDT (supported networks configured at checkout, such as TRC20, ERC20, and BEP20) and US Bank Transfer. Payment instructions are generated after you place your order at checkout.',
      },
      {
        category: 'Payment & Verification',
        q: 'Why is my order not confirmed immediately after checkout?',
        a: `Every order starts in Pending Payment Verification. Your order is not confirmed and will not be sent to fulfillment until you send payment, upload proof or submit a transaction reference, and our team manually verifies receipt (typically within ${settings.payments.verificationSlaHours} hours).`,
      },
      {
        category: 'Payment & Verification',
        q: 'How long is my order held before payment is verified?',
        a: `Unpaid or unverified orders are held for up to ${settings.payments.paymentHoldHours} hours. If payment proof cannot be verified within that window, the order may be cancelled and any stock hold released. If you uploaded an unclear receipt or typoed a TXID, our team marks the order Needs Info so you can resubmit proof.`,
      },
      {
        category: 'Shipping & Returns',
        q: 'How much is shipping, and how is sales tax handled?',
        a: `${
          settings.store.freeShippingToCustomer
            ? `Standard US shipping is free on every order (${formatCurrency(
                settings.product.price,
                settings.store.currency,
                settings.store.locale
              )} per unit).`
            : 'Shipping rates are shown at checkout before payment.'
        } Estimated state tax (if applicable for your state) is calculated before you confirm checkout.`,
      },
      {
        category: 'Shipping & Returns',
        q: 'When does the 5–12 business day delivery estimate start?',
        a: `Processing takes ${procMin}–${procMax} business days after payment verification, and estimated US delivery is ${delMin}–${delMax} business days counted from the date your payment is verified—not from the date you placed the checkout form. Once shipped, your tracking number appears on the Order Status page.`,
      },
      {
        category: 'Shipping & Returns',
        q: 'Where do orders ship from?',
        a: 'Available inventory checks US warehouse stock first and otherwise fulfills from our partner warehouse (currently in stock for standard US fulfillment). Exact warehouse routing is shown cleanly on the product page before checkout.',
      },
      {
        category: 'Shipping & Returns',
        q: 'What is your return and defect claim window?',
        a: `We provide a ${settings.policies.returnWindowDays}-day return window from delivery for unused items in original packaging, plus a ${settings.policies.defectClaimDays}-day defect/damage claim window requiring clear photo or video proof. ${
          settings.policies.returnShippingPaidBy === 'customer_unless_defective'
            ? 'Customer pays return shipping unless the item arrived damaged or defective.'
            : 'Return shipping details are outlined in our Refund & Return Policy.'
        }`,
      },
      {
        category: 'Shipping & Returns',
        q: 'What if a color shows Out of Stock?',
        a: 'Out-of-stock colors cannot be selected for purchase or added to your bag. You can enter your email in the Notify Me form on that color swatch to receive a notification if inventory returns.',
      },
    ];
  }, [settings]);

  const categories = [
    'All',
    'Measurement & Precision',
    'Cleaning & CR2032 Safety',
    'Payment & Verification',
    'Shipping & Returns',
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory;
      const textMatch =
        !q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [faqs, selectedCategory, query]);

  const faqJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    }),
    [faqs]
  );

  const breadcrumbJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'FAQ', item: '/faq' },
      ],
    }),
    []
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-zinc-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-800 font-medium">FAQ</span>
      </nav>

      <header className="mt-4">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-3 text-base text-zinc-600 leading-relaxed">
          Clear answers on measurement precision, detachable spoon care, CR2032 button-battery
          safety, manual payment verification, US shipping timelines, and returns.
        </p>
      </header>

      {/* Filters & Search */}
      <div className="mt-8 space-y-4 border-y border-zinc-200/80 py-5">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-zinc-900 text-white'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions (e.g., CR2032, USDT, dishwasher, 0.1 g, returns)..."
            aria-label="Search frequently asked questions"
            className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400"
          />
        </div>
      </div>

      {/* Questions List */}
      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-600">
          No questions matched your search.
        </div>
      ) : (
        <div className="mt-8 divide-y divide-zinc-200 rounded-2xl border border-zinc-200/80 bg-white px-5">
          {filtered.map((item) => {
            const isOpen = openQuestion === item.q;
            return (
              <div key={item.q} className="py-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenQuestion(isOpen ? null : item.q)}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left"
                >
                  <div>
                    <p className="text-xs font-medium text-teal-800">{item.category}</p>
                    <p className="mt-0.5 text-sm font-semibold text-zinc-900">{item.q}</p>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="pb-4 text-sm text-zinc-600 leading-relaxed">{item.a}</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Helpful Links */}
      <section className="mt-12 rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-6 sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-zinc-900">Still have a question?</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Check our order tracker for live payment verification status or browse our measuring
            guides.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/order-status"
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            Track Order
          </Link>
          <Link
            to="/guides/care-and-battery-guide"
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            Care &amp; Battery Guide
          </Link>
          <Link
            to="/product/kitchen-scale-measuring-spoon-scale"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <span>Shop Spoon Scale</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
};
