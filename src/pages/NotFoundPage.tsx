import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <p className="font-mono text-xs font-medium text-zinc-500">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-zinc-900">Page not found</h1>
      <p className="mt-3 text-sm text-zinc-600">
        The page you requested could not be found. Return to the HashiTech storefront to view the
        Kitchen Scale Measuring Spoon Scale.
      </p>
      <div className="mt-6">
        <Link
          to="/"
          className="inline-flex items-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Return home
        </Link>
      </div>
    </div>
  );
};
