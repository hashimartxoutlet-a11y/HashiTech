import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../data/StoreContext';
import { CartDrawer } from './CartDrawer';
import { ConsentBanner } from './ConsentBanner';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, cartCount, openCart } = useStore();
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isNavActive = (prefix: string) =>
    prefix === '/product'
      ? pathname === '/' || pathname.startsWith('/product')
      : pathname === prefix || pathname.startsWith(`${prefix}/`);

  const [procMin, procMax] = settings.fulfillment.processingDays;
  const [delMin, delMax] = settings.fulfillment.customerFacingWindowBusinessDays;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-zinc-900">
      {/* 1. Config-driven truthful announcement bar */}
      <div className="bg-zinc-900 text-zinc-100 px-4 py-2 text-center text-xs tracking-wide">
        {settings.store.freeShippingToCustomer ? (
          <span>
            Free US shipping · Ships in {procMin}–{procMax} business days after payment verification · Est.{' '}
            {delMin}–{delMax} business days delivery
          </span>
        ) : (
          <span>
            US shipping · Ships in {procMin}–{procMax} business days after payment verification
          </span>
        )}
      </div>

      {/* 2. Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#FAF8F5]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0"
          >
            {settings.store.name}
          </Link>

          {/* Zone 2: 4-5 concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600"
            aria-label="Primary navigation"
          >
            <Link
              to="/product/kitchen-scale-measuring-spoon-scale"
              className={`hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                isNavActive('/product') ? 'text-teal-800 font-semibold underline' : ''
              }`}
            >
              Spoon Scale
            </Link>
            <Link
              to="/guides"
              className={`hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                isNavActive('/guides') ? 'text-teal-800 font-semibold underline' : ''
              }`}
            >
              Guides
            </Link>
            <Link
              to="/recipes"
              className={`hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                isNavActive('/recipes') ? 'text-teal-800 font-semibold underline' : ''
              }`}
            >
              Recipes
            </Link>
            <Link
              to="/faq"
              className={`hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                isNavActive('/faq') ? 'text-teal-800 font-semibold underline' : ''
              }`}
            >
              FAQ
            </Link>
            <Link
              to="/order-status"
              className={`hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                isNavActive('/order-status') ? 'text-teal-800 font-semibold underline' : ''
              }`}
            >
              Track Order
            </Link>
          </nav>

          {/* Zone 3: 1 primary action (Bag / Buy CTA) + mobile menu toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={openCart}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Bag</span>
              {cartCount > 0 && (
                <span className="font-mono tabular-nums">({cartCount})</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:text-zinc-900"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-zinc-200 bg-white px-4 py-4 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col space-y-2 text-sm font-medium text-zinc-700">
              <Link
                to="/product/kitchen-scale-measuring-spoon-scale"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 hover:bg-zinc-50"
              >
                Spoon Scale
              </Link>
              <Link
                to="/guides"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 hover:bg-zinc-50"
              >
                Guides
              </Link>
              <Link
                to="/recipes"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 hover:bg-zinc-50"
              >
                Recipes
              </Link>
              <Link
                to="/faq"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 hover:bg-zinc-50"
              >
                FAQ
              </Link>
              <Link
                to="/order-status"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 hover:bg-zinc-50"
              >
                Track Order
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-zinc-200 bg-[#F2EFE9] text-zinc-700">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <Link
                to="/"
                className="font-display text-lg font-bold tracking-tight text-zinc-900"
              >
                {settings.store.name}
              </Link>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Precision kitchen measuring tools designed for everyday home baking, coffee dosing,
                and recipe accuracy.
              </p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Not intended for medication, precious metals/jewelry, or commercial trade use.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-zinc-900">Store</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    to="/product/kitchen-scale-measuring-spoon-scale"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Kitchen Spoon Scale
                  </Link>
                </li>
                <li>
                  <Link
                    to="/checkout"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Checkout
                  </Link>
                </li>
                <li>
                  <Link
                    to="/order-status"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Track Order
                  </Link>
                </li>
                <li>
                  <Link
                    to="/admin/orders"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Admin Portal
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-zinc-900">Kitchen Resources</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    to="/guides"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Measuring Guides
                  </Link>
                </li>
                <li>
                  <Link
                    to="/recipes"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Gram-Based Recipes
                  </Link>
                </li>
                <li>
                  <Link
                    to="/faq"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Frequently Asked Questions
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    About Us
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-zinc-900">Legal & Policies</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    to="/shipping-policy"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Shipping Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/refund-return-policy"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Refund &amp; Return Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/privacy-policy"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms-of-service"
                    className="hover:text-zinc-900 hover:underline underline-offset-4"
                  >
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-zinc-300/70 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              &copy; {new Date().getFullYear()} {settings.store.name}. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/privacy-policy#your-privacy-choices"
                className="hover:text-zinc-900 underline underline-offset-2"
              >
                Do Not Sell or Share My Personal Information
              </Link>
              <span aria-hidden="true">·</span>
              <span>US Orders · Manual Payment Verification</span>
            </div>
          </div>
        </div>
      </footer>

      <ConsentBanner />
      <CartDrawer />
    </div>
  );
};
