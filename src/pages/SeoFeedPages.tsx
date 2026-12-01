import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import { useStore } from '../data/StoreContext';
import {
  buildAdsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  resolveSiteOrigin,
} from '../lib/seoFeeds';

const FeedViewer: React.FC<{
  title: string;
  filename: string;
  description: string;
  content: string;
}> = ({ title, filename, description, content }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14 space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-zinc-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-800 font-medium">{filename}</span>
      </nav>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">{title}</h1>
          <p className="mt-1.5 text-sm text-zinc-600">{description}</p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy {filename}
            </>
          )}
        </button>
      </div>

      <pre className="overflow-x-auto rounded-2xl border border-zinc-200 bg-zinc-900 p-5 font-mono text-xs text-zinc-100 leading-relaxed">
        {content}
      </pre>

      <p className="text-xs text-zinc-500 leading-relaxed">
        Note: In this client-side SPA preview, <code>/{filename}</code> renders live from current
        Admin Settings. When deploying to production or migrating to Next.js App Router, serve this
        output from a static file or Route Handler with <code>Content-Type</code> matching{' '}
        <code>{filename}</code>.
      </p>
    </div>
  );
};

export const SitemapPage: React.FC = () => {
  const { settings } = useStore();
  const baseUrl = resolveSiteOrigin(settings.store.domain);
  const xml = useMemo(() => buildSitemapXml(baseUrl, settings), [baseUrl, settings]);

  return (
    <FeedViewer
      title="XML Sitemap"
      filename="sitemap.xml"
      description="All public storefront, guide, recipe, FAQ, and policy routes. Excludes /admin, /checkout, /payment, and /order-status."
      content={xml}
    />
  );
};

export const RobotsTxtPage: React.FC = () => {
  const { settings } = useStore();
  const baseUrl = resolveSiteOrigin(settings.store.domain);
  const txt = useMemo(() => buildRobotsTxt(baseUrl), [baseUrl]);

  return (
    <FeedViewer
      title="Robots Directives"
      filename="robots.txt"
      description="Allows crawling of public pages while blocking transactional checkout, payment, order-status, and admin paths."
      content={txt}
    />
  );
};

export const AdsTxtPage: React.FC = () => {
  const { settings } = useStore();
  const txt = useMemo(() => buildAdsTxt(settings), [settings]);

  return (
    <FeedViewer
      title="Authorized Digital Sellers (ads.txt)"
      filename="ads.txt"
      description="Reads directly from Admin Settings. Configure your publisher ID only after AdSense approval."
      content={txt}
    />
  );
};
