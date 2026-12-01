import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { formatCurrency } from '../config/store.config';
import { getGuideBySlug } from '../content/guides';
import { useStore } from '../data/StoreContext';

export const GuideDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useStore();
  const guide = slug ? getGuideBySlug(slug) : undefined;

  const relatedGuides = useMemo(() => {
    if (!guide) return [];
    return guide.relatedGuideSlugs
      .map((s) => getGuideBySlug(s))
      .filter((g): g is NonNullable<typeof g> => Boolean(g));
  }, [guide]);

  const articleJsonLd = useMemo(() => {
    if (!guide) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: guide.title,
      description: guide.description,
      dateModified: guide.lastUpdated,
      datePublished: guide.lastUpdated,
      author: {
        '@type': 'Organization',
        name: guide.author,
      },
      publisher: {
        '@type': 'Organization',
        name: settings.store.name,
      },
      mainEntityOfPage: `/guides/${guide.slug}`,
    };
  }, [guide, settings.store.name]);

  const breadcrumbJsonLd = useMemo(() => {
    if (!guide) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'Measuring Guides', item: '/guides' },
        { '@type': 'ListItem', position: 3, name: guide.title, item: `/guides/${guide.slug}` },
      ],
    };
  }, [guide]);

  if (!guide) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-zinc-900">Guide not found</h1>
        <p className="mt-2 text-sm text-zinc-600">
          We could not find a guide matching that address.
        </p>
        <Link
          to="/guides"
          className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Measuring Guides
        </Link>
      </div>
    );
  }

  const midSectionIndex = Math.max(1, Math.floor(guide.sections.length / 2));

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      {articleJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
        />
      )}
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      )}

      <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-zinc-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <Link to="/guides" className="hover:text-zinc-900 hover:underline">
          Measuring Guides
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-800 font-medium">{guide.category}</span>
      </nav>

      <header className="mt-4 border-b border-zinc-200/80 pb-6">
        <p className="text-xs font-medium text-teal-800">
          {guide.category} · <span className="tabular-nums">{guide.readTimeMinutes}</span> min read
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl leading-tight">
          {guide.title}
        </h1>
        <p className="mt-3 text-base text-zinc-600 leading-relaxed">{guide.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
          <span>By {guide.author}</span>
          <span aria-hidden="true">·</span>
          <span>Last updated: {guide.lastUpdated}</span>
        </div>
      </header>

      {/* TL;DR Summary */}
      <section
        aria-label="Key takeaways"
        className="mt-7 rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-6"
      >
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900">TL;DR</h2>
        <ul className="mt-3 space-y-2 text-sm text-zinc-800 leading-relaxed">
          {guide.tldr.map((point) => (
            <li key={point} className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Table of Contents */}
      <nav
        aria-label="Table of contents"
        className="mt-6 rounded-2xl border border-zinc-200/80 bg-white p-5"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          In this guide
        </h2>
        <ol className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-sm">
          {guide.sections.map((section, idx) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="inline-flex items-baseline gap-2 text-zinc-700 hover:text-teal-800 hover:underline"
              >
                <span className="font-mono text-xs text-zinc-400 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{section.heading}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* Article Body */}
      <div className="mt-10 space-y-10">
        {guide.sections.map((section, idx) => (
          <React.Fragment key={section.id}>
            <section id={section.id} className="scroll-mt-24 space-y-4">
              <h2 className="font-display text-2xl font-bold text-zinc-900">{section.heading}</h2>

              <div className="space-y-4 text-base text-zinc-700 leading-relaxed">
                {section.paragraphs.map((p, pIdx) => (
                  <p key={pIdx}>{p}</p>
                ))}
              </div>

              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-2 rounded-xl border border-zinc-200/80 bg-white p-5 text-sm text-zinc-700 leading-relaxed list-disc pl-8">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}

              {section.table && (
                <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white">
                  <table className="w-full text-left text-sm">
                    <caption className="border-b border-zinc-200/80 bg-[#FAF8F5] px-4 py-3 text-left text-xs font-semibold text-zinc-600">
                      {section.table.caption}
                    </caption>
                    <thead className="border-b border-zinc-200 bg-[#FAF8F5] text-xs font-semibold text-zinc-700">
                      <tr>
                        {section.table.headers.map((header) => (
                          <th key={header} className="px-4 py-3 whitespace-nowrap">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/70">
                      {section.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-zinc-50/70">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-4 py-3 text-zinc-700 tabular-nums ${
                                cIdx === 0 ? 'font-medium text-zinc-900' : ''
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {idx + 1 === midSectionIndex && <AdSlot slotId="guide-mid" placement="guide" />}
          </React.Fragment>
        ))}
      </div>

      {/* Accuracy & Intended Use Disclaimer */}
      <aside className="mt-10 rounded-2xl border border-zinc-200 bg-white p-5 text-xs text-zinc-600 leading-relaxed flex items-start gap-3">
        <Info className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-zinc-900">Accuracy &amp; Intended Use Note</p>
          <p>
            Weights and volume equivalents in this guide are approximate—density varies by brand,
            particle grind, humidity, and packing method. Always note that 1 g ≈ 1 ml applies to
            water; oils, syrups, and dairy liquids vary by density. The HashiTech Kitchen Scale
            Measuring Spoon Scale is designed for everyday cooking and baking only and is not
            intended for medication, precious metals/jewelry, or commercial trade use.
          </p>
        </div>
      </aside>

      {/* Product CTA */}
      <section className="mt-10 rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-6 sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-teal-800">Featured Kitchen Tool</p>
          <h2 className="mt-1 font-display text-xl font-bold text-zinc-900">
            {settings.product.name}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600">
            {settings.product.specs.maxCapacityG} g capacity · {settings.product.specs.precisionG} g
            precision · dry &amp; wet measurement · removable spoon head.
          </p>
        </div>
        <Link
          to="/product/kitchen-scale-measuring-spoon-scale"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0 tabular-nums"
        >
          <span>
            View Spoon Scale (
            {formatCurrency(
              settings.product.price,
              settings.store.currency,
              settings.store.locale
            )}
            )
          </span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      {/* Related Guides */}
      {relatedGuides.length > 0 && (
        <section className="mt-12 border-t border-zinc-200/80 pt-10">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-zinc-900">Related Guides</h2>
            <Link to="/guides" className="text-xs font-semibold text-teal-800 hover:underline">
              All guides
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {relatedGuides.map((rel) => (
              <Link
                key={rel.slug}
                to={`/guides/${rel.slug}`}
                className="group rounded-2xl border border-zinc-200/80 bg-white p-5 hover:border-zinc-400 transition-colors"
              >
                <p className="text-xs text-zinc-500">
                  {rel.category} · <span className="tabular-nums">{rel.readTimeMinutes}</span> min
                </p>
                <h3 className="mt-1.5 text-sm font-semibold text-zinc-900 group-hover:text-teal-800 leading-snug">
                  {rel.title}
                </h3>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
};
