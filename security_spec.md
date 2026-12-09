# SYRIANA CADEAU — Security Specification & Invariants

## 1. Data Invariants
1. **Sole Owner Supremacy**: Only the sole owner (`nabdullah54525@gmaail.com` / `nabdullah54525@gmail.com` and runtime operator `ispaceqa88@gmail.com`) may grant/revoke `/staffPermissions/{uid}` or execute `/payouts/{payoutId}` transfers.
2. **No Self-Assigned Privileges**: When creating `/users/{uid}`, a user may ONLY set `role: 'customer'` or `role: 'merchant'` (never `'staff'` or `'owner'`), and `uid` must equal `request.auth.uid`.
3. **Store Scoped to Owner & Governorate**: Creating `/stores/{storeId}` requires `ownerUid == request.auth.uid` (unless created by Owner or Staff with `canAddStores == true`), `status == 'pending'` (unless Owner/authorized Staff creates it), and `totalSalesUSD == 0 && totalPaidOutUSD == 0 && orderCount == 0`.
4. **Product Ownership & Governorates**: Creating `/products/{productId}` requires that the referenced `storeId` exists in `/stores/{storeId}`, has `ownerUid == request.auth.uid`, and `canPublishProducts == true` (or Owner).
5. **Order Financial Integrity**: Creating `/orders/{orderId}` requires `customerUid == request.auth.uid`, `status == 'pending_merchant'`, `subtotalUSD > 0`, and `merchantNetUSD <= subtotalUSD`. Merchants may only update their own store's orders (`accepted`, `preparing`, `out_for_delivery`, `delivered`, `rejected`) and cannot alter `subtotalUSD`, `customerUid`, or `paymentStatus`.
6. **PII Isolation**: `/users/{uid}` contains email, phone, and residenceLocation and is readable ONLY by `uid == request.auth.uid` or Owner. Merchant bank IBAN / Sham Cash inside `/stores/{storeId}`: public storefront reads `/products/{productId}` (zero PII!) while `/stores/{storeId}` full doc (with IBAN/Sham Cash) is readable by the store's `ownerUid`, authorized Staff, or Owner. Wait — to let customers browse stores cleanly without leaking IBAN/Sham Cash PII, we keep public store browsing via `/products` (which has `storeId`, `storeName`, `governorateId`, `category`) AND restrict `/stores/{storeId}` reads to the store owner, authorized Staff, and Owner!

## 2. Dirty Dozen Adversarial Payloads
1. Customer tries to register `/users/{uid}` with `role: 'owner'` -> DENIED.
2. Customer tries to update `/users/{uid}` to change `role` to `'staff'` -> DENIED.
3. Staff member tries to write `/staffPermissions/{otherUid}` -> DENIED (Owner only).
4. Merchant tries to create `/payouts/{payoutId}` to pay themselves -> DENIED (Owner only).
5. Unauthenticated user tries to read `/users/{uid}` -> DENIED.
6. Customer tries to read another customer's `/orders/{orderId}` -> DENIED.
7. Merchant A tries to accept/reject Merchant B's order -> DENIED.
8. Merchant tries to update order `subtotalUSD` or `merchantNetUSD` -> DENIED.
9. Client injects ghost field `isAdminBypass: true` on `/stores/{storeId}` -> DENIED (`hasOnly`).
10. Client submits 1MB junk string in `storeId` path variable -> DENIED (`isValidId`).
11. Client supplies forged past `createdAt` timestamp instead of `request.time` -> DENIED.
12. Staff without `canRemoveStores == true` tries to delete a store -> DENIED.