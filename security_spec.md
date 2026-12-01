# HashiTech Firestore Security Specification

## 1. Data Invariants
1. **Orders PII Isolation**: Full `orders/{orderId}` documents contain customer email, phone, and street address. Only authenticated, verified admins (`isAdmin()`) may `get` or `list` `/orders/*`.
2. **Checkout Integrity**: New orders created by customers MUST start in `PENDING_PAYMENT_VERIFICATION` with `verification == null`, `verifiedAt == null`, `trackingNumber == null`, `cjOrderId == null`, and `proof == null`.
3. **Verification Gate**: Only `isAdmin()` may transition an order to `VERIFIED_READY_FOR_FULFILLMENT`, `SUBMITTED_TO_CJ`, `SHIPPED`, `DELIVERED`, `PAYMENT_REJECTED`, or `ON_HOLD_STOCK`. Customers may only update `proof`, `status` (to `PENDING_PAYMENT_VERIFICATION`), and `updatedAt`/`serverUpdatedAt` while the order is in `PENDING_PAYMENT_VERIFICATION` or `PAYMENT_NEEDS_INFO`.
4. **Terminal State Locking**: Once an order reaches `PAYMENT_REJECTED`, `EXPIRED_CANCELLED`, `REFUNDED`, or `CANCELLED`, its `status` cannot be changed.
5. **Non-PII Payment & Status Projections**:
   - `/payment_sessions/{orderNo}` stores zero PII (no email, phone, name, or street address) so `/payment/:orderNo` works without exposing customer data.
   - `/order_status_lookups/{lookupHash}` is keyed by the 64-char SHA-256 hex of `ORDER_NO:email` and omits street address, phone, full name, and email. Neither projection permits public `list` queries.
6. **Review Moderation & PII Scrubbing**: Public `reviews` list/get queries are restricted to `status == 'approved'`. New customer reviews must start with `status == 'pending'` and never store email PII.
7. **Admin-Only Catalog & Settings Mutation**: Only `isAdmin()` can create or update `/settings/store_settings`, `/variants/{variantId}`, or `/ugc/{slotId}`.
8. **Append-Only Audit Logs**: `/audit_logs/{logId}` denies all updates and deletes.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Verify Order**: Customer updates `/orders/{id}` setting `status: "VERIFIED_READY_FOR_FULFILLMENT"` -> DENIED (only `isAdmin()` may set verified/fulfillment statuses).
2. **Order PII Enumeration**: Unauthenticated user calls `list` on `/orders` -> DENIED (`allow list: if isAdmin()`).
3. **Unauthenticated Order Read**: Unauthenticated user calls `get` on `/orders/{id}` -> DENIED (`allow get: if isAdmin()`).
4. **Ghost Field Shadow Write on Order Create**: Checkout payload includes `isAdminOverride: true` -> DENIED (`keys().hasOnly(...)`).
5. **Payment Session Hijack / Amount Tampering**: Customer updates `/payment_sessions/{orderNo}` changing `totalUsd: 0.01` -> DENIED (`affectedKeys().hasOnly(['proof', 'status', 'updatedAt', 'serverUpdatedAt'])`).
6. **Admin Wallet Hijack**: Unauthenticated user updates `/settings/store_settings` changing `payments.usdt.walletAddresses` -> DENIED (`isAdmin()` required).
7. **Variant Price Manipulation**: Unauthenticated user updates `/variants/black` setting `priceOverride: 0.01` -> DENIED (`isAdmin()` required).
8. **Self-Approve Review**: Customer creates `/reviews/{id}` with `status: "approved"` -> DENIED (`incoming().status == 'pending'` enforced).
9. **Pending Review Scraping**: Public user lists `/reviews` without `where('status', '==', 'approved')` -> DENIED (`allow list: if isAdmin() || existing().status == 'approved'`).
10. **Admin Self-Promotion**: Arbitrary signed-in user writes `/admins/{uid}` -> DENIED (only bootstrapped verified owner email may self-register).
11. **Unverified Admin Email Spoof**: User with `email == 'hashimartxoutlet@gmail.com'` and `email_verified == false` attempts admin write -> DENIED (`email_verified == true` required).
12. **Oversized File / ID Poisoning**: User creates `/files/{200-char-id}` or `dataUrl` > 950KB -> DENIED (`isValidId` and `dataUrl.size() <= 950000`).
