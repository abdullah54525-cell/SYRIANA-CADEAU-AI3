# SYRIANA CADEAU — Source Code Bundle

This document contains the readable text/source files extracted from the uploaded project archive. Binary images and other binary assets are not embedded. Use this document for AI review/understanding; it is not a directly executable replacement for the original project folder.

Included text/source files: 31


---

## FILE: `SYRIANA-CADEAU-APP-main/.env.example`

```text
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
```

---

## FILE: `SYRIANA-CADEAU-APP-main/.gitignore`

```text
node_modules/
build/
dist/
coverage/
.DS_Store
*.log
.env*
!.env.example
```

---

## FILE: `SYRIANA-CADEAU-APP-main/eslint.config.js`

```javascript
import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
```

---

## FILE: `SYRIANA-CADEAU-APP-main/firebase-applet-config.json`

```json
{
  "projectId": "ai-studio-applet-webapp-48fba",
  "appId": "1:231129712790:web:8870cfd8ba1545f0909ab7",
  "apiKey": "AIzaSyC2XO8yJ-WvrKzpeZk2pySZRUpo3n9lwKo",
  "authDomain": "ai-studio-applet-webapp-48fba.firebaseapp.com",
  "firestoreDatabaseId": "ai-studio-remixsyrianacade-c669451a-3581-4cb9-9ce4-f526e661cc81",
  "storageBucket": "ai-studio-applet-webapp-48fba.firebasestorage.app",
  "messagingSenderId": "231129712790",
  "measurementId": "",
  "oAuthClientId": "231129712790-j2jdae3fbpjh22973eo08724k22df5vu.apps.googleusercontent.com",
  "recaptchaSiteKey": ""
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/firebase-blueprint.json`

