# HashiTech — Kitchen Scale Measuring Spoon Scale Storefront & Admin System

A mobile-first, single-product US e-commerce web application for **HashiTech**, selling the **Kitchen Scale Measuring Spoon Scale** (`CJYD164583702BY`) with a mandatory manual-payment verification gate, US/CN warehouse routing, profit/margin simulator, admin order operations, original 1,400–2,000 word SEO measuring guides, gram-based recipes, and US legal/policy pages.

> **Current Mode Notice**: Firebase provisioning was declined during setup, so this build operates on a local browser-backed **`PrototypeDataStore`** (`localStorage` + in-memory fallback) with a persistent warning banner across all `/admin/*` views (`"Prototype storage — not secure, not for real orders."`). Replace the `DataStore` adapter before handling live customer orders or payments.

---

## Table of Contents
1. [Tech Stack & Key Directories](#tech-stack--key-directories)
2. [Local Development, Testing & Build](#local-development-testing--build)
3. [Single Source of Truth Configuration](#single-source-of-truth-configuration)
4. [Mandatory Payment Verification Gate](#mandatory-payment-verification-gate)
5. [Admin Setup Checklist Before Launch](#admin-setup-checklist-before-launch)
6. [Open Compliance & Legal Review Items](#open-compliance--legal-review-items)
7. [Complete List of Prototype Stubs & Limitations](#complete-list-of-prototype-stubs--limitations)
8. [Deploying & Migrating to Next.js App Router](#deploying--migrating-to-nextjs-app-router)

---

## Tech Stack & Key Directories

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, `react-router-dom` (clean path URLs via `BrowserRouter`), `lucide-react`, `qrcode.react`
- **Testing**: Vitest (`npm test`)

```text
src/
├── config/store.config.ts         # Single source of truth (price, SKUs, economics, routing, policies)
├── types/store.ts                 # Shared TypeScript interfaces for StoreConfig, Order, Review, UGC
├── data/
│   ├── DataStore.ts               # Storage-agnostic repository contract (swap for Firebase / SQL API)
│   ├── PrototypeDataStore.ts      # Prototype localStorage/memory implementation
│   ├── StoreContext.tsx           # Reactive storefront state + shopping bag context
│   └── AdminAuthContext.tsx       # Prototype Admin session context
├── lib/
│   ├── orderStateMachine.ts       # Server-style status transitions, tolerance/TXID checks, CJ export guard
│   ├── profitCalculator.ts        # Reference vs. Stress unit economics & breakeven CPA/price formulas
│   ├── cjExport.ts                # RFC-4180 CSV & CJ JSON payload builders guarded by assertCanExportToCj
│   ├── variantStock.ts            # US-first then CN warehouse routing & verification-anchored delivery window
│   ├── usStates.ts                # 50 US states + DC, ZIP validation, exclusive tax table calculator
│   ├── notifications.ts           # NotificationService interface & StubNotificationService template logs
│   └── seoFeeds.ts                # Generators for /sitemap.xml, /robots.txt, and /ads.txt
├── content/
│   ├── guides/                    # 7 original kitchen measuring & safety guides (1,440–1,800 words each)
│   └── recipes/                   # 5 gram-based recipes with US volume equivalents
├── components/                    # Layout, CartDrawer, ProductGallery, ProductReviewsSection, AdSlot, ConsentBanner, RouteSeoManager
└── pages/                         # Storefront, Checkout, Payment, Order Status, Admin Console, SEO Hub, Legal Pages
```

---

## Local Development, Testing & Build

```bash
# Install dependencies
npm install

# Run unit tests (Vitest)
npm test

# Type-check codebase
npm run lint

# Build production bundle
npm run build
```

Dev server runs on port `3000` (`npm run dev`).

---

## Single Source of Truth Configuration

All product specs, variant SKUs, Reference/Stress unit economics, warehouse routing (`US` checked first, then `CN`), payment verification SLA/hold windows, and return/defect policy numbers live in `/src/config/store.config.ts` and are overridable in `/admin/settings`.

- **Default Retail Price**: `$30.50` USD (`freeShippingToCustomer: true`)
- **Product Specs**: `500 g` max capacity, `0.1 g` precision, `dry & wet ingredient measurement`, removable spoon head, `1x CR2032 button battery`, package `250 × 200 × 40 mm (≈9.8 × 7.9 × 1.6 in)`
- **Unconfirmed Fields Policy**: `batteryIncluded`, `material`, `unitModes`, and `certifications` default to `null` and remain hidden on public pages until confirmed in Admin Settings.

---

## Mandatory Payment Verification Gate

1. Submitting `/checkout` creates an order in `PENDING_PAYMENT_VERIFICATION` (never confirmed immediately).
2. `/payment/:orderNo` displays dynamic USDT addresses (`TRC20` / `ERC20` / `BEP20`) with QR code or US Bank Transfer details from Admin Settings, a plain-text 48-hour hold window, and payment proof submission (TXID/reference + JPG/PNG/PDF upload `<= 10 MB`).
3. In `/admin/orders/:id`, an operator must check `proofChecked`, confirm `amountReceived` within tolerance (or supply an `overrideReason`), and verify there is no duplicate `txidOrRef` across orders before transitioning to `VERIFIED_READY_FOR_FULFILLMENT`.
4. `assertCanExportToCj(order)` throws an error unless `order.status === 'VERIFIED_READY_FOR_FULFILLMENT'` with a complete `VerificationRecord`.
5. Customer delivery estimates (`5–12 business days`) are computed strictly from `verifiedAt`, never `createdAt`.

---

## Admin Setup Checklist Before Launch

Visit `/admin/orders` (prototype login button provided on the Admin gate) and complete these items in `/admin/settings` and `/admin/products`:

1. **Store & Legal Identity**: Replace `[ADMIN: set]` placeholders for Domain, Support Email, Legal Entity Name, Business Mailing Address, and Governing US State.
2. **Manual Payment Destinations**: Add real USDT wallet addresses (`TRC20`, `ERC20`, `BEP20`) and/or US Bank Transfer account/routing details.
3. **Product Photography**: Upload real studio product images into the 6 gallery slots (currently neutral schematic placeholders).
4. **Confirmed Supplier Specs**: Confirm whether `1x CR2032` battery is included (`Yes` / `No`), plastic/metal materials, unit modes (`g / oz / ml`, etc.), and any safety certifications—only fill verified facts.
5. **CJ Variant IDs & Stock**: Map real CJdropshipping `cjVid` values and warehouse stock per color in `/admin/products`.
6. **Sales Tax Table**: Configure exclusive state tax rates for states where you have economic or physical sales tax nexus.
7. **AdSense Readiness (Optional)**: Leave `adSlotEnabled` OFF until you have an approved AdSense account; update `/ads.txt` only after receiving a publisher ID.

---

## Open Compliance & Legal Review Items

Consult qualified US legal, tax, and compliance professionals before accepting real customer orders:

1. **US Sales Tax Nexus & Collection**: Economic nexus thresholds vary by US state. Confirm where you must register, collect, and remit state/local sales tax rather than relying solely on a manual rate table.
2. **China-Origin Import Duties, Tariffs & Section 321**: Because default stock routes from `CN`, monitor current US Customs (CBP) de minimis / Section 321 rules, Section 301 tariffs, and brokerage fees; update `economics.buffers.dutiesAllowance` in config if landed costs change.
3. **CR2032 Button-Battery Regulations (Reese's Law / 16 CFR Part 1263 / UL 4200A)**: Consumer products powered by CR2032 coin-cell batteries sold in the US are subject to federal Reese's Law requirements (secure tool-required/child-resistant battery compartments and specific packaging/manual warning labels). Verify supplier compliance and test documentation before US retail distribution.
4. **Manual Crypto (USDT) & Bank Transfer Treatment**: Confirm FinCEN / state money-transmission guidance (merchant receiving direct payment for goods vs. intermediary), crypto accounting/fair-market-value tax basis reporting, and fraud/chargeback dispute procedures in your Terms & Refund Policy.
5. **Google AdSense & Merchant Center Compliance**: Applying for AdSense on a thin or single-product store requires high-value original editorial content (addressed via the 7 long-form guides and 5 recipes), transparent About/Contact/Privacy/Terms/Shipping/Refund pages, and real non-placeholder business contact details. Keep `adSlotEnabled` OFF until approved.
6. **Legal Document Review**: `/privacy-policy`, `/terms-of-service`, `/shipping-policy`, and `/refund-return-policy` contain clear review notices for governing law, CCPA/CPRA request handling, arbitration/dispute clauses, and RMA logistics.

---

## Complete List of Prototype Stubs & Limitations

- **`PrototypeDataStore` (`/src/data/PrototypeDataStore.ts`)**: Stores orders, uploaded proof files, reviews, UGC video slots, audit logs, stock alerts, and settings in browser `localStorage` (with in-memory fallback). Data does not sync across browsers/devices and is not protected by server-side access control.
- **Admin Authentication (`/src/data/AdminAuthContext.tsx`)**: Prototype session sign-in in the browser—no server-side JWT, password hashing, or role-based security rules.
- **CJdropshipping Fulfillment (`/src/pages/admin/AdminFulfillmentPage.tsx`, `/src/lib/cjExport.ts`)**: Generates RFC-4180 CSV downloads and JSON payloads verified against the order gate, while the live `"Send via CJ API"` button stays disabled with schema verification comments (`// verify against CJ developer docs before use`) until connected to a server-side proxy holding CJ API credentials.
- **Email / Notification Service (`/src/lib/notifications.ts`)**: `StubNotificationService` records formatted email templates in memory (`Notification Stub Log` visible in Admin Settings) rather than sending real SMTP/transactional emails.
- **Contact Form (`/src/pages/ContactPage.tsx`)**: Saves customer inquiries in browser `localStorage` rather than routing to a helpdesk or SMTP endpoint.
- **Technical Feeds (`/sitemap.xml`, `/robots.txt`, `/ads.txt`)**: Rendered dynamically inside the SPA router (`SeoFeedPages.tsx`) so settings changes reflect live. Production deployments must serve these as raw static files or server Route Handlers (`application/xml` and `text/plain`).
- **Product Media & UGC**: 6 product gallery slots display neutral schematic placeholders and 6 UGC slots stay hidden until the operator uploads real media.

---

## Deploying & Migrating to Next.js App Router

The codebase is intentionally decoupled for migration to server-rendered Next.js:

1. **Data Layer**: Implement `DataStore` (`/src/data/DataStore.ts`) against Firestore (using Firebase Admin/Client SDK + `firestore.rules`) or PostgreSQL/Cloud SQL via Next.js Server Actions / Route Handlers.
2. **Security Rules & Auth**: Replace `AdminAuthContext` with server-verified authentication (`admin` custom claims or session cookies) enforcing that only admins can write `VERIFIED_READY_FOR_FULFILLMENT` or read customer `orders`/`proofs`.
3. **Server-Rendered SEO**:
   - Move `RouteSeoManager.tsx` metadata logic into Next.js `generateMetadata` per route so `<title>`, `<meta>`, canonical, and `noindex` tags render on the initial HTML response.
   - Export `buildSitemapXml`, `buildRobotsTxt`, and `buildAdsTxt` from `/src/lib/seoFeeds.ts` inside `app/sitemap.ts`, `app/robots.ts`, and `app/ads.txt/route.ts`.
4. **CJ API & Email Webhooks**: Run CJdropshipping API requests and SMTP/Resend notifications strictly from server-side routes using environment secrets (`CJ_API_KEY`, `SMTP_URL`)—never expose keys to the browser.
