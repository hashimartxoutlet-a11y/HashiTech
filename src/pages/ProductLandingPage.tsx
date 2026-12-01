import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Battery,
  Check,
  ChevronDown,
  Droplets,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Truck,
  Video,
} from 'lucide-react';
import { formatCurrency } from '../config/store.config';
import { useStore } from '../data/StoreContext';
import { ProductGallery } from '../components/ProductGallery';
import { ProductReviewsSection } from '../components/ProductReviewsSection';
import {
  computeEstimatedDeliveryWindow,
  getVariantPrice,
  isLightHex,
  isVariantAvailable,
  resolveVariantRouting,
} from '../lib/variantStock';

const LANDING_FAQS = [
  {
    q: 'What is the maximum capacity and precision of this spoon scale?',
    a: 'The HashiTech Kitchen Scale Measuring Spoon Scale measures up to 500 g with 0.1 g display precision.',
  },
  {
    q: 'Can I measure both dry and liquid ingredients?',
    a: 'Yes. You can scoop and weigh dry ingredients (such as flour, sugar, coffee, yeast, salt, and spices) as well as wet ingredients (such as water, milk, oil, and honey). Note that 1 g is approximately 1 ml for water, while denser liquids like honey or lighter oils have different weights per milliliter.',
  },
  {
    q: 'How do I clean the spoon scale safely?',
    a: 'Detach the removable spoon head to wash it cleanly. Do not submerge the handle or LCD display in water—wipe the handle only with a damp cloth.',
  },
  {
    q: 'What battery does the scale use?',
    a: 'It is powered by 1x CR2032 button battery. Keep button batteries away from children at all times, as swallowing can cause serious internal injury. Dispose of used batteries according to local regulations.',
  },
  {
    q: 'Is this scale suitable for medication, jewelry, or commercial sales?',
    a: 'No. This tool is designed for everyday kitchen cooking and baking. It is not intended for medication, precious metals or jewelry, or commercial legal-for-trade use.',
  },
  {
    q: 'How does manual payment verification work?',
    a: 'At checkout, you choose USDT or US Bank Transfer and submit your order. Your order is not confirmed and will not ship until our team verifies your payment proof, typically within 24 hours.',
  },
  {
    q: 'When will my order ship and arrive?',
    a: 'Processing takes 1–3 business days after payment verification. Estimated US delivery is 5–12 business days counted from the date your payment is verified, not from the order placement date.',
  },
  {
    q: 'What is your return and defect claim policy?',
    a: 'We offer a 30-day return window from delivery and a 14-day defect claim window. Return shipping is paid by the customer unless the item arrived damaged or defective.',
  },
  {
    q: 'What if the color I want is out of stock?',
    a: 'Unavailable color swatches are marked out of stock and cannot be added to your bag. You can enter your email in the Notify Me field on that color to be alerted when stock returns.',
  },
];

