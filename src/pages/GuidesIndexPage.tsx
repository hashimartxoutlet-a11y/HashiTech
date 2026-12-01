import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { ALL_GUIDES } from '../content/guides';
import { formatCurrency } from '../config/store.config';
import { useStore } from '../data/StoreContext';

export const GuidesIndexPage: React.FC = () => {
  const { settings } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [query, setQuery] = useState('');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(ALL_GUIDES.map((g) => g.category)));
    return ['All', ...unique];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_GUIDES.filter((g) => {
      const catMatch = selectedCategory === 'All' || g.category === selectedCategory;
      const textMatch =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [selectedCategory, query]);

  const breadcrumbJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'Measuring Guides', item: '/guides' },
      ],
    }),
    []
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-zinc-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-800 font-medium">Measuring Guides</span>
      </nav>

      <header className="mt-4 max-w-3xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Kitchen Measuring &amp; Care Guides
        </h1>
        <p className="mt-3 text-base text-zinc-600 leading-relaxed">
          Practical, density-aware kitchen reference guides written for home bakers, coffee and
          tea brewers, and everyday US cooks weighing ingredients to 0.1 g.
        </p>
      </header>

      {/* Search & Category Filter */}
      <div className="mt-8 flex flex-col gap-4 border-y border-zinc-200/80 py-5 sm:flex-row sm:items-center sm:justify-between">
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

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter guides..."
            aria-label="Filter kitchen guides"
            className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400"
          />
        </div>
      </div>

      {/* Guides Grid */}
      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-600">
          No guides matched your filter.{' '}
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setQuery('');
            }}
            className="font-semibold text-teal-800 hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((guide) => (
            <Link
              key={guide.slug}
              to={`/guides/${guide.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 hover:border-zinc-400 transition-colors"
            >
              <div>
                <p className="text-xs text-zinc-500 font-medium">
                  {guide.category} · <span className="tabular-nums">{guide.readTimeMinutes}</span> min
                  read · Updated {guide.lastUpdated}
                </p>
                <h2 className="mt-2.5 font-display text-lg font-bold text-zinc-900 group-hover:text-teal-800 leading-snug">
                  {guide.title}
                </h2>
                <p className="mt-2 text-sm text-zinc-600 leading-relaxed">{guide.description}</p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Read guide</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Cross-link strip */}
      <section className="mt-14 rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-6 sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            Put these ratios to work in your kitchen
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600">
            Explore our 5 gram-based recipes or view the {settings.product.name} (
            {settings.product.specs.maxCapacityG} g max, {settings.product.specs.precisionG} g
            precision).
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/recipes"
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            Browse recipes
          </Link>
          <Link
            to="/product/kitchen-scale-measuring-spoon-scale"
            className="rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 tabular-nums"
          >
            Shop Spoon Scale —{' '}
            {formatCurrency(
              settings.product.price,
              settings.store.currency,
              settings.store.locale
            )}
          </Link>
        </div>
      </section>
    </div>
  );
};
