import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Utensils } from 'lucide-react';
import { formatCurrency } from '../config/store.config';
import { ALL_RECIPES } from '../content/recipes';
import { useStore } from '../data/StoreContext';

export const RecipesIndexPage: React.FC = () => {
  const { settings } = useStore();

  const breadcrumbJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'Gram-Based Recipes', item: '/recipes' },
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
        <span className="text-zinc-800 font-medium">Gram-Based Recipes</span>
      </nav>

      <header className="mt-4 max-w-3xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Gram-Based Kitchen Recipes
        </h1>
        <p className="mt-3 text-base text-zinc-600 leading-relaxed">
          Repeatable everyday recipes written in grams with clear US cup and spoon equivalents—built
          for clean, zero-bowl-clutter measuring directly with a 0.1 g spoon scale.
        </p>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {ALL_RECIPES.map((recipe) => (
          <Link
            key={recipe.slug}
            to={`/recipes/${recipe.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 hover:border-zinc-400 transition-colors"
          >
            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {recipe.prepTime}
                </span>
                <span aria-hidden="true">·</span>
                <span>{recipe.yieldText}</span>
              </div>
              <h2 className="mt-2.5 font-display text-lg font-bold text-zinc-900 group-hover:text-teal-800 leading-snug">
                {recipe.title}
              </h2>
              <p className="mt-2 text-sm text-zinc-600 leading-relaxed">{recipe.description}</p>
            </div>
            <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
              <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View gram chart &amp; steps</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>

      <section className="mt-14 rounded-2xl border border-zinc-200/80 bg-[#F2EFE9] p-6 sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            Need quick cup-to-gram conversion rules?
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600">
            Check our ingredient density guides or pick up the {settings.product.name} for 0.1 g
            dosing straight from pantry jars.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/guides/grams-vs-cups-baking-conversion-chart"
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            Grams vs Cups Chart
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