```json
{
  "entities": {
    "UserProfile": {
      "title": "UserProfile",
      "description": "Account profile for customers, merchants, staff, and sole owner.",
      "type": "object",
      "properties": {
        "uid": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "role": { "type": "string", "enum": ["customer", "merchant", "staff", "owner"] },
        "fullName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "email": { "type": "string", "format": "email", "maxLength": 160 },
        "phone": { "type": "string", "minLength": 6, "maxLength": 32 },
        "residenceLocation": { "type": "string", "minLength": 2, "maxLength": 120 },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": ["uid", "role", "fullName", "email", "phone", "residenceLocation", "createdAt", "updatedAt"]
    },
    "StaffPermission": {
      "title": "StaffPermission",
      "description": "Granular permissions assigned exclusively by the sole owner to staff members.",
      "type": "object",
      "properties": {
        "uid": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "email": { "type": "string", "format": "email", "maxLength": 160 },
        "fullName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "active": { "type": "boolean" },
        "canAddStores": { "type": "boolean" },
        "canRemoveStores": { "type": "boolean" },
        "canApproveStores": { "type": "boolean" },
        "canMonitorOrders": { "type": "boolean" },
        "canResolveIssues": { "type": "boolean" },
        "canTrackDeliveries": { "type": "boolean" },
        "assignedBy": { "type": "string", "maxLength": 160 },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": [
        "uid",
        "email",
        "fullName",
        "active",
        "canAddStores",
        "canRemoveStores",
        "canApproveStores",
        "canMonitorOrders",
        "canResolveIssues",
        "canTrackDeliveries",
        "assignedBy",
        "updatedAt"
      ]
    },
    "Store": {
      "title": "Store",
      "description": "Registered luxury gifting merchant store scoped to one Syrian governorate.",
      "type": "object",
      "properties": {
        "storeId": { "type": "string", "minLength": 3, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "ownerUid": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "storeName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "ownerName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "commercialRegistry": { "type": "string", "maxLength": 64 },
        "nationalId": { "type": "string", "maxLength": 64 },
        "email": { "type": "string", "format": "email", "maxLength": 160 },
        "phone": { "type": "string", "minLength": 6, "maxLength": 32 },
        "payoutMethod": { "type": "string", "enum": ["iban", "sham_cash"] },
        "payoutAccount": { "type": "string", "minLength": 4, "maxLength": 80 },
        "governorateId": { "type": "string", "minLength": 2, "maxLength": 40 },
        "city": { "type": "string", "minLength": 2, "maxLength": 80 },
        "category": { "type": "string", "enum": ["fashion", "shoes", "accessories", "electronics", "restaurants", "supermarket", "home_appliances", "perfumes", "gifts_antiques"] },
        "status": { "type": "string", "enum": ["pending", "approved", "suspended"] },
        "canPublishProducts": { "type": "boolean" },
        "expressVerified": { "type": "boolean" },
        "totalSalesUSD": { "type": "number" },
        "totalPaidOutUSD": { "type": "number" },
        "orderCount": { "type": "number" },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": [
        "storeId",
        "ownerUid",
        "storeName",
        "ownerName",
        "email",
        "phone",
        "payoutMethod",
        "payoutAccount",
        "governorateId",
        "city",
        "category",
        "status",
        "canPublishProducts",
        "expressVerified",
        "totalSalesUSD",
        "totalPaidOutUSD",
        "orderCount",
        "createdAt",
        "updatedAt"
      ]
    },
    "StoreProduct": {
      "title": "StoreProduct",
      "description": "Product listed by a store within a specific Syrian governorate.",
      "type": "object",
      "properties": {
        "productId": { "type": "string", "minLength": 3, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "storeId": { "type": "string", "minLength": 3, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "storeName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "ownerUid": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "governorateId": { "type": "string", "minLength": 2, "maxLength": 40 },
        "category": { "type": "string", "enum": ["fashion", "shoes", "accessories", "electronics", "restaurants", "supermarket", "home_appliances", "perfumes", "gifts_antiques"] },
        "audience": { "type": "string", "enum": ["men", "women", "kids", "unisex"] },
        "subType": { "type": "string", "maxLength": 40 },
        "sizes": { "type": "array" },
        "titleAr": { "type": "string", "minLength": 2, "maxLength": 140 },
        "titleEn": { "type": "string", "minLength": 2, "maxLength": 140 },
        "descriptionAr": { "type": "string", "maxLength": 500 },
        "descriptionEn": { "type": "string", "maxLength": 500 },
        "priceUSD": { "type": "number" },
        "imageUrl": { "type": "string", "maxLength": 600 },
        "active": { "type": "boolean" },
        "createdAt": { "type": "string", "format": "date-time" }
      },
      "required": ["productId", "storeId", "storeName", "ownerUid", "governorateId", "category", "titleAr", "titleEn", "priceUSD", "imageUrl", "active", "createdAt"]
    },
    "GiftOrder": {
      "title": "GiftOrder",
      "description": "Customer gift order routed to a store in the recipient's Syrian governorate.",
      "type": "object",
      "properties": {
        "orderId": { "type": "string", "minLength": 4, "maxLength": 64, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "customerUid": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "customerName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "customerResidence": { "type": "string", "minLength": 2, "maxLength": 120 },
        "customerPhone": { "type": "string", "minLength": 6, "maxLength": 32 },
        "storeId": { "type": "string", "minLength": 3, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "storeName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "merchantUid": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "governorateId": { "type": "string", "minLength": 2, "maxLength": 40 },
        "recipientName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "recipientAddress": { "type": "string", "minLength": 4, "maxLength": 240 },
        "recipientPhone": { "type": "string", "minLength": 6, "maxLength": 32 },
        "orderNotes": { "type": "string", "maxLength": 400 },
        "cardMessage": { "type": "string", "maxLength": 300 },
        "paymentMethod": { "type": "string", "enum": ["visa_mastercard", "apple_pay", "qpay"] },
        "paymentStatus": { "type": "string", "enum": ["paid_online"] },
        "status": { "type": "string", "enum": ["pending_merchant", "accepted", "preparing", "out_for_delivery", "delivered", "rejected"] },
        "rejectionReason": { "type": "string", "maxLength": 240 },
        "subtotalUSD": { "type": "number" },
        "platformFeeUSD": { "type": "number" },
        "merchantNetUSD": { "type": "number" },
        "itemSummary": { "type": "string", "minLength": 2, "maxLength": 400 },
        "courierName": { "type": "string", "maxLength": 100 },
        "etaMinutes": { "type": "string", "maxLength": 30 },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": [
        "orderId",
        "customerUid",
        "customerName",
        "customerResidence",
        "customerPhone",
        "storeId",
        "storeName",
        "merchantUid",
        "governorateId",
        "recipientName",
        "recipientAddress",
        "recipientPhone",
        "paymentMethod",
        "paymentStatus",
        "status",
        "subtotalUSD",
        "platformFeeUSD",
        "merchantNetUSD",
        "itemSummary",
        "etaMinutes",
        "createdAt",
        "updatedAt"
      ]
    },
    "PayoutTransfer": {
      "title": "PayoutTransfer",
      "description": "Financial payout transfer executed by the sole owner to a merchant store.",
      "type": "object",
      "properties": {
        "payoutId": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "storeId": { "type": "string", "minLength": 3, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "storeName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "merchantUid": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "amountUSD": { "type": "number" },
        "payoutMethod": { "type": "string", "enum": ["iban", "sham_cash"] },
        "payoutAccount": { "type": "string", "minLength": 4, "maxLength": 80 },
        "referenceNumber": { "type": "string", "minLength": 3, "maxLength": 80 },
        "notes": { "type": "string", "maxLength": 240 },
        "executedByEmail": { "type": "string", "format": "email", "maxLength": 160 },
        "createdAt": { "type": "string", "format": "date-time" }
      },
      "required": ["payoutId", "storeId", "storeName", "merchantUid", "amountUSD", "payoutMethod", "payoutAccount", "referenceNumber", "executedByEmail", "createdAt"]
    },
    "SupportIssue": {
      "title": "SupportIssue",
      "description": "Order or delivery issue tracked and resolved by authorized staff or owner.",
      "type": "object",
      "properties": {
        "issueId": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "orderId": { "type": "string", "minLength": 4, "maxLength": 64, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "storeId": { "type": "string", "minLength": 3, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "governorateId": { "type": "string", "minLength": 2, "maxLength": 40 },
        "reportedByUid": { "type": "string", "minLength": 4, "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "reporterName": { "type": "string", "minLength": 2, "maxLength": 120 },
        "subject": { "type": "string", "minLength": 3, "maxLength": 140 },
        "details": { "type": "string", "minLength": 4, "maxLength": 500 },
        "status": { "type": "string", "enum": ["open", "investigating", "resolved"] },
        "resolutionNote": { "type": "string", "maxLength": 400 },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": ["issueId", "orderId", "storeId", "governorateId", "reportedByUid", "reporterName", "subject", "details", "status", "createdAt", "updatedAt"]
    }
  },
  "firestore": {
    "/users/{uid}": {
      "schema": { "$ref": "#/entities/UserProfile" },
      "description": "User account profiles with PII strictly restricted to owner/self."
    },
    "/staffPermissions/{uid}": {
      "schema": { "$ref": "#/entities/StaffPermission" },
      "description": "Granular RBAC flags assigned exclusively by the sole owner."
    },
    "/stores/{storeId}": {
      "schema": { "$ref": "#/entities/Store" },
      "description": "Registered merchant stores scoped to one Syrian governorate."
    },
    "/products/{productId}": {
      "schema": { "$ref": "#/entities/StoreProduct" },
      "description": "Store products indexed by governorateId for diaspora storefront filtering."
    },
    "/orders/{orderId}": {
      "schema": { "$ref": "#/entities/GiftOrder" },
      "description": "Gift orders linking diaspora customers, governorate stores, and delivery tracking."
    },
    "/payouts/{payoutId}": {
      "schema": { "$ref": "#/entities/PayoutTransfer" },
      "description": "Owner-executed payout transfers to stores via IBAN or Sham Cash."
    },
    "/issues/{issueId}": {
      "schema": { "$ref": "#/entities/SupportIssue" },
      "description": "Order/delivery issues handled by authorized staff and owner."
    }
  }
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/firestore.rules`

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Global Safety Net
    match /{document=**} {
      allow read, write: if false;
    }

    // --- Primitive Helpers ---
    function isValidId(id) {
      return id is string && id.size() >= 3 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$');
    }

    function incoming() {
      return request.resource.data;
    }

    function existing() {
      return resource.data;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isOwner() {
      return isSignedIn() && (
        (request.auth.token.email_verified == true && (
          request.auth.token.email.lower() in [
            'nabdullah54525@gmaail.com',
            'nabdullah54525@gmail.com',
            'ispaceqa88@gmail.com'
          ]
        )) ||
        exists(/databases/$(database)/documents/admins/$(request.auth.uid))
      );
    }

    function hasStaffDoc() {
      return isSignedIn() && exists(/databases/$(database)/documents/staffPermissions/$(request.auth.uid));
    }

    function staffData() {
      return get(/databases/$(database)/documents/staffPermissions/$(request.auth.uid)).data;
    }

    function isActiveStaff() {
      return hasStaffDoc() && staffData().active == true;
    }

    function isStaffWith(perm) {
      return isActiveStaff() && staffData()[perm] == true;
    }

    function isValidCategory(cat) {
      return cat in ['fashion', 'shoes', 'accessories', 'electronics', 'restaurants', 'supermarket', 'home_appliances', 'perfumes', 'gifts_antiques'];
    }

    // --- Validation Blueprints ---
    function isValidUserProfile(data) {
      return data.keys().hasAll(['uid', 'role', 'fullName', 'email', 'phone', 'residenceLocation', 'createdAt', 'updatedAt'])
        && data.keys().hasOnly(['uid', 'role', 'fullName', 'email', 'phone', 'residenceLocation', 'createdAt', 'updatedAt'])
        && data.uid is string && data.uid.size() >= 4 && data.uid.size() <= 128
        && data.role in ['customer', 'merchant', 'staff', 'owner']
        && data.fullName is string && data.fullName.size() >= 2 && data.fullName.size() <= 120
        && data.email is string && data.email.size() >= 3 && data.email.size() <= 160
        && data.phone is string && data.phone.size() >= 6 && data.phone.size() <= 32
        && data.residenceLocation is string && data.residenceLocation.size() >= 2 && data.residenceLocation.size() <= 120
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidStaffPermission(data) {
      return data.keys().hasAll([
          'uid', 'email', 'fullName', 'active', 'canAddStores', 'canRemoveStores',
          'canApproveStores', 'canMonitorOrders', 'canResolveIssues', 'canTrackDeliveries',
          'assignedBy', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'uid', 'email', 'fullName', 'active', 'canAddStores', 'canRemoveStores',
          'canApproveStores', 'canMonitorOrders', 'canResolveIssues', 'canTrackDeliveries',
          'assignedBy', 'updatedAt'
        ])
        && data.uid is string && data.uid.size() >= 4 && data.uid.size() <= 128
        && data.email is string && data.email.size() >= 3 && data.email.size() <= 160
        && data.fullName is string && data.fullName.size() >= 2 && data.fullName.size() <= 120
        && data.active is bool
        && data.canAddStores is bool
        && data.canRemoveStores is bool
        && data.canApproveStores is bool
        && data.canMonitorOrders is bool
        && data.canResolveIssues is bool
        && data.canTrackDeliveries is bool
        && data.assignedBy is string && data.assignedBy.size() >= 3 && data.assignedBy.size() <= 160
        && data.updatedAt is timestamp;
    }

    function isValidStore(data) {
      return data.keys().hasAll([
          'storeId', 'ownerUid', 'storeName', 'ownerName', 'email', 'phone',
          'payoutMethod', 'payoutAccount', 'governorateId', 'city', 'category',
          'status', 'canPublishProducts', 'expressVerified', 'totalSalesUSD',
          'totalPaidOutUSD', 'orderCount', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'storeId', 'ownerUid', 'storeName', 'ownerName', 'commercialRegistry', 'nationalId',
          'email', 'phone', 'payoutMethod', 'payoutAccount', 'governorateId', 'city',
          'category', 'status', 'canPublishProducts', 'expressVerified', 'totalSalesUSD',
          'totalPaidOutUSD', 'orderCount', 'createdAt', 'updatedAt'
        ])
        && isValidId(data.storeId)
        && data.ownerUid is string && data.ownerUid.size() >= 4 && data.ownerUid.size() <= 128
        && data.storeName is string && data.storeName.size() >= 2 && data.storeName.size() <= 120
        && data.ownerName is string && data.ownerName.size() >= 2 && data.ownerName.size() <= 120
        && (!('commercialRegistry' in data) || (data.commercialRegistry is string && data.commercialRegistry.size() <= 64))
        && (!('nationalId' in data) || (data.nationalId is string && data.nationalId.size() <= 64))
        && data.email is string && data.email.size() >= 3 && data.email.size() <= 160
        && data.phone is string && data.phone.size() >= 6 && data.phone.size() <= 32
        && data.payoutMethod in ['iban', 'sham_cash']
        && data.payoutAccount is string && data.payoutAccount.size() >= 4 && data.payoutAccount.size() <= 80
        && data.governorateId is string && data.governorateId.size() >= 2 && data.governorateId.size() <= 40
        && data.city is string && data.city.size() >= 2 && data.city.size() <= 80
        && isValidCategory(data.category)
        && data.status in ['pending', 'approved', 'suspended']
        && data.canPublishProducts is bool
        && data.expressVerified is bool
        && data.totalSalesUSD is number && data.totalSalesUSD >= 0
        && data.totalPaidOutUSD is number && data.totalPaidOutUSD >= 0
        && data.orderCount is number && data.orderCount >= 0
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidProduct(data) {
      return data.keys().hasAll([
          'productId', 'storeId', 'storeName', 'ownerUid', 'governorateId',
          'category', 'titleAr', 'titleEn', 'priceUSD', 'imageUrl', 'active', 'createdAt'
        ])
        && data.keys().hasOnly([
          'productId', 'storeId', 'storeName', 'ownerUid', 'governorateId', 'city',
          'category', 'audience', 'subType', 'sizes',
          'titleAr', 'titleEn', 'descriptionAr', 'descriptionEn',
          'priceUSD', 'imageUrl', 'active', 'createdAt'
        ])
        && isValidId(data.productId)
        && isValidId(data.storeId)
        && data.storeName is string && data.storeName.size() >= 2 && data.storeName.size() <= 120
        && data.ownerUid is string && data.ownerUid.size() >= 4 && data.ownerUid.size() <= 128
        && data.governorateId is string && data.governorateId.size() >= 2 && data.governorateId.size() <= 40
        && (!('city' in data) || (data.city is string && data.city.size() <= 80))
        && isValidCategory(data.category)
        && (!('audience' in data) || data.audience in ['men', 'women', 'kids', 'unisex'])
        && (!('subType' in data) || (data.subType is string && data.subType.size() <= 40))
        && (!('sizes' in data) || (data.sizes is list && data.sizes.size() <= 15 && (data.sizes.size() == 0 || data.sizes[0] is string)))
        && data.titleAr is string && data.titleAr.size() >= 2 && data.titleAr.size() <= 140
        && data.titleEn is string && data.titleEn.size() >= 2 && data.titleEn.size() <= 140
        && (!('descriptionAr' in data) || (data.descriptionAr is string && data.descriptionAr.size() <= 500))
        && (!('descriptionEn' in data) || (data.descriptionEn is string && data.descriptionEn.size() <= 500))
        && data.priceUSD is number && data.priceUSD > 0 && data.priceUSD <= 50000
        && data.imageUrl is string && data.imageUrl.size() <= 600
        && data.active is bool
        && data.createdAt is timestamp;
    }

    function isValidOrder(data) {
      return data.keys().hasAll([
          'orderId', 'customerUid', 'customerName', 'customerResidence', 'customerPhone',
          'storeId', 'storeName', 'merchantUid', 'governorateId', 'recipientName',
          'recipientAddress', 'recipientPhone', 'paymentMethod', 'paymentStatus', 'status',
          'subtotalUSD', 'platformFeeUSD', 'merchantNetUSD', 'itemSummary', 'etaMinutes',
          'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'orderId', 'customerUid', 'customerName', 'customerResidence', 'customerPhone',
          'storeId', 'storeName', 'merchantUid', 'governorateId', 'recipientName',
          'recipientAddress', 'recipientPhone', 'orderNotes', 'cardMessage',
          'paymentMethod', 'paymentStatus', 'status', 'rejectionReason',
          'subtotalUSD', 'platformFeeUSD', 'merchantNetUSD', 'itemSummary',
          'courierName', 'etaMinutes', 'createdAt', 'updatedAt'
        ])
        && isValidId(data.orderId)
        && data.customerUid is string && data.customerUid.size() >= 4 && data.customerUid.size() <= 128
        && data.customerName is string && data.customerName.size() >= 2 && data.customerName.size() <= 120
        && data.customerResidence is string && data.customerResidence.size() >= 2 && data.customerResidence.size() <= 120
        && data.customerPhone is string && data.customerPhone.size() >= 6 && data.customerPhone.size() <= 32
        && isValidId(data.storeId)
        && data.storeName is string && data.storeName.size() >= 2 && data.storeName.size() <= 120
        && data.merchantUid is string && data.merchantUid.size() >= 4 && data.merchantUid.size() <= 128
        && data.governorateId is string && data.governorateId.size() >= 2 && data.governorateId.size() <= 40
        && data.recipientName is string && data.recipientName.size() >= 2 && data.recipientName.size() <= 120
        && data.recipientAddress is string && data.recipientAddress.size() >= 4 && data.recipientAddress.size() <= 240
        && data.recipientPhone is string && data.recipientPhone.size() >= 6 && data.recipientPhone.size() <= 32
        && (!('orderNotes' in data) || (data.orderNotes is string && data.orderNotes.size() <= 400))
        && (!('cardMessage' in data) || (data.cardMessage is string && data.cardMessage.size() <= 300))
        && data.paymentMethod in ['credit_visa', 'debit_visa', 'credit_mastercard', 'debit_mastercard', 'visa_mastercard', 'apple_pay', 'qpay']
        && data.paymentStatus == 'paid_online'
        && data.status in ['pending_merchant', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'rejected']
        && (!('rejectionReason' in data) || (data.rejectionReason is string && data.rejectionReason.size() <= 240))
        && data.subtotalUSD is number && data.subtotalUSD > 0
        && data.platformFeeUSD is number && data.platformFeeUSD >= 0
        && data.merchantNetUSD is number && data.merchantNetUSD >= 0 && data.merchantNetUSD <= data.subtotalUSD
        && data.itemSummary is string && data.itemSummary.size() >= 2 && data.itemSummary.size() <= 400
        && (!('courierName' in data) || (data.courierName is string && data.courierName.size() <= 100))
        && data.etaMinutes is string && data.etaMinutes.size() >= 1 && data.etaMinutes.size() <= 30
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidPayout(data) {
      return data.keys().hasAll([
          'payoutId', 'storeId', 'storeName', 'merchantUid', 'amountUSD',
          'payoutMethod', 'payoutAccount', 'referenceNumber', 'executedByEmail', 'createdAt'
        ])
        && data.keys().hasOnly([
          'payoutId', 'storeId', 'storeName', 'merchantUid', 'amountUSD',
          'payoutMethod', 'payoutAccount', 'referenceNumber', 'notes', 'executedByEmail', 'createdAt'
        ])
        && isValidId(data.payoutId)
        && isValidId(data.storeId)
        && data.storeName is string && data.storeName.size() >= 2 && data.storeName.size() <= 120
        && data.merchantUid is string && data.merchantUid.size() >= 4 && data.merchantUid.size() <= 128
        && data.amountUSD is number && data.amountUSD > 0
        && data.payoutMethod in ['iban', 'sham_cash']
        && data.payoutAccount is string && data.payoutAccount.size() >= 4 && data.payoutAccount.size() <= 80
        && data.referenceNumber is string && data.referenceNumber.size() >= 3 && data.referenceNumber.size() <= 80
        && (!('notes' in data) || (data.notes is string && data.notes.size() <= 240))
        && data.executedByEmail is string && data.executedByEmail.size() >= 3 && data.executedByEmail.size() <= 160
        && data.createdAt is timestamp;
    }

    function isValidIssue(data) {
      return data.keys().hasAll([
          'issueId', 'orderId', 'storeId', 'governorateId', 'reportedByUid',
          'reporterName', 'subject', 'details', 'status', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'issueId', 'orderId', 'storeId', 'governorateId', 'reportedByUid',
          'reporterName', 'subject', 'details', 'status', 'resolutionNote', 'createdAt', 'updatedAt'
        ])
        && isValidId(data.issueId)
        && isValidId(data.orderId)
        && isValidId(data.storeId)
        && data.governorateId is string && data.governorateId.size() >= 2 && data.governorateId.size() <= 40
        && data.reportedByUid is string && data.reportedByUid.size() >= 4 && data.reportedByUid.size() <= 128
        && data.reporterName is string && data.reporterName.size() >= 2 && data.reporterName.size() <= 120
        && data.subject is string && data.subject.size() >= 3 && data.subject.size() <= 140
        && data.details is string && data.details.size() >= 4 && data.details.size() <= 500
        && data.status in ['open', 'investigating', 'resolved']
        && (!('resolutionNote' in data) || (data.resolutionNote is string && data.resolutionNote.size() <= 400))
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    // --- Collection Rules ---
    match /test/connection {
      allow get: if true;
    }

    match /admins/{uid} {
      allow get: if isSignedIn() && (request.auth.uid == uid || isOwner());
      allow list: if isOwner();
      allow write: if isOwner();
    }

    match /users/{uid} {
      allow get: if isSignedIn() && isValidId(uid) && (request.auth.uid == uid || isOwner() || isActiveStaff());
      allow list: if isOwner() || isActiveStaff();
      allow create: if isSignedIn()
        && isValidId(uid)
        && (request.auth.uid == uid || isOwner())
        && isValidUserProfile(incoming())
        && incoming().uid == uid
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time
        && (incoming().role in ['customer', 'merchant'] || isOwner());
      allow update: if isSignedIn()
        && isValidId(uid)
        && isValidUserProfile(incoming())
        && incoming().uid == existing().uid
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && (
          isOwner() ||
          (
            request.auth.uid == uid
            && incoming().role == existing().role
            && incoming().diff(existing()).affectedKeys().hasOnly(['fullName', 'phone', 'residenceLocation', 'updatedAt'])
          )
        );
      allow delete: if isOwner() && isValidId(uid);
    }

    match /staffPermissions/{uid} {
      allow get: if isSignedIn() && isValidId(uid) && (request.auth.uid == uid || isOwner());
      allow list: if isOwner();
      allow create: if isOwner() && isValidId(uid) && isValidStaffPermission(incoming()) && incoming().updatedAt == request.time;
      allow update: if isOwner() && isValidId(uid) && isValidStaffPermission(incoming()) && incoming().uid == existing().uid && incoming().updatedAt == request.time;
      allow delete: if isOwner() && isValidId(uid);
    }

    match /stores/{storeId} {
      allow get: if isSignedIn() && isValidId(storeId) && (existing().ownerUid == request.auth.uid || isOwner() || isActiveStaff());
      allow list: if isSignedIn() && (existing().ownerUid == request.auth.uid || isOwner() || isActiveStaff());
      allow create: if isSignedIn()
        && isValidId(storeId)
        && isValidStore(incoming())
        && incoming().storeId == storeId
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time
        && (
          isOwner() ||
          isStaffWith('canAddStores') ||
          (
            incoming().ownerUid == request.auth.uid
            && incoming().status == 'pending'
            && incoming().canPublishProducts == false
            && incoming().expressVerified == false
            && incoming().totalSalesUSD == 0
            && incoming().totalPaidOutUSD == 0
            && incoming().orderCount == 0
          )
        );
      allow update: if isSignedIn()
        && isValidId(storeId)
        && isValidStore(incoming())
        && incoming().storeId == existing().storeId
        && incoming().ownerUid == existing().ownerUid
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && (
          isOwner() ||
          (
            isStaffWith('canApproveStores')
            && incoming().diff(existing()).affectedKeys().hasOnly(['status', 'canPublishProducts', 'expressVerified', 'updatedAt'])
          ) ||
          (
            existing().ownerUid == request.auth.uid
            && incoming().diff(existing()).affectedKeys().hasOnly(['storeName', 'ownerName', 'phone', 'payoutMethod', 'payoutAccount', 'city', 'updatedAt'])
          )
        );
      allow delete: if isSignedIn() && isValidId(storeId) && (isOwner() || isStaffWith('canRemoveStores'));
    }

    match /products/{productId} {
      allow get: if isValidId(productId);
      allow list: if existing().active == true || (isSignedIn() && (existing().ownerUid == request.auth.uid || isOwner() || isActiveStaff()));
      allow create: if isSignedIn()
        && isValidId(productId)
        && isValidProduct(incoming())
        && incoming().productId == productId
        && incoming().createdAt == request.time
        && exists(/databases/$(database)/documents/stores/$(incoming().storeId))
        && (
          isOwner() ||
          isStaffWith('canAddStores') ||
          (
            incoming().ownerUid == request.auth.uid
            && get(/databases/$(database)/documents/stores/$(incoming().storeId)).data.ownerUid == request.auth.uid
            && get(/databases/$(database)/documents/stores/$(incoming().storeId)).data.canPublishProducts == true
            && incoming().governorateId == get(/databases/$(database)/documents/stores/$(incoming().storeId)).data.governorateId
          )
        );
      allow update: if isSignedIn()
        && isValidId(productId)
        && isValidProduct(incoming())
        && incoming().productId == existing().productId
        && incoming().storeId == existing().storeId
        && incoming().ownerUid == existing().ownerUid
        && incoming().createdAt == existing().createdAt
        && (
          isOwner() ||
          isStaffWith('canAddStores') ||
          (
            existing().ownerUid == request.auth.uid
            && incoming().diff(existing()).affectedKeys().hasOnly(['titleAr', 'titleEn', 'descriptionAr', 'descriptionEn', 'priceUSD', 'imageUrl', 'audience', 'subType', 'sizes', 'active'])
          )
        );
      allow delete: if isSignedIn() && isValidId(productId) && (isOwner() || isStaffWith('canRemoveStores') || existing().ownerUid == request.auth.uid);
    }

    match /orders/{orderId} {
      allow get: if isSignedIn() && isValidId(orderId) && (
        existing().customerUid == request.auth.uid ||
        existing().merchantUid == request.auth.uid ||
        isOwner() ||
        isStaffWith('canMonitorOrders') ||
        isStaffWith('canTrackDeliveries')
      );
      allow list: if isSignedIn() && (
        existing().customerUid == request.auth.uid ||
        existing().merchantUid == request.auth.uid ||
        isOwner() ||
        isStaffWith('canMonitorOrders') ||
        isStaffWith('canTrackDeliveries')
      );
      allow create: if isSignedIn()
        && isValidId(orderId)
        && isValidOrder(incoming())
        && incoming().orderId == orderId
        && incoming().customerUid == request.auth.uid
        && incoming().status == 'pending_merchant'
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time
        && (
          incoming().storeId.matches('^flagship-store-[a-z0-9_\\-]+$') ||
          exists(/databases/$(database)/documents/stores/$(incoming().storeId))
        );
      allow update: if isSignedIn()
        && isValidId(orderId)
        && isValidOrder(incoming())
        && incoming().orderId == existing().orderId
        && incoming().customerUid == existing().customerUid
        && incoming().storeId == existing().storeId
        && incoming().merchantUid == existing().merchantUid
        && incoming().governorateId == existing().governorateId
        && incoming().subtotalUSD == existing().subtotalUSD
        && incoming().platformFeeUSD == existing().platformFeeUSD
        && incoming().merchantNetUSD == existing().merchantNetUSD
        && incoming().paymentStatus == existing().paymentStatus
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && (
          isOwner() ||
          (
            existing().status != 'delivered' && existing().status != 'rejected' && (
              (
                existing().merchantUid == request.auth.uid
                && incoming().diff(existing()).affectedKeys().hasOnly(['status', 'rejectionReason', 'courierName', 'updatedAt'])
              ) ||
              (
                isStaffWith('canTrackDeliveries')
                && incoming().diff(existing()).affectedKeys().hasOnly(['status', 'courierName', 'etaMinutes', 'updatedAt'])
              )
            )
          )
        );
      allow delete: if isOwner() && isValidId(orderId);
    }

    match /payouts/{payoutId} {
      allow get: if isSignedIn() && isValidId(payoutId) && (existing().merchantUid == request.auth.uid || isOwner());
      allow list: if isSignedIn() && (existing().merchantUid == request.auth.uid || isOwner());
      allow create: if isOwner()
        && isValidId(payoutId)
        && isValidPayout(incoming())
        && incoming().payoutId == payoutId
        && incoming().createdAt == request.time
        && exists(/databases/$(database)/documents/stores/$(incoming().storeId));
      allow update, delete: if isOwner() && isValidId(payoutId);
    }

    match /issues/{issueId} {
      allow get: if isSignedIn() && isValidId(issueId) && (
        existing().reportedByUid == request.auth.uid ||
        isOwner() ||
        isStaffWith('canResolveIssues')
      );
      allow list: if isSignedIn() && (
        existing().reportedByUid == request.auth.uid ||
        isOwner() ||
        isStaffWith('canResolveIssues')
      );
      allow create: if isSignedIn()
        && isValidId(issueId)
        && isValidIssue(incoming())
        && incoming().issueId == issueId
        && incoming().reportedByUid == request.auth.uid
        && incoming().status == 'open'
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time;
      allow update: if isSignedIn()
        && isValidId(issueId)
        && isValidIssue(incoming())
        && incoming().issueId == existing().issueId
        && incoming().reportedByUid == existing().reportedByUid
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && (
          isOwner() ||
          (
            isStaffWith('canResolveIssues')
            && incoming().diff(existing()).affectedKeys().hasOnly(['status', 'resolutionNote', 'updatedAt'])
          )
        );
      allow delete: if isOwner() && isValidId(issueId);
    }
  }
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>SYRIANA CADEAU — سريانا كدو | Luxury Gifting Across All 14 Syrian Governorates</title>
    <meta
      name="description"
      content="Global luxury gifting platform delivering curated gifts across all 14 Syrian governorates within 1-2 hours, under Syriana Trading - Qatar."
    />
    <meta property="og:title" content="SYRIANA CADEAU — سريانا كدو" />
    <meta
      property="og:description"
      content="Global luxury gifting platform delivering curated gifts across all 14 Syrian governorates within 1-2 hours, under Syriana Trading - Qatar."
    />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
      rel="stylesheet"
    />
  </head>
  <body class="bg-[#F7F5F0] text-[#161614] antialiased selection:bg-[#9E783B]/20 selection:text-[#161614]">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

## FILE: `SYRIANA-CADEAU-APP-main/metadata.json`

```json
{
  "name": "Remix SYRIANA CADEAU — سريانا كدو",
  "description": "Global luxury gifting platform delivering curated gifts across all 14 Syrian governorates within 1-2 hours, under Syriana Trading - Qatar.",
  "requestFramePermissions": [],
  "majorCapabilities": [
    "MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"
  ]
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/package.json`

```json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --port=3000 --host=0.0.0.0",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.3.3",
    "@vitejs/plugin-react": "^6.1.1",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "firebase": "^13.4.0",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "vite": "^8.3.0"
  },
  "devDependencies": {
    "@firebase/eslint-plugin-security-rules": "^0.0.2",
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "eslint": "^10.16.0",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2"
  }
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/security_spec.md`

```markdown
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
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/App.tsx`

```tsx
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { Gift, Home, MapPin, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CustomerPortal } from './components/CustomerPortal';
import { BrandEmblem } from './components/BrandLogo';
import { CustomerTab, Header, PartnerTab } from './components/Header';
import { MerchantPortal } from './components/MerchantPortal';
import { OwnerAdminPortal } from './components/OwnerAdminPortal';
import { StaffPortal } from './components/StaffPortal';
import { StorefrontView } from './components/StorefrontView';
import { SYRIAN_GOVERNORATES } from './data/catalog';
import { UI_COPY } from './data/translations';
import { auth } from './firebase';
import {
  fetchStaffPermission,
  fetchUserProfile,
  subscribeAllActiveProducts,
} from './services/firestoreService';
import {
  CartItem,
  Currency,
  Language,
  StaffPermission,
  StoreProduct,
  UserProfile,
} from './types';

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getInitialPortalState(): { mode: 'customer' | 'partners'; partnerTab: PartnerTab } {
  try {
    const params = new URLSearchParams(window.location.search);
    const portal = params.get('portal')?.toLowerCase();
    if (portal === 'owner') return { mode: 'partners', partnerTab: 'owner' };
    if (portal === 'staff') return { mode: 'partners', partnerTab: 'staff' };
    if (portal === 'merchant') return { mode: 'partners', partnerTab: 'merchant' };
    if (portal === 'partners' || portal === 'admin') {
      return { mode: 'partners', partnerTab: 'owner' };
    }
  } catch {
    // Ignore SSR/URL parsing edge cases
  }
  return { mode: 'customer', partnerTab: 'merchant' };
}

export default function App() {
  const initialPortal = getInitialPortalState();
  const [lang, setLang] = useState<Language>(() => readStored<Language>('sc_lang', 'ar'));
  const [currency, setCurrency] = useState<Currency>(() =>
    readStored<Currency>('sc_currency', 'USD')
  );
  const [selectedGovId, setSelectedGovId] = useState<string>(() =>
    readStored<string>('sc_gov', 'damascus')
  );

  const [portalMode, setPortalMode] = useState<'customer' | 'partners'>(initialPortal.mode);
  const [activePartnerTab, setActivePartnerTab] = useState<PartnerTab>(initialPortal.partnerTab);
  const [activeCustomerTab, setActiveCustomerTab] = useState<CustomerTab>('home');
  const [homeResetKey, setHomeResetKey] = useState(0);
  const [isStorefrontRoot, setIsStorefrontRoot] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drillShortcut, setDrillShortcut] = useState<{
    type: 'governorates_all' | 'gifts';
    nonce: number;
  } | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [staffPerm, setStaffPerm] = useState<StaffPermission | null>(null);

  const [liveAllProducts, setLiveAllProducts] = useState<StoreProduct[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => readStored<CartItem[]>('sc_cart', []));
  const [bagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    localStorage.setItem('sc_lang', JSON.stringify(lang));
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('sc_currency', JSON.stringify(currency));
  }, [currency]);

  useEffect(() => {
    localStorage.setItem('sc_gov', JSON.stringify(selectedGovId));
  }, [selectedGovId]);

  useEffect(() => {
    localStorage.setItem('sc_cart', JSON.stringify(cart));
  }, [cart]);

  // Sync URL cleanly for separate external-style Partner/Admin Console link
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (portalMode === 'partners') {
        url.searchParams.set('portal', activePartnerTab);
      } else {
        url.searchParams.delete('portal');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Safe fallback
    }
  }, [portalMode, activePartnerTab]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const [prof, sPerm] = await Promise.all([
            fetchUserProfile(user.uid),
            fetchStaffPermission(user.uid),
          ]);
          setProfile(prof);
          setStaffPerm(sPerm);
        } catch {
          setProfile(null);
          setStaffPerm(null);
        }
      } else {
        setProfile(null);
        setStaffPerm(null);
      }
    });
    return () => unsub();
  }, []);

  // All-Syria live Firestore products listener (scoped per governorate for browse & global for search)
  useEffect(() => {
    const unsub = subscribeAllActiveProducts(setLiveAllProducts);
    return () => unsub();
  }, []);

  const liveGovProducts = useMemo(
    () => liveAllProducts.filter((p) => p.governorateId === selectedGovId),
    [liveAllProducts, selectedGovId]
  );

  const selectedGovernorate =
    SYRIAN_GOVERNORATES.find((g) => g.id === selectedGovId) || SYRIAN_GOVERNORATES[0];

  const handleSelectGovernorate = (newGovId: string) => {
    if (newGovId !== selectedGovId && cart.length > 0) {
      setCart([]);
    }
    setSelectedGovId(newGovId);
  };

  const handleAddToBag = (product: StoreProduct, selectedSize?: string) => {
    const sizeKey = selectedSize || '';
    setCart((prev) => {
      const sameGov = prev.every((i) => i.product.governorateId === product.governorateId);
      const base = sameGov ? prev : [];
      const existingIdx = base.findIndex(
        (i) => i.product.productId === product.productId && (i.selectedSize || '') === sizeKey
      );
      if (existingIdx > -1) {
        const next = [...base];
        next[existingIdx] = { ...next[existingIdx], quantity: next[existingIdx].quantity + 1 };
        return next;
      }
      return [
        ...base,
        {
          cartItemId: `${product.productId}-${sizeKey || 'std'}-${Date.now()}`,
          product,
          ...(selectedSize ? { selectedSize } : {}),
          quantity: 1,
        },
      ];
    });
    setBagOpen(true);
  };

  const handleUpdateQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.cartItemId === cartItemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((i) => i.cartItemId !== cartItemId));
  };

  const handleGoHome = () => {
    setPortalMode('customer');
    setActiveCustomerTab('home');
    setSearchOpen(false);
    setHomeResetKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCustomerTabSelect = (tab: CustomerTab) => {
    setPortalMode('customer');
    setActiveCustomerTab(tab);
    if (tab === 'home') {
      setSearchOpen(false);
      setHomeResetKey((k) => k + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tab === 'governorates') {
      setDrillShortcut({ type: 'governorates_all', nonce: Date.now() });
    } else if (tab === 'gifts') {
      setDrillShortcut({ type: 'gifts', nonce: Date.now() });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenPartnerPortal = (tab: PartnerTab = 'merchant') => {
    setPortalMode('partners');
    setActivePartnerTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const bagCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const t = UI_COPY[lang];
  const showTopHomeBtn =
    portalMode === 'customer' && (activeCustomerTab === 'account' || !isStorefrontRoot);

  const bottomTabs: Array<{ key: CustomerTab; label: string; icon: typeof Home }> = [
    { key: 'home', label: t.nav.gifts, icon: Home },
    { key: 'governorates', label: t.nav.governorates, icon: MapPin },
    { key: 'gifts', label: t.nav.divisions, icon: Gift },
    { key: 'account', label: t.nav.account, icon: UserIcon },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6F4] text-[#16241E]">
      <Header
        lang={lang}
        currency={currency}
        portalMode={portalMode}
        activePartnerTab={activePartnerTab}
        showTopHomeBtn={showTopHomeBtn}
        bagCount={bagCount}
        searchOpen={searchOpen}
        onChangeCurrency={setCurrency}
        onToggleSearch={() => {
          if (portalMode !== 'customer' || activeCustomerTab === 'account') {
            setPortalMode('customer');
            setActiveCustomerTab('home');
            setSearchOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setSearchOpen((prev) => {
              const next = !prev;
              if (next) window.scrollTo({ top: 0, behavior: 'smooth' });
              return next;
            });
          }
        }}
        onToggleLang={() => setLang((p) => (p === 'ar' ? 'en' : 'ar'))}
        onGoHome={handleGoHome}
        onOpenBag={() => setBagOpen(true)}
        onSelectPartnerTab={setActivePartnerTab}
        onExitPartnerConsole={handleGoHome}
      />

      <main className="flex-1">
        {portalMode === 'customer' ? (
          activeCustomerTab === 'account' ? (
            <div className="pb-24">
              <CustomerPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
                profile={profile}
                onProfileUpdated={setProfile}
              />
            </div>
          ) : (
            <StorefrontView
              lang={lang}
              currency={currency}
              selectedGovernorate={selectedGovernorate}
              liveGovernorateProducts={liveGovProducts}
              liveAllProducts={liveAllProducts}
              homeResetKey={homeResetKey}
              drillShortcut={drillShortcut}
              searchOpen={searchOpen}
              onCloseSearch={() => setSearchOpen(false)}
              onDrillLevelChange={setIsStorefrontRoot}
              onToggleLang={() => setLang((p) => (p === 'ar' ? 'en' : 'ar'))}
              onSelectGovernorate={handleSelectGovernorate}
              onAddToBag={handleAddToBag}
            />
          )
        ) : (
          <div className="pb-12">
            {activePartnerTab === 'merchant' && (
              <MerchantPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
                profile={profile}
                onProfileUpdated={setProfile}
              />
            )}

            {activePartnerTab === 'staff' && (
              <StaffPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
                staffPerm={staffPerm}
                onGoCustomerAuth={() => {
                  setPortalMode('customer');
                  setActiveCustomerTab('account');
                }}
              />
            )}

            {activePartnerTab === 'owner' && (
              <OwnerAdminPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
                onGoCustomerAuth={() => {
                  setPortalMode('customer');
                  setActiveCustomerTab('account');
                }}
              />
            )}
          </div>
        )}
      </main>

      {/* Clean Minimal Footer with Dedicated External-Style Partner & Control Portal Entry */}
      <footer
        className={`bg-white border-t border-[#E2EAE5] text-[#42544C] py-8 ${
          portalMode === 'customer' ? 'pb-28' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2.5">
              <BrandEmblem className="w-8 h-8 shrink-0 drop-shadow-[0_2px_8px_rgba(166,119,30,0.3)]" />
              <div className="flex flex-col leading-none">
                <span className="font-display text-lg sm:text-xl font-bold tracking-tight bg-gradient-to-l from-[#7F5810] via-[#C4922A] to-[#7A530E] bg-clip-text text-transparent">
                  {t.brand}
                </span>
                <span className="text-[9px] tracking-[0.22em] font-semibold text-[#0D5D43] mt-0.5">
                  SYRIANA CADEAU
                </span>
              </div>
            </div>
            <p className="text-[#5A6B63]">{t.footer.company}</p>
          </div>

          {portalMode === 'customer' ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenPartnerPortal('merchant')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F6F4] hover:bg-[#E4EFE9] text-[#0D5D43] font-bold border border-[#DCE5DF] cursor-pointer transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {lang === 'ar'
                    ? 'بوابة أصحاب المتاجر والموظفين ولوحة التحكم المستقلة'
                    : 'Merchants, Staff & Owner Control Console'}
                </span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoHome}
              className="px-4 py-2 rounded-xl bg-[#0D5D43] text-white font-bold cursor-pointer"
            >
              {lang === 'ar' ? 'العودة لتطبيق العملاء' : 'Back to Customer App'}
            </button>
          )}
        </div>
      </footer>

      {/* Customer Bottom Tab Navigation Bar (Matching Screenshots 1:1) */}
      {portalMode === 'customer' && (
        <nav
          aria-label={lang === 'ar' ? 'التنقل السريع للعملاء' : 'Customer Navigation'}
          className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DCE5DF] shadow-[0_-6px_24px_rgba(13,93,67,0.08)]"
        >
          <div className="max-w-2xl mx-auto px-3 py-2 grid grid-cols-4 gap-1.5">
            {bottomTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeCustomerTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleCustomerTabSelect(tab.key)}
                  className={`flex flex-col items-center justify-center gap-1 py-1.5 px-2 rounded-2xl transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E3EFE9] text-[#0D5D43] font-bold'
                      : 'text-[#5A6B63] hover:text-[#0D5D43]'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] leading-none whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <CartDrawer
        isOpen={bagOpen}
        lang={lang}
        currency={currency}
        items={cart}
        selectedGovernorate={selectedGovernorate}
        firebaseUser={firebaseUser}
        profile={profile}
        onChangeCurrency={setCurrency}
        onClose={() => setBagOpen(false)}
        onUpdateQuantity={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setCart([])}
        onRequireAuth={() => {
          setBagOpen(false);
          setPortalMode('customer');
          setActiveCustomerTab('account');
        }}
        onTrackOrders={() => {
          setBagOpen(false);
          setPortalMode('customer');
          setActiveCustomerTab('account');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/BrandLogo.tsx`

```tsx
import { useId } from 'react';

interface BrandLogoProps {
  className?: string;
}

export function BrandEmblem({ className = 'w-9 h-9' }: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const boxGradId = `goldBox_${uid}`;
  const lidGradId = `goldLid_${uid}`;
  const ribbonGradId = `goldRibbon_${uid}`;
  const bowGradId = `goldBow_${uid}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={boxGradId} x1="8" y1="18" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBE8A6" />
          <stop offset="45%" stopColor="#D8A742" />
          <stop offset="100%" stopColor="#8F6516" />
        </linearGradient>
        <linearGradient id={lidGradId} x1="6" y1="14" x2="42" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF2C2" />
          <stop offset="50%" stopColor="#E4B852" />
          <stop offset="100%" stopColor="#A6771E" />
        </linearGradient>
        <linearGradient id={ribbonGradId} x1="21" y1="14" x2="27" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#177858" />
          <stop offset="55%" stopColor="#0D5D43" />
          <stop offset="100%" stopColor="#073A29" />
        </linearGradient>
        <linearGradient id={bowGradId} x1="12" y1="6" x2="36" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF1BE" />
          <stop offset="50%" stopColor="#DFB048" />
          <stop offset="100%" stopColor="#9C6E19" />
        </linearGradient>
      </defs>

      {/* Subtle gold luxury sparkle stars */}
      <path
        d="M38.5 7.5L39.4 9.6L41.5 10.5L39.4 11.4L38.5 13.5L37.6 11.4L35.5 10.5L37.6 9.6L38.5 7.5Z"
        fill="#D8A742"
      />
      <circle cx="10.5" cy="10.5" r="1.2" fill="#E4B852" />

      {/* Gift Box Body with Faceted Gold Gradient */}
      <rect
        x="9"
        y="20.5"
        width="30"
        height="20.5"
        rx="3.5"
        fill={`url(#${boxGradId})`}
        stroke="#855D12"
        strokeWidth="1.2"
      />

      {/* Soft specular highlight along box left bevel */}
      <path
        d="M11.5 22.5V38.5"
        stroke="#FFF6D6"
        strokeOpacity="0.65"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Vertical Silk Emerald Ribbon on Box */}
      <rect x="21" y="20.5" width="6" height="20.5" fill={`url(#${ribbonGradId})`} />
      <path
        d="M21 20.5V41M27 20.5V41"
        stroke="#FBE8A6"
        strokeOpacity="0.7"
        strokeWidth="0.7"
      />

      {/* Box Shadow Under Lid */}
      <rect x="9.5" y="20.5" width="29" height="2.2" fill="#5D400A" fillOpacity="0.24" />

      {/* Sculpted Golden Gift Lid */}
      <rect
        x="6.5"
        y="14.5"
        width="35"
        height="6.5"
        rx="2.4"
        fill={`url(#${lidGradId})`}
        stroke="#855D12"
        strokeWidth="1.2"
      />

      {/* Ribbon Wrap Across Lid */}
      <rect x="20.8" y="14.5" width="6.4" height="6.5" fill={`url(#${ribbonGradId})`} />

      {/* Double-Loop Metallic Gold Ribbon Bow */}
      <path
        d="M24 14.8C20.4 7.8 11.8 7.5 13.2 12.2C14.1 15 20.8 15 24 14.8Z"
        fill={`url(#${bowGradId})`}
        stroke="#855D12"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M24 14.8C27.6 7.8 36.2 7.5 34.8 12.2C33.9 15 27.2 15 24 14.8Z"
        fill={`url(#${bowGradId})`}
        stroke="#855D12"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />

      {/* Inner Bow Folds */}
      <path
        d="M22.2 14.2C19.6 10.7 15.8 10.8 16 12.7"
        stroke="#FFF7D6"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M25.8 14.2C28.4 10.7 32.2 10.8 32 12.7"
        stroke="#FFF7D6"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Emerald & Gold Center Clasp Knot */}
      <circle
        cx="24"
        cy="14.6"
        r="2.9"
        fill="#0D5D43"
        stroke="#FBE8A6"
        strokeWidth="1.25"
      />
      <circle cx="24" cy="14.6" r="1.1" fill="#FBE8A6" />
    </svg>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/CartDrawer.tsx`

```tsx
import { CheckCircle2, CreditCard, Globe, Minus, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useState } from 'react';
import { CURRENCIES, formatMoney } from '../data/translations';
import { createGiftOrder } from '../services/firestoreService';
import { CartItem, Currency, GiftOrder, Governorate, Language, UserProfile } from '../types';
import { OrderTrackingBar } from './OrderTrackingBar';

interface CartDrawerProps {
  isOpen: boolean;
  lang: Language;
  currency: Currency;
  items: CartItem[];
  selectedGovernorate: Governorate;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  onChangeCurrency: (c: Currency) => void;
  onClose: () => void;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onClearBag: () => void;
  onRequireAuth: () => void;
  onTrackOrders: () => void;
}

type CardClass = 'credit' | 'debit';
type PaymentNetwork = 'visa' | 'mastercard' | 'apple_pay' | 'qpay';

export function CartDrawer({
  isOpen,
  lang,
  currency,
  items,
  selectedGovernorate,
  firebaseUser,
  profile,
  onChangeCurrency,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
  onRequireAuth,
  onTrackOrders,
}: CartDrawerProps) {
  const [recipientName, setRecipientName] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('+963 9');
  const [orderNotes, setOrderNotes] = useState('');
  const [cardMessage, setCardMessage] = useState(
    lang === 'ar' ? 'كل عام وأنتم بخير ومحبة من القلب.' : 'With warmest love from afar.'
  );
  const [cardClass, setCardClass] = useState<CardClass>('credit');
  const [network, setNetwork] = useState<PaymentNetwork>('visa');
  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [freeTestMode, setFreeTestMode] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrders, setConfirmedOrders] = useState<GiftOrder[]>([]);

  if (!isOpen) return null;

  const handleQuickFillTestData = () => {
    if (!recipientName.trim()) {
      setRecipientName(lang === 'ar' ? 'سارة الأحمد (تجربة)' : 'Sara Al-Ahmad (Test)');
    }
    if (!recipientAddress.trim()) {
      setRecipientAddress(
        lang === 'ar'
          ? `${selectedGovernorate.name.ar} - الشارع الرئيسي - بناء الياسمين`
          : `${selectedGovernorate.name.en} - Main Street - Yasmin Bldg`
      );
    }
    if (!recipientPhone.trim() || recipientPhone.trim() === '+963 9') {
      setRecipientPhone('+963 944 000 111');
    }
  };

  const subtotalUSD = items.reduce((s, item) => s + item.product.priceUSD * item.quantity, 0);
  const selectedCurrencyMeta = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];

  const resolvedPaymentMethod = (): GiftOrder['paymentMethod'] => {
    if (network === 'apple_pay') return 'apple_pay';
    if (network === 'qpay') return 'qpay';
    if (network === 'mastercard') {
      return cardClass === 'debit' ? 'debit_mastercard' : 'credit_mastercard';
    }
    return cardClass === 'debit' ? 'debit_visa' : 'credit_visa';
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onRequireAuth();
      return;
    }
    setErrorMsg('');
    setSubmitting(true);

    try {
      const byStore = new Map<string, CartItem[]>();
      items.forEach((item) => {
        const list = byStore.get(item.product.storeId) || [];
        list.push(item);
        byStore.set(item.product.storeId, list);
      });

      const method = resolvedPaymentMethod();
      const paymentLabel = freeTestMode
        ? `${lang === 'ar' ? 'طلب تجريبي مجاني (بدون خصم)' : 'Free Test Mode ($0 Charged)'} · ${currency}`
        : network === 'visa' || network === 'mastercard'
          ? `${cardClass === 'credit' ? 'Credit' : 'Debit'} ${network.toUpperCase()} (${currency})`
          : `${network.toUpperCase()} (${currency})`;

      const createdList: GiftOrder[] = [];
      for (const [storeId, storeItems] of byStore.entries()) {
        const first = storeItems[0].product;
        const storeSubtotal = storeItems.reduce(
          (s, i) => s + i.product.priceUSD * i.quantity,
          0
        );
        const summary = storeItems
          .map(
            (i) =>
              `${i.quantity}x ${lang === 'ar' ? i.product.titleAr : i.product.titleEn}${
                i.selectedSize ? ` (${i.selectedSize})` : ''
              }`
          )
          .join(' + ');

        const mergedNotes = [
          orderNotes.trim(),
          `${lang === 'ar' ? 'الدفع' : 'Payment'}: ${paymentLabel} · ${formatMoney(storeSubtotal, currency, lang)}`,
        ]
          .filter(Boolean)
          .join(' | ');

        const created = await createGiftOrder({
          customerUid: firebaseUser.uid,
          customerName: profile?.fullName || firebaseUser.email || 'Diaspora Sender',
          customerResidence: profile?.residenceLocation || 'Abroad',
          customerPhone: profile?.phone || '+974 0000 0000',
          storeId,
          storeName: first.storeName,
          merchantUid: first.ownerUid,
          governorateId: first.governorateId,
          recipientName,
          recipientAddress,
          recipientPhone,
          orderNotes: mergedNotes,
          cardMessage,
          paymentMethod: method,
          subtotalUSD: storeSubtotal,
          itemSummary: summary,
          etaMinutes: `${selectedGovernorate.etaMinutes} min`,
        });
        createdList.push(created);
      }

      setConfirmedOrders(createdList);
      onClearBag();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrders([]);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-[#F4F2EC] h-full flex flex-col border-s border-[#CBC5B7] shadow-2xl">
        <div className="px-6 py-5 bg-gradient-to-r from-[#064E2B] to-[#0B6639] text-white border-b-2 border-[#C89D3C] flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-white">
            {confirmedOrders.length > 0
              ? lang === 'ar'
                ? 'تم تأكيد وإرسال هديتك!'
                : 'Gift Order Confirmed!'
              : lang === 'ar'
                ? 'حقيبة الهدايا والدفع الدولي'
                : 'Gift Bag & Global Checkout'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-[#F3DF9C] hover:text-white rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedOrders.length > 0 ? (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#0D5D43] font-bold">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'تم تأكيد طلبك وإرسال إشعار فوري للمتجر'
                    : 'Order Confirmed · Instant Alert Sent to Store'}
                </span>
              </div>
              {confirmedOrders.map((ord) => (
                <div
                  key={ord.orderId}
                  className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] text-xs space-y-3"
                >
                  <div className="space-y-1">
                    <div className="font-mono-code font-bold text-[#0D5D43]">{ord.orderId}</div>
                    <div className="font-semibold text-[#16241E]">{ord.storeName}</div>
                    <div className="text-[#5A6B63]">
                      {ord.recipientName} · {ord.recipientAddress}
                    </div>
                  </div>
                  <OrderTrackingBar
                    status={ord.status}
                    lang={lang}
                    etaMinutes={ord.etaMinutes}
                    compact
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrders([]);
                  onTrackOrders();
                }}
                className="w-full py-3 text-sm font-bold bg-[#0D5D43] hover:bg-[#094632] text-white rounded-xl cursor-pointer transition-colors"
              >
                {lang === 'ar'
                  ? 'عرض التتبع الكامل في حسابي'
                  : 'Track Full Order in My Account'}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-2.5 text-xs font-semibold bg-[#F3F6F4] text-[#42544C] rounded-xl hover:bg-[#E4EFE9] cursor-pointer transition-colors"
              >
                {lang === 'ar' ? 'إغلاق ومتابعة التصفح' : 'Continue Browsing'}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#4B4E52]">
              {lang === 'ar'
                ? 'حقيبة الهدايا فارغة حالياً. اختر المحافظة وأضف هديتك.'
                : 'Your gift bag is empty. Choose a governorate and add a gift.'}
            </div>
          ) : (
            <>
              {/* Bag Items */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.cartItemId}
                    className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 flex gap-3.5"
                  >
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.titleAr}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#141517] truncate">
                          {lang === 'ar' ? item.product.titleAr : item.product.titleEn}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cartItemId)}
                          className="text-[#7D756C] hover:text-[#CE1126] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-[11px] text-[#007A3D] truncate font-medium">
                        {item.product.storeName}
                        {item.selectedSize
                          ? ` · ${lang === 'ar' ? 'القياس' : 'Size'}: ${item.selectedSize}`
                          : ''}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#CBC5B7] rounded-md bg-[#F4F2EC]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, -1)}
                            className="p-1 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, 1)}
                            className="p-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#141517] tabular-nums">
                          {formatMoney(item.product.priceUSD * item.quantity, currency, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recipient Address, Notes & Global Payment Form */}
              <form id="diaspora-checkout-form" onSubmit={handleCheckout} className="space-y-4">
                {!firebaseUser && (
                  <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#CE1126]/50 text-xs space-y-2">
                    <p className="font-semibold text-[#CE1126]">
                      {lang === 'ar'
                        ? 'يرجى تسجيل الدخول أو إنشاء حساب عميل قبل إتمام الدفع أونلاين:'
                        : 'Please sign in or create your customer account before paying online:'}
                    </p>
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="px-4 py-2 bg-[#007A3D] text-white rounded-lg font-semibold cursor-pointer"
                    >
                      {lang === 'ar' ? 'تسجيل الدخول / إنشاء حساب' : 'Sign In / Register'}
                    </button>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                    {errorMsg}
                  </div>
                )}

                {/* Recipient Details */}
                <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#007A3D]">
                      {lang === 'ar'
                        ? `بيانات المستلم في محافظة ${selectedGovernorate.name.ar}`
                        : `Recipient Details in ${selectedGovernorate.name.en}`}
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickFillTestData}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#E4EFE9] text-[#0D5D43] hover:bg-[#D5E6DD] cursor-pointer"
                    >
                      {lang === 'ar' ? 'تعبئة بيانات تجربة سريعة' : 'Auto-fill Test Info'}
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم المستلم الكامل' : 'Recipient Full Name'}
                    className="w-full px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />

                  <input
                    type="text"
                    required
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'العنوان التفصيلي (الحي، الشارع، البناء...)'
                        : 'Full Delivery Address'
                    }
                    className="w-full px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />

                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="+963 9..."
                    className="w-full px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
                  />

                  <textarea
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'ملاحظات على الطلب (اختياري، مثلاً وقت التسليم أو تنسيق خاص)'
                        : 'Order notes (optional)'
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />

                  <input
                    type="text"
                    value={cardMessage}
                    onChange={(e) => setCardMessage(e.target.value)}
                    placeholder={lang === 'ar' ? 'رسالة بطاقة الإهداء' : 'Gift card dedication'}
                    className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />
                </div>

                {/* Multi-Currency Selector + Free Test Sandbox & Credit/Debit Visa/Mastercard */}
                <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#EAF4EE] border border-[#0D5D43]/25">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#0D5D43]">
                        {lang === 'ar'
                          ? 'وضع التجربة المجانية (بدون دفع حقيقي)'
                          : 'Free Test Mode (Zero Real Charge)'}
                      </div>
                      <p className="text-[11px] text-[#42544C]">
                        {lang === 'ar'
                          ? 'يتيح لك إرسال طلبات حقيقية لقاعدة البيانات ولوحة التحكم مجاناً دون الحاجة لبطاقة بنكية.'
                          : 'Sends live test orders to Firestore & Control Console without needing a real bank card.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFreeTestMode((v) => !v)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0 ${
                        freeTestMode
                          ? 'bg-[#0D5D43] text-white'
                          : 'bg-white border border-[#CBC5B7] text-[#4B4E52]'
                      }`}
                    >
                      {freeTestMode
                        ? lang === 'ar'
                          ? 'مفعّل (تجربة مجانية)'
                          : 'Enabled (Free)'
                        : lang === 'ar'
                          ? 'تفعيل التجربة المجانية'
                          : 'Enable Free Test'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#141517]">
                      <Globe className="w-4 h-4 text-[#007A3D]" />
                      <span>
                        {lang === 'ar'
                          ? 'اختر عملة بلدك وطريقة الدفع'
                          : 'Select Currency & Payment Method'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#5B554E] mb-1">
                      {lang === 'ar'
                        ? 'عملة الدفع (أجنبية، خليجية، عربية، تركية أو سورية)'
                        : 'Payment Currency (Global, Gulf, Arab, TRY, SYP)'}
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => onChangeCurrency(e.target.value as Currency)}
                      className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {lang === 'ar' ? c.nameAr : c.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Card Class Toggle: Credit Card vs Debit Card */}
                  <div>
                    <div className="text-[11px] font-medium text-[#5B554E] mb-1.5">
                      {lang === 'ar' ? 'نوع البطاقة البنكية:' : 'Card Type:'}
                    </div>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-[#EAE7DF] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setCardClass('credit')}
                        className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                          cardClass === 'credit'
                            ? 'bg-[#007A3D] text-white'
                            : 'text-[#4B4E52] hover:text-[#141517]'
                        }`}
                      >
                        {lang === 'ar' ? 'بطاقة ائتمانية (Credit Card)' : 'Credit Card'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCardClass('debit')}
                        className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                          cardClass === 'debit'
                            ? 'bg-[#007A3D] text-white'
                            : 'text-[#4B4E52] hover:text-[#141517]'
                        }`}
                      >
                        {lang === 'ar' ? 'بطاقة خصم مباشر (Debit Card)' : 'Debit Card'}
                      </button>
                    </div>
                  </div>

                  {/* Network Selection: Visa / Mastercard / Apple Pay / Gulf Networks */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {(
                      [
                        ['visa', lang === 'ar' ? 'فيزا (Visa)' : 'Visa'],
                        ['mastercard', lang === 'ar' ? 'ماستركارد (Mastercard)' : 'Mastercard'],
                        ['apple_pay', 'Apple Pay'],
                        ['qpay', lang === 'ar' ? 'بطاقات الخليج (QPay / مدى)' : 'Gulf Cards (QPay)'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setNetwork(id)}
                        className={`flex items-center justify-center gap-1.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                          network === id
                            ? 'bg-[#EAF4EE] border-[#007A3D] text-[#073B21] font-bold'
                            : 'bg-[#F4F2EC] border-[#CBC5B7] text-[#4B4E52]'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  {(network === 'visa' || network === 'mastercard') && !freeTestMode && (
                    <div className="p-3.5 rounded-lg bg-[#F4F2EC] border border-[#DCD7CB] space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#007A3D]">
                        <span>
                          {cardClass === 'credit'
                            ? lang === 'ar'
                              ? `بطاقة ائتمان ${network.toUpperCase()}`
                              : `Credit ${network.toUpperCase()}`
                            : lang === 'ar'
                              ? `بطاقة خصم مباشر ${network.toUpperCase()}`
                              : `Debit ${network.toUpperCase()}`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#4B4E52]">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#007A3D]" />
                          {selectedCurrencyMeta.code}
                        </span>
                      </div>
                      <input
                        type="text"
                        required={!freeTestMode}
                        value={cardholderName}
                        onChange={(e) => setCardholderName(e.target.value)}
                        placeholder={lang === 'ar' ? 'الاسم على البطاقة' : 'Cardholder Name'}
                        className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded"
                      />
                      <input
                        type="text"
                        required={!freeTestMode}
                        dir="ltr"
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4532 •••• •••• ••••"
                        className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded font-mono-code tabular-nums"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required={!freeTestMode}
                          dir="ltr"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="MM/YY"
                          className="px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded font-mono-code tabular-nums"
                        />
                        <input
                          type="password"
                          required={!freeTestMode}
                          dir="ltr"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          placeholder="CVV"
                          className="px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded font-mono-code tabular-nums"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </form>
            </>
          )}
        </div>

        {items.length > 0 && confirmedOrders.length === 0 && (
          <div className="p-6 bg-[#FCFBF8] border-t border-[#DCD7CB] space-y-3">
            <div className="flex justify-between items-center text-base font-bold text-[#141517]">
              <span>
                {lang === 'ar'
                  ? `الإجمالي (${selectedCurrencyMeta.code})`
                  : `Total (${selectedCurrencyMeta.code})`}
              </span>
              <span className="tabular-nums text-[#007A3D]">
                {formatMoney(subtotalUSD, currency, lang)}
              </span>
            </div>
            {currency !== 'USD' && (
              <div className="flex justify-between items-center text-[11px] text-[#5B554E]">
                <span>{lang === 'ar' ? 'المعادل المرجعي بالدولار' : 'USD Reference'}</span>
                <span className="tabular-nums">{formatMoney(subtotalUSD, 'USD', lang)}</span>
              </div>
            )}
            <button
              type="submit"
              form="diaspora-checkout-form"
              disabled={submitting}
              className="w-full py-3.5 text-sm font-bold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? lang === 'ar'
                  ? 'جاري تأكيد وإرسال الطلب...'
                  : 'Submitting Order...'
                : freeTestMode
                  ? lang === 'ar'
                    ? 'إرسال طلب تجريبي مجاني (بدون دفع)'
                    : 'Send Free Test Order ($0 Charged)'
                  : lang === 'ar'
                    ? `ادفع أونلاين (${formatMoney(subtotalUSD, currency, lang)})`
                    : `Pay Online (${formatMoney(subtotalUSD, currency, lang)})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/CustomerPortal.tsx`

```tsx
import { AlertCircle, CheckCircle2, LogOut, Mail, MapPin, Package, Phone, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import {
  loginUserWithEmail,
  loginWithGoogle,
  logoutUser,
  registerUserWithEmail,
  reportOrderIssue,
  subscribeCustomerOrders,
  updateUserProfileDetails,
} from '../services/firestoreService';
import { Currency, GiftOrder, Language, OrderStatus, UserProfile } from '../types';
import { OrderTrackingBar } from './OrderTrackingBar';

interface CustomerPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  onProfileUpdated: (p: UserProfile) => void;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, { ar: string; en: string }> = {
  pending_merchant: { ar: 'بانتظار قبول المتجر', en: 'Awaiting Store Acceptance' },
  accepted: { ar: 'تم قبول الطلب', en: 'Accepted by Store' },
  preparing: { ar: 'قيد التجهيز والتغليف', en: 'Preparing Gift' },
  out_for_delivery: { ar: 'مع المندوب في الطريق', en: 'Out for Delivery' },
  delivered: { ar: 'تم التسليم بنجاح', en: 'Delivered' },
  rejected: { ar: 'مرفوض من المتجر', en: 'Rejected by Store' },
};

export function CustomerPortal({
  lang,
  currency,
  firebaseUser,
  profile,
  onProfileUpdated,
}: CustomerPortalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [residenceLocation, setResidenceLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editResidence, setEditResidence] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const [issueOrder, setIssueOrder] = useState<GiftOrder | null>(null);
  const [issueSubject, setIssueSubject] = useState('');
  const [issueDetails, setIssueDetails] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    if (!firebaseUser) {
      setOrders([]);
      return;
    }
    const unsub = subscribeCustomerOrders(firebaseUser.uid, setOrders);
    return () => unsub();
  }, [firebaseUser]);

  useEffect(() => {
    if (profile) {
      setEditName(profile.fullName);
      setEditResidence(profile.residenceLocation);
      setEditPhone(profile.phone);
    }
  }, [profile]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      if (authMode === 'register') {
        const created = await registerUserWithEmail({
          email,
          password,
          fullName,
          phone,
          residenceLocation,
          role: 'customer',
        });
        onProfileUpdated(created);
      } else {
        await loginUserWithEmail(email, password);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const p = await loginWithGoogle('customer');
      onProfileUpdated(p);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    await updateUserProfileDetails(firebaseUser.uid, {
      fullName: editName,
      phone: editPhone,
      residenceLocation: editResidence,
    });
    onProfileUpdated({
      ...profile,
      fullName: editName,
      phone: editPhone,
      residenceLocation: editResidence,
    });
    setEditingProfile(false);
    setFeedbackMsg(lang === 'ar' ? 'تم تحديث بيانات حسابك بنجاح.' : 'Profile updated.');
  };

  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueOrder || !firebaseUser || !profile) return;
    await reportOrderIssue({
      order: issueOrder,
      reportedByUid: firebaseUser.uid,
      reporterName: profile.fullName,
      subject: issueSubject,
      details: issueDetails,
    });
    setIssueOrder(null);
    setIssueSubject('');
    setIssueDetails('');
    setFeedbackMsg(
      lang === 'ar'
        ? 'تم إرسال البلاغ لفريق الموظفين لمتابعته فوراً.'
        : 'Support ticket submitted to our staff team.'
    );
  };

  if (!firebaseUser) {
    return (
      <section className="max-w-xl mx-auto px-6 py-12">
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-3xl font-bold text-[#16241E]">
              {lang === 'ar' ? 'حسابي وتتبع الهدايا' : 'My Account & Order Tracking'}
            </h1>
            <p className="text-sm text-[#5A6B63]">
              {lang === 'ar'
                ? 'سجّل دخولك أو أنشئ حساباً بالإيميل والرقم السري مع مكان إقامتك ورقم هاتفك لإرسال وتتبع هداياك.'
                : 'Sign in or register with your email, password, place of residence, and phone number.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 bg-[#F3F6F4] rounded-xl">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer transition-colors ${
                authMode === 'login' ? 'bg-[#0D5D43] text-white' : 'text-[#5A6B63]'
              }`}
            >
              {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer transition-colors ${
                authMode === 'register' ? 'bg-[#0D5D43] text-white' : 'text-[#5A6B63]'
              }`}
            >
              {lang === 'ar' ? 'إنشاء حساب جديد' : 'Create Account'}
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#5B554E] mb-1">
                    {lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثال: طارق الخطيب' : 'Full Name'}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5B554E] mb-1">
                      {lang === 'ar' ? 'مكان الإقامة (الدولة والمدينة)' : 'Place of Residence'}
                    </label>
                    <input
                      type="text"
                      required
                      value={residenceLocation}
                      onChange={(e) => setResidenceLocation(e.target.value)}
                      placeholder={lang === 'ar' ? 'مثال: الدوحة، قطر' : 'e.g. Doha, Qatar'}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5B554E] mb-1">
                      {lang === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone Number'}
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+974 5500 0000"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums focus:outline-none focus:border-[#007A3D]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
              </label>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'الرقم السري' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 text-sm font-semibold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] transition-colors cursor-pointer disabled:opacity-60"
            >
              {authLoading
                ? lang === 'ar'
                  ? 'جاري المعالجة...'
                  : 'Processing...'
                : authMode === 'register'
                  ? lang === 'ar'
                    ? 'إنشاء الحساب'
                    : 'Create Account'
                  : lang === 'ar'
                    ? 'دخول للحساب'
                    : 'Sign In'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#E6DFD3]">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authLoading}
              className="w-full py-2.5 text-sm font-medium bg-white border border-[#D8CFC0] text-[#141517] rounded-lg hover:border-[#007A3D] transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'الدخول السريع بحساب Google' : 'Continue with Google'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header Profile Card */}
      <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#0D5D43] font-semibold">
            <User className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'ar' ? 'حساب العميل · تتبع الطلبات' : 'Customer Account'}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#16241E]">
            {profile?.fullName || firebaseUser.email}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#5A6B63]">
            <span>{firebaseUser.email}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#C4922A]" />
              {profile?.residenceLocation || '—'}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums" dir="ltr">
              <Phone className="w-3.5 h-3.5 text-[#C4922A]" />
              {profile?.phone || '—'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setEditingProfile((prev) => !prev)}
            className="px-4 py-2 text-xs font-medium bg-[#F3F6F4] text-[#16241E] border border-[#DCE5DF] rounded-xl hover:bg-[#E4EFE9] cursor-pointer"
          >
            {lang === 'ar' ? 'تعديل الإقامة والهاتف' : 'Edit Residence & Phone'}
          </button>
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#DCE5DF] text-[#5A6B63] rounded-xl hover:text-[#16241E] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3.5 rounded-xl bg-[#EAF4EE] border border-[#B8DEC7] text-xs text-[#0D5D43] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-[#DCE5DF] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end shadow-xs"
        >
          <div>
            <label className="block text-xs text-[#5A6B63] mb-1">
              {lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs text-[#5A6B63] mb-1">
              {lang === 'ar' ? 'مكان الإقامة' : 'Residence'}
            </label>
            <input
              type="text"
              required
              value={editResidence}
              onChange={(e) => setEditResidence(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs text-[#5A6B63] mb-1">
              {lang === 'ar' ? 'رقم الهاتف' : 'Phone'}
            </label>
            <input
              type="tel"
              required
              dir="ltr"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
          </div>
          <button
            type="submit"
            className="py-2.5 px-4 text-xs font-semibold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
          >
            {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Orders & Live 4-Stage Tracking */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#16241E]">
              {lang === 'ar' ? 'طلباتي وتتبع الهدايا المباشر' : 'My Gift Orders & Live Tracking'}
            </h2>
            <p className="text-xs text-[#5A6B63]">
              {lang === 'ar'
                ? 'تحديث فوري لكل مرحلة: تم استلام الطلب ← جاري التحضير ← الآن بالتوصيل ← تم التسليم'
                : 'Real-time progress: Order Received → Preparing → Out for Delivery → Delivered'}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#0D5D43] bg-[#EAF4EE] px-3 py-1.5 rounded-xl tabular-nums">
            {orders.length} {lang === 'ar' ? 'طلبات' : 'orders'}
          </span>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-10 text-center space-y-2 shadow-xs">
            <Package className="w-8 h-8 text-[#C4922A] mx-auto" />
            <p className="text-sm text-[#5A6B63]">
              {lang === 'ar'
                ? 'لم ترسل أي هدايا بعد. اختر محافظة المستلم من الصفحة الرئيسية لإرسال هديتك الأولى وسيظهر شريط التتبع الكامل هنا فور الدفع.'
                : 'No gift orders yet. Select a recipient governorate from Home to send your first gift and see live 4-stage tracking here right after checkout.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {orders.map((order) => {
              const gov = SYRIAN_GOVERNORATES.find((g) => g.id === order.governorateId);
              return (
                <div
                  key={order.orderId}
                  className="bg-white border border-[#DCE5DF] rounded-2xl p-5 space-y-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E7EFEA]">
                    <div>
                      <div className="font-mono-code text-xs text-[#0D5D43] font-semibold">
                        {order.orderId}
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#16241E]">
                        {order.storeName}
                      </h3>
                      <p className="text-xs text-[#5A6B63]">
                        {gov?.name[lang] || order.governorateId} · {order.recipientAddress}
                      </p>
                    </div>
                    <div className="text-end shrink-0">
                      <div className="text-base font-bold text-[#16241E] tabular-nums">
                        {formatMoney(order.subtotalUSD, currency, lang)}
                      </div>
                      <div
                        className={`inline-block mt-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                          order.status === 'rejected'
                            ? 'bg-red-50 text-red-700'
                            : order.status === 'delivered'
                              ? 'bg-[#0D5D43] text-white'
                              : 'bg-[#EAF4EE] text-[#0D5D43]'
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status][lang]}
                      </div>
                    </div>
                  </div>

                  {/* Live 4-Stage Tracking Bar */}
                  <OrderTrackingBar
                    status={order.status}
                    lang={lang}
                    courierName={order.courierName}
                    etaMinutes={order.etaMinutes}
                    rejectionReason={order.rejectionReason}
                  />

                  <div className="text-xs text-[#42544C] space-y-1.5 bg-[#FAFCFB] border border-[#E7EFEA] rounded-xl p-3.5">
                    <div>
                      <strong className="text-[#16241E]">
                        {lang === 'ar' ? 'الهدية:' : 'Gift:'}
                      </strong>{' '}
                      {order.itemSummary}
                    </div>
                    <div>
                      <strong className="text-[#16241E]">
                        {lang === 'ar' ? 'المستلم:' : 'Recipient:'}
                      </strong>{' '}
                      {order.recipientName} (<span dir="ltr">{order.recipientPhone}</span>)
                    </div>
                    {order.cardMessage && (
                      <div className="flex items-start gap-1.5 text-[#0D5D43]">
                        <Mail className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong>{lang === 'ar' ? 'بطاقة الإهداء:' : 'Card:'}</strong>{' '}
                          {order.cardMessage}
                        </span>
                      </div>
                    )}
                    {order.orderNotes && (
                      <div className="text-[11px] text-[#5A6B63]">
                        <strong>{lang === 'ar' ? 'تفاصيل الدفع والملاحظات:' : 'Payment & Notes:'}</strong>{' '}
                        {order.orderNotes}
                      </div>
                    )}
                  </div>

                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIssueOrder(order)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D5D43] hover:underline cursor-pointer"
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'الإبلاغ عن مشكلة' : 'Report Issue'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Report Issue Modal */}
      {issueOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitIssue}
            className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar' ? `بلاغ للطلب ${issueOrder.orderId}` : `Report Issue (${issueOrder.orderId})`}
            </h3>
            <input
              type="text"
              required
              value={issueSubject}
              onChange={(e) => setIssueSubject(e.target.value)}
              placeholder={lang === 'ar' ? 'عنوان المشكلة' : 'Issue subject'}
              className="w-full px-3 py-2 text-sm border border-[#DFD7C8] rounded-lg"
            />
            <textarea
              required
              rows={3}
              value={issueDetails}
              onChange={(e) => setIssueDetails(e.target.value)}
              placeholder={lang === 'ar' ? 'اشرح التفاصيل ليتابعها فريق الموظفين...' : 'Describe the issue...'}
              className="w-full px-3 py-2 text-sm border border-[#DFD7C8] rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssueOrder(null)}
                className="px-4 py-2 text-xs font-medium border border-[#D8CFC0] rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'إرسال البلاغ' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/ErrorBoundary.tsx`