export const ProductLandingPage: React.FC = () => {
  const {
    settings,
    variants,
    approvedReviews,
    ugcSlots,
    addToCart,
    openCart,
    dataStore,
    loading,
  } = useStore();
  const navigate = useNavigate();

  const firstAvailable = useMemo(
    () => variants.find((v) => isVariantAvailable(v, settings)) ?? variants[0],
    [variants, settings]
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    firstAvailable?.id ?? 'black'
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [ingredientTab, setIngredientTab] = useState<'dry' | 'wet'>('dry');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyStatus, setNotifyStatus] = useState<'idle' | 'submitting' | 'saved' | 'error'>(
    'idle'
  );
  const [notifyMessage, setNotifyMessage] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!variants.some((v) => v.id === selectedVariantId) && firstAvailable) {
      setSelectedVariantId(firstAvailable.id);
    }
  }, [variants, selectedVariantId, firstAvailable]);

  const selectedVariant = useMemo(
    () => variants.find((v) => v.id === selectedVariantId) ?? variants[0],
    [variants, selectedVariantId]
  );

  const routing = useMemo(
    () => resolveVariantRouting(selectedVariant, settings),
    [selectedVariant, settings]
  );

  const activePrice = useMemo(
    () => getVariantPrice(selectedVariant, settings),
    [selectedVariant, settings]
  );

  const deliveryPreview = useMemo(
    () => computeEstimatedDeliveryWindow(new Date(), settings),
    [settings]
  );

  const filledUgc = useMemo(
    () => ugcSlots.filter((slot) => slot.filled && slot.permissionConfirmed),
    [ugcSlots]
  );

  const anyVariantInStock = useMemo(
    () => variants.some((v) => isVariantAvailable(v, settings)),
    [variants, settings]
  );

  const productJsonLd = useMemo(() => {
    const schema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: settings.product.name,
      sku: settings.product.sku,
      brand: {
        '@type': 'Brand',
        name: settings.store.name,
      },
      description:
        'Digital kitchen measuring spoon scale with 500 g capacity, 0.1 g precision, dry and wet ingredient measurement, and removable spoon head.',
      offers: {
        '@type': 'Offer',
        priceCurrency: settings.store.currency,
        price: activePrice.toFixed(2),
        availability: anyVariantInStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      },
    };
    if (approvedReviews.length > 0) {
      const avg =
        approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length;
      schema.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: avg.toFixed(1),
        reviewCount: approvedReviews.length,
      };
    }
    return schema;
  }, [settings, activePrice, anyVariantInStock, approvedReviews]);

  const faqJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: LANDING_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    }),
    []
  );

  const handleBuyNow = () => {
    setActionError(null);
    const res = addToCart(selectedVariant.id, quantity);
    if (!res.ok) {
      setActionError(res.error ?? 'Unable to add item.');
      return;
    }
    navigate('/checkout');
  };

  const handleAddToBag = () => {
    setActionError(null);
    const res = addToCart(selectedVariant.id, quantity);
    if (!res.ok) {
      setActionError(res.error ?? 'Unable to add item.');
      return;
    }
    openCart();
  };

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEmail.trim() || !notifyEmail.includes('@')) {
      setNotifyStatus('error');
      setNotifyMessage('Please enter a valid email address.');
      return;
    }
    try {
      setNotifyStatus('submitting');
      await dataStore.subscribeBackInStock(selectedVariant.id, notifyEmail);
      setNotifyStatus('saved');
      setNotifyMessage(`We will email you if ${selectedVariant.label} returns to stock.`);
      setNotifyEmail('');
    } catch {
      setNotifyStatus('error');
      setNotifyMessage('Could not save your request. Please try again.');
    }
  };

  const { specs } = settings.product;

  return (
    <div className="pb-20 md:pb-0">
      {/* Structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 2. HERO + 3. GALLERY */}
      <section className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6 lg:pt-12 lg:pb-16">
        {loading ? (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 aspect-[4/3] rounded-2xl bg-zinc-200/70 animate-pulse" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-10 w-3/4 rounded-lg bg-zinc-200/70 animate-pulse" />
              <div className="h-6 w-1/3 rounded-lg bg-zinc-200/70 animate-pulse" />
              <div className="h-24 w-full rounded-lg bg-zinc-200/70 animate-pulse" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            {/* Left: Gallery */}
            <div className="lg:col-span-7">
              <ProductGallery
                slots={settings.gallerySlots}
                selectedVariant={selectedVariant}
                productName={settings.product.name}
              />
            </div>

            {/* Right: Contiguous Purchase Module */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs font-medium text-zinc-500">
                  {settings.store.name} · SKU {settings.product.sku}
                </p>
                <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl leading-[1.15]">
                  {settings.product.name}
                </h1>
                <p className="mt-3 text-base text-zinc-600 leading-relaxed">
                  Scoop and weigh dry or wet ingredients directly from the container with 0.1 g
                  precision up to 500 g, plus a removable spoon head for quick cleanup.
                </p>

                <div className="mt-4 flex items-baseline gap-3">
                  <span className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                    {formatCurrency(activePrice, settings.store.currency, settings.store.locale)}
                  </span>
                  {settings.store.freeShippingToCustomer && (
                    <span className="text-sm text-teal-800 font-medium">
                      Free US shipping
                    </span>
                  )}
                </div>
              </div>

              {/* Variant Swatch Selector */}
              <div className="border-t border-zinc-200/80 pt-5 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-zinc-900">
                    Spoon Color:{' '}
                    <span className={routing.available ? 'text-zinc-700' : 'line-through text-zinc-400'}>
                      {selectedVariant.label}
                    </span>
                  </span>
                  <span className="font-mono text-xs text-zinc-500">
                    {selectedVariant.variantSku}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" role="radiogroup" aria-label="Select spoon color">
                  {variants.map((variant) => {
                    const available = isVariantAvailable(variant, settings);
                    const isSelected = variant.id === selectedVariant.id;
                    const light = isLightHex(variant.hex);
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`${variant.label}${available ? '' : ' (Out of stock)'}`}
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setActionError(null);
                          setNotifyStatus('idle');
                          setNotifyMessage('');
                        }}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-all min-h-[40px] ${
                          isSelected
                            ? 'border-teal-700 bg-white ring-2 ring-teal-700/20'
                            : 'border-zinc-200 bg-white hover:border-zinc-400'
                        } ${!available ? 'opacity-65' : ''}`}
                      >
                        <span
                          className={`relative h-4 w-4 shrink-0 rounded-full border ${
                            light ? 'border-zinc-300' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: variant.hex }}
                          aria-hidden="true"
                        >
                          {!available && (
                            <span className="absolute inset-0 flex items-center justify-center">
                              <span className="h-[1.5px] w-4 rotate-45 bg-zinc-700" />
                            </span>
                          )}
                        </span>
                        <span
                          className={`truncate font-medium ${
                            available ? 'text-zinc-800' : 'line-through text-zinc-500'
                          }`}
                        >
                          {variant.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-zinc-600">
                  {routing.available ? (
                    <>
                      Availability: <strong className="font-medium text-zinc-900">{routing.stockLabel}</strong>
                      {' · '}Ships from {routing.warehouse}
                    </>
                  ) : (
                    <span className="font-medium text-red-700">
                      {selectedVariant.label} is currently out of stock
                    </span>
                  )}
                </p>
              </div>

              {/* Quantity & Purchase CTA OR Notify Me */}
              {routing.available ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-lg border border-zinc-300 bg-white">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="inline-flex h-11 w-11 items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-l-lg"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-10 text-center font-mono text-sm font-medium tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                        className="inline-flex h-11 w-11 items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-r-lg"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="flex-1 rounded-lg bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800 transition-colors min-h-[44px]"
                    >
                      Buy now — {formatCurrency(activePrice * quantity, settings.store.currency, settings.store.locale)}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToBag}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors min-h-[42px]"
                  >
                    Add to bag
                  </button>

                  {actionError && (
                    <p className="text-xs text-red-700">{actionError}</p>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={handleNotifySubmit}
                  className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3"
                >
                  <p className="text-sm font-medium text-zinc-900">
                    Notify me when {selectedVariant.label} is back in stock
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      aria-label="Email address for restock alert"
                      className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400"
                    />
                    <button
                      type="submit"
                      disabled={notifyStatus === 'submitting'}
                      className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap"
                    >
                      {notifyStatus === 'submitting' ? 'Saving...' : 'Notify me'}
                    </button>
                  </div>
                  {notifyMessage && (
                    <p
                      className={`text-xs ${
                        notifyStatus === 'error' ? 'text-red-700' : 'text-teal-800'
                      }`}
                    >
                      {notifyMessage}
                    </p>
                  )}
                </form>
              )}

              {/* Trust row */}
              <div className="border-t border-zinc-200/80 pt-5 space-y-2.5 text-xs text-zinc-600">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" aria-hidden="true" />
                  <span>
                    Orders are confirmed after manual payment verification (USDT or US Bank Transfer,
                    typically within {settings.payments.verificationSlaHours} hours).
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Truck className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" aria-hidden="true" />
                  <span>
                    Processing {settings.fulfillment.processingDays[0]}–
                    {settings.fulfillment.processingDays[1]} business days · Estimated delivery{' '}
                    {settings.fulfillment.customerFacingWindowBusinessDays[0]}–
                    {settings.fulfillment.customerFacingWindowBusinessDays[1]} business days from
                    payment verification.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <RotateCcw className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" aria-hidden="true" />
                  <span>
                    {settings.policies.returnWindowDays}-day return window ·{' '}
                    {settings.policies.defectClaimDays}-day defect claim window.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 4. SPEC STRIP */}
      <section className="border-y border-zinc-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          <p className="text-center font-mono text-xs sm:text-sm text-zinc-700 tracking-tight">
            {specs.maxCapacityG} g max · {specs.precisionG} g precision · dry &amp; wet · removable
            spoon head · {specs.battery}
          </p>
        </div>
      </section>

      {/* 5. BENEFITS */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
            Built for direct, single-tool kitchen measuring
          </h2>
          <p className="mt-2 text-base text-zinc-600">
            Skip extra prep bowls when measuring small baking and brewing amounts.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6">
            <Scale className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h3 className="mt-4 text-base font-semibold text-zinc-900">
              Scoop-and-weigh from the container
            </h3>
            <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
              Dip straight into flour bins, coffee bags, or spice jars instead of dirtying a
              separate bowl on a countertop scale.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6">
            <Sparkles className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h3 className="mt-4 text-base font-semibold text-zinc-900">
              0.1 g precision for small doses
            </h3>
            <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
              Dial in yeast, salt, espresso beans, baking powder, and spices where a few tenths of a
              gram change the outcome.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6">
            <Droplets className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h3 className="mt-4 text-base font-semibold text-zinc-900">
              Dry and wet ingredients, removable head
            </h3>
            <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
              Measure powders or liquids up to 500 g, then detach the spoon head for washing while
              keeping the digital handle dry.
            </p>
          </div>
        </div>
      </section>

      {/* 6. HOW IT WORKS */}
      <section className="border-y border-zinc-200/80 bg-[#F2EFE9]/70">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
                How it works
              </h2>
              <p className="mt-1.5 text-sm text-zinc-600">
                Three straightforward steps—see the included product manual for exact button labels.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-6">
              <p className="font-mono text-xs font-medium text-teal-800">01</p>
              <h3 className="mt-2 text-base font-semibold text-zinc-900">Power on and tare</h3>
              <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
                Hold the spoon level, turn the scale on, and zero out the display before scooping
                (see product manual for tare button details).
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-6">
              <p className="font-mono text-xs font-medium text-teal-800">02</p>
              <h3 className="mt-2 text-base font-semibold text-zinc-900">Scoop your ingredient</h3>
              <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
                Scoop dry or liquid ingredients directly from jars, bags, or bottles without
                overflowing the spoon bowl.
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-6">
              <p className="font-mono text-xs font-medium text-teal-800">03</p>
              <h3 className="mt-2 text-base font-semibold text-zinc-900">Read the weight</h3>
              <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
                Hold the handle steady horizontally to read the measurement up to 500 g at 0.1 g
                resolution (see product manual for hold/unit behavior).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. DRY VS WET TABS */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
              Dry &amp; wet ingredient measurement
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Switch between dry baking staples and cooking liquids using the same spoon bowl.
            </p>
            <div
              className="inline-flex rounded-lg bg-[#F2EFE9] p-1 border border-zinc-200/80"
              role="tablist"
              aria-label="Ingredient type examples"
            >
              <button
                type="button"
                role="tab"
                aria-selected={ingredientTab === 'dry'}
                onClick={() => setIngredientTab('dry')}
                className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  ingredientTab === 'dry'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Dry Ingredients
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={ingredientTab === 'wet'}
                onClick={() => setIngredientTab('wet')}
                className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  ingredientTab === 'wet'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Wet Ingredients
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-zinc-200/80 bg-white p-6">
            {ingredientTab === 'dry' ? (
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-zinc-900">
                  Dry ingredients (flour, sugar, spices, coffee, powders)
                </h3>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm text-zinc-700">
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    All-purpose &amp; bread flour
                  </li>
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    Granulated &amp; brown sugar
                  </li>
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    Instant yeast, salt &amp; baking powder
                  </li>
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    Whole coffee beans, grounds &amp; loose tea
                  </li>
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    Ground spices &amp; seasoning blends
                  </li>
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    Cocoa powder &amp; protein powders
                  </li>
                </ul>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-zinc-900">
                  Wet ingredients (water, milk, oil, honey)
                </h3>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm text-zinc-700">
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    Water &amp; broths
                  </li>
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    Whole milk, cream &amp; plant milks
                  </li>
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    Olive oil &amp; neutral cooking oils
                  </li>
                  <li className="rounded-lg bg-[#FAF8F5] px-4 py-3 border border-zinc-200/60">
                    Honey, maple syrup &amp; sauces
                  </li>
                </ul>
                <p className="rounded-lg border border-zinc-200 bg-[#F2EFE9] px-4 py-3 text-xs text-zinc-700">
                  Note: 1 g ≈ 1 ml for water; other liquids differ by density (for example, oil is
                  lighter per ml and honey is heavier per ml).
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. CARE NOTES BOX + 9. SPECS TABLE */}
      <section className="border-y border-zinc-200/80 bg-[#F2EFE9]/50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Care Notes Box */}
            <div className="lg:col-span-5 rounded-2xl border border-zinc-300/90 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-zinc-900">
                <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />
                <h2 className="text-lg font-bold">Care &amp; Battery Safety Notes</h2>
              </div>

              <ul className="space-y-3 text-sm text-zinc-700 leading-relaxed">
                <li>
                  <strong className="font-semibold text-zinc-900">Removable spoon head:</strong>{' '}
                  Detach the spoon head for cleaning after use and dry completely before reattaching.
                </li>
                <li>
                  <strong className="font-semibold text-zinc-900">
                    Do not submerge the handle or LCD display in water:
                  </strong>{' '}
                  The electronics live inside the handle. Wipe the handle clean with a lightly
                  dampened cloth only.
                </li>
                <li className="flex items-start gap-2">
                  <Battery className="h-4 w-4 text-zinc-600 shrink-0 mt-1" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-zinc-900">Power source:</strong> Powered by{' '}
                    {specs.battery}.
                  </span>
                </li>
              </ul>

              <div className="rounded-xl border border-amber-300/80 bg-amber-50/70 p-4 text-xs text-amber-950 leading-relaxed">
                <strong className="font-semibold">Button-Battery Safety Warning:</strong> Keep
                CR2032 button batteries out of reach of children at all times. Swallowing a button
                battery can cause serious internal chemical burns or injury in as little as 2 hours.
                Seek immediate medical attention if swallowed, and dispose of used batteries
                properly according to local regulations.
              </div>
            </div>

            {/* Specs Table */}
            <div className="lg:col-span-7 rounded-2xl border border-zinc-200/80 bg-white p-6">
              <h2 className="text-lg font-bold text-zinc-900">Technical Specifications</h2>
              <dl className="mt-4 divide-y divide-zinc-200/80 text-sm">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-600">Product Name</dt>
                  <dd className="text-right font-medium text-zinc-900">{settings.product.name}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-600">SKU</dt>
                  <dd className="text-right font-mono text-zinc-900">{settings.product.sku}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-600">Maximum Capacity</dt>
                  <dd className="text-right font-mono text-zinc-900 tabular-nums">
                    {specs.maxCapacityG} g
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-600">Display Precision</dt>
                  <dd className="text-right font-mono text-zinc-900 tabular-nums">
                    {specs.precisionG} g
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-600">Measurement Modes</dt>
                  <dd className="text-right font-medium text-zinc-900 capitalize">
                    {specs.modes}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-600">Spoon Head</dt>
                  <dd className="text-right font-medium text-zinc-900">
                    {specs.removableSpoonHead ? 'Removable for cleaning' : 'Fixed'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-600">Battery</dt>
                  <dd className="text-right font-medium text-zinc-900">{specs.battery}</dd>
                </div>
                {specs.batteryIncluded !== null && (
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-zinc-600">Battery Included</dt>
                    <dd className="text-right font-medium text-zinc-900">
                      {specs.batteryIncluded ? 'Yes' : 'No (sold separately)'}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-600">Package Size</dt>
                  <dd className="text-right font-mono text-zinc-900 tabular-nums">
                    {specs.packageSizeMm.join(' × ')} mm ({specs.packageSizeIn} in)
                  </dd>
                </div>
                {specs.material && (
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-zinc-600">Material</dt>
                    <dd className="text-right font-medium text-zinc-900">{specs.material}</dd>
                  </div>
                )}
                {specs.unitModes && (
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-zinc-600">Unit Modes</dt>
                    <dd className="text-right font-medium text-zinc-900">{specs.unitModes}</dd>
                  </div>
                )}
                {specs.certifications && (
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-zinc-600">Certifications</dt>
                    <dd className="text-right font-medium text-zinc-900">{specs.certifications}</dd>
                  </div>
                )}
              </dl>

              <p className="mt-4 border-t border-zinc-200/80 pt-3 text-xs text-zinc-500">
                Not intended for medication, precious metals/jewelry, or commercial trade use.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 10. UGC VIDEO SLOTS (Honesty rules) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-zinc-900">
              In the kitchen
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Real customer clips appear here once reviewed and approved with creator permission.
            </p>
          </div>
        </div>

        {filledUgc.length === 0 ? (
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-white p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Video className="h-5 w-5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-zinc-900">Share your kitchen video</p>
                <p className="mt-0.5 text-xs text-zinc-600">
                  Have a short vertical clip of the spoon scale in use? Send it to our team via
                  Contact Us for inclusion after verification.
                </p>
              </div>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 whitespace-nowrap"
            >
              Submit a clip
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {filledUgc.map((slot) => (
              <div
                key={slot.slotIndex}
                className="overflow-hidden rounded-xl border border-zinc-200 bg-white"
              >
                <div className="aspect-[9/16] bg-zinc-900">
                  <video
                    src={slot.videoUrl}
                    poster={slot.posterUrl || undefined}
                    controls
                    preload="none"
                    playsInline
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-semibold text-zinc-900 truncate">{slot.creatorName}</p>
                  <p className="mt-0.5 text-xs text-zinc-600 line-clamp-2">{slot.caption}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 11. REVIEWS (Honesty rules) */}
      <ProductReviewsSection />

      {/* 12. FAQ ACCORDION */}
      <section className="border-t border-zinc-200/80 bg-[#FAF8F5]">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
              Frequently asked questions
            </h2>
            <Link
              to="/faq"
              className="text-xs font-semibold text-teal-800 hover:underline whitespace-nowrap"
            >
              View all FAQs
            </Link>
          </div>

          <div className="mt-6 divide-y divide-zinc-200 border-y border-zinc-200 bg-white rounded-2xl px-5">
            {LANDING_FAQS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="py-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-zinc-900 hover:text-teal-800"
                  >
                    <span>{item.q}</span>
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
        </div>
      </section>

      {/* 13. SHIPPING & RETURNS SUMMARY */}
      <section className="border-t border-zinc-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-zinc-900">
            Shipping &amp; returns summary
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200/80 bg-[#FAF8F5] p-6 space-y-2.5">
              <h3 className="text-base font-semibold text-zinc-900">US Fulfillment &amp; Delivery</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                {settings.store.freeShippingToCustomer
                  ? 'Free US shipping is included on every order. '
                  : ''}
                Orders enter fulfillment only after manual payment verification (typically within{' '}
                {settings.payments.verificationSlaHours} hours). Processing takes{' '}
                {settings.fulfillment.processingDays[0]}–{settings.fulfillment.processingDays[1]}{' '}
                business days, with an estimated delivery window of{' '}
                {settings.fulfillment.customerFacingWindowBusinessDays[0]}–
                {settings.fulfillment.customerFacingWindowBusinessDays[1]} business days from
                verification (for example, {deliveryPreview.formattedRange} if verified today).
              </p>
              <Link
                to="/shipping-policy"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
              >
                Read Shipping Policy <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-[#FAF8F5] p-6 space-y-2.5">
              <h3 className="text-base font-semibold text-zinc-900">Returns &amp; Defect Claims</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Eligible items may be returned within {settings.policies.returnWindowDays} days of
                delivery. Damaged or defective items must be reported within{' '}
                {settings.policies.defectClaimDays} days with photo or video proof. Return shipping
                is paid by the customer unless the unit arrived defective.
              </p>
              <Link
                to="/refund-return-policy"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
              >
                Read Refund &amp; Return Policy{' '}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 14. RELATED GUIDES (3 cards) */}
      <section className="border-t border-zinc-200/80 bg-[#FAF8F5]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-zinc-900">Related kitchen guides</h2>
              <p className="mt-1 text-sm text-zinc-600">
                Practical reference guides for weight-based baking, brewing, and scale care.
              </p>
            </div>
            <Link
              to="/guides"
              className="text-xs font-semibold text-teal-800 hover:underline whitespace-nowrap"
            >
              All guides
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            <Link
              to="/guides/how-to-use-kitchen-spoon-scale"
              className="group rounded-2xl border border-zinc-200/80 bg-white p-6 hover:border-zinc-400 transition-colors"
            >
              <p className="text-xs text-zinc-500">Guide · Step-by-Step</p>
              <h3 className="mt-2 text-base font-semibold text-zinc-900 group-hover:text-teal-800">
                How to Use a Kitchen Spoon Scale: Dry &amp; Wet Ingredients
              </h3>
              <p className="mt-2 text-sm text-zinc-600">
                Learn proper holding angle, taring technique, and tips for powders and liquids.
              </p>
            </Link>

            <Link
              to="/guides/grams-vs-cups-baking-conversion-chart"
              className="group rounded-2xl border border-zinc-200/80 bg-white p-6 hover:border-zinc-400 transition-colors"
            >
              <p className="text-xs text-zinc-500">Guide · Conversions</p>
              <h3 className="mt-2 text-base font-semibold text-zinc-900 group-hover:text-teal-800">
                Grams vs Cups vs Ounces: Baking Conversion Chart
              </h3>
              <p className="mt-2 text-sm text-zinc-600">
                Reference weight tables for flour, sugar, butter, yeast, salt, and spices.
              </p>
            </Link>

            <Link
              to="/guides/care-and-battery-guide"
              className="group rounded-2xl border border-zinc-200/80 bg-white p-6 hover:border-zinc-400 transition-colors"
            >
              <p className="text-xs text-zinc-500">Guide · Care &amp; Safety</p>
              <h3 className="mt-2 text-base font-semibold text-zinc-900 group-hover:text-teal-800">
                Care &amp; CR2032 Battery Guide
              </h3>
              <p className="mt-2 text-sm text-zinc-600">
                Cleaning the removable spoon head safely, protecting the LCD handle, and battery safety.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* 15. STICKY MOBILE BUY BAR (<= 15% mobile viewport height) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 px-4 py-2.5 backdrop-blur-sm md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-5 w-5 shrink-0 rounded-full border border-zinc-300"
              style={{ backgroundColor: selectedVariant.hex }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                {formatCurrency(activePrice, settings.store.currency, settings.store.locale)}
              </p>
              <p className="truncate text-xs text-zinc-600">{selectedVariant.label}</p>
            </div>
          </div>

          {routing.available ? (
            <button
              type="button"
              onClick={handleBuyNow}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0 min-h-[42px]"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Buy now
            </button>
          ) : (
            <span className="rounded-lg bg-zinc-200 px-4 py-2.5 text-xs font-semibold text-zinc-600 whitespace-nowrap shrink-0">
              Out of stock
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
