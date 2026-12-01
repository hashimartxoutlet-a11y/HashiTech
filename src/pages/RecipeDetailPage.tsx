import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Info } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { formatCurrency } from '../config/store.config';
import { getGuideBySlug } from '../content/guides';
import { getRecipeBySlug } from '../content/recipes';
import { useStore } from '../data/StoreContext';

export const RecipeDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useStore();
  const recipe = slug ? getRecipeBySlug(slug) : undefined;

  const relatedGuides = useMemo(() => {
    if (!recipe) return [];
    return recipe.relatedGuideSlugs
      .map((s) => getGuideBySlug(s))
      .filter((g): g is NonNullable<typeof g> => Boolean(g));
  }, [recipe]);

  const articleJsonLd = useMemo(() => {
    if (!recipe) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: recipe.title,
      description: recipe.description,
      dateModified: recipe.lastUpdated,
      datePublished: recipe.lastUpdated,
      author: {
        '@type': 'Organization',
        name: recipe.author,
      },
      publisher: {
        '@type': 'Organization',
        name: settings.store.name,
      },
      mainEntityOfPage: `/recipes/${recipe.slug}`,
    };
  }, [recipe, settings.store.name]);

  const breadcrumbJsonLd = useMemo(() => {
    if (!recipe) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'Gram-Based Recipes', item: '/recipes' },
        { '@type': 'ListItem', position: 3, name: recipe.title, item: `/recipes/${recipe.slug}` },
      ],
    };
  }, [recipe]);

  if (!recipe) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-zinc-900">Recipe not found</h1>
        <p className="mt-2 text-sm text-zinc-600">
          We could not find a recipe matching that address.
        </p>
        <Link
          to="/recipes"
          className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Recipes
        </Link>
      </div>
    );
  }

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
        <Link to="/recipes" className="hover:text-zinc-900 hover:underline">
          Gram-Based Recipes
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-800 font-medium">Recipe</span>
      </nav>

      <header className="mt-4 border-b border-zinc-200/80 pb-6">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-teal-800">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {recipe.prepTime}
          </span>
          <span aria-hidden="true">·</span>
          <span>Yield: {recipe.yieldText}</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl leading-tight">
          {recipe.title}
        </h1>
        <p className="mt-3 text-base text-zinc-600 leading-relaxed">{recipe.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
          <span>By {recipe.author}</span>
          <span aria-hidden="true">·</span>
          <span>Last updated: {recipe.lastUpdated}</span>
        </div>
      </header>

      {/* TL;DR */}
      <section className="mt-7 rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900">
          Why Weigh This Recipe
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-zinc-800 leading-relaxed">
          {recipe.tldr.map((point) => (
            <li key={point} className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Ingredients Table */}
      <section className="mt-10 space-y-4">
        <h2 className="font-display text-2xl font-bold text-zinc-900">
          Ingredients (Weight &amp; Volume Equivalent)
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-[#FAF8F5] text-xs font-semibold text-zinc-700">
              <tr>
                <th className="px-4 py-3">Ingredient</th>
                <th className="px-4 py-3 whitespace-nowrap">Weight (Grams)</th>
                <th className="px-4 py-3">Approx. US Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70">
              {recipe.ingredients.map((ing) => (
                <tr key={ing.item} className="hover:bg-zinc-50/70">
                  <td className="px-4 py-3 font-medium text-zinc-900">{ing.item}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-teal-800 tabular-nums whitespace-nowrap">
                    {ing.grams}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{ing.volumeEquivalent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AdSlot slotId="recipe-mid" placement="recipe" />

      {/* Method Steps */}
      <section className="mt-10 space-y-5">
        <h2 className="font-display text-2xl font-bold text-zinc-900">Step-by-Step Method</h2>
        <ol className="space-y-4">
          {recipe.steps.map((step, idx) => (
            <li
              key={step.title}
              className="rounded-2xl border border-zinc-200/80 bg-white p-6 flex gap-4"
            >
              <span className="font-mono text-sm font-bold text-teal-800 tabular-nums shrink-0 mt-0.5">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="text-base font-semibold text-zinc-900">{step.title}</h3>
                <p className="mt-1.5 text-sm text-zinc-700 leading-relaxed">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Kitchen Notes */}
      {recipe.notes.length > 0 && (
        <section className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 space-y-2">
          <h2 className="text-base font-semibold text-zinc-900">Kitchen Notes</h2>
          <ul className="space-y-1.5 text-sm text-zinc-700 leading-relaxed list-disc pl-5">
            {recipe.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Accuracy Note */}
      <aside className="mt-8 rounded-2xl border border-zinc-200 bg-white p-5 text-xs text-zinc-600 leading-relaxed flex items-start gap-3">
        <Info className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-zinc-900">Density &amp; Volume Note:</strong>{' '}
          Volume equivalents are approximate because ingredient density varies by brand, grind,
          and scoop packing. Note that 1 g ≈ 1 ml applies to water; oils and honey differ by
          density.
        </p>
      </aside>

      {/* Product CTA */}
      <section className="mt-10 rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-6 sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-teal-800">Built for 0.1 g Kitchen Dosing</p>
          <h2 className="mt-1 font-display text-xl font-bold text-zinc-900">
            {settings.product.name}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600">
            Weigh small doses like salt, yeast, spices, honey, and oil straight from the jar up to{' '}
            {settings.product.specs.maxCapacityG} g.
          </p>
        </div>
        <Link
          to="/product/kitchen-scale-measuring-spoon-scale"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0 tabular-nums"
        >
          <span>
            Shop Spoon Scale (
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
