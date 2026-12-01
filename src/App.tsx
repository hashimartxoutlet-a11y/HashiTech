import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RouteSeoManager } from './components/RouteSeoManager';
import { AdminAuthProvider } from './data/AdminAuthContext';
import { StoreProvider } from './data/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AdminFulfillmentPage } from './pages/admin/AdminFulfillmentPage';
import { AdminOrderDetailPage } from './pages/admin/AdminOrderDetailPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminProfitPage } from './pages/admin/AdminProfitPage';
import { AdminReviewsPage } from './pages/admin/AdminReviewsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminUgcPage } from './pages/admin/AdminUgcPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { FaqPage } from './pages/FaqPage';
import { GuideDetailPage } from './pages/GuideDetailPage';
import { GuidesIndexPage } from './pages/GuidesIndexPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrderStatusPage } from './pages/OrderStatusPage';
import { PaymentInstructionPage } from './pages/PaymentInstructionPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ProductLandingPage } from './pages/ProductLandingPage';
import { RecipeDetailPage } from './pages/RecipeDetailPage';
import { RecipesIndexPage } from './pages/RecipesIndexPage';
import { RefundReturnPolicyPage } from './pages/RefundReturnPolicyPage';
import { AdsTxtPage, RobotsTxtPage, SitemapPage } from './pages/SeoFeedPages';
import { ShippingPolicyPage } from './pages/ShippingPolicyPage';
import { TermsOfServicePage } from './pages/TermsOfServicePage';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-zinc-900">Something went wrong</h1>
          <p className="text-sm text-zinc-600">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AdminAuthProvider>
        <StoreProvider>
          <BrowserRouter>
            <RouteSeoManager />
            <Layout>
              <Routes>
                {/* Phase 1 Public Storefront */}
                <Route path="/" element={<ProductLandingPage />} />
                <Route
                  path="/product/kitchen-scale-measuring-spoon-scale"
                  element={<ProductLandingPage />}
                />

                {/* Phase 2 Checkout & Order Tracking */}
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/payment/:orderNo" element={<PaymentInstructionPage />} />
                <Route path="/order-status" element={<OrderStatusPage />} />

                {/* Phase 3 Admin Backend */}
                <Route path="/admin" element={<Navigate to="/admin/orders" replace />} />
                <Route path="/admin/orders" element={<AdminOrdersPage />} />
                <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
                <Route path="/admin/fulfillment" element={<AdminFulfillmentPage />} />
                <Route path="/admin/products" element={<AdminProductsPage />} />
                <Route path="/admin/profit" element={<AdminProfitPage />} />
                <Route path="/admin/reviews" element={<AdminReviewsPage />} />
                <Route path="/admin/ugc" element={<AdminUgcPage />} />
                <Route path="/admin/settings" element={<AdminSettingsPage />} />

                {/* Phase 4 SEO Content Hub */}
                <Route path="/guides" element={<GuidesIndexPage />} />
                <Route path="/guides/:slug" element={<GuideDetailPage />} />
                <Route path="/recipes" element={<RecipesIndexPage />} />
                <Route path="/recipes/:slug" element={<RecipeDetailPage />} />
                <Route path="/faq" element={<FaqPage />} />

                {/* Phase 5 Legal & Technical SEO */}
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms-of-service" element={<TermsOfServicePage />} />
                <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
                <Route path="/refund-return-policy" element={<RefundReturnPolicyPage />} />
                <Route path="/sitemap.xml" element={<SitemapPage />} />
                <Route path="/robots.txt" element={<RobotsTxtPage />} />
                <Route path="/ads.txt" element={<AdsTxtPage />} />

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </StoreProvider>
      </AdminAuthProvider>
    </AppErrorBoundary>
  );
}