```tsx
import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] text-[#1B1817] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E6DFD3] rounded-xl p-8 space-y-4 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#007A3D]">
              حدث خطأ غير متوقع · Application Notice
            </h1>
            <p className="text-sm text-[#5B554E] break-words">
              {this.state.errorMessage || 'Please reload the page to continue.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] transition-colors cursor-pointer"
            >
              إعادة تحميل الصفحة · Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/Header.tsx`

```tsx
import { ArrowLeft, ArrowRight, Home, Search, ShieldCheck, ShoppingBag, Store, Users } from 'lucide-react';
import { CURRENCIES } from '../data/translations';
import { UI_COPY } from '../data/translations';
import { Currency, Language } from '../types';
import { BrandEmblem } from './BrandLogo';

export type CustomerTab = 'home' | 'governorates' | 'gifts' | 'account';
export type PartnerTab = 'merchant' | 'staff' | 'owner';

interface HeaderProps {
  lang: Language;
  currency: Currency;
  portalMode: 'customer' | 'partners';
  activePartnerTab: PartnerTab;
  showTopHomeBtn: boolean;
  bagCount: number;
  searchOpen: boolean;
  onChangeCurrency: (c: Currency) => void;
  onToggleSearch: () => void;
  onToggleLang: () => void;
  onGoHome: () => void;
  onOpenBag: () => void;
  onSelectPartnerTab: (tab: PartnerTab) => void;
  onExitPartnerConsole: () => void;
}

export function Header({
  lang,
  currency,
  portalMode,
  activePartnerTab,
  showTopHomeBtn,
  bagCount,
  searchOpen,
  onChangeCurrency,
  onToggleSearch,
  onToggleLang,
  onGoHome,
  onOpenBag,
  onSelectPartnerTab,
  onExitPartnerConsole,
}: HeaderProps) {
  const t = UI_COPY[lang];
  const ReturnIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  if (portalMode === 'partners') {
    const partnerTabs: Array<{ key: PartnerTab; label: string; icon: typeof Store }> = [
      { key: 'merchant', label: t.nav.merchant, icon: Store },
      { key: 'staff', label: t.nav.staff, icon: Users },
      { key: 'owner', label: t.nav.owner, icon: ShieldCheck },
    ];

    return (
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DDE6E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <BrandEmblem className="w-9 h-9 shrink-0 drop-shadow-[0_2px_6px_rgba(166,119,30,0.28)]" />
            <div>
              <div className="font-display text-lg font-bold bg-gradient-to-l from-[#7F5810] via-[#BC8B26] to-[#78520E] bg-clip-text text-transparent leading-tight">
                {lang === 'ar' ? 'سريانا كادو · لوحة الإدارة والشركاء' : 'SYRIANA CADEAU · Control Console'}
              </div>
              <div className="text-[11px] text-[#0D5D43] font-medium">
                {lang === 'ar'
                  ? 'لوحة منفصلة مربوطة بقاعدة البيانات مباشرة'
                  : 'Dedicated Partner & Governance Console'}
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-2 bg-[#F3F6F4] p-1 rounded-xl border border-[#E2EAE5]">
            {partnerTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activePartnerTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onSelectPartnerTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0D5D43] text-white shadow-xs'
                      : 'text-[#42544C] hover:text-[#0D5D43]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5DF] text-[#16241E] hover:border-[#0D5D43] cursor-pointer"
            >
              {lang === 'ar' ? 'EN' : 'العربية'}
            </button>
            <button
              type="button"
              onClick={onExitPartnerConsole}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#E4EFE9] text-[#0D5D43] border border-[#0D5D43]/20 rounded-xl hover:bg-[#D5E6DD] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ReturnIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'ar' ? 'تطبيق العملاء' : 'Storefront App'}</span>
            </button>
          </div>
        </div>

        <div className="md:hidden border-t border-[#E6ECE8] px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {partnerTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activePartnerTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectPartnerTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  active ? 'bg-[#0D5D43] text-white' : 'bg-[#F3F6F4] text-[#42544C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-[#F3F6F4]/95 backdrop-blur-md border-b border-[#E3EAE5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Royal Gold Brand Wordmark & Gift Box Emblem (1-click always returns to Home) */}
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2.5 text-start whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C89D3C]"
        >
          <BrandEmblem className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 drop-shadow-[0_2px_8px_rgba(166,119,30,0.3)]" />
          <div className="flex flex-col leading-none">
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-l from-[#7F5810] via-[#C4922A] to-[#7A530E] bg-clip-text text-transparent">
              {t.brand}
            </span>
            <span className="text-[9px] tracking-[0.22em] font-semibold text-[#0D5D43] mt-0.5">
              {lang === 'en' ? t.brandSub : 'SYRIANA CADEAU'}
            </span>
          </div>
        </button>

        {/* Action Cluster: Home shortcut (when in subviews), Currency, Bag, Search */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {showTopHomeBtn && (
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#E4EFE9] text-[#0D5D43] rounded-full hover:bg-[#D5E6DD] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.nav.gifts}</span>
            </button>
          )}

          <select
            aria-label={lang === 'ar' ? 'اختر العملة' : 'Select currency'}
            value={currency}
            onChange={(e) => onChangeCurrency(e.target.value as Currency)}
            className="bg-white text-[#16241E] border border-[#DCE5DF] rounded-full px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-[#0D5D43] cursor-pointer max-w-[140px] sm:max-w-[190px]"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} ({c.symbol})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenBag}
            aria-label={t.nav.bag}
            className="relative p-2 text-[#16241E] hover:text-[#0D5D43] rounded-full hover:bg-[#E4EFE9]/70 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
            {bagCount > 0 && (
              <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0D5D43] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {bagCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleSearch}
            aria-label={lang === 'ar' ? 'بحث عن هدية' : 'Search gifts'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-full transition-colors cursor-pointer ${
              searchOpen
                ? 'bg-[#0D5D43] text-white'
                : 'text-[#16241E] hover:text-[#0D5D43] hover:bg-[#E4EFE9]/70'
            }`}
          >
            <Search className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
            <span className="hidden sm:inline text-xs font-semibold">
              {lang === 'ar' ? 'بحث' : 'Search'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/MerchantPortal.tsx`

```tsx
import {
  BellRing,
  Check,
  DollarSign,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  PackagePlus,
  Plus,
  Printer,
  Settings,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PROD_IMAGES, STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { isOwnerEmail } from '../firebase';
import {
  addStoreProduct,
  deleteStoreProduct,
  loginUserWithEmail,
  loginWithGoogle,
  logoutUser,
  registerMerchantStore,
  registerUserWithEmail,
  subscribeMerchantOrders,
  subscribeMerchantPayouts,
  subscribeMerchantStores,
  subscribeStoreProducts,
  updateMerchantOrderStatus,
  updateMerchantStoreDetails,
  updateStoreProduct,
} from '../services/firestoreService';
import {
  AudienceType,
  Currency,
  GiftOrder,
  Language,
  PayoutTransfer,
  Store,
  StoreCategory,
  StoreProduct,
  UserProfile,
} from '../types';
import { playOrderAlertSound } from '../utils/soundAlert';

interface MerchantPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  onProfileUpdated: (p: UserProfile) => void;
}

const PRESET_PRODUCT_IMAGES = [
  { label: 'فاشن وأزياء · Luxury Fashion', url: PROD_IMAGES.fashion },
  { label: 'أحذية فاخرة · Luxury Shoes', url: PROD_IMAGES.shoes },
  { label: 'ساعات وإكسسوارات · Watches & Accessories', url: PROD_IMAGES.accessories },
  { label: 'موبايلات ولابتوبات · Mobiles & Laptops', url: PROD_IMAGES.electronics },
  { label: 'مطاعم وكافيهات · Restaurants & Cafés', url: PROD_IMAGES.restaurants },
  { label: 'سوبرماركت ومؤونة · Supermarket Hamper', url: PROD_IMAGES.supermarket },
  { label: 'أدوات منزلية · Home Appliances', url: PROD_IMAGES.home_appliances },
  { label: 'عطور · Fine Perfume', url: PROD_IMAGES.perfumes },
  { label: 'بخور ومباخر · Oud & Incense', url: PROD_IMAGES.oud },
  { label: 'باقة ورد دمشقي · Damask Roses', url: PROD_IMAGES.roses },
  { label: 'هدايا وتحف صدف · Mother-of-Pearl', url: PROD_IMAGES.pearl },
];

export function MerchantPortal({
  lang,
  currency,
  firebaseUser,
  profile,
  onProfileUpdated,
}: MerchantPortalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Store registration fields
  const [showAddAnotherStore, setShowAddAnotherStore] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [commercialRegistry, setCommercialRegistry] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [storePhone, setStorePhone] = useState('+963 9');
  const [payoutMethod, setPayoutMethod] = useState<'iban' | 'sham_cash'>('sham_cash');
  const [payoutAccount, setPayoutAccount] = useState('');
  const [govId, setGovId] = useState(SYRIAN_GOVERNORATES[0].id);
  const [city, setCity] = useState(
    SYRIAN_GOVERNORATES[0].cities[0]?.ar || SYRIAN_GOVERNORATES[0].name.ar
  );
  const [category, setCategory] = useState<StoreCategory>('fashion');

  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [payouts, setPayouts] = useState<PayoutTransfer[]>([]);

  // Store Edit Profile Panel
  const [showStoreSettings, setShowStoreSettings] = useState(false);
  const [editStoreName, setEditStoreName] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editStorePhone, setEditStorePhone] = useState('');
  const [editStoreCity, setEditStoreCity] = useState('');
  const [editPayoutMethod, setEditPayoutMethod] = useState<'iban' | 'sham_cash'>('sham_cash');
  const [editPayoutAccount, setEditPayoutAccount] = useState('');
  const [merchantFeedback, setMerchantFeedback] = useState('');

  // New Product Form
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [priceUSD, setPriceUSD] = useState('95');
  const [imageUrl, setImageUrl] = useState(PROD_IMAGES.fashion);
  const [audience, setAudience] = useState<AudienceType>('unisex');
  const [sizesText, setSizesText] = useState('S, M, L, XL');

  // Edit Existing Product Modal
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const [editProdTitleAr, setEditProdTitleAr] = useState('');
  const [editProdTitleEn, setEditProdTitleEn] = useState('');
  const [editProdPrice, setEditProdPrice] = useState('');
  const [editProdImage, setEditProdImage] = useState('');
  const [editProdDesc, setEditProdDesc] = useState('');

  // Order courier input & audio alert tracking
  const [courierDraft, setCourierDraft] = useState<Record<string, string>>({});
  const prevPendingCountRef = useRef<number>(0);
  const [newOrderToast, setNewOrderToast] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<GiftOrder | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showStatementModal, setShowStatementModal] = useState(false);

  const selectedGov = SYRIAN_GOVERNORATES.find((g) => g.id === govId) || SYRIAN_GOVERNORATES[0];

  useEffect(() => {
    setCity(selectedGov.cities[0]?.[lang] || selectedGov.name[lang]);
  }, [govId, lang, selectedGov]);

  useEffect(() => {
    if (!firebaseUser) {
      setStores([]);
      setProducts([]);
      setOrders([]);
      setPayouts([]);
      return;
    }
    const u1 = subscribeMerchantStores(firebaseUser.uid, (list) => {
      setStores(list);
      setSelectedStoreId((prev) =>
        list.some((s) => s.storeId === prev) ? prev : list[0]?.storeId || ''
      );
    });
    const u2 = subscribeStoreProducts(firebaseUser.uid, setProducts);
    const u3 = subscribeMerchantOrders(firebaseUser.uid, (list) => {
      setOrders(list);
      const pendingCount = list.filter((o) => o.status === 'pending_merchant').length;
      if (pendingCount > prevPendingCountRef.current) {
        playOrderAlertSound();
        setNewOrderToast(
          lang === 'ar'
            ? `تنبيه طلب جديد! لديك ${pendingCount} طلبات بانتظار القبول أو الرفض.`
            : `New Order Alert! ${pendingCount} order(s) awaiting your acceptance.`
        );
      }
      prevPendingCountRef.current = pendingCount;
    });
    const u4 = subscribeMerchantPayouts(firebaseUser.uid, setPayouts);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [firebaseUser, lang]);

  const activeStore = stores.find((s) => s.storeId === selectedStoreId) || stores[0] || null;

  useEffect(() => {
    if (!activeStore) return;
    setEditStoreName(activeStore.storeName);
    setEditOwnerName(activeStore.ownerName);
    setEditStorePhone(activeStore.phone);
    setEditStoreCity(activeStore.city);
    setEditPayoutMethod(activeStore.payoutMethod);
    setEditPayoutAccount(activeStore.payoutAccount);
  }, [activeStore]);

  const storeProducts = useMemo(() => {
    if (!activeStore) return [];
    return products.filter((p) => p.storeId === activeStore.storeId);
  }, [products, activeStore]);

  const storeOrders = useMemo(() => {
    if (!activeStore) return [];
    return orders.filter((o) => o.storeId === activeStore.storeId);
  }, [orders, activeStore]);

  const storePayouts = useMemo(() => {
    if (!activeStore) return payouts;
    return payouts.filter((p) => p.storeId === activeStore.storeId);
  }, [payouts, activeStore]);

  const financialSummary = useMemo(() => {
    const validSalesOrders = storeOrders.filter((o) =>
      ['accepted', 'preparing', 'out_for_delivery', 'delivered'].includes(o.status)
    );
    const grossSalesUSD = validSalesOrders.reduce((s, o) => s + o.subtotalUSD, 0);
    const netEarningsUSD = validSalesOrders.reduce((s, o) => s + o.merchantNetUSD, 0);
    const totalReceivedUSD = storePayouts.reduce((s, p) => s + p.amountUSD, 0);
    const remainingBalanceUSD = Math.max(0, netEarningsUSD - totalReceivedUSD);
    return {
      grossSalesUSD,
      netEarningsUSD,
      totalReceivedUSD,
      remainingBalanceUSD,
      completedCount: validSalesOrders.length,
      validSalesOrders,
    };
  }, [storeOrders, storePayouts]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      if (authMode === 'register') {
        const p = await registerUserWithEmail({
          email: authEmail,
          password: authPassword,
          fullName: authName,
          phone: authPhone,
          residenceLocation: 'Syria',
          role: 'merchant',
        });
        onProfileUpdated(p);
      } else {
        await loginUserWithEmail(authEmail, authPassword);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Auth failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegisterStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setMerchantFeedback('');
    const created = await registerMerchantStore({
      ownerUid: firebaseUser.uid,
      storeName: storeName || ownerName,
      ownerName: ownerName || storeName,
      commercialRegistry,
      nationalId,
      email: firebaseUser.email || authEmail,
      phone: storePhone,
      payoutMethod,
      payoutAccount,
      governorateId: govId,
      city,
      category,
      autoApprove: isOwnerEmail(firebaseUser.email),
    });
    setSelectedStoreId(created.storeId);
    setShowAddAnotherStore(false);
    setStoreName('');
    setOwnerName('');
    setCommercialRegistry('');
    setNationalId('');
    setPayoutAccount('');
    setMerchantFeedback(
      created.status === 'approved'
        ? lang === 'ar'
          ? 'تم تسجيل المتجر وتفعيله مباشرة! يمكنك الآن إضافة منتجاتك.'
          : 'Store registered and approved immediately!'
        : lang === 'ar'
          ? 'تم إرسال تسجيل المتجر بنجاح وهو بانتظار اعتماد المالك أو الموظف لتفعيل النشر.'
          : 'Store registered and awaiting owner/staff approval.'
    );
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore) return;
    await updateMerchantStoreDetails(activeStore.storeId, {
      storeName: editStoreName,
      ownerName: editOwnerName,
      phone: editStorePhone,
      payoutMethod: editPayoutMethod,
      payoutAccount: editPayoutAccount,
      city: editStoreCity,
    });
    setShowStoreSettings(false);
    setMerchantFeedback(
      lang === 'ar' ? 'تم تحديث بيانات المتجر وحساب التحويل بنجاح.' : 'Store profile updated.'
    );
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore) return;
    const isWearable = activeStore.category === 'fashion' || activeStore.category === 'shoes';
    const parsedSizes = isWearable
      ? sizesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 15)
      : undefined;

    await addStoreProduct({
      store: activeStore,
      titleAr,
      titleEn: titleEn || titleAr,
      descriptionAr: descAr,
      descriptionEn: descAr,
      priceUSD: Number(priceUSD) || 50,
      imageUrl,
      ...(isWearable ? { audience } : {}),
      ...(parsedSizes && parsedSizes.length > 0 ? { sizes: parsedSizes } : {}),
    });
    setTitleAr('');
    setTitleEn('');
    setDescAr('');
    setMerchantFeedback(
      lang === 'ar' ? 'تم نشر المنتج في متجرك وظهر للعملاء مباشرة.' : 'Product published live.'
    );
  };

  const openEditProduct = (prod: StoreProduct) => {
    setEditingProduct(prod);
    setEditProdTitleAr(prod.titleAr);
    setEditProdTitleEn(prod.titleEn);
    setEditProdPrice(String(prod.priceUSD));
    setEditProdImage(prod.imageUrl);
    setEditProdDesc(prod.descriptionAr || '');
  };

  const handleSaveEditedProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    await updateStoreProduct(editingProduct.productId, {
      titleAr: editProdTitleAr,
      titleEn: editProdTitleEn || editProdTitleAr,
      priceUSD: Number(editProdPrice) || editingProduct.priceUSD,
      imageUrl: editProdImage,
      descriptionAr: editProdDesc,
      descriptionEn: editProdDesc,
    });
    setEditingProduct(null);
    setMerchantFeedback(lang === 'ar' ? 'تم تعديل تفاصيل وسعر المنتج بنجاح.' : 'Product updated.');
  };

  const handleAcceptOrder = async (order: GiftOrder) => {
    await updateMerchantOrderStatus({
      orderId: order.orderId,
      status: 'accepted',
      courierName:
        courierDraft[order.orderId]?.trim() ||
        (lang === 'ar' ? 'مندوب سريانا كدو المعتمد' : 'Syriana Verified Courier'),
    });
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    await updateMerchantOrderStatus({
      orderId: rejectTarget.orderId,
      status: 'rejected',
      rejectionReason: rejectionReason || 'Unavailable stock',
    });
    setRejectTarget(null);
    setRejectionReason('');
  };

  if (!firebaseUser) {
    return (
      <section className="max-w-xl mx-auto px-6 py-12">
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="font-display text-3xl font-bold text-[#141517]">
              {lang === 'ar' ? 'بوابة أصحاب المتاجر' : 'Merchant Partner Portal'}
            </h1>
            <p className="text-sm text-[#5B554E]">
              {lang === 'ar'
                ? 'سجّل متجرك ضمن محافظتك، أضف منتجاتك وأسعارها، واستقبل الطلبات بتنبيه صوتي مباشر.'
                : 'Register your store in your governorate, publish gifts, and receive instant audio order alerts.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 bg-[#EAE7DF] rounded-lg">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`py-2 text-xs sm:text-sm font-semibold rounded-md cursor-pointer ${
                authMode === 'login' ? 'bg-[#007A3D] text-white' : 'text-[#5B554E]'
              }`}
            >
              {lang === 'ar' ? 'دخول التاجر' : 'Merchant Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-2 text-xs sm:text-sm font-semibold rounded-md cursor-pointer ${
                authMode === 'register' ? 'bg-[#007A3D] text-white' : 'text-[#5B554E]'
              }`}
            >
              {lang === 'ar' ? 'حساب تاجر جديد' : 'New Merchant Account'}
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {authMode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم صاحب المتجر' : 'Owner Full Name'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={authPhone}
                  onChange={(e) => setAuthPhone(e.target.value)}
                  placeholder="+963 9..."
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
              </div>
            )}
            <input
              type="email"
              required
              dir="ltr"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder={lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder={lang === 'ar' ? 'الرقم السري' : 'Password'}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 text-sm font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer disabled:opacity-60"
            >
              {authMode === 'register'
                ? lang === 'ar'
                  ? 'متابعة لتسجيل بيانات المتجر'
                  : 'Continue to Store Registration'
                : lang === 'ar'
                  ? 'دخول لوحة المتجر'
                  : 'Sign In to Store'}
            </button>
          </form>

          <button
            type="button"
            disabled={authBusy}
            onClick={() => void loginWithGoogle('merchant').then(onProfileUpdated)}
            className="w-full py-2.5 text-sm font-medium border border-[#CBC5B7] rounded-lg hover:border-[#007A3D] cursor-pointer"
          >
            {lang === 'ar' ? 'الدخول بحساب Google' : 'Continue with Google'}
          </button>
        </div>
      </section>
    );
  }

  const activeGovCities = activeStore
    ? (SYRIAN_GOVERNORATES.find((g) => g.id === activeStore.governorateId) || SYRIAN_GOVERNORATES[0])
        .cities
    : selectedGov.cities;

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Live Audio & Visual New-Order Alert Banner */}
      {newOrderToast && (
        <div className="p-4 rounded-xl bg-[#CE1126] text-white flex flex-wrap items-center justify-between gap-4 shadow">
          <div className="flex items-center gap-3">
            <BellRing className="w-5 h-5 shrink-0" />
            <span className="text-sm font-bold">{newOrderToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setNewOrderToast(null)}
            className="text-xs underline cursor-pointer"
          >
            {lang === 'ar' ? 'إخفاء التنبيه' : 'Dismiss'}
          </button>
        </div>
      )}

      {merchantFeedback && (
        <div className="p-3.5 rounded-xl bg-[#EAF4EE] border border-[#007A3D]/40 text-xs font-medium text-[#073B21] flex items-center justify-between gap-2">
          <span>{merchantFeedback}</span>
          <button
            type="button"
            onClick={() => setMerchantFeedback('')}
            className="text-[11px] underline cursor-pointer"
          >
            {lang === 'ar' ? 'إغلاق' : 'Close'}
          </button>
        </div>
      )}

      {/* Top Merchant Header */}
      <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-semibold text-[#007A3D]">
            {lang === 'ar' ? 'لوحة تحكم التاجر' : 'Merchant Dashboard'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141517]">
              {activeStore ? activeStore.storeName : profile?.fullName || firebaseUser.email}
            </h1>
            {stores.length > 1 && (
              <select
                value={activeStore?.storeId || ''}
                onChange={(e) => setSelectedStoreId(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold bg-[#EAE7DF] border border-[#CBC5B7] rounded-lg"
              >
                {stores.map((st) => (
                  <option key={st.storeId} value={st.storeId}>
                    {st.storeName} (
                    {SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang]})
                  </option>
                ))}
              </select>
            )}
          </div>
          {activeStore && (
            <p className="text-xs text-[#5B554E]">
              {SYRIAN_GOVERNORATES.find((g) => g.id === activeStore.governorateId)?.name[lang]} ·{' '}
              {activeStore.city} · {STORE_CATEGORY_LABELS[activeStore.category][lang]} ·{' '}
              <strong
                className={
                  activeStore.status === 'approved' ? 'text-[#007A3D]' : 'text-[#CE1126]'
                }
              >
                {activeStore.status === 'approved'
                  ? lang === 'ar'
                    ? 'متجر معتمد ونشط'
                    : 'Approved & Live'
                  : lang === 'ar'
                    ? 'بانتظار اعتماد الإدارة/الموظف'
                    : 'Pending Approval'}
              </strong>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => playOrderAlertSound()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#EAE7DF] text-[#141517] rounded-lg hover:bg-[#DCD7CB] cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-[#007A3D]" />
            <span>{lang === 'ar' ? 'اختبار التنبيه' : 'Test Sound'}</span>
          </button>
          {activeStore && (
            <>
              <button
                type="button"
                onClick={() => setShowStoreSettings((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#EAE7DF] text-[#141517] rounded-lg hover:bg-[#DCD7CB] cursor-pointer"
              >
                <Settings className="w-4 h-4 text-[#007A3D]" />
                <span>{lang === 'ar' ? 'إعدادات المتجر' : 'Store Settings'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddAnotherStore((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#EAE7DF] text-[#141517] rounded-lg hover:bg-[#DCD7CB] cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#007A3D]" />
                <span>{lang === 'ar' ? 'متجر جديد' : 'New Store'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowStatementModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#141517] text-white rounded-lg cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#6EE7B7]" />
                <span>{lang === 'ar' ? 'كشف حساب مفصل' : 'Account Statement'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="px-3.5 py-2 text-xs font-medium border border-[#CBC5B7] rounded-lg cursor-pointer"
          >
            {lang === 'ar' ? 'خروج' : 'Sign Out'}
          </button>
        </div>
      </div>

      {/* Store Settings Form */}
      {activeStore && showStoreSettings && (
        <form
          onSubmit={handleSaveStoreSettings}
          className="bg-[#FCFBF8] border border-[#007A3D] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar' ? 'تحديث بيانات المتجر وحساب التحويل' : 'Update Store Details & Payout'}
            </h2>
            <button
              type="button"
              onClick={() => setShowStoreSettings(false)}
              className="text-xs text-[#5B554E] hover:text-[#141517] cursor-pointer"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={editStoreName}
              onChange={(e) => setEditStoreName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم المتجر' : 'Store Name'}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="text"
              required
              value={editOwnerName}
              onChange={(e) => setEditOwnerName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم صاحب المتجر' : 'Owner Name'}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="tel"
              required
              dir="ltr"
              value={editStorePhone}
              onChange={(e) => setEditStorePhone(e.target.value)}
              placeholder="+963 9..."
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            {activeGovCities.length > 0 ? (
              <select
                value={editStoreCity}
                onChange={(e) => setEditStoreCity(e.target.value)}
                className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              >
                {activeGovCities.map((c) => (
                  <option key={c.en} value={c[lang]}>
                    {c[lang]}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={editStoreCity}
                onChange={(e) => setEditStoreCity(e.target.value)}
                placeholder={lang === 'ar' ? 'دمشق (أو الحي)' : 'Damascus / District'}
                className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              />
            )}
            <select
              value={editPayoutMethod}
              onChange={(e) => setEditPayoutMethod(e.target.value as 'iban' | 'sham_cash')}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            >
              <option value="sham_cash">{lang === 'ar' ? 'كاش شام' : 'Sham Cash'}</option>
              <option value="iban">{lang === 'ar' ? 'تحويل بنكي IBAN' : 'Bank IBAN'}</option>
            </select>
            <input
              type="text"
              required
              dir="ltr"
              value={editPayoutAccount}
              onChange={(e) => setEditPayoutAccount(e.target.value)}
              placeholder={lang === 'ar' ? 'رقم الحساب / الآيبان' : 'Account / IBAN'}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg font-mono-code"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-bold bg-[#007A3D] text-white rounded-lg cursor-pointer"
          >
            {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Store Registration Form (first store or adding another branch) */}
      {!activeStore || showAddAnotherStore ? (
        <form
          onSubmit={handleRegisterStore}
          className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#141517]">
                {lang === 'ar'
                  ? 'تسجيل بيانات متجرك ضمن محافظتك'
                  : 'Register Your Store Within Your Governorate'}
              </h2>
              <p className="text-xs sm:text-sm text-[#5B554E] mt-1">
                {lang === 'ar'
                  ? 'أدخل اسم المتجر أو اسم المالك أو كليهما، السجل التجاري إن وجد أو الهوية الوطنية، ورقم الآيبان أو كاش شام للتحويلات.'
                  : 'Enter store & owner details, national ID or commercial registry, IBAN or Sham Cash, and governorate.'}
              </p>
            </div>
            {showAddAnotherStore && (
              <button
                type="button"
                onClick={() => setShowAddAnotherStore(false)}
                className="text-xs text-[#5B554E] underline cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'اسم المتجر' : 'Store Name'}
              </label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: أزهار الياسمين الدمشقي' : 'Store Name'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'اسم صاحب المتجر' : 'Owner Name'}
              </label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder={lang === 'ar' ? 'الاسم الثلاثي لصاحب المتجر' : 'Owner Full Name'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'رقم الهاتف للتنسيق' : 'Store Phone'}
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={storePhone}
                onChange={(e) => setStorePhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'رقم السجل التجاري (إن وجد)' : 'Commercial Registry (Optional)'}
              </label>
              <input
                type="text"
                value={commercialRegistry}
                onChange={(e) => setCommercialRegistry(e.target.value)}
                placeholder={lang === 'ar' ? 'اختياري' : 'Optional'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'رقم الهوية الوطنية السورية' : 'Syrian National ID'}
              </label>
              <input
                type="text"
                required
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="01010000000"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'طريقة استلام التحويلات' : 'Payout Method'}
              </label>
              <select
                value={payoutMethod}
                onChange={(e) => setPayoutMethod(e.target.value as 'iban' | 'sham_cash')}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              >
                <option value="sham_cash">
                  {lang === 'ar' ? 'كاش شام (Sham Cash)' : 'Sham Cash'}
                </option>
                <option value="iban">
                  {lang === 'ar' ? 'تحويل بنكي (IBAN)' : 'Bank IBAN'}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {payoutMethod === 'iban'
                  ? lang === 'ar'
                    ? 'رقم الآيبان البنكي (IBAN)'
                    : 'Bank IBAN Number'
                  : lang === 'ar'
                    ? 'رقم حساب / محفظة كاش شام'
                    : 'Sham Cash Account Number'}
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={payoutAccount}
                onChange={(e) => setPayoutAccount(e.target.value)}
                placeholder={payoutMethod === 'iban' ? 'SY...' : 'SC-963-...'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg font-mono-code"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'المحافظة (مسجل ضمنها فقط)' : 'Governorate'}
              </label>
              <select
                value={govId}
                onChange={(e) => setGovId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              >
                {SYRIAN_GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name[lang]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'المدينة / المنطقة' : 'City / District'}
              </label>
              {selectedGov.cities.length > 0 ? (
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                >
                  {selectedGov.cities.map((c) => (
                    <option key={c.en} value={c[lang]}>
                      {c[lang]}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={lang === 'ar' ? 'دمشق (أو الحي مثل المزة / المالكي)' : 'Damascus / District'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'نوع المتجر / القسم' : 'Store Division'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StoreCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              >
                {(Object.keys(STORE_CATEGORY_LABELS) as StoreCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {STORE_CATEGORY_LABELS[key][lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-3 text-sm font-semibold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] cursor-pointer"
          >
            {lang === 'ar' ? 'إرسال طلب تسجيل المتجر' : 'Submit Store Registration'}
          </button>
        </form>
      ) : (
        <>
          {/* Financial KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'إجمالي المبيعات المعتمدة' : 'Gross Approved Sales'}
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-1 tabular-nums">
                {formatMoney(financialSummary.grossSalesUSD, currency, lang)}
              </div>
            </div>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'صافي أرباحك (٩٠٪)' : 'Your Net Earnings (90%)'}
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-1 tabular-nums">
                {formatMoney(financialSummary.netEarningsUSD, currency, lang)}
              </div>
            </div>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'المبالغ المحولة والمستلمة' : 'Received Payouts'}
              </div>
              <div className="text-2xl font-bold text-[#007A3D] mt-1 tabular-nums">
                {formatMoney(financialSummary.totalReceivedUSD, currency, lang)}
              </div>
            </div>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'الرصيد المتبقي لك' : 'Remaining Balance Owed'}
              </div>
              <div className="text-2xl font-bold text-[#CE1126] mt-1 tabular-nums">
                {formatMoney(financialSummary.remainingBalanceUSD, currency, lang)}
              </div>
            </div>
          </div>

          {/* Orders Queue + Product Management */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Orders Management */}
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#141517]">
                {lang === 'ar'
                  ? `الطلبات الواردة والتسليم (${storeOrders.length})`
                  : `Incoming Orders & Fulfillment (${storeOrders.length})`}
              </h2>

              {storeOrders.length === 0 ? (
                <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-8 text-center text-sm text-[#5B554E]">
                  {lang === 'ar'
                    ? 'لا توجد طلبات واردة لهذا المتجر حالياً. عند وصول أي طلب سيصدر تنبيه صوتي فوري.'
                    : 'No incoming orders yet. An audio chime will alert you immediately on new orders.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {storeOrders.map((ord) => (
                    <div
                      key={ord.orderId}
                      className={`bg-[#FCFBF8] border rounded-xl p-5 space-y-3 ${
                        ord.status === 'pending_merchant'
                          ? 'border-[#CE1126] ring-1 ring-[#CE1126]/25'
                          : 'border-[#DCD7CB]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <span className="font-mono-code text-xs text-[#007A3D] font-bold">
                            {ord.orderId}
                          </span>
                          <div className="font-bold text-sm text-[#141517]">
                            {ord.itemSummary}
                          </div>
                          <div className="text-xs text-[#4B4E52]">
                            {lang === 'ar' ? 'المستلم:' : 'Recipient:'} {ord.recipientName} ·{' '}
                            {ord.recipientAddress} · <span dir="ltr">{ord.recipientPhone}</span>
                          </div>
                          <div className="text-[11px] text-[#5B554E]">
                            {lang === 'ar' ? 'العميل المغترب:' : 'Sender:'} {ord.customerName} (
                            {ord.customerResidence})
                          </div>
                          {ord.cardMessage && (
                            <div className="text-xs text-[#141517] bg-[#F4F2EC] p-2 rounded border border-[#DCD7CB]">
                              {lang === 'ar' ? 'بطاقة الإهداء:' : 'Card:'} «{ord.cardMessage}»
                            </div>
                          )}
                          {ord.orderNotes && (
                            <div className="text-xs text-[#CE1126] font-medium">
                              {lang === 'ar' ? 'ملاحظات الطلب:' : 'Notes:'} {ord.orderNotes}
                            </div>
                          )}
                        </div>
                        <div className="text-end">
                          <div className="font-bold text-[#141517] tabular-nums">
                            {formatMoney(ord.merchantNetUSD, currency, lang)}
                          </div>
                          <div className="text-[11px] font-semibold text-[#007A3D]">{ord.status}</div>
                        </div>
                      </div>

                      {ord.status !== 'delivered' && ord.status !== 'rejected' && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EAE7DF]">
                          <input
                            type="text"
                            value={courierDraft[ord.orderId] ?? ord.courierName ?? ''}
                            onChange={(e) =>
                              setCourierDraft((prev) => ({
                                ...prev,
                                [ord.orderId]: e.target.value,
                              }))
                            }
                            placeholder={
                              lang === 'ar' ? 'اسم مندوب التوصيل / رقم التتبع' : 'Courier Name'
                            }
                            className="px-3 py-1.5 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg flex-1 min-w-[160px]"
                          />

                          {ord.status === 'pending_merchant' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleAcceptOrder(ord)}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'قبول الطلب' : 'Accept Order'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectTarget(ord)}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-[#CE1126] text-white rounded-lg cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'رفض' : 'Reject'}</span>
                              </button>
                            </>
                          ) : (
                            (['preparing', 'out_for_delivery', 'delivered'] as const).map(
                              (nextSt) => (
                                <button
                                  key={nextSt}
                                  type="button"
                                  onClick={() =>
                                    void updateMerchantOrderStatus({
                                      orderId: ord.orderId,
                                      status: nextSt,
                                      courierName:
                                        courierDraft[ord.orderId]?.trim() || ord.courierName,
                                    })
                                  }
                                  className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                                    ord.status === nextSt
                                      ? 'bg-[#007A3D] text-white border-[#007A3D]'
                                      : 'bg-[#F4F2EC] text-[#141517] border-[#CBC5B7]'
                                  }`}
                                >
                                  {nextSt === 'preparing'
                                    ? lang === 'ar'
                                      ? 'قيد التجهيز'
                                      : 'Preparing'
                                    : nextSt === 'out_for_delivery'
                                      ? lang === 'ar'
                                        ? 'مع المندوب'
                                        : 'Out for Delivery'
                                      : lang === 'ar'
                                        ? 'تم التسليم'
                                        : 'Delivered'}
                                </button>
                              )
                            )
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Product Upload & Management */}
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleAddProduct}
                className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <PackagePlus className="w-4 h-4 text-[#007A3D]" />
                  <h3 className="font-display text-xl font-bold text-[#141517]">
                    {lang === 'ar' ? 'إضافة هدية / منتج جديد' : 'Add Gift Product'}
                  </h3>
                </div>

                {!activeStore.canPublishProducts && (
                  <p className="text-xs text-[#CE1126] bg-red-50 border border-red-200 p-2.5 rounded-lg">
                    {lang === 'ar'
                      ? 'بانتظار موافقة المالك أو الموظف لمنح متجرك صلاحية النشر في الواجهة.'
                      : 'Awaiting owner/staff approval to publish products to the storefront.'}
                  </p>
                )}

                <input
                  type="text"
                  required
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم الهدية بالعربي' : 'Product Title (Arabic)'}
                  className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم الهدية بالإنجليزي (اختياري)' : 'Product Title (English)'}
                  className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    required
                    min="1"
                    step="1"
                    value={priceUSD}
                    onChange={(e) => setPriceUSD(e.target.value)}
                    placeholder="Price USD"
                    className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
                  />
                  <select
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  >
                    {PRESET_PRODUCT_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={lang === 'ar' ? 'أو ضع رابط صورة المنتج المباشر' : 'Or custom image URL'}
                  className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                {(activeStore.category === 'fashion' || activeStore.category === 'shoes') && (
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={audience}
                      onChange={(e) => setAudience(e.target.value as AudienceType)}
                      className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                    >
                      <option value="men">{lang === 'ar' ? 'رجالي' : 'Men'}</option>
                      <option value="women">{lang === 'ar' ? 'نسائي' : 'Women'}</option>
                      <option value="kids">{lang === 'ar' ? 'أطفال' : 'Kids'}</option>
                      <option value="unisex">{lang === 'ar' ? 'الكل / مشترك' : 'Unisex'}</option>
                    </select>
                    <input
                      type="text"
                      value={sizesText}
                      onChange={(e) => setSizesText(e.target.value)}
                      placeholder={
                        activeStore.category === 'shoes' ? '39, 40, 41, 42, 43' : 'S, M, L, XL'
                      }
                      className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                    />
                  </div>
                )}
                <textarea
                  rows={2}
                  value={descAr}
                  onChange={(e) => setDescAr(e.target.value)}
                  placeholder={lang === 'ar' ? 'وصف الهدية ومحتوياتها...' : 'Gift description...'}
                  className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <button
                  type="submit"
                  disabled={!activeStore.canPublishProducts}
                  className="w-full py-2.5 text-sm font-bold bg-[#007A3D] text-white rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {lang === 'ar' ? 'نشر المنتج في متجرك' : 'Publish Product'}
                </button>
              </form>

              {/* Store's Published Products */}
              <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5 space-y-3">
                <h4 className="text-sm font-bold text-[#141517]">
                  {lang === 'ar'
                    ? `منتجات متجرك (${storeProducts.length})`
                    : `Your Products (${storeProducts.length})`}
                </h4>
                {storeProducts.length === 0 ? (
                  <p className="text-xs text-[#5B554E]">
                    {lang === 'ar' ? 'لم تنشر منتجات بعد في هذا المتجر.' : 'No products yet.'}
                  </p>
                ) : (
                  storeProducts.map((prod) => (
                    <div
                      key={prod.productId}
                      className="flex items-center justify-between gap-3 py-2.5 border-b border-[#EAE7DF] last:border-b-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={prod.imageUrl}
                          alt={prod.titleAr}
                          referrerPolicy="no-referrer"
                          className={`w-11 h-11 rounded object-cover shrink-0 ${
                            prod.active ? '' : 'opacity-45 grayscale'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#141517] truncate">
                            {lang === 'ar' ? prod.titleAr : prod.titleEn}
                          </div>
                          <div className="text-xs text-[#007A3D] tabular-nums">
                            {formatMoney(prod.priceUSD, currency, lang)}{' '}
                            {!prod.active && (
                              <span className="text-[10px] text-[#CE1126]">
                                ({lang === 'ar' ? 'متوقف' : 'Paused'})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void updateStoreProduct(prod.productId, { active: !prod.active })
                          }
                          className="p-1.5 text-[#5B554E] hover:text-[#007A3D] cursor-pointer"
                          title={prod.active ? 'إيقاف مؤقت' : 'تفعيل العرض'}
                        >
                          {prod.active ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProduct(prod)}
                          className="p-1.5 text-[#5B554E] hover:text-[#141517] cursor-pointer"
                          title={lang === 'ar' ? 'تعديل المنتج' : 'Edit Product'}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteStoreProduct(prod.productId)}
                          className="p-1.5 text-[#7D756C] hover:text-[#CE1126] cursor-pointer"
                          aria-label="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedProduct}
            className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar' ? 'تعديل المنتج' : 'Edit Product'}
            </h3>
            <input
              type="text"
              required
              value={editProdTitleAr}
              onChange={(e) => setEditProdTitleAr(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم بالعربي' : 'Title AR'}
              className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="text"
              value={editProdTitleEn}
              onChange={(e) => setEditProdTitleEn(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم بالإنجليزي' : 'Title EN'}
              className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="number"
              required
              min="1"
              step="1"
              value={editProdPrice}
              onChange={(e) => setEditProdPrice(e.target.value)}
              placeholder="Price USD"
              className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
            />
            <input
              type="url"
              required
              value={editProdImage}
              onChange={(e) => setEditProdImage(e.target.value)}
              placeholder="Image URL"
              className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <textarea
              rows={2}
              value={editProdDesc}
              onChange={(e) => setEditProdDesc(e.target.value)}
              placeholder={lang === 'ar' ? 'الوصف' : 'Description'}
              className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2 text-xs border border-[#CBC5B7] rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-[#007A3D] text-white rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'حفظ التعديلات' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reject Order Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReject}
            className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar' ? `رفض الطلب ${rejectTarget.orderId}` : `Reject ${rejectTarget.orderId}`}
            </h3>
            <input
              type="text"
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder={lang === 'ar' ? 'سبب الرفض...' : 'Rejection reason...'}
              className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 text-xs border border-[#CBC5B7] rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#CE1126] text-white rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'تأكيد الرفض' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Account Statement Modal */}
      {showStatementModal && activeStore && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl max-w-2xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#DCD7CB] pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#141517]">
                  {lang === 'ar' ? 'كشف حساب مالي — سريانا كدو' : 'Financial Account Statement'}
                </h3>
                <p className="text-xs text-[#5B554E]">
                  {activeStore.storeName} · {activeStore.payoutMethod.toUpperCase()}:{' '}
                  {activeStore.payoutAccount}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'طباعة الكشف' : 'Print'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#F4F2EC] rounded-lg">
                <div className="text-[#5B554E]">{lang === 'ar' ? 'المبيعات' : 'Sales'}</div>
                <div className="font-bold text-sm tabular-nums">
                  {formatMoney(financialSummary.grossSalesUSD, currency, lang)}
                </div>
              </div>
              <div className="p-3 bg-[#F4F2EC] rounded-lg">
                <div className="text-[#5B554E]">{lang === 'ar' ? 'الصافي (٩٠٪)' : 'Net (90%)'}</div>
                <div className="font-bold text-sm tabular-nums">
                  {formatMoney(financialSummary.netEarningsUSD, currency, lang)}
                </div>
              </div>
              <div className="p-3 bg-[#F4F2EC] rounded-lg">
                <div className="text-[#5B554E]">{lang === 'ar' ? 'المستلم' : 'Paid Out'}</div>
                <div className="font-bold text-sm text-[#007A3D] tabular-nums">
                  {formatMoney(financialSummary.totalReceivedUSD, currency, lang)}
                </div>
              </div>
              <div className="p-3 bg-[#F4F2EC] rounded-lg">
                <div className="text-[#5B554E]">{lang === 'ar' ? 'المتبقي' : 'Balance'}</div>
                <div className="font-bold text-sm text-[#CE1126] tabular-nums">
                  {formatMoney(financialSummary.remainingBalanceUSD, currency, lang)}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#141517] mb-2">
                {lang === 'ar'
                  ? `الطلبات المعتمدة (${financialSummary.validSalesOrders.length})`
                  : `Approved Orders (${financialSummary.validSalesOrders.length})`}
              </h4>
              {financialSummary.validSalesOrders.length === 0 ? (
                <p className="text-xs text-[#5B554E]">
                  {lang === 'ar' ? 'لا توجد طلبات معتمدة بعد.' : 'No approved orders yet.'}
                </p>
              ) : (
                <div className="divide-y divide-[#EAE7DF] text-xs">
                  {financialSummary.validSalesOrders.map((ord) => (
                    <div key={ord.orderId} className="py-2 flex justify-between gap-4">
                      <div>
                        <span className="font-mono-code font-semibold text-[#007A3D]">
                          {ord.orderId}
                        </span>{' '}
                        · {ord.itemSummary}
                      </div>
                      <span className="font-bold tabular-nums shrink-0">
                        +{formatMoney(ord.merchantNetUSD, currency, lang)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#141517] mb-2 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-[#007A3D]" />
                <span>{lang === 'ar' ? 'سجل التحويلات المالية المستلمة' : 'Received Transfers'}</span>
              </h4>
              {storePayouts.length === 0 ? (
                <p className="text-xs text-[#5B554E]">
                  {lang === 'ar' ? 'لا توجد تحويلات مسجلة بعد.' : 'No transfers recorded yet.'}
                </p>
              ) : (
                <div className="divide-y divide-[#EAE7DF] text-xs">
                  {storePayouts.map((pay) => (
                    <div key={pay.payoutId} className="py-2 flex justify-between gap-4">
                      <div>
                        <span className="font-mono-code font-semibold">{pay.referenceNumber}</span>{' '}
                        · {pay.payoutMethod} ({pay.payoutAccount})
                      </div>
                      <span className="font-bold text-[#007A3D] tabular-nums">
                        +{formatMoney(pay.amountUSD, currency, lang)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-[#DCD7CB]">
              <button
                type="button"
                onClick={() => setShowStatementModal(false)}
                className="px-4 py-2 text-xs font-medium bg-[#141517] text-white rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/OrderTrackingBar.tsx`

```tsx
import { AlertTriangle, Check, CheckCircle2, Clock, Gift, Package, Truck } from 'lucide-react';
import { Language, OrderStatus } from '../types';

interface OrderTrackingBarProps {
  status: OrderStatus;
  lang: Language;
  courierName?: string;
  etaMinutes?: string;
  rejectionReason?: string;
  compact?: boolean;
}

const TRACKING_STAGES = [
  {
    key: 'received',
    label: { ar: 'تم استلام الطلب', en: 'Order Received' },
    icon: Package,
  },
  {
    key: 'preparing',
    label: { ar: 'جاري التحضير', en: 'Preparing' },
    icon: Gift,
  },
  {
    key: 'delivering',
    label: { ar: 'الآن بالتوصيل', en: 'Out for Delivery' },
    icon: Truck,
  },
  {
    key: 'delivered',
    label: { ar: 'تم التسليم', en: 'Delivered' },
    icon: CheckCircle2,
  },
] as const;

export function getTrackingStageIndex(status: OrderStatus): number {
  switch (status) {
    case 'pending_merchant':
    case 'accepted':
      return 0;
    case 'preparing':
      return 1;
    case 'out_for_delivery':
      return 2;
    case 'delivered':
      return 3;
    case 'rejected':
      return -1;
  }
}

function getStageDetailText(status: OrderStatus, lang: Language): string {
  switch (status) {
    case 'pending_merchant':
      return lang === 'ar'
        ? 'تم استلام طلبك بنجاح وبانتظار تأكيد المتجر المباشر.'
        : 'Order received and awaiting store confirmation.';
    case 'accepted':
      return lang === 'ar'
        ? 'تم استلام وقبول الطلب من المتجر وسيدخل مرحلة التجهيز قريباً.'
        : 'Store accepted your gift order and will begin preparing shortly.';
    case 'preparing':
      return lang === 'ar'
        ? 'يقوم المتجر الآن بتجهيز الهدية وتغليفها وكتابة بطاقة الإهداء.'
        : 'The store is wrapping your gift and preparing the card.';
    case 'out_for_delivery':
      return lang === 'ar'
        ? 'المندوب في طريقه الآن لتسليم الهدية إلى المستلم.'
        : 'Courier is on the way to deliver your gift to the recipient.';
    case 'delivered':
      return lang === 'ar'
        ? 'تم تسليم الهدية بنجاح إلى المستلم. شكراً لثقتكم بسريانا كادو.'
        : 'Gift delivered successfully to your loved one.';
    case 'rejected':
      return lang === 'ar'
        ? 'تم رفض الطلب من المتجر. يمكنك التواصل مع الدعم.'
        : 'Order was declined by the store.';
  }
}

export function OrderTrackingBar({
  status,
  lang,
  courierName,
  etaMinutes,
  rejectionReason,
  compact = false,
}: OrderTrackingBarProps) {
  if (status === 'rejected') {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-bold text-red-700">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{lang === 'ar' ? 'تم إلغاء / رفض الطلب من المتجر' : 'Order Declined by Store'}</span>
        </div>
        {rejectionReason && (
          <p className="text-xs text-red-800">
            {lang === 'ar' ? `السبب: ${rejectionReason}` : `Reason: ${rejectionReason}`}
          </p>
        )}
      </div>
    );
  }

  const activeIndex = getTrackingStageIndex(status);
  const progressPercent = (activeIndex / (TRACKING_STAGES.length - 1)) * 100;

  return (
    <div
      className={`rounded-2xl bg-[#F3F6F4] border border-[#DCE5DF] ${
        compact ? 'p-3.5 space-y-3' : 'p-4 space-y-3.5'
      }`}
    >
      {/* Header status pill + ETA */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0D5D43]">
          <span className="w-2 h-2 rounded-full bg-[#0D5D43] animate-pulse" aria-hidden="true" />
          <span>{TRACKING_STAGES[activeIndex].label[lang]}</span>
        </span>
        {etaMinutes && status !== 'delivered' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6B63] tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#C4922A]" aria-hidden="true" />
            <span>
              {lang === 'ar' ? `المدة التقديرية: ${etaMinutes}` : `Est. ${etaMinutes}`}
            </span>
          </span>
        )}
      </div>

      {/* 4-Stage Visual Progress Track */}
      <div className="relative pt-1">
        {/* Track Background & Fill spanning center of col 1 to center of col 4 */}
        <div
          className="absolute top-[19px] inset-x-[12.5%] h-1 bg-[#DCE5DF] rounded-full overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full bg-[#0D5D43] rounded-full transition-all duration-500 start-0 relative"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="relative grid grid-cols-4 gap-1">
          {TRACKING_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const isCompleted = idx < activeIndex || (idx === 3 && activeIndex === 3);
            const isCurrent = idx === activeIndex && activeIndex < 3;
            const isReached = idx <= activeIndex;

            return (
              <div key={stage.key} className="flex flex-col items-center text-center gap-1.5">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all z-10 ${
                    isCompleted
                      ? 'bg-[#0D5D43] border-[#0D5D43] text-white shadow-sm'
                      : isCurrent
                        ? 'bg-white border-[#0D5D43] text-[#0D5D43] ring-4 ring-[#0D5D43]/15'
                        : 'bg-white border-[#CEDAD3] text-[#8E9E96]'
                  }`}
                >
                  {isCompleted && idx < activeIndex ? (
                    <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  ) : (
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>

                <span
                  className={`text-[10px] sm:text-[11px] leading-tight px-0.5 ${
                    isReached
                      ? 'font-bold text-[#0D5D43]'
                      : 'font-medium text-[#75867E]'
                  }`}
                >
                  {stage.label[lang]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Detail Line */}
      {!compact && (
        <div className="pt-2 border-t border-[#E2EAE5] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-[#42544C]">
          <span>{getStageDetailText(status, lang)}</span>
          {courierName && (
            <span className="font-semibold text-[#0D5D43] shrink-0">
              {lang === 'ar' ? `المندوب: ${courierName}` : `Courier: ${courierName}`}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/OwnerAdminPortal.tsx`

```tsx
import {
  Banknote,
  Building2,
  CheckCircle2,
  Crown,
  FileSpreadsheet,
  KeyRound,
  LogOut,
  PlusCircle,
  Printer,
  Shield,
  Store as StoreIcon,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { isOwnerEmail, OWNER_DISPLAY_EMAIL } from '../firebase';
import {
  createStaffAccountByOwner,
  executeOwnerPayoutTransfer,
  fetchAllStaffPermissions,
  fetchAllUsersForOwner,
  fetchScaleCounts,
  loginUserWithEmail,
  loginWithGoogle,
  logoutUser,
  registerMerchantStore,
  removeStaffPermission,
  removeStoreByStaffOrOwner,
  resolveIssueTicket,
  staffUpdateDeliveryTracking,
  subscribeAllOrders,
  subscribeAllPayouts,
  subscribeAllStores,
  subscribeIssuesForStaffOrOwner,
  updateStoreGovernance,
  upsertStaffPermission,
} from '../services/firestoreService';
import {
  Currency,
  GiftOrder,
  Language,
  OrderStatus,
  PayoutTransfer,
  StaffPermission,
  Store,
  StoreCategory,
  SupportIssue,
  UserProfile,
} from '../types';

interface OwnerAdminPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: FirebaseUser | null;
  onGoCustomerAuth: () => void;
}

type AdminTab = 'overview' | 'staff' | 'stores' | 'orders' | 'treasury';

export function OwnerAdminPortal({
  lang,
  currency,
  firebaseUser,
}: OwnerAdminPortalProps) {
  const isOwner = isOwnerEmail(firebaseUser?.email);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Direct Owner Auth Form State
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [scaleCounts, setScaleCounts] = useState({
    totalUsers: 0,
    totalStores: 0,
    totalOrders: 0,
  });
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [staffList, setStaffList] = useState<StaffPermission[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [payouts, setPayouts] = useState<PayoutTransfer[]>([]);
  const [issues, setIssues] = useState<SupportIssue[]>([]);

  // Staff Provisioning Mode ('create_new' creates real Firebase Auth + user + permission; 'promote_existing' promotes a registered user)
  const [staffMode, setStaffMode] = useState<'create_new' | 'promote_existing'>('create_new');
  const [selectedUserUid, setSelectedUserUid] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('+963 9');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffBusy, setStaffBusy] = useState(false);
  const [staffStatusMsg, setStaffStatusMsg] = useState('');
  const [staffErrorMsg, setStaffErrorMsg] = useState('');
  const [permFlags, setPermFlags] = useState({
    canAddStores: true,
    canRemoveStores: false,
    canApproveStores: true,
    canMonitorOrders: true,
    canResolveIssues: true,
    canTrackDeliveries: true,
  });

  // Owner Direct Add & Activate Store Form
  const [showAddStoreForm, setShowAddStoreForm] = useState(false);
  const [newStoreOwnerUid, setNewStoreOwnerUid] = useState('');
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreOwnerName, setNewStoreOwnerName] = useState('');
  const [newStoreEmail, setNewStoreEmail] = useState('');
  const [newStorePhone, setNewStorePhone] = useState('+963 9');
  const [newStorePayoutMethod, setNewStorePayoutMethod] = useState<'iban' | 'sham_cash'>('sham_cash');
  const [newStorePayoutAccount, setNewStorePayoutAccount] = useState('');
  const [newStoreGovId, setNewStoreGovId] = useState(SYRIAN_GOVERNORATES[0].id);
  const [newStoreCity, setNewStoreCity] = useState(
    SYRIAN_GOVERNORATES[0].cities[0]?.ar || SYRIAN_GOVERNORATES[0].name.ar
  );
  const [newStoreCategory, setNewStoreCategory] = useState<StoreCategory>('gifts_antiques');
  const [storeFeedbackMsg, setStoreFeedbackMsg] = useState('');

  // Order courier/resolution drafts
  const [courierDraft, setCourierDraft] = useState<Record<string, string>>({});
  const [issueNoteDraft, setIssueNoteDraft] = useState<Record<string, string>>({});

  // Payout Execution Form
  const [payoutStoreId, setPayoutStoreId] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutRef, setPayoutRef] = useState('');
  const [payoutNotes, setPayoutNotes] = useState('');
  const [payoutStatusMsg, setPayoutStatusMsg] = useState('');

  // Statement Viewer
  const [statementTargetStoreId, setStatementTargetStoreId] = useState<string>('ALL');
  const [statementOpen, setStatementOpen] = useState(false);

  const selectedAddStoreGov =
    SYRIAN_GOVERNORATES.find((g) => g.id === newStoreGovId) || SYRIAN_GOVERNORATES[0];

  useEffect(() => {
    setNewStoreCity(selectedAddStoreGov.cities[0]?.[lang] || selectedAddStoreGov.name[lang]);
  }, [newStoreGovId, lang, selectedAddStoreGov]);

  useEffect(() => {
    if (!firebaseUser || !isOwner) return;
    void fetchScaleCounts().then(setScaleCounts);
    void fetchAllUsersForOwner().then(setUsers);
    void fetchAllStaffPermissions().then(setStaffList);

    const u1 = subscribeAllStores(setStores);
    const u2 = subscribeAllOrders(setOrders);
    const u3 = subscribeAllPayouts(setPayouts);
    const u4 = subscribeIssuesForStaffOrOwner(setIssues);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [firebaseUser, isOwner]);

  const treasurySummary = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'rejected');
    const totalCollectedUSD = activeOrders.reduce((s, o) => s + o.subtotalUSD, 0);
    const platformRevenueUSD = activeOrders.reduce((s, o) => s + o.platformFeeUSD, 0);
    const totalMerchantNetUSD = activeOrders.reduce((s, o) => s + o.merchantNetUSD, 0);
    const totalTransferredUSD = payouts.reduce((s, p) => s + p.amountUSD, 0);
    const remainingOwedUSD = Math.max(0, totalMerchantNetUSD - totalTransferredUSD);
    return {
      totalCollectedUSD,
      platformRevenueUSD,
      totalMerchantNetUSD,
      totalTransferredUSD,
      remainingOwedUSD,
    };
  }, [orders, payouts]);

  const storeFinancialRows = useMemo(() => {
    return stores.map((store) => {
      const storeOrders = orders.filter(
        (o) =>
          o.storeId === store.storeId &&
          ['accepted', 'preparing', 'out_for_delivery', 'delivered'].includes(o.status)
      );
      const gross = storeOrders.reduce((s, o) => s + o.subtotalUSD, 0);
      const net = storeOrders.reduce((s, o) => s + o.merchantNetUSD, 0);
      const paid = payouts
        .filter((p) => p.storeId === store.storeId)
        .reduce((s, p) => s + p.amountUSD, 0);
      return {
        store,
        orderCount: storeOrders.length,
        grossUSD: gross,
        netUSD: net,
        paidUSD: paid,
        remainingUSD: Math.max(0, net - paid),
      };
    });
  }, [stores, orders, payouts]);

  const pendingStores = useMemo(() => stores.filter((s) => s.status === 'pending'), [stores]);

  const handleOwnerGoogleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await loginWithGoogle('customer');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleOwnerEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      await loginUserWithEmail(ownerEmail, ownerPassword);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!firebaseUser) {
    return (
      <section className="max-w-xl mx-auto px-6 py-12">
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="text-center space-y-2">
            <Crown className="w-10 h-10 text-[#007A3D] mx-auto" />
            <h1 className="font-display text-3xl font-bold text-[#141517]">
              {lang === 'ar' ? 'لوحة تحكم المالك الوحيد والأدمن' : 'Sole Owner & Super Admin Console'}
            </h1>
            <p className="text-xs sm:text-sm text-[#4B4E52]">
              {lang === 'ar'
                ? `مخصصة حصراً للمالك الوحيد (${OWNER_DISPLAY_EMAIL}) — شركة سريانا للتجارة، قطر.`
                : `Exclusively bound to Sole Owner (${OWNER_DISPLAY_EMAIL}) — Syriana Trading, Qatar.`}
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={authLoading}
            onClick={() => void handleOwnerGoogleSignIn()}
            className="w-full py-3 text-sm font-bold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] transition-colors cursor-pointer disabled:opacity-60"
          >
            {lang === 'ar' ? 'الدخول السريع بحساب Google للمالك' : 'Owner Sign In with Google'}
          </button>

          <div className="relative flex py-1 items-center">
            <div className="grow border-t border-[#DCD7CB]" />
            <span className="shrink mx-3 text-[11px] text-[#5B554E]">
              {lang === 'ar' ? 'أو عبر البريد والرقم السري' : 'Or with Email & Password'}
            </span>
            <div className="grow border-t border-[#DCD7CB]" />
          </div>

          <form onSubmit={handleOwnerEmailSignIn} className="space-y-3">
            <input
              type="email"
              required
              dir="ltr"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder={OWNER_DISPLAY_EMAIL}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder={lang === 'ar' ? 'الرقم السري' : 'Password'}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 text-sm font-semibold bg-[#141517] text-white rounded-lg hover:bg-[#26282C] cursor-pointer disabled:opacity-60"
            >
              {authLoading
                ? lang === 'ar'
                  ? 'جاري التحقق...'
                  : 'Signing In...'
                : lang === 'ar'
                  ? 'دخول المالك بالإيميل'
                  : 'Sign In with Email'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  if (!isOwner) {
    return (
      <section className="max-w-xl mx-auto px-6 py-14">
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-8 text-center space-y-4">
          <Shield className="w-10 h-10 text-[#CE1126] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#141517]">
            {lang === 'ar' ? 'وصول محصور بالمالك الوحيد' : 'Restricted to Sole Owner'}
          </h1>
          <p className="text-sm text-[#4B4E52]">
            {lang === 'ar'
              ? `هذه اللوحة محصورة بالمالك الوحيد للشركة (${OWNER_DISPLAY_EMAIL}). حسابك المسجل حالياً: ${firebaseUser.email}`
              : `This control center is reserved for the sole owner (${OWNER_DISPLAY_EMAIL}). Current account: ${firebaseUser.email}`}
          </p>
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#141517] text-white rounded-lg cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تسجيل الخروج والدخول بحساب المالك' : 'Sign Out & Switch Account'}</span>
          </button>
        </div>
      </section>
    );
  }

  const handleSelectExistingUser = (uid: string) => {
    setSelectedUserUid(uid);
    const found = users.find((u) => u.uid === uid);
    if (found) {
      setStaffEmail(found.email);
      setStaffName(found.fullName);
    }
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffErrorMsg('');
    setStaffStatusMsg('');
    setStaffBusy(true);
    try {
      if (staffMode === 'create_new') {
        await createStaffAccountByOwner({
          fullName: staffName,
          email: staffEmail,
          password: staffPassword,
          phone: staffPhone,
          ...permFlags,
        });
        setStaffStatusMsg(
          lang === 'ar'
            ? `تم إنشاء حساب الموظف (${staffName}) وتفعيل صلاحياته بنجاح! يمكنه الدخول فوراً عبر الإيميل والرقم السري من خانة الموظفين.`
            : `Staff account (${staffName}) created and permissions activated!`
        );
        setStaffPassword('');
      } else {
        if (!selectedUserUid) {
          throw new Error(lang === 'ar' ? 'يرجى اختيار الحساب من القائمة.' : 'Select a user first.');
        }
        await upsertStaffPermission({
          uid: selectedUserUid,
          email: staffEmail.trim().toLowerCase(),
          fullName: staffName.trim(),
          active: true,
          ...permFlags,
        });
        setStaffStatusMsg(
          lang === 'ar'
            ? `تم تفعيل ومنح صلاحيات الموظف لـ (${staffName}) بنجاح.`
            : `Staff permissions activated for ${staffName}.`
        );
      }
      const [updatedStaff, updatedUsers] = await Promise.all([
        fetchAllStaffPermissions(),
        fetchAllUsersForOwner(),
      ]);
      setStaffList(updatedStaff);
      setUsers(updatedUsers);
      setSelectedUserUid('');
      setStaffEmail('');
      setStaffName('');
    } catch (err) {
      setStaffErrorMsg(err instanceof Error ? err.message : 'Failed to provision staff');
    } finally {
      setStaffBusy(false);
    }
  };

  const handleToggleStaffFlag = async (
    staff: StaffPermission,
    field: keyof Omit<StaffPermission, 'uid' | 'email' | 'fullName' | 'assignedBy' | 'updatedAt'>
  ) => {
    await upsertStaffPermission({
      uid: staff.uid,
      email: staff.email,
      fullName: staff.fullName,
      active: field === 'active' ? !staff.active : staff.active,
      canAddStores: field === 'canAddStores' ? !staff.canAddStores : staff.canAddStores,
      canRemoveStores: field === 'canRemoveStores' ? !staff.canRemoveStores : staff.canRemoveStores,
      canApproveStores: field === 'canApproveStores' ? !staff.canApproveStores : staff.canApproveStores,
      canMonitorOrders: field === 'canMonitorOrders' ? !staff.canMonitorOrders : staff.canMonitorOrders,
      canResolveIssues: field === 'canResolveIssues' ? !staff.canResolveIssues : staff.canResolveIssues,
      canTrackDeliveries:
        field === 'canTrackDeliveries' ? !staff.canTrackDeliveries : staff.canTrackDeliveries,
    });
    setStaffList(await fetchAllStaffPermissions());
  };

  const handleDeleteStaff = async (uid: string) => {
    await removeStaffPermission(uid);
    setStaffList(await fetchAllStaffPermissions());
  };

  const handleOwnerCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setStoreFeedbackMsg('');
    const targetOwnerUid = newStoreOwnerUid.trim() || firebaseUser.uid;
    await registerMerchantStore({
      ownerUid: targetOwnerUid,
      storeName: newStoreName,
      ownerName: newStoreOwnerName,
      email: newStoreEmail || firebaseUser.email || OWNER_DISPLAY_EMAIL,
      phone: newStorePhone,
      payoutMethod: newStorePayoutMethod,
      payoutAccount: newStorePayoutAccount,
      governorateId: newStoreGovId,
      city: newStoreCity,
      category: newStoreCategory,
      autoApprove: true,
    });
    setStoreFeedbackMsg(
      lang === 'ar'
        ? `تمت إضافة وتفعيل متجر (${newStoreName}) مباشرة مع صلاحية النشر في الواجهة.`
        : `Store (${newStoreName}) added and immediately approved.`
    );
    setNewStoreName('');
    setNewStoreOwnerName('');
    setNewStoreEmail('');
    setNewStorePayoutAccount('');
    setShowAddStoreForm(false);
  };

  const handleExecutePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = stores.find((s) => s.storeId === payoutStoreId);
    if (!target) return;
    await executeOwnerPayoutTransfer({
      store: target,
      amountUSD: Number(payoutAmount),
      referenceNumber: payoutRef || `QTR-${Date.now().toString().slice(-6)}`,
      notes: payoutNotes,
    });
    setPayoutAmount('');
    setPayoutRef('');
    setPayoutNotes('');
    setPayoutStatusMsg(
      lang === 'ar'
        ? `تم تنفيذ التحويل المالي إلى ${target.storeName} وتحديث كشف الحساب فوراً.`
        : `Transfer executed to ${target.storeName} and ledger updated.`
    );
  };

  const tabs: Array<{ key: AdminTab; label: string }> = [
    { key: 'overview', label: lang === 'ar' ? 'نظرة شاملة' : 'Overview' },
    {
      key: 'staff',
      label: lang === 'ar' ? `الموظفون والصلاحيات (${staffList.length})` : `Staff (${staffList.length})`,
    },
    {
      key: 'stores',
      label:
        pendingStores.length > 0
          ? lang === 'ar'
            ? `المتاجر (${pendingStores.length} بانتظار الاعتماد)`
            : `Stores (${pendingStores.length} pending)`
          : lang === 'ar'
            ? `كافة المتاجر (${stores.length})`
            : `All Stores (${stores.length})`,
    },
    { key: 'orders', label: lang === 'ar' ? `الطلبات والمشاكل (${orders.length})` : 'Orders & Issues' },
    { key: 'treasury', label: lang === 'ar' ? 'التحويلات وكشف الحساب' : 'Treasury & Statements' },
  ];

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Owner Header */}
      <div className="bg-gradient-to-br from-[#073B21] via-[#0B532F] to-[#141517] text-white border-b-4 border-[#CE1126] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6EE7B7]">
            <Crown className="w-4 h-4 text-[#CE1126]" />
            <span>
              {lang === 'ar'
                ? 'المالك الوحيد والأدمن · شركة سريانا للتجارة (قطر)'
                : 'Sole Owner & Super Admin · Syriana Trading (Qatar)'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            {firebaseUser.email || OWNER_DISPLAY_EMAIL}
          </h1>
          <p className="text-xs text-[#E9EFEA]">
            {lang === 'ar'
              ? 'صلاحية مطلقة على إضافة الموظفين وتحديد صلاحياتهم، اعتماد المتاجر، مراقبة الطلبات، تنفيذ التحويلات المالية، وكشوفات الحساب.'
              : 'Full governance over staff creation & permissions, store approvals, orders, financial payouts, and platform statements.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setStatementTargetStoreId('ALL');
              setStatementOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold bg-[#CE1126] text-white rounded-lg hover:bg-[#AD0E20] cursor-pointer shadow"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{lang === 'ar' ? 'كشف حساب التطبيق الكامل' : 'Full Platform Statement'}</span>
          </button>
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{lang === 'ar' ? 'خروج' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {/* Pending Store Approvals Alert */}
      {pendingStores.length > 0 && (
        <div className="bg-[#FCFBF8] border border-[#007A3D] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-bold text-[#007A3D]">
              {lang === 'ar'
                ? `يوجد ${pendingStores.length} متاجر جديدة بانتظار موافقتك ومنحها صلاحية النشر:`
                : `${pendingStores.length} store(s) awaiting your approval:`}
            </div>
            <div className="text-xs text-[#4B4E52]">
              {pendingStores.map((s) => s.storeName).join(' · ')}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingStores.map((st) => (
              <button
                key={st.storeId}
                type="button"
                onClick={() =>
                  void updateStoreGovernance({
                    storeId: st.storeId,
                    status: 'approved',
                    canPublishProducts: true,
                    expressVerified: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar' ? `اعتماد ${st.storeName}` : `Approve ${st.storeName}`}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#DCD7CB]">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === tab.key
                ? 'bg-[#007A3D] text-white'
                : 'bg-[#FCFBF8] text-[#4B4E52] border border-[#DCD7CB] hover:text-[#141517]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs text-[#5B554E]">
                <Users className="w-4 h-4 text-[#007A3D]" />
                <span>{lang === 'ar' ? 'حسابات العملاء والتجار' : 'Registered Accounts'}</span>
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-2 tabular-nums">
                {scaleCounts.totalUsers.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#7D756C] mt-1">
                {lang === 'ar' ? 'بنية قابلة للتوسع +١ مليون عميل' : 'Indexed for 1M+ scale'}
              </div>
            </div>

            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs text-[#5B554E]">
                <StoreIcon className="w-4 h-4 text-[#007A3D]" />
                <span>{lang === 'ar' ? 'المتاجر المسجلة' : 'Registered Stores'}</span>
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-2 tabular-nums">
                {scaleCounts.totalStores.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#7D756C] mt-1">
                {lang === 'ar' ? 'بنية قابلة للتوسع +١٠٠ ألف متجر' : 'Indexed for 100K+ stores'}
              </div>
            </div>

            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs text-[#5B554E]">
                <Banknote className="w-4 h-4 text-[#007A3D]" />
                <span>{lang === 'ar' ? 'إجمالي الأموال المستلمة' : 'Gross Funds Collected'}</span>
              </div>
              <div className="text-2xl font-bold text-[#007A3D] mt-2 tabular-nums">
                {formatMoney(treasurySummary.totalCollectedUSD, currency, lang)}
              </div>
              <div className="text-[11px] text-[#7D756C] mt-1">
                {lang === 'ar' ? 'عمولة المنصة (١٠٪): ' : 'Platform Fee (10%): '}
                {formatMoney(treasurySummary.platformRevenueUSD, currency, lang)}
              </div>
            </div>

            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs text-[#5B554E]">
                <Building2 className="w-4 h-4 text-[#CE1126]" />
                <span>{lang === 'ar' ? 'مستحقات المتاجر المتبقية' : 'Owed to Stores'}</span>
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-2 tabular-nums">
                {formatMoney(treasurySummary.remainingOwedUSD, currency, lang)}
              </div>
              <div className="text-[11px] text-[#7D756C] mt-1">
                {lang === 'ar' ? 'تم تحويل: ' : 'Transferred: '}
                {formatMoney(treasurySummary.totalTransferredUSD, currency, lang)}
              </div>
            </div>
          </div>

          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6">
            <h2 className="font-display text-xl font-bold text-[#141517] mb-4">
              {lang === 'ar' ? 'المستخدمون المسجلون حديثاً' : 'Recent Registered Accounts'}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="border-b border-[#DCD7CB] text-[#5B554E]">
                  <tr>
                    <th className="py-2 text-start">{lang === 'ar' ? 'الاسم' : 'Name'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'البريد' : 'Email'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'مكان الإقامة' : 'Residence'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'الدور' : 'Role'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'إجراء سريع' : 'Quick Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE7DF]">
                  {users.slice(0, 20).map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 font-medium text-[#141517]">{u.fullName}</td>
                      <td className="py-2.5" dir="ltr">
                        {u.email}
                      </td>
                      <td className="py-2.5">{u.residenceLocation}</td>
                      <td className="py-2.5 font-semibold text-[#007A3D]">{u.role}</td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('staff');
                            setStaffMode('promote_existing');
                            handleSelectExistingUser(u.uid);
                          }}
                          className="text-[#007A3D] font-semibold hover:underline cursor-pointer"
                        >
                          {lang === 'ar' ? 'منح صلاحية موظف' : 'Assign as Staff'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STAFF & GRANULAR PERMISSIONS */}
      {activeTab === 'staff' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveStaff}
            className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#141517]">
                  {lang === 'ar'
                    ? 'إضافة موظف وتحديد صلاحياته'
                    : 'Create Staff Account & Assign Permissions'}
                </h2>
                <p className="text-xs text-[#4B4E52] mt-1">
                  {lang === 'ar'
                    ? 'أنشئ حساب الموظف مباشرة بإيميله وكلمة سره، أو اختر حساباً مسجلاً وحدد الصلاحيات التي تمنحها له.'
                    : 'Create a staff login directly with email & password, or select any registered account and assign granular permissions.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#EAE7DF] rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setStaffMode('create_new')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 font-semibold rounded-md cursor-pointer ${
                    staffMode === 'create_new' ? 'bg-[#007A3D] text-white' : 'text-[#4B4E52]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'إنشاء موظف جديد' : 'Create New Staff'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStaffMode('promote_existing')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 font-semibold rounded-md cursor-pointer ${
                    staffMode === 'promote_existing' ? 'bg-[#007A3D] text-white' : 'text-[#4B4E52]'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'من الحسابات المسجلة' : 'Existing User'}</span>
                </button>
              </div>
            </div>

            {staffStatusMsg && (
              <div className="p-3.5 rounded-lg bg-[#EAF4EE] border border-[#007A3D]/40 text-xs font-medium text-[#073B21]">
                {staffStatusMsg}
              </div>
            )}
            {staffErrorMsg && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {staffErrorMsg}
              </div>
            )}

            {staffMode === 'create_new' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم الموظف الكامل' : 'Staff Full Name'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder={lang === 'ar' ? 'إيميل الموظف' : 'Staff Email'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  placeholder="+963 9..."
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  dir="ltr"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder={lang === 'ar' ? 'كلمة السر للموظف (٦+ أحرف)' : 'Staff Password (6+ chars)'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  required
                  value={selectedUserUid}
                  onChange={(e) => handleSelectExistingUser(e.target.value)}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                >
                  <option value="">
                    {lang === 'ar' ? 'اختر حساباً مسجلاً لترقيته موظفاً...' : 'Select Registered Account...'}
                  </option>
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.fullName} — {u.email}
                    </option>
                  ))}
                </select>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder={lang === 'ar' ? 'إيميل الموظف' : 'Staff Email'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم الموظف' : 'Staff Name'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              {(
                [
                  ['canAddStores', lang === 'ar' ? 'إضافة متاجر' : 'Add Stores'],
                  ['canApproveStores', lang === 'ar' ? 'صلاحيات للمتاجر' : 'Store Perms'],
                  ['canRemoveStores', lang === 'ar' ? 'إزالة متاجر' : 'Remove Stores'],
                  ['canMonitorOrders', lang === 'ar' ? 'مراقبة الطلبات' : 'Monitor Orders'],
                  ['canTrackDeliveries', lang === 'ar' ? 'تتبع التسليم' : 'Track Delivery'],
                  ['canResolveIssues', lang === 'ar' ? 'حل المشاكل' : 'Resolve Issues'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                    permFlags[key]
                      ? 'border-[#007A3D] bg-[#EAF4EE] text-[#073B21] font-semibold'
                      : 'border-[#DCD7CB] bg-[#F4F2EC] text-[#4B4E52]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={permFlags[key]}
                    onChange={() =>
                      setPermFlags((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className="accent-[#007A3D]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <button
              type="submit"
              disabled={staffBusy}
              className="px-6 py-2.5 text-xs sm:text-sm font-bold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] cursor-pointer disabled:opacity-60"
            >
              {staffBusy
                ? lang === 'ar'
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : staffMode === 'create_new'
                  ? lang === 'ar'
                    ? 'إنشاء حساب الموظف وتفعيل الصلاحيات'
                    : 'Create Staff & Activate Permissions'
                  : lang === 'ar'
                    ? 'حفظ ومنح صلاحية الموظف'
                    : 'Save Staff Permissions'}
            </button>
          </form>

          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar' ? 'الموظفون الحاليون وصلاحياتهم' : 'Active Staff Matrix'}
            </h3>
            {staffList.length === 0 ? (
              <p className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'لم يتم تعيين موظفين بعد.' : 'No staff assigned yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[#EAE7DF]">
                {staffList.map((st) => (
                  <div key={st.uid} className="py-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm text-[#141517]">
                          {st.fullName}
                        </span>{' '}
                        <span className="text-xs text-[#5B554E]" dir="ltr">
                          ({st.email})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleStaffFlag(st, 'active')}
                          className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                            st.active
                              ? 'bg-[#EAF4EE] text-[#007A3D]'
                              : 'bg-red-50 text-[#CE1126]'
                          }`}
                        >
                          {st.active
                            ? lang === 'ar'
                              ? 'حساب نشط'
                              : 'Active'
                            : lang === 'ar'
                              ? 'معطل'
                              : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteStaff(st.uid)}
                          className="p-1.5 text-[#CE1126] hover:bg-red-50 rounded cursor-pointer"
                          title={lang === 'ar' ? 'إلغاء صلاحيات الموظف' : 'Remove Staff'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {(
                        [
                          ['canAddStores', lang === 'ar' ? 'إضافة متاجر' : 'Add Stores'],
                          ['canApproveStores', lang === 'ar' ? 'صلاحيات المتاجر' : 'Store Perms'],
                          ['canRemoveStores', lang === 'ar' ? 'إزالة متاجر' : 'Remove Stores'],
                          ['canMonitorOrders', lang === 'ar' ? 'مراقبة الطلبات' : 'Monitor Orders'],
                          ['canTrackDeliveries', lang === 'ar' ? 'تتبع التسليم' : 'Track Delivery'],
                          ['canResolveIssues', lang === 'ar' ? 'حل المشاكل' : 'Resolve Issues'],
                        ] as const
                      ).map(([field, label]) => (
                        <button
                          key={field}
                          type="button"
                          onClick={() => void handleToggleStaffFlag(st, field)}
                          className={`px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                            st[field]
                              ? 'bg-[#007A3D] text-white border-[#007A3D]'
                              : 'bg-[#F4F2EC] text-[#7D756C] border-[#DCD7CB]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: STORES GOVERNANCE + DIRECT STORE ADD */}
      {activeTab === 'stores' && (
        <div className="space-y-6">
          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-[#141517]">
                {lang === 'ar' ? `إدارة كافة المتاجر (${stores.length})` : `All Stores (${stores.length})`}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddStoreForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#007A3D] text-white rounded-lg cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>
                  {lang === 'ar' ? 'إضافة وتفعيل متجر مباشر' : 'Add & Activate Store'}
                </span>
              </button>
            </div>

            {storeFeedbackMsg && (
              <div className="p-3 rounded-lg bg-[#EAF4EE] border border-[#007A3D]/40 text-xs text-[#073B21]">
                {storeFeedbackMsg}
              </div>
            )}

            {showAddStoreForm && (
              <form
                onSubmit={handleOwnerCreateStore}
                className="p-5 rounded-xl bg-[#F4F2EC] border border-[#CBC5B7] space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={newStoreName}
                    onChange={(e) => setNewStoreName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم المتجر' : 'Store Name'}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={newStoreOwnerName}
                    onChange={(e) => setNewStoreOwnerName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم صاحب المتجر' : 'Owner Full Name'}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  />
                  <select
                    value={newStoreOwnerUid}
                    onChange={(e) => {
                      const uid = e.target.value;
                      setNewStoreOwnerUid(uid);
                      const found = users.find((u) => u.uid === uid);
                      if (found) {
                        setNewStoreOwnerName(found.fullName);
                        setNewStoreEmail(found.email);
                        setNewStorePhone(found.phone);
                      }
                    }}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  >
                    <option value="">
                      {lang === 'ar' ? 'ربط بحساب الإدارة أو اختر تاجراً...' : 'Bind to Merchant User (Optional)'}
                    </option>
                    {users.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.fullName} ({u.email})
                      </option>
                    ))}
                  </select>
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={newStoreEmail}
                    onChange={(e) => setNewStoreEmail(e.target.value)}
                    placeholder={lang === 'ar' ? 'إيميل المتجر' : 'Store Email'}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  />
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={newStorePhone}
                    onChange={(e) => setNewStorePhone(e.target.value)}
                    placeholder="+963 9..."
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  />
                  <select
                    value={newStorePayoutMethod}
                    onChange={(e) => setNewStorePayoutMethod(e.target.value as 'iban' | 'sham_cash')}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  >
                    <option value="sham_cash">{lang === 'ar' ? 'كاش شام' : 'Sham Cash'}</option>
                    <option value="iban">{lang === 'ar' ? 'تحويل بنكي IBAN' : 'Bank IBAN'}</option>
                  </select>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={newStorePayoutAccount}
                    onChange={(e) => setNewStorePayoutAccount(e.target.value)}
                    placeholder={lang === 'ar' ? 'رقم كاش شام أو الآيبان' : 'Sham Cash / IBAN'}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  />
                  <select
                    value={newStoreGovId}
                    onChange={(e) => setNewStoreGovId(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  >
                    {SYRIAN_GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name[lang]}
                      </option>
                    ))}
                  </select>
                  {selectedAddStoreGov.cities.length > 0 ? (
                    <select
                      value={newStoreCity}
                      onChange={(e) => setNewStoreCity(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                    >
                      {selectedAddStoreGov.cities.map((c) => (
                        <option key={c.en} value={c[lang]}>
                          {c[lang]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={newStoreCity}
                      onChange={(e) => setNewStoreCity(e.target.value)}
                      placeholder={lang === 'ar' ? 'دمشق (أو الحي)' : 'Damascus / District'}
                      className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                    />
                  )}
                  <select
                    value={newStoreCategory}
                    onChange={(e) => setNewStoreCategory(e.target.value as StoreCategory)}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  >
                    {(Object.keys(STORE_CATEGORY_LABELS) as StoreCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {STORE_CATEGORY_LABELS[k][lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-bold bg-[#007A3D] text-white rounded-lg cursor-pointer"
                >
                  {lang === 'ar' ? 'حفظ وتفعيل المتجر فوراً' : 'Create & Approve Store'}
                </button>
              </form>
            )}

            <div className="divide-y divide-[#EAE7DF]">
              {stores.map((st) => (
                <div
                  key={st.storeId}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-sm text-[#141517]">
                      {st.storeName} · <span className="text-[#007A3D]">{st.ownerName}</span>
                    </div>
                    <div className="text-xs text-[#5B554E]">
                      {SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang]} ({st.city}) ·{' '}
                      {STORE_CATEGORY_LABELS[st.category][lang]} · {st.phone}
                    </div>
                    <div className="text-[11px] font-mono-code text-[#7D756C]">
                      {st.payoutMethod.toUpperCase()}: {st.payoutAccount}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void updateStoreGovernance({
                          storeId: st.storeId,
                          status: st.status === 'approved' ? 'suspended' : 'approved',
                          canPublishProducts: st.status !== 'approved',
                          expressVerified: st.status !== 'approved',
                        })
                      }
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                        st.status === 'approved'
                          ? 'bg-[#EAF4EE] text-[#007A3D]'
                          : 'bg-[#007A3D] text-white'
                      }`}
                    >
                      {st.status === 'approved'
                        ? lang === 'ar'
                          ? 'معتمد (تعليق)'
                          : 'Approved (Suspend)'
                        : lang === 'ar'
                          ? 'اعتماد المتجر الآن'
                          : 'Approve Store'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStatementTargetStoreId(st.storeId);
                        setStatementOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-[#EAE7DF] text-[#141517] rounded-lg cursor-pointer"
                    >
                      {lang === 'ar' ? 'كشف حساب المتجر' : 'Statement'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeStoreByStaffOrOwner(st.storeId)}
                      className="p-2 text-[#CE1126] hover:bg-red-50 rounded-lg cursor-pointer"
                      aria-label="Delete store"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ALL ORDERS & ISSUES */}
      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#141517]">
              {lang === 'ar' ? `كافة طلبات المنصة (${orders.length})` : `All Orders (${orders.length})`}
            </h2>
            <div className="divide-y divide-[#EAE7DF]">
              {orders.map((ord) => (
                <div key={ord.orderId} className="py-4 text-xs space-y-2">
                  <div className="flex justify-between font-semibold">
                    <span className="font-mono-code text-[#007A3D]">{ord.orderId}</span>
                    <span className="tabular-nums">
                      {formatMoney(ord.subtotalUSD, currency, lang)} · {ord.status}
                    </span>
                  </div>
                  <div className="text-[#141517] font-medium">
                    {ord.storeName} → {ord.recipientName} ({ord.recipientAddress})
                  </div>
                  <div className="text-[#5B554E]">
                    {lang === 'ar' ? 'العميل:' : 'Customer:'} {ord.customerName} ({ord.customerResidence})
                  </div>
                  {ord.status !== 'delivered' && ord.status !== 'rejected' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={courierDraft[ord.orderId] ?? ord.courierName ?? ''}
                        onChange={(e) =>
                          setCourierDraft((prev) => ({ ...prev, [ord.orderId]: e.target.value }))
                        }
                        placeholder={lang === 'ar' ? 'اسم المندوب' : 'Courier name'}
                        className="px-2.5 py-1 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded"
                      />
                      {(['preparing', 'out_for_delivery', 'delivered'] as OrderStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            void staffUpdateDeliveryTracking({
                              orderId: ord.orderId,
                              status: st,
                              courierName: courierDraft[ord.orderId] || ord.courierName || 'Syriana Express',
                              etaMinutes: ord.etaMinutes,
                            })
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#141517] text-white rounded cursor-pointer"
                        >
                          {st === 'preparing'
                            ? lang === 'ar'
                              ? 'تجهيز'
                              : 'Prepare'
                            : st === 'out_for_delivery'
                              ? lang === 'ar'
                                ? 'مع المندوب'
                                : 'Out for Delivery'
                              : lang === 'ar'
                                ? 'تم التسليم'
                                : 'Delivered'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#141517]">
              {lang === 'ar' ? `المشاكل والبلاغات (${issues.length})` : `Support Tickets (${issues.length})`}
            </h2>
            <div className="divide-y divide-[#EAE7DF]">
              {issues.map((iss) => (
                <div key={iss.issueId} className="py-3 text-xs space-y-1.5">
                  <div className="flex justify-between font-bold">
                    <span>{iss.subject}</span>
                    <span className="text-[#007A3D]">{iss.status}</span>
                  </div>
                  <p className="text-[#5B554E]">{iss.details}</p>
                  {iss.status !== 'resolved' && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={issueNoteDraft[iss.issueId] || ''}
                        onChange={(e) =>
                          setIssueNoteDraft((prev) => ({ ...prev, [iss.issueId]: e.target.value }))
                        }
                        placeholder={lang === 'ar' ? 'ملاحظة الحل...' : 'Resolution note...'}
                        className="flex-1 px-2.5 py-1 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void resolveIssueTicket({
                            issueId: iss.issueId,
                            status: 'resolved',
                            resolutionNote: issueNoteDraft[iss.issueId] || 'Resolved by Owner',
                          })
                        }
                        className="px-3 py-1 bg-[#007A3D] text-white rounded text-[11px] font-semibold cursor-pointer"
                      >
                        {lang === 'ar' ? 'إغلاق وحل المشكلة' : 'Mark Resolved'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: TREASURY, PAYOUT EXECUTION & ACCOUNT STATEMENTS */}
      {activeTab === 'treasury' && (
        <div className="space-y-8">
          <form
            onSubmit={handleExecutePayout}
            className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-bold text-[#141517]">
              {lang === 'ar'
                ? 'تنفيذ تحويل مالي لمتجر (IBAN / كاش شام)'
                : 'Execute Financial Payout Transfer to Store'}
            </h2>

            {payoutStatusMsg && (
              <div className="p-3 rounded-lg bg-[#EAF4EE] border border-[#007A3D]/40 text-xs text-[#073B21]">
                {payoutStatusMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                required
                value={payoutStoreId}
                onChange={(e) => setPayoutStoreId(e.target.value)}
                className="px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              >
                <option value="">
                  {lang === 'ar' ? 'اختر المتجر للتحويل...' : 'Select Store...'}
                </option>
                {storeFinancialRows.map((row) => (
                  <option key={row.store.storeId} value={row.store.storeId}>
                    {row.store.storeName} (متبقي: ${row.remainingUSD.toFixed(2)})
                  </option>
                ))}
              </select>

              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                placeholder={lang === 'ar' ? 'المبلغ بالدولار (USD)' : 'Amount (USD)'}
                className="px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
              />

              <input
                type="text"
                required
                value={payoutRef}
                onChange={(e) => setPayoutRef(e.target.value)}
                placeholder={lang === 'ar' ? 'رقم مرجع الحوالة / الإشعار' : 'Transfer Reference #'}
                className="px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg font-mono-code"
              />

              <input
                type="text"
                value={payoutNotes}
                onChange={(e) => setPayoutNotes(e.target.value)}
                placeholder={lang === 'ar' ? 'ملاحظات التحويل (اختياري)' : 'Notes (optional)'}
                className="px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-3 text-xs sm:text-sm font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer"
            >
              {lang === 'ar' ? 'تأكيد وتنفيذ التحويل الآن' : 'Execute & Record Transfer'}
            </button>
          </form>

          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar' ? 'كشف أرصدة المتاجر ومبالغها' : 'Store Financial Balances'}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="border-b border-[#DCD7CB] text-[#5B554E]">
                  <tr>
                    <th className="py-2 text-start">{lang === 'ar' ? 'المتجر' : 'Store'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'حساب التحويل' : 'Payout Account'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'صافي المستحق' : 'Net Owed'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'تم تحويله' : 'Paid Out'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'المتبقي' : 'Remaining'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'كشف حساب' : 'Statement'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE7DF]">
                  {storeFinancialRows.map((row) => (
                    <tr key={row.store.storeId}>
                      <td className="py-3 font-semibold text-[#141517]">{row.store.storeName}</td>
                      <td className="py-3 font-mono-code">
                        {row.store.payoutMethod.toUpperCase()}: {row.store.payoutAccount}
                      </td>
                      <td className="py-3 tabular-nums">
                        {formatMoney(row.netUSD, currency, lang)}
                      </td>
                      <td className="py-3 text-[#007A3D] font-semibold tabular-nums">
                        {formatMoney(row.paidUSD, currency, lang)}
                      </td>
                      <td className="py-3 text-[#CE1126] font-bold tabular-nums">
                        {formatMoney(row.remainingUSD, currency, lang)}
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => {
                            setStatementTargetStoreId(row.store.storeId);
                            setStatementOpen(true);
                          }}
                          className="text-[#007A3D] font-semibold hover:underline cursor-pointer"
                        >
                          {lang === 'ar' ? 'إصدار كشف' : 'View'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Printable Financial Statement Modal */}
      {statementOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl max-w-3xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#DCD7CB] pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#141517]">
                  {statementTargetStoreId === 'ALL'
                    ? lang === 'ar'
                      ? 'كشف الحساب المالي الشامل — سريانا كدو'
                      : 'Full Platform Financial Statement'
                    : lang === 'ar'
                      ? `كشف حساب المتجر: ${
                          stores.find((s) => s.storeId === statementTargetStoreId)?.storeName || ''
                        }`
                      : `Store Statement`}
                </h3>
                <p className="text-xs text-[#5B554E]">
                  {lang === 'ar'
                    ? `سريانا للتجارة — الدوحة، قطر · المالك: ${OWNER_DISPLAY_EMAIL}`
                    : `Syriana Trading — Doha, Qatar · Owner: ${OWNER_DISPLAY_EMAIL}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}</span>
              </button>
            </div>

            {statementTargetStoreId === 'ALL' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F4F2EC] rounded-lg">
                    <div className="text-[#5B554E]">{lang === 'ar' ? 'إجمالي المقبوضات' : 'Collected'}</div>
                    <div className="font-bold text-sm tabular-nums">
                      {formatMoney(treasurySummary.totalCollectedUSD, currency, lang)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F4F2EC] rounded-lg">
                    <div className="text-[#5B554E]">{lang === 'ar' ? 'أرباح المنصة' : 'Platform Fee'}</div>
                    <div className="font-bold text-sm text-[#007A3D] tabular-nums">
                      {formatMoney(treasurySummary.platformRevenueUSD, currency, lang)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F4F2EC] rounded-lg">
                    <div className="text-[#5B554E]">{lang === 'ar' ? 'المحول للمتاجر' : 'Paid to Stores'}</div>
                    <div className="font-bold text-sm text-[#141517] tabular-nums">
                      {formatMoney(treasurySummary.totalTransferredUSD, currency, lang)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F4F2EC] rounded-lg">
                    <div className="text-[#5B554E]">{lang === 'ar' ? 'رصيد متبقي للمتاجر' : 'Remaining Owed'}</div>
                    <div className="font-bold text-sm text-[#CE1126] tabular-nums">
                      {formatMoney(treasurySummary.remainingOwedUSD, currency, lang)}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              (() => {
                const row = storeFinancialRows.find(
                  (r) => r.store.storeId === statementTargetStoreId
                );
                const storePayouts = payouts.filter(
                  (p) => p.storeId === statementTargetStoreId
                );
                return (
                  <div className="space-y-4 text-xs">
                    {row && (
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 bg-[#F4F2EC] rounded-lg">
                          <div className="text-[#5B554E]">{lang === 'ar' ? 'صافي المستحق' : 'Net'}</div>
                          <div className="font-bold text-sm tabular-nums">
                            {formatMoney(row.netUSD, currency, lang)}
                          </div>
                        </div>
                        <div className="p-3 bg-[#F4F2EC] rounded-lg">
                          <div className="text-[#5B554E]">{lang === 'ar' ? 'المستلم' : 'Paid'}</div>
                          <div className="font-bold text-sm text-[#007A3D] tabular-nums">
                            {formatMoney(row.paidUSD, currency, lang)}
                          </div>
                        </div>
                        <div className="p-3 bg-[#F4F2EC] rounded-lg">
                          <div className="text-[#5B554E]">{lang === 'ar' ? 'المتبقي' : 'Remaining'}</div>
                          <div className="font-bold text-sm text-[#CE1126] tabular-nums">
                            {formatMoney(row.remainingUSD, currency, lang)}
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="divide-y divide-[#EAE7DF]">
                      {storePayouts.map((p) => (
                        <div key={p.payoutId} className="py-2 flex justify-between">
                          <span>
                            {p.referenceNumber} · {p.payoutMethod} ({p.payoutAccount})
                          </span>
                          <span className="font-bold text-[#007A3D] tabular-nums">
                            +{formatMoney(p.amountUSD, currency, lang)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()
            )}

            <div className="flex justify-end pt-3 border-t border-[#DCD7CB]">
              <button
                type="button"
                onClick={() => setStatementOpen(false)}
                className="px-4 py-2 text-xs font-medium bg-[#141517] text-white rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/StaffPortal.tsx`

```tsx
import {
  CheckCircle2,
  LogOut,
  ShieldCheck,
  Store as StoreIcon,
  Trash2,
  Truck,
  Wrench,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { isOwnerEmail } from '../firebase';
import {
  loginUserWithEmail,
  loginWithGoogle,
  logoutUser,
  registerMerchantStore,
  removeStoreByStaffOrOwner,
  resolveIssueTicket,
  staffUpdateDeliveryTracking,
  subscribeAllOrders,
  subscribeAllStores,
  subscribeIssuesForStaffOrOwner,
  updateStoreGovernance,
} from '../services/firestoreService';
import {
  Currency,
  GiftOrder,
  Language,
  OrderStatus,
  StaffPermission,
  Store,
  StoreCategory,
  SupportIssue,
} from '../types';

interface StaffPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: FirebaseUser | null;
  staffPerm: StaffPermission | null;
  onGoCustomerAuth: () => void;
}

export function StaffPortal({
  lang,
  currency,
  firebaseUser,
  staffPerm,
}: StaffPortalProps) {
  const isOwner = isOwnerEmail(firebaseUser?.email);
  const hasAccess = isOwner || Boolean(staffPerm?.active);

  const canAddStores = isOwner || Boolean(staffPerm?.canAddStores);
  const canRemoveStores = isOwner || Boolean(staffPerm?.canRemoveStores);
  const canApproveStores = isOwner || Boolean(staffPerm?.canApproveStores);
  const canMonitorOrders = isOwner || Boolean(staffPerm?.canMonitorOrders);
  const canTrackDeliveries = isOwner || Boolean(staffPerm?.canTrackDeliveries);
  const canResolveIssues = isOwner || Boolean(staffPerm?.canResolveIssues);

  // Direct Staff Auth Form
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [stores, setStores] = useState<Store[]>([]);
  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [issues, setIssues] = useState<SupportIssue[]>([]);

  // Staff Add Store Form
  const [newStoreName, setNewStoreName] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerUid, setNewOwnerUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('+963 9');
  const [newGov, setNewGov] = useState(SYRIAN_GOVERNORATES[0].id);
  const [newCity, setNewCity] = useState(
    SYRIAN_GOVERNORATES[0].cities[0]?.ar || SYRIAN_GOVERNORATES[0].name.ar
  );
  const [newCategory, setNewCategory] = useState<StoreCategory>('fashion');
  const [newPayout, setNewPayout] = useState('');

  const [courierDraft, setCourierDraft] = useState<Record<string, string>>({});
  const [resolutionDraft, setResolutionDraft] = useState<Record<string, string>>({});

  const selectedGov = SYRIAN_GOVERNORATES.find((g) => g.id === newGov) || SYRIAN_GOVERNORATES[0];

  useEffect(() => {
    setNewCity(selectedGov.cities[0]?.[lang] || selectedGov.name[lang]);
  }, [newGov, lang, selectedGov]);

  useEffect(() => {
    if (!firebaseUser || !hasAccess) return;
    const u1 = subscribeAllStores(setStores);
    const u2 =
      canMonitorOrders || canTrackDeliveries ? subscribeAllOrders(setOrders) : () => undefined;
    const u3 = canResolveIssues ? subscribeIssuesForStaffOrOwner(setIssues) : () => undefined;
    return () => {
      u1();
      u2();
      u3();
    };
  }, [firebaseUser, hasAccess, canMonitorOrders, canTrackDeliveries, canResolveIssues]);

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await loginUserWithEmail(staffEmail, staffPassword);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setAuthBusy(false);
    }
  };

  if (!firebaseUser) {
    return (
      <section className="max-w-xl mx-auto px-6 py-12">
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <ShieldCheck className="w-10 h-10 text-[#007A3D] mx-auto" />
            <h1 className="font-display text-3xl font-bold text-[#141517]">
              {lang === 'ar' ? 'بوابة الموظفين والعمليات' : 'Staff Operations Portal'}
            </h1>
            <p className="text-sm text-[#5B554E]">
              {lang === 'ar'
                ? 'سجّل دخولك بالإيميل وكلمة السر التي أنشأها المالك لك، أو عبر حساب Google المصرّح له.'
                : 'Sign in using the email & password assigned by the owner, or with your authorized Google account.'}
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleStaffLogin} className="space-y-3">
            <input
              type="email"
              required
              dir="ltr"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder={lang === 'ar' ? 'إيميل الموظف' : 'Staff Email'}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={staffPassword}
              onChange={(e) => setStaffPassword(e.target.value)}
              placeholder={lang === 'ar' ? 'الرقم السري' : 'Password'}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 text-sm font-bold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] cursor-pointer disabled:opacity-60"
            >
              {authBusy
                ? lang === 'ar'
                  ? 'جاري الدخول...'
                  : 'Signing In...'
                : lang === 'ar'
                  ? 'دخول الموظف'
                  : 'Staff Sign In'}
            </button>
          </form>

          <button
            type="button"
            disabled={authBusy}
            onClick={() => void loginWithGoogle('customer')}
            className="w-full py-2.5 text-sm font-medium border border-[#CBC5B7] rounded-lg hover:border-[#007A3D] cursor-pointer"
          >
            {lang === 'ar' ? 'الدخول بحساب Google' : 'Sign In with Google'}
          </button>
        </div>
      </section>
    );
  }

  if (!hasAccess) {
    return (
      <section className="max-w-xl mx-auto px-6 py-14">
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-8 text-center space-y-4">
          <ShieldCheck className="w-9 h-9 text-[#CE1126] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#141517]">
            {lang === 'ar' ? 'صلاحية الموظف غير مفعّلة' : 'Staff Access Not Assigned'}
          </h1>
          <p className="text-sm text-[#5B554E]">
            {lang === 'ar'
              ? 'فقط المالك الوحيد يمنح صلاحيات الموظفين عبر لوحة الإدارة. الحساب الحالي:'
              : 'Only the sole owner grants staff permissions. Current account:'}{' '}
            <strong dir="ltr">{firebaseUser.email}</strong>
          </p>
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#141517] text-white rounded-lg cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </section>
    );
  }

  const handleStaffAddStore = async (e: React.FormEvent) => {
    e.preventDefault();
    await registerMerchantStore({
      ownerUid: newOwnerUid.trim() || firebaseUser.uid,
      storeName: newStoreName,
      ownerName: newOwnerName,
      email: newEmail,
      phone: newPhone,
      payoutMethod: 'sham_cash',
      payoutAccount: newPayout,
      governorateId: selectedGov.id,
      city: newCity,
      category: newCategory,
      autoApprove: true,
    });
    setNewStoreName('');
    setNewOwnerName('');
    setNewOwnerUid('');
    setNewEmail('');
    setNewPayout('');
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-[#007A3D]">
            {lang === 'ar' ? 'بوابة العمليات والموظفين' : 'Staff Operations Console'}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141517]">
            {staffPerm?.fullName || firebaseUser.email}
          </h1>
          <p className="text-xs text-[#5B554E] mt-1">
            {lang === 'ar'
              ? 'الصلاحيات الممنوحة من المالك: يمكن للموظفين إدارة ومنح صلاحيات النشر للمتاجر فقط.'
              : 'Owner-assigned permissions active. Staff may grant operational permissions to stores only.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { ok: canAddStores, label: lang === 'ar' ? 'إضافة متاجر' : 'Add Stores' },
            { ok: canApproveStores, label: lang === 'ar' ? 'صلاحيات المتاجر' : 'Store Perms' },
            { ok: canRemoveStores, label: lang === 'ar' ? 'إزالة متاجر' : 'Remove Stores' },
            { ok: canMonitorOrders, label: lang === 'ar' ? 'مراقبة الطلبات' : 'Monitor Orders' },
            { ok: canTrackDeliveries, label: lang === 'ar' ? 'تتبع التسليم' : 'Track Delivery' },
            { ok: canResolveIssues, label: lang === 'ar' ? 'حل المشاكل' : 'Resolve Issues' },
          ].map((perm) => (
            <span
              key={perm.label}
              className={`px-2.5 py-1 rounded-md font-medium ${
                perm.ok
                  ? 'bg-[#EAF4EE] text-[#007A3D]'
                  : 'bg-[#EAE7DF] text-[#9A938A] line-through'
              }`}
            >
              {perm.label}
            </span>
          ))}
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="px-3 py-1 border border-[#CBC5B7] rounded-md text-[#141517] cursor-pointer"
          >
            {lang === 'ar' ? 'خروج' : 'Sign Out'}
          </button>
        </div>
      </div>

      {/* Staff Add Store (if permitted) */}
      {canAddStores && (
        <form
          onSubmit={handleStaffAddStore}
          className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <StoreIcon className="w-4 h-4 text-[#007A3D]" />
            <h2 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar' ? 'إضافة متجر جديد مباشرة' : 'Add & Activate Store'}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم المتجر' : 'Store Name'}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="text"
              required
              value={newOwnerName}
              onChange={(e) => setNewOwnerName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم صاحب المتجر' : 'Owner Name'}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="email"
              required
              dir="ltr"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder={lang === 'ar' ? 'إيميل المتجر' : 'Store Email'}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="text"
              value={newOwnerUid}
              onChange={(e) => setNewOwnerUid(e.target.value)}
              placeholder={lang === 'ar' ? 'UID التاجر (اختياري)' : 'Merchant UID (optional)'}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="tel"
              required
              dir="ltr"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+963 9..."
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="text"
              required
              dir="ltr"
              value={newPayout}
              onChange={(e) => setNewPayout(e.target.value)}
              placeholder={lang === 'ar' ? 'كاش شام / آيبان' : 'Sham Cash / IBAN'}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <select
              value={newGov}
              onChange={(e) => setNewGov(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            >
              {SYRIAN_GOVERNORATES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name[lang]}
                </option>
              ))}
            </select>
            {selectedGov.cities.length > 0 ? (
              <select
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              >
                {selectedGov.cities.map((c) => (
                  <option key={c.en} value={c[lang]}>
                    {c[lang]}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder={lang === 'ar' ? 'دمشق (أو الحي)' : 'Damascus / District'}
                className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              />
            )}
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as StoreCategory)}
              className="px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            >
              {(Object.keys(STORE_CATEGORY_LABELS) as StoreCategory[]).map((k) => (
                <option key={k} value={k}>
                  {STORE_CATEGORY_LABELS[k][lang]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer"
          >
            {lang === 'ar' ? 'إضافة وتفعيل المتجر' : 'Add & Approve Store'}
          </button>
        </form>
      )}

      {/* Stores Monitoring & Store-Only Permissions */}
      <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#141517]">
          {lang === 'ar' ? `مراقبة المتاجر (${stores.length})` : `Stores Governance (${stores.length})`}
        </h2>
        <div className="divide-y divide-[#EAE7DF]">
          {stores.map((st) => (
            <div
              key={st.storeId}
              className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div>
                <div className="font-semibold text-sm text-[#141517]">{st.storeName}</div>
                <div className="text-xs text-[#5B554E]">
                  {st.ownerName} · {SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang]} ({st.city}) ·{' '}
                  {STORE_CATEGORY_LABELS[st.category][lang]}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canApproveStores && (
                  <button
                    type="button"
                    onClick={() =>
                      void updateStoreGovernance({
                        storeId: st.storeId,
                        status: st.status === 'approved' ? 'suspended' : 'approved',
                        canPublishProducts: st.status !== 'approved',
                        expressVerified: st.status !== 'approved',
                      })
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      st.status === 'approved'
                        ? 'bg-[#EAF4EE] text-[#007A3D]'
                        : 'bg-[#007A3D] text-white'
                    }`}
                  >
                    {st.status === 'approved'
                      ? lang === 'ar'
                        ? 'معتمد (اضغط للتعليق)'
                        : 'Approved (Suspend)'
                      : lang === 'ar'
                        ? 'اعتماد ومنح صلاحية النشر'
                        : 'Approve & Grant Publish'}
                  </button>
                )}

                {canRemoveStores && (
                  <button
                    type="button"
                    onClick={() => void removeStoreByStaffOrOwner(st.storeId)}
                    className="p-2 text-[#CE1126] hover:bg-red-50 rounded-md cursor-pointer"
                    title={lang === 'ar' ? 'إزالة المتجر' : 'Remove Store'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Orders Monitoring & Delivery Tracking */}
      {(canMonitorOrders || canTrackDeliveries) && (
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#007A3D]" />
            <h2 className="font-display text-2xl font-bold text-[#141517]">
              {lang === 'ar' ? 'مراقبة الطلبات وتتبع التسليم' : 'Orders & Delivery Tracking'}
            </h2>
          </div>
          <div className="divide-y divide-[#EAE7DF]">
            {orders.map((ord) => (
              <div key={ord.orderId} className="py-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono-code font-bold text-[#007A3D]">{ord.orderId}</span> ·{' '}
                    <strong>{ord.storeName}</strong> → {ord.recipientName} ({ord.recipientAddress})
                  </div>
                  <div className="font-semibold tabular-nums">
                    {formatMoney(ord.subtotalUSD, currency, lang)} · {ord.status}
                  </div>
                </div>
                {canTrackDeliveries && ord.status !== 'delivered' && ord.status !== 'rejected' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={courierDraft[ord.orderId] ?? ord.courierName ?? ''}
                      onChange={(e) =>
                        setCourierDraft((prev) => ({ ...prev, [ord.orderId]: e.target.value }))
                      }
                      placeholder={lang === 'ar' ? 'اسم المندوب' : 'Courier name'}
                      className="px-2.5 py-1.5 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded"
                    />
                    {(['out_for_delivery', 'delivered'] as OrderStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          void staffUpdateDeliveryTracking({
                            orderId: ord.orderId,
                            status: st,
                            courierName: courierDraft[ord.orderId] || ord.courierName || 'Syriana Express',
                            etaMinutes: ord.etaMinutes,
                          })
                        }
                        className="px-3 py-1.5 text-xs font-medium bg-[#141517] text-white rounded cursor-pointer"
                      >
                        {st === 'out_for_delivery'
                          ? lang === 'ar'
                            ? 'تعيين مع المندوب'
                            : 'Out for Delivery'
                          : lang === 'ar'
                            ? 'تأكيد التسليم'
                            : 'Mark Delivered'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Support Issues Resolution */}
      {canResolveIssues && (
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#007A3D]" />
            <h2 className="font-display text-2xl font-bold text-[#141517]">
              {lang === 'ar' ? 'تذاكر وحل المشاكل' : 'Support Issues Resolution'}
            </h2>
          </div>
          {issues.length === 0 ? (
            <p className="text-xs text-[#5B554E]">
              {lang === 'ar' ? 'لا توجد مشاكل مفتوحة.' : 'No open issues.'}
            </p>
          ) : (
            <div className="divide-y divide-[#EAE7DF]">
              {issues.map((iss) => (
                <div key={iss.issueId} className="py-4 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-[#141517]">
                      {iss.subject} ({iss.orderId})
                    </span>
                    <span className="text-[#007A3D] font-semibold">{iss.status}</span>
                  </div>
                  <p className="text-xs text-[#5B554E]">{iss.details}</p>
                  {iss.status !== 'resolved' ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={resolutionDraft[iss.issueId] || ''}
                        onChange={(e) =>
                          setResolutionDraft((prev) => ({ ...prev, [iss.issueId]: e.target.value }))
                        }
                        placeholder={lang === 'ar' ? 'ملاحظة الحل...' : 'Resolution note...'}
                        className="flex-1 px-3 py-1.5 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void resolveIssueTicket({
                            issueId: iss.issueId,
                            status: 'resolved',
                            resolutionNote: resolutionDraft[iss.issueId] || 'Resolved by staff',
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#007A3D] text-white rounded cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'تم الحل' : 'Resolve'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-[#007A3D]">
                      {lang === 'ar' ? 'الحل:' : 'Resolution:'} {iss.resolutionNote}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/components/StorefrontView.tsx`

```tsx
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  Mail,
  MapPin,
  Search,
  ShoppingBag,
  Store as StoreIcon,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AUDIENCE_LABELS,
  CATEGORY_CARDS,
  getFlagshipProductsForGovernorate,
  HERO_IMAGE,
  PROD_IMAGES,
  STORE_CATEGORY_LABELS,
  SYRIAN_GOVERNORATES,
} from '../data/catalog';
import { formatMoney, UI_COPY } from '../data/translations';
import {
  AudienceFilter,
  Currency,
  GiftCategoryFilter,
  Governorate,
  Language,
  LocalizedText,
  StoreProduct,
} from '../types';

interface StorefrontViewProps {
  lang: Language;
  currency: Currency;
  selectedGovernorate: Governorate;
  liveGovernorateProducts: StoreProduct[];
  liveAllProducts: StoreProduct[];
  homeResetKey: number;
  drillShortcut: { type: 'governorates_all' | 'gifts'; nonce: number } | null;
  searchOpen: boolean;
  onCloseSearch: () => void;
  onDrillLevelChange: (isAtRoot: boolean) => void;
  onToggleLang: () => void;
  onSelectGovernorate: (id: string) => void;
  onAddToBag: (product: StoreProduct, selectedSize?: string) => void;
}

type DrillLevel = 'governorates' | 'cities' | 'city_stores';

const HOMEPAGE_DIVISION_TILES: Array<{
  id: string;
  category: GiftCategoryFilter;
  label: LocalizedText;
  image: string;
}> = [
  {
    id: 'tile-perfumes',
    category: 'perfumes',
    label: { ar: 'عطور', en: 'Perfumes' },
    image: '/src/assets/images/product_damask_rose_atelier_1796695826806.jpg',
  },
  {
    id: 'tile-giftboxes',
    category: 'gifts_antiques',
    label: { ar: 'هدايا', en: 'Gift boxes' },
    image: HERO_IMAGE,
  },
  {
    id: 'tile-sweets',
    category: 'restaurants',
    label: { ar: 'حلويات', en: 'Sweets' },
    image: PROD_IMAGES.sweetsCoffret,
  },
  {
    id: 'tile-flowers',
    category: 'gifts_antiques',
    label: { ar: 'ورد', en: 'Flowers' },
    image: PROD_IMAGES.bouquet,
  },
  {
    id: 'tile-fashion',
    category: 'fashion',
    label: { ar: 'فاشن وأزياء', en: 'Fashion' },
    image: PROD_IMAGES.fashion,
  },
  {
    id: 'tile-shoes',
    category: 'shoes',
    label: { ar: 'أحذية', en: 'Shoes' },
    image: PROD_IMAGES.shoes,
  },
  {
    id: 'tile-accessories',
    category: 'accessories',
    label: { ar: 'ساعات وإكسسوارات', en: 'Watches & Gifts' },
    image: PROD_IMAGES.accessories,
  },
  {
    id: 'tile-electronics',
    category: 'electronics',
    label: { ar: 'موبايلات ولابتوبات', en: 'Tech & Mobiles' },
    image: PROD_IMAGES.electronics,
  },
  {
    id: 'tile-supermarket',
    category: 'supermarket',
    label: { ar: 'سوبرماركت', en: 'Supermarket' },
    image: PROD_IMAGES.supermarket,
  },
  {
    id: 'tile-home',
    category: 'home_appliances',
    label: { ar: 'أدوات منزلية', en: 'Homeware' },
    image: PROD_IMAGES.home_appliances,
  },
];

export function StorefrontView({
  lang,
  currency,
  selectedGovernorate,
  liveGovernorateProducts,
  liveAllProducts,
  homeResetKey,
  drillShortcut,
  searchOpen,
  onCloseSearch,
  onDrillLevelChange,
  onToggleLang,
  onSelectGovernorate,
  onAddToBag,
}: StorefrontViewProps) {
  const [drillLevel, setDrillLevel] = useState<DrillLevel>('governorates');
  const [showAll14Grid, setShowAll14Grid] = useState(false);
  const [selectedCityObj, setSelectedCityObj] = useState<LocalizedText | null>(null);
  const [selectedStoreFilter, setSelectedStoreFilter] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<GiftCategoryFilter>('all');
  const [selectedAudience, setAudience] = useState<AudienceFilter>('all');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [searchGovFilter, setSearchGovFilter] = useState<string>('all');
  const stripRef = useRef<HTMLDivElement | null>(null);
  const govSectionRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const t = UI_COPY[lang];

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
    }
  }, [searchOpen]);

  useEffect(() => {
    onDrillLevelChange(drillLevel === 'governorates');
  }, [drillLevel, onDrillLevelChange]);

  useEffect(() => {
    if (homeResetKey > 0) {
      setDrillLevel('governorates');
      setShowAll14Grid(false);
      setSelectedCityObj(null);
      setSelectedStoreFilter('all');
      setSelectedCategory('all');
      setAudience('all');
      setSearchTerm('');
    }
  }, [homeResetKey]);

  useEffect(() => {
    if (!drillShortcut) return;
    if (drillShortcut.type === 'governorates_all') {
      setDrillLevel('governorates');
      setShowAll14Grid(true);
      setTimeout(() => {
        govSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (drillShortcut.type === 'gifts') {
      setSelectedCityObj(null);
      setSelectedStoreFilter('all');
      setSelectedCategory('all');
      setAudience('all');
      setDrillLevel('city_stores');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [drillShortcut]);

  const allProductsInSelection = useMemo(() => {
    const flagship = getFlagshipProductsForGovernorate(selectedGovernorate.id, selectedCityObj);
    const matchingLive = liveGovernorateProducts.filter((item) => {
      if (!selectedCityObj || !item.city) return true;
      return (
        item.city.trim().toLowerCase() === selectedCityObj.ar.trim().toLowerCase() ||
        item.city.trim().toLowerCase() === selectedCityObj.en.trim().toLowerCase()
      );
    });
    return [...matchingLive, ...flagship];
  }, [liveGovernorateProducts, selectedGovernorate.id, selectedCityObj]);

  const storesInCurrentCity = useMemo(() => {
    const map = new Map<string, { storeName: string; city: string }>();
    allProductsInSelection.forEach((p) => {
      if (!map.has(p.storeId)) {
        map.set(p.storeId, {
          storeName: p.storeName,
          city: p.city || selectedGovernorate.name[lang],
        });
      }
    });
    return Array.from(map.entries()).map(([storeId, meta]) => ({
      storeId,
      storeName: meta.storeName,
      city: meta.city,
    }));
  }, [allProductsInSelection, selectedGovernorate.name, lang]);

  const showAudienceTabs = selectedCategory === 'fashion' || selectedCategory === 'shoes';

  // Universal all-Syria searchable index (live Firestore products + all 14 governorates flagship)
  const allSyriaSearchableProducts = useMemo(() => {
    const seen = new Set<string>();
    const combined: StoreProduct[] = [];
    for (const item of liveAllProducts) {
      if (!seen.has(item.productId)) {
        seen.add(item.productId);
        combined.push(item);
      }
    }
    for (const gov of SYRIAN_GOVERNORATES) {
      for (const item of getFlagshipProductsForGovernorate(gov.id, null)) {
        if (!seen.has(item.productId)) {
          seen.add(item.productId);
          combined.push(item);
        }
      }
    }
    return combined;
  }, [liveAllProducts]);

  const universalSearchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return { matchingGovs: [] as Governorate[], matchingProducts: [] as StoreProduct[] };

    const matchingGovs = SYRIAN_GOVERNORATES.filter(
      (g) =>
        g.name.ar.toLowerCase().includes(q) ||
        g.name.en.toLowerCase().includes(q) ||
        g.hubCity.ar.toLowerCase().includes(q) ||
        g.hubCity.en.toLowerCase().includes(q) ||
        g.cities.some((c) => c.ar.toLowerCase().includes(q) || c.en.toLowerCase().includes(q))
    );

    const matchingProducts = allSyriaSearchableProducts
      .filter((item) => {
        if (searchGovFilter !== 'all' && item.governorateId !== searchGovFilter) return false;
        const gov = SYRIAN_GOVERNORATES.find((g) => g.id === item.governorateId);
        const catAr = STORE_CATEGORY_LABELS[item.category].ar.toLowerCase();
        const catEn = STORE_CATEGORY_LABELS[item.category].en.toLowerCase();
        const hay = [
          item.titleAr,
          item.titleEn,
          item.descriptionAr || '',
          item.descriptionEn || '',
          item.storeName,
          item.city || '',
          item.subType || '',
          catAr,
          catEn,
          gov?.name.ar || '',
          gov?.name.en || '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        // Prioritize live merchant items and items in the currently selected governorate
        const aSelected = a.governorateId === selectedGovernorate.id ? 0 : 1;
        const bSelected = b.governorateId === selectedGovernorate.id ? 0 : 1;
        if (aSelected !== bSelected) return aSelected - bSelected;
        const aLive = a.isFlagshipSeed ? 1 : 0;
        const bLive = b.isFlagshipSeed ? 1 : 0;
        return aLive - bLive;
      });

    return { matchingGovs, matchingProducts };
  }, [allSyriaSearchableProducts, searchTerm, searchGovFilter, selectedGovernorate.id]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allProductsInSelection.filter((item) => {
      if (selectedStoreFilter !== 'all' && item.storeId !== selectedStoreFilter) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (showAudienceTabs && selectedAudience !== 'all') {
        if (item.audience && item.audience !== 'unisex' && item.audience !== selectedAudience) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.titleAr.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.storeName.toLowerCase().includes(q) ||
        (item.descriptionAr || '').toLowerCase().includes(q) ||
        (item.descriptionEn || '').toLowerCase().includes(q) ||
        STORE_CATEGORY_LABELS[item.category].ar.toLowerCase().includes(q) ||
        STORE_CATEGORY_LABELS[item.category].en.toLowerCase().includes(q)
      );
    });
  }, [
    allProductsInSelection,
    selectedStoreFilter,
    selectedCategory,
    showAudienceTabs,
    selectedAudience,
    searchTerm,
  ]);

  const handleEnterGovernorate = (id: string) => {
    const gov = SYRIAN_GOVERNORATES.find((g) => g.id === id);
    onSelectGovernorate(id);
    setSelectedCityObj(null);
    setSelectedStoreFilter('all');
    setSelectedCategory('all');
    setAudience('all');
    setDrillLevel(gov && gov.cities.length === 0 ? 'city_stores' : 'cities');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterCity = (cityObj: LocalizedText | null) => {
    setSelectedCityObj(cityObj);
    setSelectedStoreFilter('all');
    setSelectedCategory('all');
    setAudience('all');
    setDrillLevel('city_stores');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChooseCategory = (cat: GiftCategoryFilter) => {
    setSelectedCategory(cat);
    setAudience('all');
  };

  const handleQuickOpenDivision = (cat: GiftCategoryFilter) => {
    setSelectedCityObj(null);
    setSelectedStoreFilter('all');
    setSelectedCategory(cat);
    setAudience('all');
    setDrillLevel('city_stores');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollGovernorateStrip = (direction: 'prev' | 'next') => {
    if (!stripRef.current) return;
    const distance = 260;
    const delta =
      lang === 'ar'
        ? direction === 'next'
          ? -distance
          : distance
        : direction === 'next'
          ? distance
          : -distance;
    stripRef.current.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const ForwardArrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;
  const CardChevron = lang === 'ar' ? ChevronLeft : ChevronRight;

  return (
    <div className="bg-[#F3F6F4] pb-24">
      {/* Sub-Row: Location Dropdown + [ العربية | EN ] Segmented Toggle (exact match to design) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-2 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Where shall we send your love? + Choose governorate */}
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#16241E]">
            <MapPin className="w-4 h-4 text-[#0D5D43] shrink-0" aria-hidden="true" />
            <span className="text-[#42544C] font-medium">{t.hero.locationPrompt}</span>
            <div className="relative inline-flex items-center">
              <select
                aria-label={t.hero.chooseGov}
                value={selectedGovernorate.id}
                onChange={(e) => handleEnterGovernorate(e.target.value)}
                className="appearance-none bg-transparent font-bold text-[#0D5D43] pe-5 ps-1 py-0.5 cursor-pointer focus:outline-none"
              >
                {SYRIAN_GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name[lang]}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#0D5D43] absolute end-0 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Clean [ العربية | EN ] Pill Switcher */}
          <div className="inline-flex items-center bg-[#E4ECE7] p-1 rounded-full border border-[#D4E0D8] shrink-0">
            <button
              type="button"
              onClick={() => {
                if (lang !== 'ar') onToggleLang();
              }}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                lang === 'ar' ? 'bg-[#0D5D43] text-white shadow-xs' : 'text-[#42544C] hover:text-[#16241E]'
              }`}
            >
              العربية
            </button>
            <button
              type="button"
              onClick={() => {
                if (lang !== 'en') onToggleLang();
              }}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                lang === 'en' ? 'bg-white text-[#16241E] shadow-xs' : 'text-[#42544C] hover:text-[#16241E]'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Expandable Universal Live Search Bar (accessible to everyone across all 14 governorates) */}
        {searchOpen && (
          <div className="space-y-3 pt-1">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!searchTerm.trim()) {
                  setDrillLevel('city_stores');
                }
              }}
              className="flex items-center gap-2 bg-white border-2 border-[#0D5D43]/40 focus-within:border-[#0D5D43] rounded-2xl px-4 py-2.5 shadow-sm"
            >
              <Search className="w-4 h-4 text-[#0D5D43] shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'ابحث في جميع المحافظات: ورد، عطور، حلويات، ساعات، ملابس، أو اسم المحافظة أو المتجر...'
                    : 'Search across Syria: flowers, perfumes, sweets, watches, stores, or governorate...'
                }
                className="flex-1 text-sm text-[#16241E] bg-transparent focus:outline-none"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSearchGovFilter('all');
                    searchInputRef.current?.focus();
                  }}
                  aria-label={lang === 'ar' ? 'مسح البحث' : 'Clear search'}
                  className="p-1 text-[#5A6B63] hover:text-[#16241E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSearchGovFilter('all');
                  onCloseSearch();
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-[#F3F6F4] text-[#42544C] hover:text-[#16241E] rounded-xl cursor-pointer whitespace-nowrap"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </form>

            {/* Quick 1-Tap Search Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#5A6B63] me-1">
                {lang === 'ar' ? 'بحث سريع:' : 'Quick search:'}
              </span>
              {(lang === 'ar'
                ? ['ورد', 'عطور', 'بقلاوة', 'شوكولا', 'ساعات', 'ملابس', 'دمشق', 'حلب']
                : ['Flowers', 'Perfumes', 'Baklava', 'Chocolate', 'Watches', 'Fashion', 'Damascus', 'Aleppo']
              ).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSearchTerm(chip)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    searchTerm.trim().toLowerCase() === chip.toLowerCase()
                      ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                      : 'bg-white text-[#0D5D43] border-[#DCE5DF] hover:border-[#0D5D43]'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Instant Universal Search Results Panel */}
            {searchTerm.trim().length > 0 && (
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E6ECE8]">
                  <div className="text-xs sm:text-sm font-bold text-[#16241E]">
                    {lang === 'ar'
                      ? `نتائج البحث عن "${searchTerm.trim()}" (${universalSearchResults.matchingProducts.length} هدية)`
                      : `Search results for "${searchTerm.trim()}" (${universalSearchResults.matchingProducts.length} gifts)`}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSearchGovFilter('all')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        searchGovFilter === 'all'
                          ? 'bg-[#0D5D43] text-white'
                          : 'bg-[#F3F6F4] text-[#42544C]'
                      }`}
                    >
                      {lang === 'ar' ? 'كل المحافظات' : 'All Syria'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchGovFilter(selectedGovernorate.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        searchGovFilter === selectedGovernorate.id
                          ? 'bg-[#0D5D43] text-white'
                          : 'bg-[#F3F6F4] text-[#42544C]'
                      }`}
                    >
                      {selectedGovernorate.name[lang]}
                    </button>
                  </div>
                </div>

                {/* Matching Governorates Shortcuts */}
                {universalSearchResults.matchingGovs.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-[#5A6B63]">
                      {lang === 'ar' ? 'المحافظات المطابقة:' : 'Matching governorates:'}
                    </span>
                    {universalSearchResults.matchingGovs.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          handleEnterGovernorate(g.id);
                          onCloseSearch();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EAF4EE] text-[#0D5D43] text-xs font-bold hover:bg-[#D5E6DD] cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        <span>{g.name[lang]}</span>
                      </button>
                    ))}
                  </div>
                )}

                {universalSearchResults.matchingProducts.length === 0 ? (
                  <div className="py-8 text-center text-xs sm:text-sm text-[#5A6B63]">
                    {lang === 'ar'
                      ? 'لم يتم العثور على نتائج مطابقة. جرّب كلمة أخرى مثل: ورد، عطور، حلويات، ساعات، ملابس.'
                      : 'No matching gifts found. Try another keyword like flowers, perfumes, sweets, watches.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[520px] overflow-y-auto pe-1">
                    {universalSearchResults.matchingProducts.slice(0, 24).map((product) => {
                      const prodGov =
                        SYRIAN_GOVERNORATES.find((g) => g.id === product.governorateId) ||
                        selectedGovernorate;
                      const hasSizes = Boolean(product.sizes && product.sizes.length > 0);
                      const chosenSize = hasSizes
                        ? selectedSizes[product.productId] || product.sizes![0]
                        : undefined;

                      return (
                        <article
                          key={`search-${product.productId}`}
                          className="bg-[#FAFCFB] border border-[#DCE5DF] rounded-xl overflow-hidden flex flex-col justify-between"
                        >
                          <div className="flex gap-3 p-3">
                            <img
                              src={product.imageUrl || HERO_IMAGE}
                              alt={lang === 'ar' ? product.titleAr : product.titleEn}
                              referrerPolicy="no-referrer"
                              className="w-20 h-20 rounded-lg object-cover shrink-0 bg-[#E3EDE7]"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1 text-[10px] font-bold text-[#0D5D43]">
                                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">
                                  {prodGov.name[lang]} · {product.city || prodGov.name[lang]}
                                </span>
                              </div>
                              <h3 className="text-xs sm:text-sm font-bold text-[#16241E] line-clamp-2">
                                {lang === 'ar' ? product.titleAr : product.titleEn}
                              </h3>
                              <p className="text-[11px] text-[#5A6B63] truncate">
                                {product.storeName}
                              </p>
                              {hasSizes && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {product.sizes!.slice(0, 5).map((sz) => {
                                    const activeSz = chosenSize === sz;
                                    return (
                                      <button
                                        key={sz}
                                        type="button"
                                        onClick={() =>
                                          setSelectedSizes((prev) => ({
                                            ...prev,
                                            [product.productId]: sz,
                                          }))
                                        }
                                        className={`px-1.5 py-0.5 text-[10px] font-bold rounded border cursor-pointer tabular-nums ${
                                          activeSz
                                            ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                                            : 'bg-white text-[#16241E] border-[#DCE5DF]'
                                        }`}
                                      >
                                        {sz}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="px-3 pb-3 pt-2 border-t border-[#E6ECE8] flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#0D5D43] tabular-nums">
                              {formatMoney(product.priceUSD, currency, lang)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (product.governorateId !== selectedGovernorate.id) {
                                  onSelectGovernorate(product.governorateId);
                                }
                                onAddToBag(product, chosenSize);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg hover:bg-[#094733] cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.steps.buyNow}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* LEVEL 1: EXACT DESIGN HOMEPAGE — Emerald Gift Box Hero + Horizontal 14 Governorates Strip + Clean Gift Divisions */}
      {drillLevel === 'governorates' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8 pt-2">
          {/* Studio Emerald Hero Banner Card */}
          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#177A59] via-[#0D5D43] to-[#083E2C] text-white shadow-[0_14px_38px_rgba(13,93,67,0.20)]">
            <div
              className="absolute inset-0 pointer-events-none opacity-45"
              style={{
                background:
                  'radial-gradient(circle at 22% 55%, rgba(167, 232, 200, 0.24), transparent 55%)',
              }}
            />
            <div className="relative p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
              <div className="lg:col-span-7 space-y-3.5">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold">
                  <Heart
                    className="w-4 h-4 fill-[#E2B448] text-[#E2B448] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="bg-gradient-to-l from-[#F9E7A2] via-[#DCAC3F] to-[#8FD8B5] bg-clip-text text-transparent">
                    {t.hero.kicker}
                  </span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.18] bg-gradient-to-l from-[#FBF0BA] via-[#E1AD3A] to-[#8CD4B0] bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(6,44,31,0.55)] text-balance">
                  {t.hero.title}
                </h1>

                <p className="text-sm sm:text-base text-[#E2F2EA] font-medium">
                  {t.hero.subtitle}
                </p>

                <p className="text-xs text-[#C6E2D4] max-w-xl leading-relaxed">
                  {t.hero.closing}
                </p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleQuickOpenDivision('all')}
                    className={`inline-flex items-center gap-2.5 px-6 py-3 text-sm font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                      lang === 'en'
                        ? 'bg-white text-[#0D5D43] hover:bg-[#EDF4F0] shadow-md'
                        : 'border border-white/85 bg-[#0D5D43]/40 text-white hover:bg-white hover:text-[#0D5D43]'
                    }`}
                  >
                    <span>{t.hero.primaryCta}</span>
                    <ForwardArrow className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative rounded-2xl overflow-hidden bg-[#0A4A35] border border-white/15 shadow-2xl aspect-[4/3] lg:aspect-[16/11]">
                  <img
                    src={HERO_IMAGE}
                    alt={t.brand}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#083E2C]/45 via-transparent to-transparent pointer-events-none" />
                </div>
              </div>
            </div>
          </section>

          {/* Horizontal Scrollable Governorates Strip (Left-to-Right / Right-to-Left + All 14 Toggle) */}
          <section ref={govSectionRef} id="governorates-step" className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16241E]">
                {t.steps.step1}
              </h2>

              <div className="flex items-center gap-2">
                {!showAll14Grid && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollGovernorateStrip('prev')}
                      aria-label={lang === 'ar' ? 'السابق' : 'Scroll back'}
                      className="w-8 h-8 rounded-full bg-white border border-[#DCE5DF] text-[#0D5D43] hover:border-[#0D5D43] flex items-center justify-center cursor-pointer"
                    >
                      <BackArrow className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollGovernorateStrip('next')}
                      aria-label={lang === 'ar' ? 'التالي' : 'Scroll forward'}
                      className="w-8 h-8 rounded-full bg-white border border-[#DCE5DF] text-[#0D5D43] hover:border-[#0D5D43] flex items-center justify-center cursor-pointer"
                    >
                      <ForwardArrow className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowAll14Grid((prev) => !prev)}
                  className="text-xs sm:text-sm font-semibold text-[#42544C] hover:text-[#0D5D43] cursor-pointer whitespace-nowrap"
                >
                  {showAll14Grid ? t.steps.showStrip : t.steps.showAll14}
                </button>
              </div>
            </div>

            {/* Horizontal Scrolling Strip OR Expanded All-14 Grid */}
            <div
              ref={stripRef}
              className={
                showAll14Grid
                  ? 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5'
                  : 'flex gap-3.5 overflow-x-auto no-scrollbar scroll-smooth pb-2 snap-x'
              }
            >
              {SYRIAN_GOVERNORATES.map((gov) => {
                const isSelected = gov.id === selectedGovernorate.id;
                return (
                  <button
                    key={gov.id}
                    type="button"
                    onClick={() => handleEnterGovernorate(gov.id)}
                    className={`group bg-white rounded-2xl overflow-hidden border text-start transition-all duration-200 hover:-translate-y-0.5 cursor-pointer shadow-[0_4px_14px_rgba(13,93,67,0.05)] ${
                      showAll14Grid ? 'w-full' : 'shrink-0 w-[162px] sm:w-[196px] snap-start'
                    } ${
                      isSelected
                        ? 'border-[#0D5D43] ring-1 ring-[#0D5D43]/40'
                        : 'border-[#E2EAE5] hover:border-[#0D5D43]/60'
                    }`}
                  >
                    <div className="aspect-[16/10] bg-[#E3EDE7] overflow-hidden">
                      <img
                        src={gov.landmarkImage}
                        alt={gov.name[lang]}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white">
                      <span className="text-sm sm:text-base font-bold text-[#16241E] group-hover:text-[#0D5D43] truncate">
                        {gov.name[lang]}
                      </span>
                      <CardChevron
                        className="w-4 h-4 text-[#5A6B63] group-hover:text-[#0D5D43] shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Gift Divisions Section ("لكل محبّة، هدية" / "A gift for every kind of love") */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16241E]">
                {t.steps.giftsHeading}
              </h2>
              <button
                type="button"
                onClick={() => handleQuickOpenDivision('all')}
                className="text-xs sm:text-sm font-semibold text-[#0D5D43] hover:underline cursor-pointer whitespace-nowrap"
              >
                {lang === 'ar'
                  ? `عرض المتاجر في ${selectedGovernorate.name.ar}`
                  : `Browse stores in ${selectedGovernorate.name.en}`}
              </button>
            </div>

            {/* Clean Minimalist Square Gift & Division Tiles */}
            <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-10 gap-3 sm:gap-4">
              {HOMEPAGE_DIVISION_TILES.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleQuickOpenDivision(tile.category)}
                  className="group text-center space-y-2 cursor-pointer"
                >
                  <div className="aspect-square rounded-2xl overflow-hidden bg-[#E3EDE7] border border-[#DCE6DF] group-hover:border-[#0D5D43] transition-all duration-200 group-hover:-translate-y-0.5 shadow-[0_3px_12px_rgba(13,93,67,0.04)]">
                    <img
                      src={tile.image}
                      alt={tile.label[lang]}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-[#16241E] group-hover:text-[#0D5D43] leading-snug">
                    {tile.label[lang]}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Signature Message Line matching Screenshot */}
          <div className="pt-2 flex items-center justify-center gap-2 text-xs sm:text-sm text-[#42544C] font-medium">
            <Mail className="w-4 h-4 text-[#0D5D43]" aria-hidden="true" />
            <span>{t.steps.cardNote}</span>
          </div>
        </div>
      )}

      {/* LEVEL 2: INSIDE CHOSEN GOVERNORATE — Major Cities & Rural Hubs (Hidden for Damascus center-only) */}
      {drillLevel === 'cities' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
          <div className="rounded-[24px] bg-gradient-to-br from-[#177A59] via-[#0D5D43] to-[#083E2C] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center gap-4">
              <img
                src={selectedGovernorate.landmarkImage}
                alt={selectedGovernorate.name[lang]}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border border-white/25 shrink-0"
              />
              <div>
                <button
                  type="button"
                  onClick={() => setDrillLevel('governorates')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D6EDE2] hover:text-white mb-1 cursor-pointer"
                >
                  <BackArrow className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'العودة للرئيسية' : 'Back to Home'}</span>
                </button>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">
                  {lang === 'ar'
                    ? `مدن ومناطق محافظة ${selectedGovernorate.name.ar}`
                    : `Cities & Districts of ${selectedGovernorate.name.en}`}
                </h1>
                <p className="text-xs text-[#D6EDE2] mt-0.5">
                  {selectedGovernorate.hubCity[lang]} ·{' '}
                  <span className="tabular-nums">
                    {selectedGovernorate.etaMinutes} {lang === 'ar' ? 'دقيقة' : 'min'}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleEnterCity(null)}
              className="px-5 py-2.5 text-xs font-bold bg-white text-[#0D5D43] rounded-xl hover:bg-[#EDF4F0] cursor-pointer shrink-0"
            >
              {lang === 'ar'
                ? `عرض كل متاجر ${selectedGovernorate.name.ar}`
                : `All Stores in ${selectedGovernorate.name.en}`}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {selectedGovernorate.cities.map((cityObj) => (
              <button
                key={cityObj.en}
                type="button"
                onClick={() => handleEnterCity(cityObj)}
                className="group bg-white border border-[#DCE5DF] hover:border-[#0D5D43] rounded-2xl p-5 text-start transition-all duration-200 hover:-translate-y-0.5 shadow-xs flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-[#0D5D43]">
                    {selectedGovernorate.name[lang]}
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#16241E] group-hover:text-[#0D5D43]">
                    {cityObj[lang]}
                  </h2>
                  <p className="text-xs text-[#5A6B63]">
                    {lang === 'ar'
                      ? 'متاجر معتمدة · جميع أقسام الهدايا'
                      : 'Verified Stores · All Gift Divisions'}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#E4EFE9] group-hover:bg-[#0D5D43] group-hover:text-white text-[#0D5D43] flex items-center justify-center transition-colors shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* LEVEL 3: INSIDE GOVERNORATE + CITY — Stores, Proximity Badges & All 9 Divisions */}
      {drillLevel === 'city_stores' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
          {/* Clean Breadcrumb */}
          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => setDrillLevel('governorates')}
                className="font-semibold text-[#5A6B63] hover:text-[#0D5D43] cursor-pointer"
              >
                {t.nav.gifts}
              </button>
              <span className="text-[#A8B8B0]">/</span>
              {selectedGovernorate.cities.length > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setDrillLevel('cities')}
                    className="font-semibold text-[#0D5D43] hover:underline cursor-pointer"
                  >
                    {selectedGovernorate.name[lang]}
                  </button>
                  <span className="text-[#A8B8B0]">/</span>
                  <strong className="text-[#16241E] font-bold">
                    {selectedCityObj ? selectedCityObj[lang] : t.steps.allCities}
                  </strong>
                </>
              ) : (
                <strong className="text-[#0D5D43] font-bold">
                  {selectedGovernorate.name[lang]}
                </strong>
              )}
            </div>

            {selectedGovernorate.cities.length > 0 ? (
              <button
                type="button"
                onClick={() => setDrillLevel('cities')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#E4EFE9] text-[#0D5D43] rounded-xl hover:bg-[#D5E6DD] cursor-pointer"
              >
                <BackArrow className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? `مدن ${selectedGovernorate.name.ar}`
                    : `${selectedGovernorate.name.en} Cities`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDrillLevel('governorates')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#E4EFE9] text-[#0D5D43] rounded-xl hover:bg-[#D5E6DD] cursor-pointer"
              >
                <BackArrow className="w-3.5 h-3.5" />
                <span>{t.nav.gifts}</span>
              </button>
            )}
          </div>

          {/* City Switcher Strip (hidden for Damascus center-only) */}
          {selectedGovernorate.cities.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleEnterCity(null)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  selectedCityObj === null
                    ? 'bg-[#0D5D43] text-white'
                    : 'bg-white border border-[#DCE5DF] text-[#42544C]'
                }`}
              >
                {t.steps.allCities}
              </button>
              {selectedGovernorate.cities.map((c) => {
                const active = selectedCityObj?.en === c.en;
                return (
                  <button
                    key={c.en}
                    type="button"
                    onClick={() => handleEnterCity(c)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-[#0D5D43] text-white'
                        : 'bg-white border border-[#DCE5DF] text-[#42544C] hover:border-[#0D5D43]'
                    }`}
                  >
                    {c[lang]}
                  </button>
                );
              })}
            </div>
          )}

          {/* Heading + Inline Filter Search */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#16241E]">
                {t.steps.step3}{' '}
                {selectedCityObj ? selectedCityObj[lang] : selectedGovernorate.name[lang]}
              </h2>
              <p className="text-xs sm:text-sm text-[#5A6B63] mt-1">
                {t.steps.onlyInGovNote} <strong>{selectedGovernorate.name[lang]}</strong>
              </p>
            </div>

            <div className="relative w-full lg:w-80">
              <Search
                className="w-4 h-4 text-[#0D5D43] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={lang === 'ar' ? 'ابحث عن هدية أو متجر...' : 'Search gifts or store...'}
                className="w-full ps-10 pe-4 py-2.5 text-sm bg-white border border-[#DCE5DF] rounded-xl text-[#16241E] focus:outline-none focus:border-[#0D5D43]"
              />
            </div>
          </div>

          {/* All 9 Gift Divisions */}
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
            <button
              type="button"
              onClick={() => handleChooseCategory('all')}
              className={`rounded-2xl p-3 flex flex-col justify-between text-start border transition-all cursor-pointer min-h-[100px] ${
                selectedCategory === 'all'
                  ? 'bg-[#0D5D43] text-white border-[#0D5D43] shadow-md'
                  : 'bg-white text-[#16241E] border-[#DCE5DF] hover:border-[#0D5D43]'
              }`}
            >
              <Gift
                className={`w-5 h-5 ${selectedCategory === 'all' ? 'text-white' : 'text-[#0D5D43]'}`}
              />
              <div>
                <div className="text-xs sm:text-sm font-bold leading-snug">
                  {t.steps.allCategories}
                </div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    selectedCategory === 'all' ? 'text-[#D6EDE2]' : 'text-[#5A6B63]'
                  }`}
                >
                  {lang === 'ar' ? '٩ أقسام' : '9 Divisions'}
                </div>
              </div>
            </button>

            {CATEGORY_CARDS.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleChooseCategory(cat.id)}
                  className={`group relative rounded-2xl overflow-hidden text-start min-h-[100px] flex flex-col justify-end border transition-all cursor-pointer ${
                    active
                      ? 'ring-2 ring-[#0D5D43] border-[#0D5D43] shadow-md'
                      : 'border-[#DCE5DF] hover:border-[#0D5D43]'
                  }`}
                >
                  <img
                    src={cat.image}
                    alt={cat.label[lang]}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    className={`absolute inset-0 ${
                      active
                        ? 'bg-gradient-to-t from-[#083E2C]/95 via-[#0D5D43]/70 to-transparent'
                        : 'bg-gradient-to-t from-[#083E2C]/90 via-[#0D5D43]/40 to-transparent'
                    }`}
                  />
                  <div className="relative p-2.5 text-white">
                    <div className="text-xs font-bold leading-tight">{cat.label[lang]}</div>
                    <div className="text-[10px] text-[#D6EDE2] line-clamp-1 mt-0.5">
                      {cat.subLabel[lang]}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Stores Strip with City Location Clarity */}
          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#0D5D43] flex items-center gap-1.5">
                <StoreIcon className="w-4 h-4" />
                <span>
                  {lang === 'ar'
                    ? `المتاجر المعتمدة في ${
                        selectedCityObj ? selectedCityObj.ar : selectedGovernorate.name.ar
                      } (${storesInCurrentCity.length})`
                    : `Verified Stores in ${
                        selectedCityObj ? selectedCityObj.en : selectedGovernorate.name.en
                      } (${storesInCurrentCity.length})`}
                </span>
              </div>
              <span className="text-[11px] text-[#5A6B63]">
                {lang === 'ar'
                  ? 'يظهر اسم المدينة بجانب كل متجر لمعرفة قربه من منطقتك'
                  : 'Store city shown beside each boutique for proximity clarity'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedStoreFilter('all')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  selectedStoreFilter === 'all'
                    ? 'bg-[#0D5D43] text-white'
                    : 'bg-[#F3F6F4] text-[#42544C]'
                }`}
              >
                {lang === 'ar' ? 'جميع المتاجر' : 'All Stores'}
              </button>
              {storesInCurrentCity.map((st) => (
                <button
                  key={st.storeId}
                  type="button"
                  onClick={() => setSelectedStoreFilter(st.storeId)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                    selectedStoreFilter === st.storeId
                      ? 'bg-[#0D5D43] text-white'
                      : 'bg-[#F3F6F4] text-[#42544C] hover:bg-[#E4EFE9]'
                  }`}
                >
                  <span>{st.storeName}</span>
                  <span
                    className={`text-[10px] ${
                      selectedStoreFilter === st.storeId ? 'text-[#D6EDE2]' : 'text-[#0D5D43]'
                    }`}
                  >
                    · {st.city}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Men / Women / Kids Tabs for Fashion & Shoes */}
          {showAudienceTabs && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs sm:text-sm font-bold text-[#16241E]">
                {selectedCategory === 'fashion'
                  ? lang === 'ar'
                    ? 'تصنيف الأزياء والقياسات:'
                    : 'Fashion Collection & Sizes:'
                  : lang === 'ar'
                    ? 'تصنيف الأحذية والقياسات:'
                    : 'Footwear Collection & Sizes:'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'men', 'women', 'kids'] as AudienceFilter[]).map((aud) => (
                  <button
                    key={aud}
                    type="button"
                    onClick={() => setAudience(aud)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      selectedAudience === aud
                        ? 'bg-[#0D5D43] text-white'
                        : 'bg-[#F3F6F4] text-[#42544C] hover:bg-[#E4EFE9]'
                    }`}
                  >
                    {AUDIENCE_LABELS[aud][lang]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-12 text-center space-y-3">
              <p className="text-sm text-[#5A6B63]">
                {lang === 'ar'
                  ? 'لا توجد هدايا مطابقة في هذا القسم حالياً.'
                  : 'No gifts match this selection yet.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedStoreFilter('all');
                  setSelectedCategory('all');
                  setAudience('all');
                  setSearchTerm('');
                }}
                className="px-4 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
              >
                {t.steps.allCategories}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const hasSizes = Boolean(product.sizes && product.sizes.length > 0);
                const chosenSize = hasSizes
                  ? selectedSizes[product.productId] || product.sizes![0]
                  : undefined;

                return (
                  <article
                    key={product.productId}
                    className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0D5D43]/60 shadow-[0_4px_16px_rgba(13,93,67,0.05)]"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-[#E3EDE7] overflow-hidden relative">
                        <img
                          src={product.imageUrl || HERO_IMAGE}
                          alt={lang === 'ar' ? product.titleAr : product.titleEn}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#083E2C]/90 to-transparent flex items-end justify-between gap-2 p-3.5">
                          <span className="text-xs font-semibold text-white truncate">
                            {product.storeName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D6EDE2] shrink-0">
                            <MapPin className="w-3 h-3" aria-hidden="true" />
                            {product.city || selectedGovernorate.name[lang]}
                          </span>
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6B63] mb-1.5">
                          <span className="text-[#0D5D43] font-bold">
                            {STORE_CATEGORY_LABELS[product.category][lang]}
                          </span>
                          {product.audience && product.audience !== 'unisex' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#16241E]">
                                {AUDIENCE_LABELS[product.audience][lang]}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#42544C]">
                            {selectedGovernorate.name[lang]} ·{' '}
                            {product.city || selectedGovernorate.name[lang]}
                          </span>
                        </div>

                        <h3 className="font-display text-lg font-bold text-[#16241E] leading-snug mb-1.5">
                          {lang === 'ar' ? product.titleAr : product.titleEn}
                        </h3>

                        <p className="text-xs sm:text-sm text-[#5A6B63] line-clamp-2 leading-relaxed">
                          {lang === 'ar'
                            ? product.descriptionAr || product.descriptionEn
                            : product.descriptionEn || product.descriptionAr}
                        </p>

                        {hasSizes && (
                          <div className="mt-4 pt-3 border-t border-[#E6ECE8] space-y-2">
                            <div className="text-[11px] font-bold text-[#16241E]">
                              {lang === 'ar' ? 'اختر القياس:' : 'Select Size:'}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {product.sizes!.map((sz) => {
                                const activeSz = chosenSize === sz;
                                return (
                                  <button
                                    key={sz}
                                    type="button"
                                    onClick={() =>
                                      setSelectedSizes((prev) => ({
                                        ...prev,
                                        [product.productId]: sz,
                                      }))
                                    }
                                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border cursor-pointer tabular-nums transition-colors ${
                                      activeSz
                                        ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                                        : 'bg-[#F3F6F4] text-[#16241E] border-[#DCE5DF] hover:border-[#0D5D43]'
                                    }`}
                                  >
                                    {sz}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-4 pt-3.5 border-t border-[#E6ECE8] bg-[#FAFBF9] flex items-center justify-between gap-4">
                      <div>
                        <div className="text-lg font-bold text-[#0D5D43] tabular-nums">
                          {formatMoney(product.priceUSD, currency, lang)}
                        </div>
                        <div className="text-[11px] text-[#5A6B63] font-medium tabular-nums">
                          {selectedGovernorate.etaMinutes} {lang === 'ar' ? 'دقيقة' : 'min'}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onAddToBag(product, chosenSize)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                        <span>{t.steps.buyNow}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/data/catalog.ts`

```typescript
import { AudienceType, Governorate, LocalizedText, StoreCategory, StoreProduct } from '../types';

export const HERO_IMAGE = '/src/assets/images/syriana_cadeau_giftboxes_1796699462120.jpg';
export const ATELIER_WRAPPING_IMAGE =
  '/src/assets/images/atelier_gift_wrapping_experience_1796699612945.jpg';

const IMG_DAMASCUS = '/src/assets/images/gov_damascus_umayyad_1796696640334.jpg';
const IMG_ALEPPO = '/src/assets/images/gov_aleppo_citadel_1796696641048.jpg';
const IMG_HAMA_HOMS = '/src/assets/images/gov_hama_homs_norias_1796696642129.jpg';
const IMG_COAST = '/src/assets/images/gov_latakia_tartus_coast_1796696641725.jpg';
const IMG_EUPHRATES = '/src/assets/images/gov_euphrates_palms_1796696641487.jpg';
const IMG_SOUTH = '/src/assets/images/gov_bosra_southern_syria_1796696641062.jpg';

export const PROD_IMAGES = {
  fashion: '/src/assets/images/cat_luxury_fashion_1796697521823.jpg',
  shoes: '/src/assets/images/cat_luxury_shoes_1796697521856.jpg',
  accessories: '/src/assets/images/cat_watches_accessories_1796697522070.jpg',
  electronics: '/src/assets/images/cat_mobiles_laptops_1796697522775.jpg',
  restaurants: '/src/assets/images/cat_restaurants_supermarket_1796697524262.jpg',
  supermarket: '/src/assets/images/product_halabi_pistachio_coffret_1796695827011.jpg',
  home_appliances: '/src/assets/images/cat_home_appliances_1796697523448.jpg',
  perfumes: '/src/assets/images/golden_perfume_oud_coffret_1796699612368.jpg',
  oud: '/src/assets/images/product_oud_royal_incense_1796695827102.jpg',
  roses: '/src/assets/images/luxury_floral_gift_hamper_1796699611842.jpg',
  bouquet: '/src/assets/images/product_damask_floral_bouquet_1796695827507.jpg',
  sweetsCoffret: '/src/assets/images/ribbon_chocolate_sweets_box_1796699612419.jpg',
  pearl: '/src/assets/images/product_mother_of_pearl_chest_1796695827589.jpg',
};

export const CURATED_GIFT_GALLERY: Array<{
  id: string;
  category: StoreCategory;
  image: string;
  collectionTag: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  startingPriceUSD: number;
}> = [
  {
    id: 'gallery-floral-hamper',
    category: 'gifts_antiques',
    image: PROD_IMAGES.roses,
    collectionTag: { ar: 'باقات الورود والهدايا', en: 'Floral & Chocolate Box' },
    title: {
      ar: 'صندوق الورد الجوري والشوكولا الذهبية',
      en: 'Velvet Damask Rose & Gold Truffle Box',
    },
    description: {
      ar: 'صندوق مخملي أخضر مربوط بشريطة ذهبية يجمع ورد دمشق الفواح وأفخر حبات الشوكولا.',
      en: 'Velvet emerald keepsake chest overflowing with fresh Damask roses, jasmine, and gold-foiled truffles.',
    },
    startingPriceUSD: 68,
  },
  {
    id: 'gallery-oud-coffret',
    category: 'perfumes',
    image: PROD_IMAGES.perfumes,
    collectionTag: { ar: 'العطور والعود الملكي', en: 'Haute Parfumerie & Oud' },
    title: {
      ar: 'طقم العطر الكريستالي ومبخرة العود',
      en: 'Royal Crystal Perfume & Brass Bakhoor Coffret',
    },
    description: {
      ar: 'زجاجة عطر كريستالية مع دهن عود معتق ومبخرة نحاسية داخل صندوق هدايا مبطن بالمخمل.',
      en: 'Hand-cut crystal parfum, aged oud attar, and engraved brass bakhoor censer in velvet presentation.',
    },
    startingPriceUSD: 115,
  },
  {
    id: 'gallery-sweets-coffret',
    category: 'restaurants',
    image: PROD_IMAGES.sweetsCoffret,
    collectionTag: { ar: 'ضيافة وحلويات فاخرة', en: 'Artisan Sweets Coffret' },
    title: {
      ar: 'علبة البقلاوة الحلبية والكمأة الذهبية',
      en: 'Two-Tier Aleppo Baklava & Praline Coffret',
    },
    description: {
      ar: 'طابقان من أفخر البقلاوة بالفستق والشوكولا المزينة بالذهب بختم شمعي وشريطة سريانا كدو.',
      en: 'Two-tier presentation box of pistachio baklava and gold-dusted truffles sealed with satin ribbon.',
    },
    startingPriceUSD: 54,
  },
  {
    id: 'gallery-fresh-bouquet',
    category: 'gifts_antiques',
    image: PROD_IMAGES.bouquet,
    collectionTag: { ar: 'زهور طبيعية يومية', en: 'Fresh Daily Floristry' },
    title: {
      ar: 'باقة الياسمين والورد الدمشقي الفاخرة',
      en: 'Hand-Tied Damask Rose & Jasmine Bouquet',
    },
    description: {
      ar: 'تنسيق ورد طبيعي مقطوف صباحاً يُسلّم يداً بيد مع بطاقة إهداء مكتوبة باسمكم.',
      en: 'Morning-picked bouquet wrapped in silk paper and delivered with your custom calligraphy card.',
    },
    startingPriceUSD: 49,
  },
  {
    id: 'gallery-watches-luxury',
    category: 'accessories',
    image: PROD_IMAGES.accessories,
    collectionTag: { ar: 'ساعات وإكسسوارات', en: 'Timepieces & Accessories' },
    title: {
      ar: 'ساعات يد فاخرة وإكسسوارات هدايا',
      en: 'Signature Dress Watches & Gift Accessories',
    },
    description: {
      ar: 'تشكيلة ساعات كلاسيكية وأطقم إكسسوارات رجالية ونسائية مغلفة في علب هدايا أنيقة.',
      en: 'Classic men’s and women’s timepieces presented in luxury hinged boxes for milestone occasions.',
    },
    startingPriceUSD: 135,
  },
  {
    id: 'gallery-damascene-pearl',
    category: 'gifts_antiques',
    image: PROD_IMAGES.pearl,
    collectionTag: { ar: 'تحف وصدف دمشقي', en: 'Damascene Heritage Art' },
    title: {
      ar: 'صندوق الصدف الدمشقي المصنوع يدوياً',
      en: 'Inlaid Mother-of-Pearl Keepsake Chest',
    },
    description: {
      ar: 'تحفة فنية سورية أصيلة مطعمة بعرق اللؤلؤ والخشب الجوزي تبقى ذكرى خالدة في البيت.',
      en: 'Heirloom Syrian walnut chest hand-inlaid with natural mother-of-pearl mosaic.',
    },
    startingPriceUSD: 145,
  },
];

export const STORE_CATEGORY_LABELS: Record<StoreCategory, LocalizedText> = {
  fashion: { ar: 'فاشن وأزياء', en: 'Fashion' },
  shoes: { ar: 'أحذية', en: 'Shoes' },
  accessories: { ar: 'إكسسوارات وساعات', en: 'Accessories & Watches' },
  electronics: { ar: 'موبايلات ولابتوبات', en: 'Mobiles & Laptops' },
  restaurants: { ar: 'مطاعم وكافيهات', en: 'Restaurants & Cafés' },
  supermarket: { ar: 'سوبرماركت', en: 'Supermarket' },
  home_appliances: { ar: 'أدوات منزلية', en: 'Home Appliances' },
  perfumes: { ar: 'عطور وبخور', en: 'Perfumes & Incense' },
  gifts_antiques: { ar: 'هدايا وتحف', en: 'Gifts & Antiques' },
};

export const CATEGORY_CARDS: Array<{
  id: StoreCategory;
  label: LocalizedText;
  subLabel: LocalizedText;
  image: string;
}> = [
  {
    id: 'fashion',
    label: { ar: 'فاشن وأزياء', en: 'Fashion' },
    subLabel: { ar: 'رجالي · نسائي · أطفال', en: 'Men · Women · Kids' },
    image: PROD_IMAGES.fashion,
  },
  {
    id: 'shoes',
    label: { ar: 'أحذية', en: 'Shoes' },
    subLabel: { ar: 'رجالي · نسائي · أطفال بقياسات', en: 'Men · Women · Kids Sizes' },
    image: PROD_IMAGES.shoes,
  },
  {
    id: 'accessories',
    label: { ar: 'إكسسوارات وساعات', en: 'Accessories & Watches' },
    subLabel: { ar: 'ساعات · مجوهرات · نظارات', en: 'Watches · Jewelry · Bags' },
    image: PROD_IMAGES.accessories,
  },
  {
    id: 'electronics',
    label: { ar: 'موبايلات ولابتوبات', en: 'Mobiles & Laptops' },
    subLabel: { ar: 'هواتف · إكسسوارات · لابتوب', en: 'Phones · Cases · Laptops' },
    image: PROD_IMAGES.electronics,
  },
  {
    id: 'restaurants',
    label: { ar: 'مطاعم وكافيهات', en: 'Restaurants & Cafés' },
    subLabel: { ar: 'ضيافة · وجبات عائلية · كافيه', en: 'Feasts · Cafés · Sweets' },
    image: PROD_IMAGES.restaurants,
  },
  {
    id: 'supermarket',
    label: { ar: 'سوبرماركت', en: 'Supermarket' },
    subLabel: { ar: 'سلال غذائية ومؤونة فاخرة', en: 'Gourmet Pantry & Hampers' },
    image: PROD_IMAGES.supermarket,
  },
  {
    id: 'home_appliances',
    label: { ar: 'أدوات منزلية', en: 'Home Appliances' },
    subLabel: { ar: 'أجهزة مطبخ · ضيافة · منزل', en: 'Kitchen & Homeware' },
    image: PROD_IMAGES.home_appliances,
  },
  {
    id: 'perfumes',
    label: { ar: 'عطور وبخور', en: 'Perfumes & Incense' },
    subLabel: { ar: 'عطور · دهن ورد · عود ومباخر', en: 'Perfumes · Oud · Incense' },
    image: PROD_IMAGES.perfumes,
  },
  {
    id: 'gifts_antiques',
    label: { ar: 'هدايا وتحف', en: 'Gifts & Antiques' },
    subLabel: { ar: 'زهور · صدف دمشقي · تحف', en: 'Florals · Mosaic · Antiques' },
    image: PROD_IMAGES.pearl,
  },
];

export const AUDIENCE_LABELS: Record<'all' | 'men' | 'women' | 'kids', LocalizedText> = {
  all: { ar: 'الكل', en: 'All' },
  men: { ar: 'رجالي', en: 'Men' },
  women: { ar: 'نسائي', en: 'Women' },
  kids: { ar: 'أطفال', en: 'Kids' },
};

export const SYRIAN_GOVERNORATES: Governorate[] = [
  {
    id: 'damascus',
    name: { ar: 'دمشق', en: 'Damascus' },
    hubCity: { ar: 'العاصمة دمشق', en: 'Damascus Capital Hub' },
    etaMinutes: '45–75',
    region: 'central',
    landmarkImage: IMG_DAMASCUS,
    cities: [],
    dispatchWindow: { ar: '08:00 – 23:30 يومياً', en: '08:00 – 23:30 Daily' },
    courierCount: 28,
  },
  {
    id: 'rif-dimashq',
    name: { ar: 'ريف دمشق', en: 'Rif Dimashq' },
    hubCity: { ar: 'مدن ومناطق ريف دمشق الكبرى', en: 'Major Rif Dimashq Cities' },
    etaMinutes: '60–100',
    region: 'central',
    landmarkImage: IMG_DAMASCUS,
    cities: [
      { ar: 'جرمانا', en: 'Jaramana' },
      { ar: 'دوما', en: 'Douma' },
      { ar: 'الزبداني وبلودان', en: 'Zabadani & Bloudan' },
      { ar: 'التل', en: 'Al-Tall' },
      { ar: 'يبرود والنبك', en: 'Yabroud & Al-Nabk' },
      { ar: 'قطنا', en: 'Qatana' },
    ],
    dispatchWindow: { ar: '08:30 – 22:30 يومياً', en: '08:30 – 22:30 Daily' },
    courierCount: 16,
  },
  {
    id: 'aleppo',
    name: { ar: 'حلب', en: 'Aleppo' },
    hubCity: { ar: 'مدينة حلب ومدن الريف الكبرى', en: 'Aleppo City & Outer Major Cities' },
    etaMinutes: '55–90',
    region: 'north',
    landmarkImage: IMG_ALEPPO,
    cities: [
      { ar: 'مدينة حلب (المركز)', en: 'Aleppo City Center' },
      { ar: 'الباب', en: 'Al-Bab' },
      { ar: 'منبج', en: 'Manbij' },
      { ar: 'أعزاز', en: 'Azaz' },
      { ar: 'عفرين', en: 'Afrin' },
      { ar: 'السفيرة', en: 'Al-Safira' },
    ],
    dispatchWindow: { ar: '08:00 – 23:00 يومياً', en: '08:00 – 23:00 Daily' },
    courierCount: 22,
  },
  {
    id: 'homs',
    name: { ar: 'حمص', en: 'Homs' },
    hubCity: { ar: 'مدينة حمص والمدن الكبرى بالريف', en: 'Homs City & Outer Major Cities' },
    etaMinutes: '60–95',
    region: 'central',
    landmarkImage: IMG_HAMA_HOMS,
    cities: [
      { ar: 'مدينة حمص (المركز)', en: 'Homs City Center' },
      { ar: 'الرستن', en: 'Al-Rastan' },
      { ar: 'تلبيسة', en: 'Talbiseh' },
      { ar: 'تدمر', en: 'Palmyra (Tadmur)' },
      { ar: 'السخنة', en: 'Al-Sukhnah' },
      { ar: 'القصير', en: 'Al-Qusayr' },
      { ar: 'تلكلخ', en: 'Talkalakh' },
    ],
    dispatchWindow: { ar: '08:30 – 22:30 يومياً', en: '08:30 – 22:30 Daily' },
    courierCount: 14,
  },
  {
    id: 'hama',
    name: { ar: 'حماة', en: 'Hama' },
    hubCity: { ar: 'مدينة حماة والمدن الكبرى بالريف', en: 'Hama City & Outer Major Cities' },
    etaMinutes: '65–105',
    region: 'central',
    landmarkImage: IMG_HAMA_HOMS,
    cities: [
      { ar: 'مدينة حماة (المركز)', en: 'Hama City Center' },
      { ar: 'السلمية', en: 'Salamiyah' },
      { ar: 'مصياف', en: 'Masyaf' },
      { ar: 'محردة', en: 'Mhardeh' },
      { ar: 'السقيلبية', en: 'Al-Suqaylabiyah' },
    ],
    dispatchWindow: { ar: '09:00 – 22:00 يومياً', en: '09:00 – 22:00 Daily' },
    courierCount: 11,
  },
  {
    id: 'latakia',
    name: { ar: 'اللاذقية', en: 'Latakia' },
    hubCity: { ar: 'مدينة اللاذقية ومدن الساحل', en: 'Latakia City & Coastal Cities' },
    etaMinutes: '55–90',
    region: 'coast',
    landmarkImage: IMG_COAST,
    cities: [
      { ar: 'مدينة اللاذقية (المركز)', en: 'Latakia City Center' },
      { ar: 'جبلة', en: 'Jableh' },
      { ar: 'القرداحة', en: 'Qardaha' },
      { ar: 'الحفة', en: 'Al-Haffah' },
      { ar: 'كسب', en: 'Kasab' },
    ],
    dispatchWindow: { ar: '08:30 – 23:00 يومياً', en: '08:30 – 23:00 Daily' },
    courierCount: 17,
  },
  {
    id: 'tartus',
    name: { ar: 'طرطوس', en: 'Tartus' },
    hubCity: { ar: 'مدينة طرطوس ومدن الريف الكبرى', en: 'Tartus City & Outer Major Cities' },
    etaMinutes: '60–100',
    region: 'coast',
    landmarkImage: IMG_COAST,
    cities: [
      { ar: 'مدينة طرطوس (المركز)', en: 'Tartus City Center' },
      { ar: 'بانياس', en: 'Baniyas' },
      { ar: 'صافيتا', en: 'Safita' },
      { ar: 'الدريكيش', en: 'Dreikish' },
      { ar: 'الشيخ بدر', en: 'Al-Shaykh Badr' },
    ],
    dispatchWindow: { ar: '08:30 – 22:30 يومياً', en: '08:30 – 22:30 Daily' },
    courierCount: 12,
  },
  {
    id: 'idlib',
    name: { ar: 'إدلب', en: 'Idlib' },
    hubCity: { ar: 'مدينة إدلب والمدن الكبرى بالريف', en: 'Idlib City & Outer Major Cities' },
    etaMinutes: '75–115',
    region: 'north',
    landmarkImage: IMG_ALEPPO,
    cities: [
      { ar: 'مدينة إدلب (المركز)', en: 'Idlib City Center' },
      { ar: 'أريحا', en: 'Ariha' },
      { ar: 'جسر الشغور', en: 'Jisr al-Shughur' },
      { ar: 'معرة النعمان', en: 'Maarat al-Numan' },
      { ar: 'سراقب', en: 'Saraqib' },
    ],
    dispatchWindow: { ar: '09:00 – 21:30 يومياً', en: '09:00 – 21:30 Daily' },
    courierCount: 9,
  },
  {
    id: 'deir-ez-zor',
    name: { ar: 'دير الزور', en: 'Deir ez-Zor' },
    hubCity: { ar: 'دير الزور والمدن الكبرى بالريف', en: 'Deir ez-Zor City & Outer Cities' },
    etaMinutes: '80–120',
    region: 'east',
    landmarkImage: IMG_EUPHRATES,
    cities: [
      { ar: 'مدينة دير الزور (المركز)', en: 'Deir ez-Zor City Center' },
      { ar: 'الميادين', en: 'Al-Mayadin' },
      { ar: 'البوكمال', en: 'Al-Bukamal' },
    ],
    dispatchWindow: { ar: '09:00 – 21:00 يومياً', en: '09:00 – 21:00 Daily' },
    courierCount: 9,
  },
  {
    id: 'raqqa',
    name: { ar: 'الرقة', en: 'Raqqa' },
    hubCity: { ar: 'مدينة الرقة والمدن الكبرى بالريف', en: 'Raqqa City & Outer Major Cities' },
    etaMinutes: '75–115',
    region: 'east',
    landmarkImage: IMG_EUPHRATES,
    cities: [
      { ar: 'مدينة الرقة (المركز)', en: 'Raqqa City Center' },
      { ar: 'الطبقة', en: 'Al-Tabqa' },
      { ar: 'تل أبيض', en: 'Tell Abyad' },
    ],
    dispatchWindow: { ar: '09:00 – 21:00 يومياً', en: '09:00 – 21:00 Daily' },
    courierCount: 8,
  },
  {
    id: 'al-hasakah',
    name: { ar: 'الحسكة', en: 'Al-Hasakah' },
    hubCity: { ar: 'الحسكة والمدن الكبرى بالريف', en: 'Hasakah City & Outer Major Cities' },
    etaMinutes: '80–120',
    region: 'east',
    landmarkImage: IMG_EUPHRATES,
    cities: [
      { ar: 'مدينة الحسكة (المركز)', en: 'Hasakah City Center' },
      { ar: 'القامشلي', en: 'Qamishli' },
      { ar: 'المالكية', en: 'Al-Malikiyah' },
      { ar: 'رأس العين', en: 'Ras al-Ayn' },
    ],
    dispatchWindow: { ar: '09:00 – 21:30 يومياً', en: '09:00 – 21:30 Daily' },
    courierCount: 10,
  },
  {
    id: 'daraa',
    name: { ar: 'درعا', en: 'Daraa' },
    hubCity: { ar: 'مدينة درعا والمدن الكبرى بالريف', en: 'Daraa City & Outer Major Cities' },
    etaMinutes: '70–110',
    region: 'south',
    landmarkImage: IMG_SOUTH,
    cities: [
      { ar: 'مدينة درعا (المركز)', en: 'Daraa City Center' },
      { ar: 'إزرع', en: 'Izraa' },
      { ar: 'الصنمين', en: 'Al-Sanamayn' },
      { ar: 'نوى', en: 'Nawa' },
      { ar: 'بصرى الشام', en: 'Bosra' },
    ],
    dispatchWindow: { ar: '09:00 – 22:00 يومياً', en: '09:00 – 22:00 Daily' },
    courierCount: 9,
  },
  {
    id: 'as-suwayda',
    name: { ar: 'السويداء', en: 'As-Suwayda' },
    hubCity: { ar: 'مدينة السويداء ومدن الريف الكبرى', en: 'Suwayda City & Outer Major Cities' },
    etaMinutes: '70–110',
    region: 'south',
    landmarkImage: IMG_SOUTH,
    cities: [
      { ar: 'مدينة السويداء (المركز)', en: 'As-Suwayda City Center' },
      { ar: 'شهبا', en: 'Shahba' },
      { ar: 'صلخد', en: 'Salkhad' },
    ],
    dispatchWindow: { ar: '09:00 – 22:00 يومياً', en: '09:00 – 22:00 Daily' },
    courierCount: 8,
  },
  {
    id: 'quneitra',
    name: { ar: 'القنيطرة', en: 'Quneitra' },
    hubCity: { ar: 'القنيطرة وخان أرنبة', en: 'Quneitra & Khan Arnabah' },
    etaMinutes: '75–115',
    region: 'south',
    landmarkImage: IMG_SOUTH,
    cities: [
      { ar: 'خان أرنبة', en: 'Khan Arnabah' },
      { ar: 'مدينة البعث', en: 'Al-Baath City' },
    ],
    dispatchWindow: { ar: '09:00 – 21:00 يومياً', en: '09:00 – 21:00 Daily' },
    courierCount: 6,
  },
];

interface CuratedSeedTemplate {
  slug: string;
  category: StoreCategory;
  audience?: AudienceType;
  subType?: string;
  sizes?: string[];
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceUSD: number;
  imageUrl: string;
  storeNameSuffixAr: string;
}

const BASE_CURATED_TEMPLATES: CuratedSeedTemplate[] = [
  // Fashion: Men, Women, Kids with sizes
  {
    slug: 'fashion-men-cashmere',
    category: 'fashion',
    audience: 'men',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    titleAr: 'طقم كشمير وقميص كتان رجالي فاخر',
    titleEn: 'Men’s Cashmere & Linen Gift Set',
    descriptionAr: 'كنزة كشمير فاخرة مع قميص كتان وربطة حرير في صندوق إهداء أنيق.',
    descriptionEn: 'Tailored cashmere knit, linen shirt & silk pocket square in a ribboned gift box.',
    priceUSD: 140,
    imageUrl: PROD_IMAGES.fashion,
    storeNameSuffixAr: 'دار الأناقة للأزياء',
  },
  {
    slug: 'fashion-women-silk',
    category: 'fashion',
    audience: 'women',
    sizes: ['S', 'M', 'L', 'XL'],
    titleAr: 'إطلالة حرير وشال كشمير نسائي',
    titleEn: 'Women’s Silk & Cashmere Ensemble',
    descriptionAr: 'طقم نسائي راقٍ من الحرير الطبيعي مع شال شتوي مطرّز وتغليف فاخر.',
    descriptionEn: 'Fine silk blouse paired with an embroidered cashmere shawl in a presentation box.',
    priceUSD: 155,
    imageUrl: PROD_IMAGES.fashion,
    storeNameSuffixAr: 'بوتيك روزا للفاشن',
  },
  {
    slug: 'fashion-kids-eid',
    category: 'fashion',
    audience: 'kids',
    sizes: ['4Y', '6Y', '8Y', '10Y', '12Y'],
    titleAr: 'طقم ملابس أطفال أنيق للمناسبات',
    titleEn: 'Kids’ Celebration Outfit Box',
    descriptionAr: 'ملابس أطفال قطنية فاخرة بتفاصيل راقية وتغليف هدايا جاهز.',
    descriptionEn: 'Soft organic cotton occasion outfit neatly boxed for young family members.',
    priceUSD: 78,
    imageUrl: PROD_IMAGES.fashion,
    storeNameSuffixAr: 'عالم أزياء الصغار',
  },

  // Shoes: Men, Women, Kids with numeric shoe sizes
  {
    slug: 'shoes-men-loafer',
    category: 'shoes',
    audience: 'men',
    sizes: ['40', '41', '42', '43', '44', '45'],
    titleAr: 'حذاء جلد وشمواه إيطالي رجالي',
    titleEn: 'Men’s Suede & Leather Dress Shoes',
    descriptionAr: 'حذاء رجالي فاخر من الجلد الطبيعي والشمواه مع علبة هدايا مبطنة.',
    descriptionEn: 'Handcrafted suede loafers & classic leather dress shoes in an embossed gift box.',
    priceUSD: 125,
    imageUrl: PROD_IMAGES.shoes,
    storeNameSuffixAr: 'دار الأحذية الملكية',
  },
  {
    slug: 'shoes-women-classic',
    category: 'shoes',
    audience: 'women',
    sizes: ['36', '37', '38', '39', '40', '41'],
    titleAr: 'حذاء سهرة جلد طبيعي نسائي',
    titleEn: 'Women’s Classic Leather Heels & Flats',
    descriptionAr: 'تصميم نسائي مريح وفاخر من الجلد الطبيعي مع شريط تغليف حريري.',
    descriptionEn: 'Refined women’s leather footwear curated in a luxury gift box.',
    priceUSD: 118,
    imageUrl: PROD_IMAGES.shoes,
    storeNameSuffixAr: 'أتيليه الأحذية النسائية',
  },
  {
    slug: 'shoes-kids-comfort',
    category: 'shoes',
    audience: 'kids',
    sizes: ['26', '28', '30', '32', '34', '35'],
    titleAr: 'حذاء أطفال جلد مريح للعيد',
    titleEn: 'Kids’ Comfort Leather Footwear',
    descriptionAr: 'حذاء أطفال طبي خفيف ومريح بعلبة هدايا فاخرة.',
    descriptionEn: 'Lightweight cushioned leather shoes for kids, packaged for gifting.',
    priceUSD: 62,
    imageUrl: PROD_IMAGES.shoes,
    storeNameSuffixAr: 'خطوة الصغار للأحذية',
  },

  // Accessories & Watches (Watches inside Accessories)
  {
    slug: 'acc-royal-watch',
    category: 'accessories',
    subType: 'watches',
    titleAr: 'ساعة ميكانيكية ذهبية مع أزرار أكمام ونظارة',
    titleEn: 'Rose-Gold Watch & Valet Accessories Set',
    descriptionAr: 'ساعة ميكانيكية فاخرة بسوار جلد طبيعي مع أزرار أكمام ونظارة شمسية داخل علبة مخملية.',
    descriptionEn: 'Mechanical rose-gold wristwatch, cufflinks & sunglasses in a velvet valet chest.',
    priceUSD: 260,
    imageUrl: PROD_IMAGES.accessories,
    storeNameSuffixAr: 'غاليري الساعات والإكسسوارات',
  },

  // Mobiles, Phone Accessories & Laptops
  {
    slug: 'elec-smartphone-bundle',
    category: 'electronics',
    subType: 'mobiles',
    titleAr: 'هاتف ذكي حديث مع سماعات لاسلكية مغلف كهدية',
    titleEn: 'Flagship Smartphone & Wireless Earbuds Gift',
    descriptionAr: 'أحدث هاتف ذكي مع سماعات أصلية وغطاء حماية فاخر وتغليف هدايا جاهز.',
    descriptionEn: 'Latest flagship smartphone paired with wireless earbuds in a ribboned gift box.',
    priceUSD: 690,
    imageUrl: PROD_IMAGES.electronics,
    storeNameSuffixAr: 'تيك غاليري للموبايلات واللابتوب',
  },
  {
    slug: 'elec-ultrabook-laptop',
    category: 'electronics',
    subType: 'laptops',
    titleAr: 'لابتوب نحيف ألترا بوك للعمل والدراسة',
    titleEn: 'Slim Aluminum Ultrabook Laptop',
    descriptionAr: 'جهاز لابتوب خفيف وعالي الأداء مع حقيبة حماية وتوصيل فوري للمستلم.',
    descriptionEn: 'Sleek anodized aluminum ultrabook laptop with protective sleeve & express delivery.',
    priceUSD: 890,
    imageUrl: PROD_IMAGES.electronics,
    storeNameSuffixAr: 'تيك غاليري للموبايلات واللابتوب',
  },

  // Restaurants & Cafes
  {
    slug: 'rest-family-feast',
    category: 'restaurants',
    subType: 'restaurants',
    titleAr: 'وليمة مشاوي شامية فاخرة للعائلة + قهوة ضيافة',
    titleEn: 'Grand Levant Family Feast & Café Tray',
    descriptionAr: 'طبق مشاوي مشكلة بالزعفران والمكسرات مع مقبلات شامية طازجة وضيافة قهوة ساخنة.',
    descriptionEn: 'Festive grilled meats, saffron rice, fresh salads & specialty coffee for the family.',
    priceUSD: 88,
    imageUrl: PROD_IMAGES.restaurants,
    storeNameSuffixAr: 'مطعم ومقهى الديوان الشامي',
  },

  // Supermarket
  {
    slug: 'super-gourmet-hamper',
    category: 'supermarket',
    titleAr: 'سلة المؤونة والضيافة الفاخرة للعائلة',
    titleEn: 'Grand Family Gourmet Pantry Basket',
    descriptionAr: 'تشكيلة مختارة من زيت الزيتون البكر، الأجبان، المكسرات الحلبية، التمور والقهوة المختصة.',
    descriptionEn: 'Curated basket of olive oil, artisanal cheeses, pistachios, gold dates & coffee.',
    priceUSD: 95,
    imageUrl: PROD_IMAGES.supermarket,
    storeNameSuffixAr: 'سوبرماركت الخير المركزي',
  },

  // Home Appliances
  {
    slug: 'home-espresso-dinnerware',
    category: 'home_appliances',
    titleAr: 'ماكينة إسبريسو نحاسية مع طقم ضيافة سيراميك',
    titleEn: 'Brass Espresso Maker & Ceramic Dinnerware Set',
    descriptionAr: 'محضّرة قهوة إسبريسو بتصميم نحاسي فاخر مع أطباق وفناجين سيراميك وكؤوس كريستال.',
    descriptionEn: 'Brushed brass espresso machine with matte ceramic dinnerware & crystal tea glasses.',
    priceUSD: 235,
    imageUrl: PROD_IMAGES.home_appliances,
    storeNameSuffixAr: 'البيت الحديث للأدوات المنزلية',
  },

  // Perfumes & Incense (Unified)
  {
    slug: 'perfume-rose-amber',
    category: 'perfumes',
    subType: 'perfume',
    titleAr: 'عطر ورد قاسيون والعنبر الملكي ١٠٠ مل',
    titleEn: 'Qasioun Rose & Amber Extrait 100ml',
    descriptionAr: 'خلاصة ورد المراح الدمشقي والعنبر الأبيض في زجاجة مضلّعة فاخرة.',
    descriptionEn: 'Steam-distilled Damask rose & white ambergris in fluted crystal flacon.',
    priceUSD: 190,
    imageUrl: PROD_IMAGES.perfumes,
    storeNameSuffixAr: 'دار عطور وبخور الشام',
  },
  {
    slug: 'perfume-royal-oud',
    category: 'perfumes',
    subType: 'incense',
    titleAr: 'مبخرة النحاس المطروق والعود المعتّق',
    titleEn: 'Engraved Brass Mabkhara & Aged Oud',
    descriptionAr: 'مبخرة نحاس منقوشة مع ٣٠ غرام عود معتّق فاخر في علبة كتان فاخرة.',
    descriptionEn: 'Hand-hammered antique brass mabkhara with 30g aged agarwood chips.',
    priceUSD: 210,
    imageUrl: PROD_IMAGES.oud,
    storeNameSuffixAr: 'دار عطور وبخور الشام',
  },

  // Gifts & Antiques (Unified: Florals + Mother-of-Pearl Antiques)
  {
    slug: 'gifts-sadaf-chest',
    category: 'gifts_antiques',
    subType: 'antiques',
    titleAr: 'صندوق الصدف الدمشقي المطعّم يدوياً',
    titleEn: 'Mother-of-Pearl Inlaid Keepsake Chest',
    descriptionAr: 'تحفة دمشقية من خشب الجوز المطعّم بالصدف الطبيعي وبطانة الحرير.',
    descriptionEn: 'Hand-inlaid walnut & iridescent mother-of-pearl keepsake chest.',
    priceUSD: 240,
    imageUrl: PROD_IMAGES.pearl,
    storeNameSuffixAr: 'دار الهدايا والتحف الدمشقية',
  },
  {
    slug: 'gifts-ward-hatbox',
    category: 'gifts_antiques',
    subType: 'flowers',
    titleAr: 'صندوق ورد الشام والياسمين الحريري',
    titleEn: 'Ward Al-Sham Silk Rose Hatbox',
    descriptionAr: '٣٦ وردة جوري دمشقي مع أغصان الفل وشريط حريري وبطاقة إهداء.',
    descriptionEn: '36 fresh Damask roses & Arabian jasmine in a charcoal linen hatbox.',
    priceUSD: 115,
    imageUrl: PROD_IMAGES.roses,
    storeNameSuffixAr: 'دار الهدايا والتحف الدمشقية',
  },
];

export function getFlagshipProductsForGovernorate(
  govId: string,
  cityFilter?: LocalizedText | null
): StoreProduct[] {
  const gov = SYRIAN_GOVERNORATES.find((g) => g.id === govId) || SYRIAN_GOVERNORATES[0];
  return BASE_CURATED_TEMPLATES.map((tpl, idx) => {
    const assignedCity =
      cityFilter ||
      (gov.cities.length > 0 ? gov.cities[idx % gov.cities.length] : gov.name);
    const citySlug = assignedCity.en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {
      productId: `flagship-${gov.id}-${citySlug}-${tpl.slug}`,
      storeId: `flagship-store-${gov.id}-${tpl.category}`,
      storeName: `${tpl.storeNameSuffixAr} — ${assignedCity.ar}`,
      ownerUid: 'syriana-flagship-hub',
      governorateId: gov.id,
      city: assignedCity.ar,
      category: tpl.category,
      audience: tpl.audience,
      subType: tpl.subType,
      sizes: tpl.sizes,
      titleAr: tpl.titleAr,
      titleEn: tpl.titleEn,
      descriptionAr: tpl.descriptionAr,
      descriptionEn: tpl.descriptionEn,
      priceUSD: tpl.priceUSD,
      imageUrl: tpl.imageUrl,
      active: true,
      isFlagshipSeed: true,
    };
  });
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/data/translations.ts`

```typescript
import { Currency, Language } from '../types';

export interface CurrencyMeta {
  code: Currency;
  symbol: string;
  rateFromUSD: number;
  nameAr: string;
  nameEn: string;
  decimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', symbol: '$', rateFromUSD: 1, nameAr: 'الدولار الأمريكي (USD)', nameEn: 'US Dollar (USD)', decimals: 2 },
  { code: 'EUR', symbol: '€', rateFromUSD: 0.92, nameAr: 'اليورو الأوروبي (EUR)', nameEn: 'Euro (EUR)', decimals: 2 },
  { code: 'GBP', symbol: '£', rateFromUSD: 0.79, nameAr: 'الجنيه الإسترليني (GBP)', nameEn: 'British Pound (GBP)', decimals: 2 },
  { code: 'QAR', symbol: 'ر.ق', rateFromUSD: 3.64, nameAr: 'الريال القطري (QAR)', nameEn: 'Qatari Riyal (QAR)', decimals: 0 },
  { code: 'SAR', symbol: 'ر.س', rateFromUSD: 3.75, nameAr: 'الريال السعودي (SAR)', nameEn: 'Saudi Riyal (SAR)', decimals: 0 },
  { code: 'AED', symbol: 'د.إ', rateFromUSD: 3.67, nameAr: 'الدرهم الإماراتي (AED)', nameEn: 'UAE Dirham (AED)', decimals: 0 },
  { code: 'KWD', symbol: 'د.ك', rateFromUSD: 0.307, nameAr: 'الدينار الكويتي (KWD)', nameEn: 'Kuwaiti Dinar (KWD)', decimals: 2 },
  { code: 'BHD', symbol: 'د.ب', rateFromUSD: 0.376, nameAr: 'الدينار البحريني (BHD)', nameEn: 'Bahraini Dinar (BHD)', decimals: 2 },
  { code: 'OMR', symbol: 'ر.ع', rateFromUSD: 0.385, nameAr: 'الريال العماني (OMR)', nameEn: 'Omani Rial (OMR)', decimals: 2 },
  { code: 'TRY', symbol: '₺', rateFromUSD: 34.5, nameAr: 'الليرة التركية (TRY)', nameEn: 'Turkish Lira (TRY)', decimals: 0 },
  { code: 'SYP', symbol: 'ل.س', rateFromUSD: 13500, nameAr: 'الليرة السورية (SYP)', nameEn: 'Syrian Pound (SYP)', decimals: 0 },
  { code: 'JOD', symbol: 'د.أ', rateFromUSD: 0.709, nameAr: 'الدينار الأردني (JOD)', nameEn: 'Jordanian Dinar (JOD)', decimals: 2 },
  { code: 'EGP', symbol: 'ج.م', rateFromUSD: 49.5, nameAr: 'الجنيه المصري (EGP)', nameEn: 'Egyptian Pound (EGP)', decimals: 0 },
  { code: 'CAD', symbol: 'C$', rateFromUSD: 1.39, nameAr: 'الدولار الكندي (CAD)', nameEn: 'Canadian Dollar (CAD)', decimals: 2 },
  { code: 'AUD', symbol: 'A$', rateFromUSD: 1.54, nameAr: 'الدولار الأسترالي (AUD)', nameEn: 'Australian Dollar (AUD)', decimals: 2 },
  { code: 'CHF', symbol: 'CHF', rateFromUSD: 0.88, nameAr: 'الفرنك السويسري (CHF)', nameEn: 'Swiss Franc (CHF)', decimals: 2 },
];

export const UI_COPY = {
  ar: {
    brand: 'سريانا كادو',
    brandSub: 'SYRIANA CADEAU',
    ownerCompany: 'سريانا للتجارة — الدوحة، قطر',
    nav: {
      gifts: 'الرئيسية',
      governorates: 'المحافظات',
      divisions: 'الهدايا',
      account: 'حسابي',
      merchant: 'المتاجر',
      staff: 'الموظفون',
      owner: 'لوحة التحكم',
      bag: 'السلة',
    },
    hero: {
      locationPrompt: 'إلى أين نرسل محبتك؟',
      chooseGov: 'اختر المحافظة',
      kicker: 'هدية تختصر المسافات',
      title: 'بعيد عنهم... قريب بهديتك',
      subtitle: 'أهدِ عائلتك وأحبابك في سورية',
      closing: '«المسافات تبعدكم، والهدايا تجمعكم» · أنت تختار الهدية، ونحن نوصل محبتك.',
      primaryCta: 'أرسل هدية',
      secondaryCta: 'بوابة المتاجر والشركاء',
    },
    steps: {
      step1: 'اختر محافظة أحبابك',
      showAll14: 'عرض الـ ١٤',
      showStrip: 'شريط السحب',
      giftsHeading: 'لكل محبّة، هدية',
      cardNote: 'رسالتك ترافق هديتك',
      step2: 'المدن الكبرى في',
      step3: 'أقسام الهدايا والمتاجر في',
      govBannerLabel: 'التوصيل السريع إلى محافظة',
      allCities: 'جميع المدن والمناطق',
      allCategories: 'كل الأقسام',
      onlyInGovNote: 'متاجر ومستودعات معتمدة داخل محافظة',
      buyNow: 'أضف للهدية',
    },
    footer: {
      company: 'سريانا كدو — بإدارة شركة سريانا للتجارة، الدوحة، قطر.',
      ownerNote: 'إدارة المالك الوحيد: Nabdullah54525@gmaail.com',
      copyright: '© ٢٠٢٦ سريانا للتجارة — قطر. جميع الحقوق محفوظة.',
    },
  },
  en: {
    brand: 'SYRIANA',
    brandSub: 'CADEAU',
    ownerCompany: 'Syriana Trading — Doha, Qatar',
    nav: {
      gifts: 'Home',
      governorates: 'Governorates',
      divisions: 'Gifts',
      account: 'Account',
      merchant: 'Merchants',
      staff: 'Staff',
      owner: 'Admin Panel',
      bag: 'Bag',
    },
    hero: {
      locationPrompt: 'Where shall we send your love?',
      chooseGov: 'Choose governorate',
      kicker: 'A gift that brings you closer',
      title: 'Miles apart, Close at heart.',
      subtitle: 'Send a little love to family in Syria.',
      closing: 'You choose the gift, and we deliver your love.',
      primaryCta: 'Send a gift',
      secondaryCta: 'Partner & Store Portal',
    },
    steps: {
      step1: 'Send love across Syria',
      showAll14: 'All 14',
      showStrip: 'Scroll Strip',
      giftsHeading: 'A gift for every kind of love',
      cardNote: 'Your message, with every gift',
      step2: 'Major Cities in',
      step3: 'Gift Divisions & Stores in',
      govBannerLabel: 'Same-Day Delivery to',
      allCities: 'All Cities & Districts',
      allCategories: 'All Divisions',
      onlyInGovNote: 'Verified stores located strictly inside',
      buyNow: 'Add Gift',
    },
    footer: {
      company: 'SYRIANA CADEAU — Operated by Syriana Trading, Doha, Qatar.',
      ownerNote: 'Sole Owner Governance: Nabdullah54525@gmaail.com',
      copyright: '© 2026 Syriana Trading — Qatar. All Rights Reserved.',
    },
  },
} as const;

export function formatMoney(amountUSD: number, currency: Currency, lang: Language): string {
  const safe = Number.isFinite(amountUSD) ? amountUSD : 0;
  const meta = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
  const converted = safe * meta.rateFromUSD;
  const formatted = converted.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: meta.decimals,
  });

  if (meta.code === 'USD' || meta.code === 'EUR' || meta.code === 'GBP' || meta.code === 'CAD' || meta.code === 'AUD' || meta.code === 'TRY') {
    return `${meta.symbol}${formatted}`;
  }
  return lang === 'ar' ? `${formatted} ${meta.symbol}` : `${formatted} ${meta.code}`;
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/firebase.ts`

```typescript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const OWNER_DISPLAY_EMAIL = 'Nabdullah54525@gmaail.com';
export const OWNER_EMAILS = [
  'nabdullah54525@gmaail.com',
  'nabdullah54525@gmail.com',
  'ispaceqa88@gmail.com',
];

export function isOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return OWNER_EMAILS.includes(email.trim().toLowerCase());
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore connection error: client is offline.');
    }
    return false;
  }
}

void testConnection();
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/index.css`

```css
@import "tailwindcss";

@layer base {
  :root {
    --font-display: "Cormorant Garamond", Georgia, serif;
    --font-sans: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;
    --font-arabic-display: "IBM Plex Sans Arabic", "Amiri", sans-serif;
    --font-arabic-sans: "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif;
    --font-mono: "JetBrains Mono", monospace;
  }

  html {
    scroll-behavior: smooth;
    font-family: var(--font-sans);
    background-color: #F3F6F4;
    color: #16241E;
  }

  html[dir="rtl"] {
    font-family: var(--font-arabic-sans);
  }
}

.font-display {
  font-family: var(--font-display);
}

html[dir="rtl"] .font-display {
  font-family: var(--font-arabic-display);
}

.font-arabic-calligraphy {
  font-family: "Amiri", Georgia, serif;
}

.font-mono-code {
  font-family: var(--font-mono);
}

.text-balance {
  text-wrap: balance;
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}

.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/main.tsx`

```tsx
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/services/firestoreService.ts`

```typescript
import { getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  auth,
  db,
  handleFirestoreError,
  isOwnerEmail,
  OperationType,
  OWNER_DISPLAY_EMAIL,
} from '../firebase';
import {
  AudienceType,
  GiftOrder,
  OrderStatus,
  PayoutTransfer,
  StaffPermission,
  Store,
  StoreProduct,
  SupportIssue,
  UserProfile,
  UserRole,
} from '../types';

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
}

function getTimestampMillis(ts: unknown): number {
  if (!ts) return Date.now();
  if (typeof ts === 'object' && ts !== null) {
    const maybe = ts as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === 'function') return maybe.toMillis();
    if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  }
  return Date.now();
}

function sortByCreatedDesc<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
}

function getSecondaryProvisionAuth() {
  const appName = 'syriana-staff-provisioner';
  const existing = getApps().find((a) => a.name === appName);
  const secondaryApp = existing || initializeApp(firebaseConfig, appName);
  return getAuth(secondaryApp);
}

async function ensureOwnerAdminDoc(uid: string, email: string | null | undefined): Promise<void> {
  if (!isOwnerEmail(email)) return;
  try {
    await setDoc(
      doc(db, 'admins', uid),
      {
        uid,
        email: (email || OWNER_DISPLAY_EMAIL).toLowerCase(),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Wait until email is verified or existing admin doc exists
  }
}

// --- Authentication & Profile ---
export async function registerUserWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  residenceLocation: string;
  role: 'customer' | 'merchant';
}): Promise<UserProfile> {
  const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Non-blocking verification email
  }
  const actualRole: UserRole = isOwnerEmail(params.email) ? 'owner' : params.role;
  const profile: UserProfile = {
    uid: cred.user.uid,
    role: actualRole,
    fullName: params.fullName.trim(),
    email: params.email.trim().toLowerCase(),
    phone: params.phone.trim(),
    residenceLocation: params.residenceLocation.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', cred.user.uid), profile);
    if (actualRole === 'owner') {
      await ensureOwnerAdminDoc(cred.user.uid, profile.email);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${cred.user.uid}`);
  }
  return profile;
}

export async function loginUserWithEmail(email: string, password: string): Promise<void> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (isOwnerEmail(cred.user.email)) {
    await ensureOwnerAdminDoc(cred.user.uid, cred.user.email);
    const existing = await fetchUserProfile(cred.user.uid);
    if (!existing) {
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        role: 'owner',
        fullName: cred.user.displayName || 'Syriana Owner',
        email: (cred.user.email || OWNER_DISPLAY_EMAIL).toLowerCase(),
        phone: cred.user.phoneNumber || '+974 5000 0000',
        residenceLocation: 'Doha, Qatar',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }
}

export async function loginWithGoogle(defaultRole: 'customer' | 'merchant' = 'customer'): Promise<UserProfile> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  const existing = await fetchUserProfile(cred.user.uid);
  if (existing) {
    if (isOwnerEmail(cred.user.email)) {
      await ensureOwnerAdminDoc(cred.user.uid, cred.user.email);
    }
    return existing;
  }

  const role: UserRole = isOwnerEmail(cred.user.email) ? 'owner' : defaultRole;
  const profile: UserProfile = {
    uid: cred.user.uid,
    role,
    fullName: cred.user.displayName || 'Syriana Patron',
    email: (cred.user.email || '').toLowerCase(),
    phone: cred.user.phoneNumber || '+974 0000 0000',
    residenceLocation: 'Doha, Qatar',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', cred.user.uid), profile);
    if (role === 'owner') {
      await ensureOwnerAdminDoc(cred.user.uid, profile.email);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${cred.user.uid}`);
  }
  return profile;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function fetchStaffPermission(uid: string): Promise<StaffPermission | null> {
  try {
    const snap = await getDoc(doc(db, 'staffPermissions', uid));
    if (!snap.exists()) return null;
    return snap.data() as StaffPermission;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `staffPermissions/${uid}`);
  }
}

export async function updateUserProfileDetails(
  uid: string,
  updates: { fullName: string; phone: string; residenceLocation: string }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: updates.fullName.trim(),
      phone: updates.phone.trim(),
      residenceLocation: updates.residenceLocation.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Public Products (Single-Field Query to avoid missing composite index) ---
export function subscribeAllActiveProducts(
  onData: (products: StoreProduct[]) => void
): () => void {
  const q = query(collection(db, 'products'), where('active', '==', true), limit(250));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as StoreProduct))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'products')
  );
}

export function subscribeGovernorateProducts(
  governorateId: string,
  onData: (products: StoreProduct[]) => void
): () => void {
  return subscribeAllActiveProducts((allActive) => {
    onData(allActive.filter((p) => p.governorateId === governorateId));
  });
}

// --- Merchant Store & Products ---
export async function registerMerchantStore(params: {
  ownerUid: string;
  storeName: string;
  ownerName: string;
  commercialRegistry?: string;
  nationalId?: string;
  email: string;
  phone: string;
  payoutMethod: 'iban' | 'sham_cash';
  payoutAccount: string;
  governorateId: string;
  city: string;
  category: Store['category'];
  autoApprove?: boolean;
}): Promise<Store> {
  const storeId = sanitizeId(`store-${params.governorateId}-${Date.now()}`);
  const storeDoc: Store = {
    storeId,
    ownerUid: params.ownerUid,
    storeName: params.storeName.trim(),
    ownerName: params.ownerName.trim(),
    ...(params.commercialRegistry?.trim()
      ? { commercialRegistry: params.commercialRegistry.trim() }
      : {}),
    ...(params.nationalId?.trim() ? { nationalId: params.nationalId.trim() } : {}),
    email: params.email.trim().toLowerCase(),
    phone: params.phone.trim(),
    payoutMethod: params.payoutMethod,
    payoutAccount: params.payoutAccount.trim(),
    governorateId: params.governorateId,
    city: params.city.trim(),
    category: params.category,
    status: params.autoApprove ? 'approved' : 'pending',
    canPublishProducts: Boolean(params.autoApprove),
    expressVerified: Boolean(params.autoApprove),
    totalSalesUSD: 0,
    totalPaidOutUSD: 0,
    orderCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'stores', storeId), storeDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${storeId}`);
  }
  return storeDoc;
}

export async function updateMerchantStoreDetails(
  storeId: string,
  updates: {
    storeName: string;
    ownerName: string;
    phone: string;
    payoutMethod: 'iban' | 'sham_cash';
    payoutAccount: string;
    city: string;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'stores', storeId), {
      storeName: updates.storeName.trim(),
      ownerName: updates.ownerName.trim(),
      phone: updates.phone.trim(),
      payoutMethod: updates.payoutMethod,
      payoutAccount: updates.payoutAccount.trim(),
      city: updates.city.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}`);
  }
}

export function subscribeMerchantStores(
  ownerUid: string,
  onData: (stores: Store[]) => void
): () => void {
  const q = query(collection(db, 'stores'), where('ownerUid', '==', ownerUid), limit(30));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as Store))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'stores')
  );
}

export async function addStoreProduct(params: {
  store: Store;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceUSD: number;
  imageUrl: string;
  audience?: AudienceType;
  subType?: string;
  sizes?: string[];
}): Promise<StoreProduct> {
  const productId = sanitizeId(`prod-${params.store.storeId}-${Date.now()}`);
  const product: StoreProduct = {
    productId,
    storeId: params.store.storeId,
    storeName: params.store.storeName,
    ownerUid: params.store.ownerUid,
    governorateId: params.store.governorateId,
    ...(params.store.city ? { city: params.store.city } : {}),
    category: params.store.category,
    ...(params.audience ? { audience: params.audience } : {}),
    ...(params.subType ? { subType: params.subType } : {}),
    ...(params.sizes && params.sizes.length > 0 ? { sizes: params.sizes.slice(0, 15) } : {}),
    titleAr: params.titleAr.trim(),
    titleEn: params.titleEn.trim(),
    descriptionAr: params.descriptionAr.trim(),
    descriptionEn: params.descriptionEn.trim(),
    priceUSD: Number(params.priceUSD),
    imageUrl: params.imageUrl.trim(),
    active: true,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'products', productId), product);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `products/${productId}`);
  }
  return product;
}

export async function updateStoreProduct(
  productId: string,
  updates: {
    titleAr?: string;
    titleEn?: string;
    descriptionAr?: string;
    descriptionEn?: string;
    priceUSD?: number;
    imageUrl?: string;
    audience?: AudienceType;
    sizes?: string[];
    active?: boolean;
  }
): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (updates.titleAr !== undefined) payload.titleAr = updates.titleAr.trim();
  if (updates.titleEn !== undefined) payload.titleEn = updates.titleEn.trim();
  if (updates.descriptionAr !== undefined) payload.descriptionAr = updates.descriptionAr.trim();
  if (updates.descriptionEn !== undefined) payload.descriptionEn = updates.descriptionEn.trim();
  if (updates.priceUSD !== undefined) payload.priceUSD = Number(updates.priceUSD);
  if (updates.imageUrl !== undefined) payload.imageUrl = updates.imageUrl.trim();
  if (updates.audience !== undefined) payload.audience = updates.audience;
  if (updates.sizes !== undefined) payload.sizes = updates.sizes.slice(0, 15);
  if (updates.active !== undefined) payload.active = Boolean(updates.active);

  try {
    await updateDoc(doc(db, 'products', productId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
  }
}

export function subscribeStoreProducts(
  ownerUid: string,
  onData: (products: StoreProduct[]) => void
): () => void {
  const q = query(collection(db, 'products'), where('ownerUid', '==', ownerUid), limit(100));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as StoreProduct))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'products')
  );
}

export async function deleteStoreProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

// --- Orders (Customer, Merchant, Staff, Owner) ---
export async function createGiftOrder(params: {
  customerUid: string;
  customerName: string;
  customerResidence: string;
  customerPhone: string;
  storeId: string;
  storeName: string;
  merchantUid: string;
  governorateId: string;
  recipientName: string;
  recipientAddress: string;
  recipientPhone: string;
  orderNotes: string;
  cardMessage: string;
  paymentMethod: GiftOrder['paymentMethod'];
  subtotalUSD: number;
  itemSummary: string;
  etaMinutes: string;
}): Promise<GiftOrder> {
  const orderId = sanitizeId(`SC-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`);
  const platformFeeUSD = Number((params.subtotalUSD * 0.1).toFixed(2));
  const merchantNetUSD = Number((params.subtotalUSD - platformFeeUSD).toFixed(2));

  const order: GiftOrder = {
    orderId,
    customerUid: params.customerUid,
    customerName: params.customerName.trim(),
    customerResidence: params.customerResidence.trim(),
    customerPhone: params.customerPhone.trim(),
    storeId: params.storeId,
    storeName: params.storeName.trim(),
    merchantUid: params.merchantUid,
    governorateId: params.governorateId,
    recipientName: params.recipientName.trim(),
    recipientAddress: params.recipientAddress.trim(),
    recipientPhone: params.recipientPhone.trim(),
    ...(params.orderNotes.trim() ? { orderNotes: params.orderNotes.trim() } : {}),
    ...(params.cardMessage.trim() ? { cardMessage: params.cardMessage.trim() } : {}),
    paymentMethod: params.paymentMethod,
    paymentStatus: 'paid_online',
    status: 'pending_merchant',
    subtotalUSD: Number(params.subtotalUSD.toFixed(2)),
    platformFeeUSD,
    merchantNetUSD,
    itemSummary: params.itemSummary.trim().slice(0, 380),
    etaMinutes: params.etaMinutes,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), order);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
  return order;
}

export function subscribeCustomerOrders(
  customerUid: string,
  onData: (orders: GiftOrder[]) => void
): () => void {
  const q = query(collection(db, 'orders'), where('customerUid', '==', customerUid), limit(80));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as GiftOrder))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
  );
}

export function subscribeMerchantOrders(
  merchantUid: string,
  onData: (orders: GiftOrder[]) => void
): () => void {
  const q = query(collection(db, 'orders'), where('merchantUid', '==', merchantUid), limit(80));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as GiftOrder))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
  );
}

export async function updateMerchantOrderStatus(params: {
  orderId: string;
  status: OrderStatus;
  rejectionReason?: string;
  courierName?: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', params.orderId), {
      status: params.status,
      ...(params.rejectionReason ? { rejectionReason: params.rejectionReason.trim() } : {}),
      ...(params.courierName ? { courierName: params.courierName.trim() } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${params.orderId}`);
  }
}

export async function staffUpdateDeliveryTracking(params: {
  orderId: string;
  status: OrderStatus;
  courierName: string;
  etaMinutes: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', params.orderId), {
      status: params.status,
      courierName: params.courierName.trim(),
      etaMinutes: params.etaMinutes.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${params.orderId}`);
  }
}

// --- Staff & Owner Governance ---
export function subscribeAllStores(onData: (stores: Store[]) => void): () => void {
  const q = query(collection(db, 'stores'), limit(100));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as Store))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'stores')
  );
}

export function subscribeAllOrders(onData: (orders: GiftOrder[]) => void): () => void {
  const q = query(collection(db, 'orders'), limit(100));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as GiftOrder))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
  );
}

export async function updateStoreGovernance(params: {
  storeId: string;
  status: Store['status'];
  canPublishProducts: boolean;
  expressVerified: boolean;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'stores', params.storeId), {
      status: params.status,
      canPublishProducts: params.canPublishProducts,
      expressVerified: params.expressVerified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${params.storeId}`);
  }
}

export async function removeStoreByStaffOrOwner(storeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'stores', storeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stores/${storeId}`);
  }
}

// --- Owner Staff Permissions & Direct Staff Provisioning ---
export async function fetchAllStaffPermissions(): Promise<StaffPermission[]> {
  try {
    const snap = await getDocs(query(collection(db, 'staffPermissions'), limit(100)));
    return snap.docs.map((d) => d.data() as StaffPermission);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'staffPermissions');
  }
}

export async function fetchAllUsersForOwner(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return sortByCreatedDesc(snap.docs.map((d) => d.data() as UserProfile));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function upsertStaffPermission(
  perm: Omit<StaffPermission, 'updatedAt' | 'assignedBy'>
): Promise<void> {
  const uid = sanitizeId(perm.uid);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'staffPermissions', uid), {
      ...perm,
      uid,
      assignedBy: auth.currentUser?.email || OWNER_DISPLAY_EMAIL,
      updatedAt: serverTimestamp(),
    });
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      const existingRole = (userSnap.data() as UserProfile).role;
      if (existingRole !== 'owner') {
        batch.update(doc(db, 'users', uid), {
          role: 'staff',
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffPermissions/${uid}`);
  }
}

export async function createStaffAccountByOwner(params: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  canAddStores: boolean;
  canRemoveStores: boolean;
  canApproveStores: boolean;
  canMonitorOrders: boolean;
  canResolveIssues: boolean;
  canTrackDeliveries: boolean;
}): Promise<StaffPermission> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = params.fullName.trim();
  const secondaryAuth = getSecondaryProvisionAuth();
  const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, params.password);
  const staffUid = cred.user.uid;
  try {
    await signOut(secondaryAuth);
  } catch {
    // Non-blocking secondary sign-out
  }

  const assignedBy = auth.currentUser?.email || OWNER_DISPLAY_EMAIL;
  const staffPermDoc: StaffPermission = {
    uid: staffUid,
    email: cleanEmail,
    fullName: cleanName,
    active: true,
    canAddStores: params.canAddStores,
    canRemoveStores: params.canRemoveStores,
    canApproveStores: params.canApproveStores,
    canMonitorOrders: params.canMonitorOrders,
    canResolveIssues: params.canResolveIssues,
    canTrackDeliveries: params.canTrackDeliveries,
    assignedBy,
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', staffUid), {
      uid: staffUid,
      role: 'staff',
      fullName: cleanName,
      email: cleanEmail,
      phone: params.phone?.trim() || '+963 900 000 000',
      residenceLocation: 'Syria Operations',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'staffPermissions', staffUid), staffPermDoc);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffPermissions/${staffUid}`);
  }
  return staffPermDoc;
}

export async function removeStaffPermission(uid: string): Promise<void> {
  const cleanUid = sanitizeId(uid);
  try {
    await deleteDoc(doc(db, 'staffPermissions', cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staffPermissions/${cleanUid}`);
  }
}

export function subscribeMerchantPayouts(
  merchantUid: string,
  onData: (payouts: PayoutTransfer[]) => void
): () => void {
  const q = query(collection(db, 'payouts'), where('merchantUid', '==', merchantUid), limit(80));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as PayoutTransfer))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'payouts')
  );
}

export function subscribeAllPayouts(onData: (payouts: PayoutTransfer[]) => void): () => void {
  const q = query(collection(db, 'payouts'), limit(100));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as PayoutTransfer))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'payouts')
  );
}

export async function executeOwnerPayoutTransfer(params: {
  store: Store;
  amountUSD: number;
  referenceNumber: string;
  notes: string;
}): Promise<PayoutTransfer> {
  const payoutId = sanitizeId(`PAY-${Date.now()}`);
  const payoutDoc: PayoutTransfer = {
    payoutId,
    storeId: params.store.storeId,
    storeName: params.store.storeName,
    merchantUid: params.store.ownerUid,
    amountUSD: Number(params.amountUSD),
    payoutMethod: params.store.payoutMethod,
    payoutAccount: params.store.payoutAccount,
    referenceNumber: params.referenceNumber.trim(),
    ...(params.notes.trim() ? { notes: params.notes.trim() } : {}),
    executedByEmail: auth.currentUser?.email || OWNER_DISPLAY_EMAIL,
    createdAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'payouts', payoutId), payoutDoc);
    batch.update(doc(db, 'stores', params.store.storeId), {
      totalPaidOutUSD: increment(Number(params.amountUSD)),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `payouts/${payoutId}`);
  }
  return payoutDoc;
}

// --- Support Issues ---
export async function reportOrderIssue(params: {
  order: GiftOrder;
  reportedByUid: string;
  reporterName: string;
  subject: string;
  details: string;
}): Promise<void> {
  const issueId = sanitizeId(`ISS-${Date.now()}`);
  const issue: SupportIssue = {
    issueId,
    orderId: params.order.orderId,
    storeId: params.order.storeId,
    governorateId: params.order.governorateId,
    reportedByUid: params.reportedByUid,
    reporterName: params.reporterName.trim(),
    subject: params.subject.trim(),
    details: params.details.trim(),
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'issues', issueId), issue);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `issues/${issueId}`);
  }
}

export function subscribeIssuesForStaffOrOwner(
  onData: (issues: SupportIssue[]) => void
): () => void {
  const q = query(collection(db, 'issues'), limit(100));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as SupportIssue))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'issues')
  );
}

export async function resolveIssueTicket(params: {
  issueId: string;
  status: SupportIssue['status'];
  resolutionNote: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'issues', params.issueId), {
      status: params.status,
      resolutionNote: params.resolutionNote.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `issues/${params.issueId}`);
  }
}

// --- Scale Telemetry Counts (for Owner Dashboard using getCountFromServer) ---
export async function fetchScaleCounts(): Promise<{
  totalUsers: number;
  totalStores: number;
  totalOrders: number;
}> {
  try {
    const [uSnap, sSnap, oSnap] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(collection(db, 'stores')),
      getCountFromServer(collection(db, 'orders')),
    ]);
    return {
      totalUsers: uSnap.data().count,
      totalStores: sSnap.data().count,
      totalOrders: oSnap.data().count,
    };
  } catch {
    return { totalUsers: 0, totalStores: 0, totalOrders: 0 };
  }
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/types.ts`

```typescript
export type Language = 'ar' | 'en';
export type Currency =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'QAR'
  | 'SAR'
  | 'AED'
  | 'KWD'
  | 'BHD'
  | 'OMR'
  | 'TRY'
  | 'SYP'
  | 'JOD'
  | 'EGP'
  | 'CAD'
  | 'AUD'
  | 'CHF';

export type UserRole = 'customer' | 'merchant' | 'staff' | 'owner';

export type StoreCategory =
  | 'fashion'
  | 'shoes'
  | 'accessories'
  | 'electronics'
  | 'restaurants'
  | 'supermarket'
  | 'home_appliances'
  | 'perfumes'
  | 'gifts_antiques';

export type GiftCategoryFilter = 'all' | StoreCategory;
export type AudienceType = 'men' | 'women' | 'kids' | 'unisex';
export type AudienceFilter = 'all' | 'men' | 'women' | 'kids';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface Governorate {
  id: string;
  name: LocalizedText;
  hubCity: LocalizedText;
  etaMinutes: string;
  region: 'central' | 'north' | 'coast' | 'east' | 'south';
  landmarkImage: string;
  cities: LocalizedText[];
  dispatchWindow: LocalizedText;
  courierCount: number;
}

export interface UserProfile {
  uid: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  residenceLocation: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffPermission {
  uid: string;
  email: string;
  fullName: string;
  active: boolean;
  canAddStores: boolean;
  canRemoveStores: boolean;
  canApproveStores: boolean;
  canMonitorOrders: boolean;
  canResolveIssues: boolean;
  canTrackDeliveries: boolean;
  assignedBy: string;
  updatedAt?: unknown;
}

export interface Store {
  storeId: string;
  ownerUid: string;
  storeName: string;
  ownerName: string;
  commercialRegistry?: string;
  nationalId?: string;
  email: string;
  phone: string;
  payoutMethod: 'iban' | 'sham_cash';
  payoutAccount: string;
  governorateId: string;
  city: string;
  category: StoreCategory;
  status: 'pending' | 'approved' | 'suspended';
  canPublishProducts: boolean;
  expressVerified: boolean;
  totalSalesUSD: number;
  totalPaidOutUSD: number;
  orderCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreProduct {
  productId: string;
  storeId: string;
  storeName: string;
  ownerUid: string;
  governorateId: string;
  city?: string;
  category: StoreCategory;
  audience?: AudienceType;
  subType?: string;
  sizes?: string[];
  titleAr: string;
  titleEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  priceUSD: number;
  imageUrl: string;
  active: boolean;
  isFlagshipSeed?: boolean;
  createdAt?: unknown;
}

export interface CartItem {
  cartItemId: string;
  product: StoreProduct;
  selectedSize?: string;
  quantity: number;
  cardMessage?: string;
}

export type OrderStatus =
  | 'pending_merchant'
  | 'accepted'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'rejected';

export interface GiftOrder {
  orderId: string;
  customerUid: string;
  customerName: string;
  customerResidence: string;
  customerPhone: string;
  storeId: string;
  storeName: string;
  merchantUid: string;
  governorateId: string;
  recipientName: string;
  recipientAddress: string;
  recipientPhone: string;
  orderNotes?: string;
  cardMessage?: string;
  paymentMethod:
    | 'credit_visa'
    | 'debit_visa'
    | 'credit_mastercard'
    | 'debit_mastercard'
    | 'apple_pay'
    | 'qpay'
    | 'visa_mastercard';
  paymentStatus: 'paid_online';
  status: OrderStatus;
  rejectionReason?: string;
  subtotalUSD: number;
  platformFeeUSD: number;
  merchantNetUSD: number;
  itemSummary: string;
  courierName?: string;
  etaMinutes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PayoutTransfer {
  payoutId: string;
  storeId: string;
  storeName: string;
  merchantUid: string;
  amountUSD: number;
  payoutMethod: 'iban' | 'sham_cash';
  payoutAccount: string;
  referenceNumber: string;
  notes?: string;
  executedByEmail: string;
  createdAt?: unknown;
}

export interface SupportIssue {
  issueId: string;
  orderId: string;
  storeId: string;
  governorateId: string;
  reportedByUid: string;
  reporterName: string;
  subject: string;
  details: string;
  status: 'open' | 'investigating' | 'resolved';
  resolutionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/src/utils/soundAlert.ts`

```typescript
let audioCtx: AudioContext | null = null;

export function playOrderAlertSound(): void {
  try {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const notes = [587.33, 783.99, 1046.5]; // D5 -> G5 -> C6 warm luxury chime

    notes.forEach((freq, idx) => {
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.45);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.48);
    });
  } catch {
    // Audio playback blocked prior to user interaction; visual banner still displays
  }
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "module": "ESNext",
    "types": ["vite/client"],
    "lib": [
      "ES2022",
      "DOM",
      "DOM.Iterable"
    ],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "moduleDetection": "force",
    "allowJs": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": [
        "./*"
      ]
    },
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "exclude": ["dist"]
}
```

---

## FILE: `SYRIANA-CADEAU-APP-main/vite.config.ts`

```typescript
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
```
