import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { formatCurrency } from '../config/store.config';
import { getGuideBySlug } from '../content/guides';
import { getRecipeBySlug } from '../content/recipes';
import { useStore } from '../data/StoreContext';
import { resolveSiteOrigin } from '../lib/seoFeeds';

function upsertMetaTag(
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attrName}="${attrValue}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export const RouteSeoManager: React.FC = () => {
  const { pathname, hash } = useLocation();
  const { settings } = useStore();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'auto' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  useEffect(() => {
    const storeName = settings.store.name;
    const priceFormatted = formatCurrency(
      settings.product.price,
      settings.store.currency,
      settings.store.locale
    );
    const origin = resolveSiteOrigin(settings.store.domain);
    const canonicalUrl = `${origin}${pathname === '/' ? '/' : pathname}`;

    let title = `${storeName} — ${settings.product.name}`;
    let description = `Shop the ${settings.product.name} (${priceFormatted}) with 500 g capacity, 0.1 g precision, dry & wet measurement, and removable spoon head.`;
    let robots = 'index, follow';

    const isPrivateRoute =
      pathname.startsWith('/admin') ||
      pathname === '/checkout' ||
      pathname.startsWith('/payment') ||
      pathname === '/order-status';

    if (isPrivateRoute) {
      robots = 'noindex, nofollow';
    }

    if (pathname === '/' || pathname.startsWith('/product/')) {
      title = `${storeName} — ${settings.product.name} (${priceFormatted})`;
      description = `Measure dry and wet kitchen ingredients to 0.1 g (up to 500 g) straight from the jar. Removable spoon head, CR2032 powered, free US shipping.`;
    } else if (pathname === '/guides') {
      title = `Kitchen Measuring & Care Guides — ${storeName}`;
      description = `Seven practical guides on using a 0.1 g spoon scale, grams-vs-cups baking conversions, liquid density, coffee dosing, and CR2032 battery care.`;
    } else if (pathname.startsWith('/guides/')) {
      const slug = pathname.replace('/guides/', '').split('/')[0];
      const guide = getGuideBySlug(slug);
      if (guide) {
        title = `${guide.title} — ${storeName}`;
        description = guide.description;
      }
    } else if (pathname === '/recipes') {
      title = `Gram-Based Kitchen Recipes — ${storeName}`;
      description = `Five repeatable kitchen recipes measured in grams with approximate US cup equivalents for pancakes, vinaigrette, simple syrup, spice rub, and cold brew.`;
    } else if (pathname.startsWith('/recipes/')) {
      const slug = pathname.replace('/recipes/', '').split('/')[0];
      const recipe = getRecipeBySlug(slug);
      if (recipe) {
        title = `${recipe.title} — ${storeName}`;
        description = recipe.description;
      }
    } else if (pathname === '/faq') {
      title = `Frequently Asked Questions — ${storeName}`;
      description = `Answers on 0.1 g precision, removable spoon cleaning, CR2032 button-battery safety, manual payment verification, US shipping windows, and returns.`;
    } else if (pathname === '/about') {
      title = `About ${storeName} — Single-Product Kitchen Precision`;
      description = `Learn why ${storeName} focuses on one reliable measuring spoon scale with transparent manual payment verification and fulfillment.`;
    } else if (pathname === '/contact') {
      title = `Contact Support — ${storeName}`;
      description = `Reach ${storeName} support for order verification questions, return or defect claims, UGC clip submissions, and privacy requests.`;
    } else if (pathname === '/privacy-policy') {
      title = `Privacy Policy & CCPA/CPRA Notice — ${storeName}`;
      description = `How ${storeName} handles customer order details, payment proof files, cookie preferences, and California CCPA/CPRA privacy rights.`;
    } else if (pathname === '/terms-of-service') {
      title = `Terms of Service — ${storeName}`;
      description = `Terms governing ${storeName} purchases, manual payment verification, product safety disclaimers, and US customer obligations.`;
    } else if (pathname === '/shipping-policy') {
      title = `Shipping Policy & Delivery Windows — ${storeName}`;
      description = `US shipping rates, warehouse routing, 1–3 business day processing after payment verification, and 5–12 business day estimated delivery.`;
    } else if (pathname === '/refund-return-policy') {
      title = `Refund & Return Policy — ${storeName}`;
      description = `${settings.policies.returnWindowDays}-day return window, ${settings.policies.defectClaimDays}-day defect claims, and manual USDT/US bank refund procedures.`;
    } else if (pathname === '/checkout') {
      title = `Checkout — ${storeName}`;
      description = `Enter your US shipping address and choose USDT or US Bank Transfer to submit your ${storeName} order.`;
    } else if (pathname.startsWith('/payment/')) {
      title = `Payment Instructions — ${storeName}`;
      description = `Complete your manual payment and submit proof for verification within ${settings.payments.paymentHoldHours} hours.`;
    } else if (pathname === '/order-status') {
      title = `Track Order Status — ${storeName}`;
      description = `Check manual payment verification progress, warehouse status, and tracking updates for your ${storeName} order.`;
    } else if (pathname.startsWith('/admin')) {
      title = `Admin Console — ${storeName}`;
      description = `${storeName} internal operations and order verification console.`;
    }

    document.title = title;
    upsertMetaTag('name', 'description', description);
    upsertMetaTag('name', 'robots', robots);
    upsertMetaTag('property', 'og:title', title);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:site_name', storeName);
    upsertMetaTag('name', 'twitter:title', title);
    upsertMetaTag('name', 'twitter:description', description);
    upsertCanonical(canonicalUrl);
  }, [pathname, settings]);

  return null;
};
