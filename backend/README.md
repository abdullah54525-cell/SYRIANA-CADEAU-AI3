# SYRIANA CADEAU trusted order API

This is a separate Node.js service. It is not served by Firebase Hosting and must be deployed to a trusted Node host (for example Cloud Run) before the browser can use it.

## Security model
- Verifies Firebase ID tokens (including revocation) and derives the customer UID from the verified token.
- Re-reads customer profile, products, stores, and commission configuration from Firestore using Firebase Admin SDK.
- Ignores client prices, store names, merchant UIDs, fee values, payment status, and order totals.
- Creates one `masterOrders` document, one independent `orders` document per store, an idempotency record, and an audit event in one Firestore transaction.
- Replays the original safe response for a repeated idempotency key.
- Keeps every order `paymentStatus: pending_payment_setup` and `paymentMethod: not_configured`. This API does not charge or mark payment as paid.
- Existing Firestore rules must continue denying browser-side order creation.

## Owner commission configuration

The verified owner can set the above-$1,000 commission rate through `POST /v1/admin/commission` using a Firebase ID token. Body: `{ "above1000Rate": 0.01, "version": "v1" }`. The endpoint is restricted to the verified owner email `abdullah54525@gmail.com`, bounds the rate to 0–20%, and writes an audit event.

## Required server configuration
- `FIREBASE_PROJECT_ID=syriana-cadeau-ai3`
- Application Default Credentials with a service account authorized for Firestore, or `FIREBASE_SERVICE_ACCOUNT_JSON` as a secret containing the service-account JSON.
- `ALLOWED_ORIGINS` as a comma-separated exact origin allowlist.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` as Render environment variables. Keep the API secret server-side only; never add it to Vite variables, source control, or the browser.
- Firestore document `platformSettings/commission` with `above1000Rate` as a decimal fraction (for example `0.01`) and optional `version`. Orders above $1,000 fail closed until this owner-managed rate exists. The existing tier schedule for lower amounts is 3%, 2.5%, 2%, and 1%.

The service account key must never be committed to the repository or sent in chat. Prefer workload identity / application default credentials on the hosting provider.

## Connect the deployed API to the website

After Render creates the service, copy its HTTPS service URL into the GitHub repository variable named `VITE_ORDER_API_URL` (Settings → Secrets and variables → Actions → Variables). Do not store this public URL as a secret. Both Firebase Hosting and GitHub Pages build workflows read that variable and will rebuild the site after the next push or manual workflow run. Until it is set, the checkout form remains disabled by design.

## Run and test
```sh
cd backend
npm install
npm test
npm start
```

Health: `GET /healthz`

Image upload signing: `POST /v1/media/signature` with a Firebase ID token and `{ "area": "catalog" | "content" | "products", "entityId": "...", "storeId": "..." }`. The server authorizes the owner or staff with `canManageCatalog`; product uploads additionally require the merchant to own an approved, publish-enabled store. It returns a short-lived timestamped signature for a direct HTTPS upload to Cloudinary. The browser never receives the API secret. Images are compressed to JPEG (maximum 1800px edge and 5 MB) before upload.

Create order: `POST /v1/orders` with `Authorization: Bearer <Firebase ID token>`.

Body:
```json
{
  "idempotencyKey": "client-generated-random-key-at-least-16-chars",
  "governorateId": "damascus",
  "deliveryCity": "Damascus",
  "recipientName": "Recipient",
  "recipientAddress": "Full delivery address",
  "recipientPhone": "+963...",
  "orderNotes": "",
  "cardMessage": "",
  "items": [
    { "productId": "existing-firestore-product-id", "quantity": 1, "selectedSize": "", "cardMessage": "" }
  ]
}
```

## Important deployment gate
This source does not mean a live backend has been deployed. Configure the service account and a production Node hosting target, deploy this service, verify `/healthz`, run authenticated integration tests, and only then wire the checkout UI to its URL. Payment remains disabled until a real payment provider and verified webhook are integrated.
