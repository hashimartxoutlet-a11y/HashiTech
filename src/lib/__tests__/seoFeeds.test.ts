import { describe, expect, it } from 'vitest';
import { DEFAULT_ADMIN_SETTINGS } from '../../config/store.config';
import {
  buildAdsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  resolveSiteOrigin,
} from '../seoFeeds';

describe('seoFeeds', () => {
  it('resolves configured domain cleanly and falls back when placeholder', () => {
    expect(resolveSiteOrigin('[ADMIN: set]')).toBe('https://example.com');
    expect(resolveSiteOrigin('hashitech.com')).toBe('https://hashitech.com');
    expect(resolveSiteOrigin('https://store.hashitech.com/')).toBe(
      'https://store.hashitech.com'
    );
  });

  it('builds sitemap.xml including all guides/recipes/legal pages and excluding private paths', () => {
    const xml = buildSitemapXml('https://hashitech.com', DEFAULT_ADMIN_SETTINGS);
    expect(xml).toContain('https://hashitech.com/product/kitchen-scale-measuring-spoon-scale');
    expect(xml).toContain('https://hashitech.com/guides/how-to-use-kitchen-spoon-scale');
    expect(xml).toContain('https://hashitech.com/recipes/fluffy-pancakes');
    expect(xml).toContain('https://hashitech.com/privacy-policy');
    expect(xml).toContain('https://hashitech.com/refund-return-policy');

    expect(xml).not.toContain('/admin');
    expect(xml).not.toContain('/checkout');
    expect(xml).not.toContain('/payment');
    expect(xml).not.toContain('/order-status');
  });

  it('builds robots.txt disallowing private transactional and admin routes', () => {
    const robots = buildRobotsTxt('https://hashitech.com');
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Disallow: /checkout');
    expect(robots).toContain('Disallow: /payment');
    expect(robots).toContain('Disallow: /order-status');
    expect(robots).toContain('Sitemap: https://hashitech.com/sitemap.xml');
  });

  it('reads ads.txt dynamically from AdminSettings', () => {
    const custom = {
      ...DEFAULT_ADMIN_SETTINGS,
      adsTxtContent: 'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0',
    };
    expect(buildAdsTxt(custom)).toContain('pub-0000000000000000');
  });
});
