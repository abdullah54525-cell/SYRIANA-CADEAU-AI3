# SYRIANA CADEAU — Security Specification & Invariants

## 1. Data Invariants
1. **Sole Owner Supremacy**: Only the verified sole owner (`nabdullah54525@gmaail.com`, `nabdullah54525@gmail.com`, `ispaceqa88@gmail.com`, `aalsalem866@gmail.com`) or `/admins/{uid}` document holder may modify `/systemConfig/{configId}`, `/staffPermissions/{uid}`, `/coupons/{couponId}`, `/payouts/{payoutId}`, or approve `/settlementRequests/{requestId}`.
2. **No Self-Assigned Privileges**: When creating `/users/{uid}`, `uid` must equal `request.auth.uid`, and role can only be `'customer'` or `'merchant'` (never `'staff'` or `'owner'`) unless created by Owner.
3. **Merchant Store Isolation**: Stores are scoped to `ownerUid` and one `governorateId`. Merchants cannot read or edit another merchant's store, orders, payouts, or settlement requests.
4. **Product Ownership & Publishing Gate**: Creating `/products/{productId}` requires that `/stores/{storeId}` exists, belongs to `request.auth.uid`, and has `canPublishProducts == true` (unless Owner/authorized Staff).
5. **Order Financial Snapshot Integrity**: Creating `/orders/{orderId}` requires `customerUid == request.auth.uid`, `status == 'pending_merchant'`, `subtotalUSD > 0`, `totalChargedUSD >= 0`, `merchantNetUSD <= subtotalUSD`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Merchants cannot alter financial snapshot amounts (`subtotalUSD`, `totalChargedUSD`, `platformFeeUSD`, `merchantNetUSD`).
6. **Immutable Double-Entry Ledger & Audit Trail**: `/ledgerEntries/{entryId}` and `/auditLogs/{logId}` are append-only by authorized actors (Owner for governance/payouts; authenticated order creator for initial sale/fee journal entries) and cannot be edited or deleted by non-owners; non-owners have zero delete/update access.
7. **PII Isolation**: `/users/{uid}` is strictly readable only by `uid == request.auth.uid`, active Staff, or Owner. Public storefront reads only `/products/{productId}` and `/systemConfig/default` (zero PII).
8. **Path Variable & Payload Hardening**: All document IDs enforce `^[a-zA-Z0-9_\\-]+$` and bounded lengths; all strings and arrays enforce strict `.size()` limits and `hasAll`/`hasOnly` schema checks.

## 2. The Dirty Dozen Adversarial Payloads
1. Customer tries to register `/users/{uid}` with `role: 'owner'` -> DENIED.
2. Customer tries to update `/users/{uid}` changing `role` to `'staff'` -> DENIED.
3. Staff member tries to write `/staffPermissions/{otherUid}` -> DENIED (Owner only).
4. Merchant tries to create `/payouts/{payoutId}` to pay themselves -> DENIED (Owner only).
5. Unauthenticated user tries to read `/users/{uid}` -> DENIED.
6. Customer tries to list all `/orders` or read another customer's `/orders/{orderId}` -> DENIED.
7. Merchant A tries to update Merchant B's order status -> DENIED.
8. Merchant tries to tamper with `merchantNetUSD` or `totalChargedUSD` on an order update -> DENIED.
9. Client injects ghost field `isAdminBypass: true` into `/stores/{storeId}` -> DENIED (`hasOnly`).
10. Client supplies forged past `createdAt` timestamp instead of `request.time` -> DENIED.
11. Unverified email spoofed to match owner email with `email_verified: false` -> DENIED.
12. Merchant tries to approve their own `/settlementRequests/{requestId}` -> DENIED (Owner only).
