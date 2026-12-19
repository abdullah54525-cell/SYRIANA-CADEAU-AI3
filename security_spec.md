# SYRIANA CADEAU — Security Specification & Live Rules

Last reconciled: 2026-12-19  
Source of truth: `firestore.rules`, `storage.rules`, and the application services on `main`.

This document describes the currently enforced client-side security boundary. It is not a claim that the complete production commerce or payout backend exists.

## 1. Identity and privilege model

1. **Sole owner:** The owner identity recognized by the current Firestore and Storage rules is `abdullah54525@gmail.com`. The owner token must have `email_verified == true`. No alternate owner emails or runtime-operator identities are authorized by these rules.
2. **Staff privileges:** Only the owner may create, update, or delete `staffPermissions/{uid}` and `admins/{uid}`. Staff cannot grant themselves permissions.
3. **User registration:** A user may create only their own profile and may initially select `customer` or `merchant`. Profile updates by the user are limited to name, phone, residence location, and update timestamp; the user cannot change their role.
4. **Private user data:** `users/{uid}` contains personal contact/residence details. Reads are limited to the owner and that profile's user. General staff do not receive unrestricted user-profile reads.

## 2. Stores, directory profiles, and catalog

1. **Store registration:** The owner may create stores. Staff with `canAddStores` and authenticated merchant accounts may create only pending stores with product publishing and express verification disabled. Staff-created public directory profiles must be linked to the store created in the same batch and remain pending.
2. **Store approval:** Owner or staff with `canApproveStores` may change only the approved/suspended governance fields permitted by the rules. A merchant may update only its own permitted contact/name fields.
3. **Private store finance:** Payout account data belongs in `storePrivateFinance/{storeId}`, not public directory profiles. Reads are limited to owner, the store owner, or staff explicitly granted `canViewPayoutAccounts`.
4. **Public directory:** `storePublicProfiles/{storeId}` is public but restricted to the approved safe field allowlist. It must not contain payout account details, national IDs, or private contact records.
5. **Products:** Product reads are public. Merchant product creation requires ownership of an approved store with publishing enabled, matching owner UID and governorate/city, and valid product fields. Owner and catalog-authorized staff retain catalog moderation access.
6. **Images:** Storage writes require an image content type and a file smaller than 5 MB. Platform assets require owner or authorized catalog staff. Merchant product media requires an approved, publish-enabled store.

## 3. Orders and financial operations

1. **Order creation is intentionally disabled from browsers:** Firestore rules deny all client creates in `orders/{id}`. The legacy browser-side order function fails closed. Checkout remains disabled; no client may claim an order is paid.
2. **Order updates:** Owner and explicitly permitted staff may update only the allowed operational fields and status transitions. A merchant may update only its own order's permitted lifecycle fields. Financial totals, ownership, payment status, and audit fields are not client-editable.
3. **Trusted backend required:** Production order creation must use a trusted HTTPS/callable service that verifies Firebase ID tokens, recalculates prices from Firestore, validates stores/products/variants, creates a master order and independent store sub-orders idempotently, snapshots owner-configured commission settings, and writes audit events.
4. **Payout mutations are disabled from browsers:** `payouts/{id}` is read-limited, and all writes are denied by Firestore rules. The client-side payout execution function deliberately throws an unavailable message. Real payouts require a trusted server workflow, available-balance validation, idempotency, approvals, and an immutable ledger.
5. **Accounting expenses:** Owner or staff with `canManageAccounting` may create validated expense records. Staff writes must identify the authenticated staff UID/email and use an allowed category, positive bounded amount, and server timestamp. Only the owner may update or delete entries.

## 4. Support, chat, and staff requests

1. Support issue creation is limited to authenticated users creating their own report. Resolution is limited to owner or staff with `canResolveIssues` and a narrow status/note field allowlist.
2. Customer chat messages are restricted to the customer and the owner of the referenced store, with authorized management monitoring as specified by the channel rules. Internal management channels require their corresponding permissions.
3. Chat message edits are denied. Owner deletion requires a corresponding audit record in the same atomic write.
4. Staff activation requests may be created by the authenticated requester. Team managers may review pending requests only by changing the review status and review metadata. This does not grant staff permissions; only the owner can do that.

## 5. Verified validation coverage

The GitHub Actions validation workflow runs:
- TypeScript check and production build.
- Firestore Rules Unit Testing against Firestore and Storage emulators.
- Static order-safety, Syrian catalog, owner/staff authorization, merchant-registration, and server-upload authorization checks.
- Storage authorization tests against the emulators.

A passing CI run validates these automated checks. It does **not** replace authenticated end-to-end testing of the deployed site with real owner, merchant, and customer accounts.

## 6. Remaining production gates

- Deploy a trusted order API before enabling checkout.
- Implement and test master-order/sub-order transactions and independent merchant order lifecycles.
- Implement server-side payout ledger, approvals, execution, and audit trail before transferring merchant funds.
- Verify Google OAuth authorized domains and OAuth client configuration in Firebase/Google Cloud; repository changes alone cannot complete provider-console setup.
- Run real-account end-to-end tests after backend and provider configuration are available.

**Safety rule:** Do not weaken Firestore or Storage rules, enable browser-side order/payout writes, or represent payment as complete to work around missing backend services.
