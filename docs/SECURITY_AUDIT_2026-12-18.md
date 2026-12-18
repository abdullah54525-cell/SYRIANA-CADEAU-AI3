# SYRIANA CADEAU — Security & Integration Audit
Date: 2026-12-18
Audited ref: pre-backend-integration-backup
Audited commit: 050bb2c302615d1fc139fa439e45275c3e168efb

## Scope
Reviewed Firestore rules, Storage rules, Firebase configuration, authentication/profile handling, store registration, order lifecycle, payout/accounting functions, server.ts, deployment workflows, and the existing order-safety check.

This is a static source review. No production database, Firebase rules, secrets, or deployed services were changed by this audit.

## Verified positive controls
- Firestore denies all browser-side creates in /orders.
- Legacy createGiftOrder fails closed.
- Cart UI explicitly says payment is not enabled and does not claim orders are paid.
- Owner email in src/firebase.ts matches the owner email check in firestore.rules and storage.rules: abdullah54525@gmail.com.
- staffPermissions writes and payout document writes are owner-only in Firestore rules.
- The latest GitHub Actions validation on the audited backup branch passed TypeScript check, Vite build, and the static order-safety check.

## Findings

### Critical — Staff store creation flow conflicts with Firestore rules
- StaffPortal.handleStaffAddStore calls registerMerchantStore with autoApprove: true.
- registerMerchantStore therefore attempts to create a store with status=approved, canPublishProducts=true, expressVerified=true.
- Firestore rules permit non-owner staff with canAddStores to create only pending stores with publishing and express verification disabled.
- The same batch creates storePublicProfiles/{storeId}; its rule only permits non-owner creation when the authenticated user is the store owner. A staff member creating a store for another merchant will not satisfy that condition.
- Result: the staff add-store flow is expected to fail under the current rules.
- Fix requires aligning the UI to create pending stores and deliberately extending the public-profile rule for authorized canAddStores staff, with emulator tests before deployment.

### High — Excessive access to customer profile PII
- firestore.rules allows any active staff member to read any /users/{uid} document.
- User documents contain email, phone, and residenceLocation.
- The security specification says these documents should be readable only by the user and Owner, so implementation and specification conflict.
- Recommended: restrict reads to Owner/self unless a documented role-specific need is demonstrated. Do not expose full user documents to general staff.

### High — Payout execution is client-authored and insufficiently constrained
- executeOwnerPayoutTransfer constructs payout amount and reference from client parameters, then atomically writes a payout and increments stores.totalPaidOutUSD.
- Firestore limits payout writes to Owner, which is a useful access gate, but there is no server-side balance check, positive/finite amount check, maximum payable amount check, idempotency key, or immutable settlement ledger in this flow.
- A trusted server-side payout workflow and ledger are required before real merchant funds are processed. Keep real payouts disabled until then.

### High — Security specification contains stale owner identities and mismatched claims
- security_spec.md lists several inconsistent/incorrect owner email addresses.
- It also describes storage of merchant payout details inside store documents, while the current design uses storePrivateFinance.
- It describes user profile reads as Owner/self only, while current Firestore rules also allow staff.
- Treat this document as stale; update it after the intended access model is confirmed. The actual owner identity in the current source rules is consistent.

### Medium — Staff requests are broadly mutable
- staffRequests allows users to create their own request, but allows Owner or canManageTeam staff to update the document without field-level restrictions.
- This does not itself grant staffPermissions (those writes remain Owner-only), but it permits authorized team managers to change request fields beyond review status.
- Restrict updates to status/review metadata and validate allowed transitions.

### Medium — Order state changes remain browser-originated
- Merchant and permitted staff clients update order status directly in Firestore.
- Rules restrict affected fields and allowed status progression, which is better than unrestricted writes.
- For a multi-store master-order/sub-order model, move lifecycle transitions to a trusted server so cross-order invariants, audit events, and one-store-rejection independence are enforced atomically.

### Medium — Current CI does not run Firestore Emulator rules tests
- firestore.rules.test.ts is a TypeScript test-case matrix, not a configured Firebase Rules Unit Testing suite.
- validate.yml currently runs TypeScript, build, and scripts/verify-order-safety.mjs only.
- Passing CI confirms compile/build and static fail-closed checks; it does not prove Firestore rules behavior against adversarial requests.

### Informational — server.ts is not deployed by the current Firebase Hosting workflow
- server.ts contains Express AI endpoints and a local-disk upload route without Firebase ID-token authorization.
- The Firebase deployment workflow deploys Hosting and Firestore rules only; GitHub Pages deploys a static build.
- Do not expose server.ts as a public production API until authentication, authorization, upload quotas, durable object storage, and abuse controls are implemented.

## Deployment gates
1. Keep checkout and real payouts disabled.
2. Add Firebase Emulator-based rules tests and run them in CI.
3. Fix staff store registration and profile PII access on a working branch; verify with tests.
4. Implement a trusted Cloudflare Worker API using Firebase ID-token verification and server-side authorization.
5. Implement order master/sub-order transactions, idempotency, audit log, and authoritative commission snapshots.
6. Implement payout ledger and approval/execution state machine on the server.
7. Deploy only after authenticated end-to-end tests pass.

## Changes made during this audit
- Created this report on the isolated branch `security-hardening-phase1`.
- No runtime source, Firestore rules, Storage rules, production data, or secrets were changed.
