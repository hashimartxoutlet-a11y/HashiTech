import { ALL_GUIDES } from '../content/guides';
import { ALL_RECIPES } from '../content/recipes';
import type { AdminSettings } from '../types/store';
import { isAdminPlaceholder } from '../config/store.config';

export function resolveSiteOrigin(domainSetting?: string): string {
  if (domainSetting && !isAdminPlaceholder(domainSetting)) {
    const clean = domainSetting.trim().replace(/\/+$/, '');
    return clean.startsWith('http://') || clean.startsWith('https://')
      ? clean
      : `https://${clean}`;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://example.com';
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

export function getPublicSitemapEntries(baseUrl: string, settings: AdminSettings): SitemapEntry[] {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const productSlug = settings.product.slug;

  const staticRoutes: Array<Omit<SitemapEntry, 'loc'> & { path: string }> = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: `/product/${productSlug}`, changefreq: 'weekly', priority: '1.0' },
    { path: '/guides', changefreq: 'weekly', priority: '0.9' },
    { path: '/recipes', changefreq: 'weekly', priority: '0.8' },
    { path: '/faq', changefreq: 'monthly', priority: '0.8' },
    { path: '/about', changefreq: 'monthly', priority: '0.6' },
    { path: '/contact', changefreq: 'monthly', priority: '0.6' },
    { path: '/shipping-policy', changefreq: 'monthly', priority: '0.5' },
    { path: '/refund-return-policy', changefreq: 'monthly', priority: '0.5' },
    { path: '/privacy-policy', changefreq: 'monthly', priority: '0.4' },
    { path: '/terms-of-service', changefreq: 'monthly', priority: '0.4' },
  ];

  const entries: SitemapEntry[] = staticRoutes.map((r) => ({
    loc: `${cleanBase}${r.path}`,
    changefreq: r.changefreq,
    priority: r.priority,
  }));

  for (const guide of ALL_GUIDES) {
    entries.push({
      loc: `${cleanBase}/guides/${guide.slug}`,
      lastmod: guide.lastUpdated,
      changefreq: 'monthly',
      priority: '0.8',
    });
  }

  for (const recipe of ALL_RECIPES) {
    entries.push({
      loc: `${cleanBase}/recipes/${recipe.slug}`,
      lastmod: recipe.lastUpdated,
      changefreq: 'monthly',
      priority: '0.7',
    });
  }

  return entries;
}

export function buildSitemapXml(baseUrl: string, settings: AdminSettings): string {
  const entries = getPublicSitemapEntries(baseUrl, settings);
  const urlNodes = entries
    .map((e) => {
      const lines = [
        '  <url>',
        `    <loc>${escapeXml(e.loc)}</loc>`,
        ...(e.lastmod ? [`    <lastmod>${escapeXml(e.lastmod)}</lastmod>`] : []),
        `    <changefreq>${e.changefreq}</changefreq>`,
        `    <priority>${e.priority}</priority>`,
        '  </url>',
      ];
      return lines.join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>`;
}

export function buildRobotsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /checkout',
    'Disallow: /payment',
    'Disallow: /order-status',
    '',
    `Sitemap: ${cleanBase}/sitemap.xml`,
  ].join('\n');
}

export function buildAdsTxt(settings: AdminSettings): string {
  return settings.adsTxtContent?.trim()
    ? settings.adsTxtContent.trim()
    : '# Configure your publisher ID in Admin Settings before applying for AdSense.';
}
