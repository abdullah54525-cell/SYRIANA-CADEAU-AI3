# Secure order backend — deployment gate

## Current enforced state

- Firestore Rules deny all client-side creates in `/orders/{id}`.
- The legacy browser-side `createGiftOrder` function now fails closed. It does not write to Firestore and no longer calculates the former hard-coded 10% commission.
- Checkout remains disabled. No payment details are collected and no order is represented as paid.
- The application is currently deployed as Firebase Hosting + Firestore Rules. The existing deployment workflow does not deploy a trusted order API.

## Required production architecture

A trusted HTTPS/callable backend must authenticate the Firebase ID token and derive the customer UID from the verified token. It must ignore all client-supplied prices, merchant IDs, store names, commission amounts, and payment statuses.

For each submitted cart line, the backend must:

1. Validate payload size, quantity bounds, required recipient and delivery fields, and idempotency key.
2. Re-read every product and store from Firestore; require active products and approved stores; verify product/store ownership, governorate, city, and selected size/variant.
3. Group validated lines by store and calculate each sub-order subtotal using the current authoritative product prices.
4. Read the owner-managed commission configuration on the server. Apply the approved tiered merchant commission (3% through $100; 2.5% above $100 through $200; 2% above $200 through $500; 1% above $500 through $1,000; owner-configured rate above $1,000). Do not hard-code a customer fee until the owner sets one.
5. Persist a single master order and one independent sub-order per store in a Firestore transaction or equivalent idempotent transaction design. Save a commission/configuration snapshot on each order so later settings changes affect only new orders.
6. Keep payment status explicitly unpaid/unconfigured while the payment provider is disabled. Never mark paid from a browser request.
7. Write an immutable audit event and return only safe order references to the customer.

## Merchant and order lifecycle controls

- A merchant may act only on its own sub-orders.
- A rejection by one store must not cancel other stores' sub-orders.
- Status changes must follow the allowed state machine and be server-validated; clients must not edit totals, fees, ownership, payment state, or audit fields.
- Store delivery remains the store's responsibility; no central courier fleet is assumed.

## Deployment prerequisites (blocking)

The current Firebase project is on Spark and its billing account is not in good standing. Deploying Firebase Cloud Functions or another production backend is therefore blocked until billing is restored or an approved backend host is provisioned. After that, add and test the trusted backend, deploy it, restrict client order writes permanently, and only then consider enabling checkout.

## Regression check

Run `npm run test:order-safety` and `npm run lint` plus `npm run build`. The static safety check does not replace Firebase Emulator rule tests or authenticated end-to-end tests against the deployed backend.
