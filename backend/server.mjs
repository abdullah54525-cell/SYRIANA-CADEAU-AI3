import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createHash, randomUUID } from 'node:crypto';
import { createCloudinarySignature } from './cloudinary-signature.mjs';
import { canWritePlatformCatalog } from './catalog-write-policy.mjs';
import { resolveStoreImageFolder } from './cloudinary-upload-policy.mjs';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { calculateMerchantCommission, canPlaceOrderForRole, validateOrderInput } from './order-domain.mjs';
import { isValidOrderTransition } from './order-status-domain.mjs';
import { canonicalCity } from './cities.mjs';

const projectId = process.env.FIREBASE_PROJECT_ID || 'syriana-cadeau-ai3';
const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if (!getApps().length) {
  if (serviceAccountJson) {
    const serviceAccount = JSON.parse(serviceAccountJson);
    initializeApp({ credential: cert(serviceAccount), projectId });
  } else {
    initializeApp({ credential: applicationDefault(), projectId });
  }
}
const auth = getAuth();
const db = getFirestore();
const app = express();
// Render terminates TLS and forwards the original client address in X-Forwarded-For.
// Trust exactly the first proxy hop so express-rate-limit can identify clients safely.
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '512kb', strict: true }));

const allowedOrigins = new Set((process.env.ALLOWED_ORIGINS ||
  'https://syriana-cadeau-ai3.web.app,https://syriana-cadeau-ai3.firebaseapp.com,https://abdullah54525-cell.github.io')
  .split(',').map((value) => value.trim()).filter(Boolean));
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(origin && !allowedOrigins.has(origin) ? 403 : 204);
  if (origin && !allowedOrigins.has(origin)) return res.status(403).json({ error: 'ORIGIN_NOT_ALLOWED' });
  next();
});
app.use('/v1', rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));

async function requireFirebaseUser(req, res, next) {
  try {
    const header = req.get('authorization') || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ error: 'AUTHENTICATION_REQUIRED' });
    req.firebaseUser = await auth.verifyIdToken(match[1], true);
    if (req.firebaseUser.email_verified !== true) return res.status(403).json({ error: 'VERIFIED_EMAIL_REQUIRED' });
    return next();
  } catch {
    return res.status(401).json({ error: 'INVALID_OR_REVOKED_TOKEN' });
  }
}

app.get('/healthz', (_req, res) => res.json({ service: 'syriana-cadeau-order-api', status: 'ok' }));


app.put('/v1/platform/catalog', requireFirebaseUser, async (req, res) => {
  const user = req.firebaseUser;
  try {
    const staffSnap = String(user.email || '').trim().toLowerCase() === 'abdullah54525@gmail.com'
      ? null
      : await db.collection('staffPermissions').doc(user.uid).get();
    const staffPermissions = staffSnap?.exists ? staffSnap.data() : null;
    if (!canWritePlatformCatalog({
      email: user.email,
      emailVerified: user.email_verified,
      staffPermissions,
    })) {
      return res.status(403).json({ error: 'CATALOG_WRITE_FORBIDDEN' });
    }

    const config = req.body?.config;
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      return res.status(422).json({ error: 'INVALID_CATALOG_CONFIG' });
    }
    const serialized = JSON.stringify(config);
    if (Buffer.byteLength(serialized, 'utf8') > 450 * 1024) {
      return res.status(413).json({ error: 'CATALOG_CONFIG_TOO_LARGE' });
    }

    await db.collection('platformConfig').doc('catalog').set({
      ...config,
      updatedBy: String(user.email || '').trim().toLowerCase(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });

    const saved = await db.collection('platformConfig').doc('catalog').get();
    if (!saved.exists) throw new Error('CATALOG_SAVE_VERIFICATION_FAILED');
    return res.json({ saved: true, updatedBy: String(user.email || '').trim().toLowerCase() });
  } catch (error) {
    console.error('Platform catalog save failed:', error instanceof Error ? error.message : 'unknown');
    return res.status(500).json({ error: 'CATALOG_SAVE_FAILED' });
  }
});

app.post('/v1/media/signature', requireFirebaseUser, async (req, res) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(503).json({ error: 'IMAGE_STORAGE_NOT_CONFIGURED' });
  }

  const user = req.firebaseUser;
  const email = String(user.email || '').trim().toLowerCase();
  const isOwner = email === 'abdullah54525@gmail.com' && user.email_verified === true;
  const area = req.body?.area;
  const entityId = String(req.body?.entityId || 'shared').trim();
  const storeId = String(req.body?.storeId || entityId).trim();
  if (!['catalog', 'content', 'products', 'store'].includes(area) || !/^[A-Za-z0-9_-]{1,100}$/.test(entityId)) {
    return res.status(422).json({ error: 'INVALID_UPLOAD_TARGET' });
  }

  try {
    const staffSnap = isOwner ? null : await db.collection('staffPermissions').doc(user.uid).get();
    const staffCanManageCatalog = Boolean(staffSnap?.exists && staffSnap.data()?.active === true && staffSnap.data()?.canManageCatalog === true);
    let folder;
    if (area === 'products') {
      if (!/^[A-Za-z0-9_-]{1,150}$/.test(storeId)) return res.status(422).json({ error: 'INVALID_STORE_ID' });
      const storeSnap = await db.collection('stores').doc(storeId).get();
      if (!storeSnap.exists) return res.status(404).json({ error: 'STORE_NOT_FOUND' });
      const store = storeSnap.data();
      const isMerchantOwner = store.ownerUid === user.uid && store.status === 'approved' && store.canPublishProducts === true;
      if (!isOwner && !staffCanManageCatalog && !isMerchantOwner) return res.status(403).json({ error: 'IMAGE_UPLOAD_FORBIDDEN' });
      folder = `syriana-cadeau/stores/${storeId}/products`;
    } else if (area === 'store') {
      const profileSnap = isOwner || staffCanManageCatalog ? null : await db.collection('users').doc(user.uid).get();
      folder = resolveStoreImageFolder({
        isOwner,
        staffCanManageCatalog,
        userUid: user.uid,
        entityId,
        profileRole: profileSnap?.exists ? profileSnap.data()?.role : null,
      });
      if (!folder) return res.status(403).json({ error: 'IMAGE_UPLOAD_FORBIDDEN' });
    } else {
      if (!isOwner && !staffCanManageCatalog) return res.status(403).json({ error: 'IMAGE_UPLOAD_FORBIDDEN' });
      folder = `syriana-cadeau/platform/${user.uid}/${area}/${entityId}`;
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = `image-${randomUUID()}`;
    const paramsToSign = { folder, public_id: publicId, timestamp };
    const signature = createCloudinarySignature(paramsToSign, apiSecret);
    return res.json({ cloudName, apiKey, timestamp, folder, publicId, signature });
  } catch (error) {
    console.error('Cloudinary upload signature error:', error instanceof Error ? error.message : 'unknown');
    return res.status(500).json({ error: 'IMAGE_UPLOAD_AUTHORIZATION_FAILED' });
  }
});

app.post('/v1/orders', requireFirebaseUser, async (req, res) => {
  try {
    const input = validateOrderInput(req.body);
    const uid = req.firebaseUser.uid;
    const idempotencyHash = createHash('sha256').update(uid + ':' + input.idempotencyKey).digest('hex');
    const idempotencyRef = db.collection('orderIdempotency').doc(idempotencyHash);
    const customerRef = db.collection('users').doc(uid);
    const commissionRef = db.collection('platformSettings').doc('commission');
    const catalogRef = db.collection('platformConfig').doc('catalog');
    const productRefs = [...new Set(input.items.map((item) => item.productId))]
      .map((id) => db.collection('products').doc(id));

    const outcome = await db.runTransaction(async (tx) => {
      const idempotencySnap = await tx.get(idempotencyRef);
      if (idempotencySnap.exists) return { replay: true, response: idempotencySnap.data().response };

      const customerSnap = await tx.get(customerRef);
      if (!customerSnap.exists || !canPlaceOrderForRole(customerSnap.data().role)) {
        throw new Error('CUSTOMER_PROFILE_REQUIRED');
      }
      const productSnaps = await Promise.all(productRefs.map((ref) => tx.get(ref)));
      const productsById = new Map(productSnaps.filter((snap) => snap.exists).map((snap) => [snap.id, snap.data()]));
      if (productsById.size !== productRefs.length) throw new Error('PRODUCT_NOT_FOUND');

      const storeIds = [...new Set([...productsById.values()].map((p) => String(p.storeId || '')))];
      if (storeIds.some((id) => !id)) throw new Error('INVALID_PRODUCT_STORE');
      const storeRefs = storeIds.map((id) => db.collection('stores').doc(id));
      const storeSnaps = await Promise.all(storeRefs.map((ref) => tx.get(ref)));
      const storesById = new Map(storeSnaps.filter((snap) => snap.exists).map((snap) => [snap.id, snap.data()]));
      if (storesById.size !== storeRefs.length) throw new Error('STORE_NOT_FOUND');
      const commissionSnap = await tx.get(commissionRef);
      const catalogSnap = await tx.get(catalogRef);
      const commissionConfig = commissionSnap.exists ? commissionSnap.data() : {};
      const configuredCities = catalogSnap.exists ? (catalogSnap.data().governorateCities || {}) : {};
      const requestedCityKey = canonicalCity(input.governorateId, input.deliveryCity, configuredCities);
      if (!requestedCityKey) throw new Error('INVALID_DELIVERY_CITY');

      const grouped = new Map();
      for (const line of input.items) {
        const product = productsById.get(line.productId);
        const storeId = String(product.storeId || '');
        const store = storesById.get(storeId);
        if (!store || store.status !== 'approved' || store.canPublishProducts !== true || typeof store.ownerUid !== 'string' || !store.ownerUid) throw new Error('STORE_NOT_AVAILABLE');
        if (product.active !== true || product.ownerUid !== store.ownerUid) throw new Error('PRODUCT_NOT_AVAILABLE');
        if (Number(product.priceUSD) <= 0 || !Number.isFinite(Number(product.priceUSD))) throw new Error('INVALID_PRODUCT_PRICE');
        if (product.governorateId !== input.governorateId || store.governorateId !== input.governorateId) throw new Error('DELIVERY_GOVERNORATE_MISMATCH');
        const productCityKey = canonicalCity(input.governorateId, product.city || store.city, configuredCities);
        const storeCityKey = canonicalCity(input.governorateId, store.city, configuredCities);
        if (!productCityKey || !storeCityKey || productCityKey !== requestedCityKey || storeCityKey !== requestedCityKey) throw new Error('DELIVERY_CITY_MISMATCH');
        if (line.selectedSize && (!Array.isArray(product.sizes) || !product.sizes.includes(line.selectedSize))) throw new Error('INVALID_PRODUCT_VARIANT');
        const current = grouped.get(storeId) || { store, items: [], subtotalUSD: 0 };
        const unitPrice = Math.round(Number(product.priceUSD) * 100) / 100;
        current.items.push({
          productId: line.productId,
          titleAr: String(product.titleAr || '').slice(0, 160),
          titleEn: String(product.titleEn || '').slice(0, 160),
          imageUrl: String(product.imageUrl || '').slice(0, 1000),
          quantity: line.quantity,
          unitPriceUSD: unitPrice,
          lineTotalUSD: Math.round(unitPrice * line.quantity * 100) / 100,
          selectedSize: line.selectedSize || null,
          cardMessage: line.cardMessage || null
        });
        current.subtotalUSD = Math.round((current.subtotalUSD + unitPrice * line.quantity) * 100) / 100;
        grouped.set(storeId, current);
      }

      const customer = customerSnap.data();
      const masterRef = db.collection('masterOrders').doc();
      const createdAt = FieldValue.serverTimestamp();
      const subOrders = [];
      for (const [storeId, group] of grouped) {
        const commission = calculateMerchantCommission(group.subtotalUSD, Number(commissionConfig.above1000Rate));
        const orderRef = db.collection('orders').doc();
        subOrders.push({
          ref: orderRef,
          data: {
            orderId: orderRef.id,
            masterOrderId: masterRef.id,
            customerUid: uid,
            customerName: String(customer.fullName || req.firebaseUser.name || '').slice(0, 120),
            customerResidence: String(customer.residenceLocation || '').slice(0, 160),
            customerPhone: String(customer.phone || '').slice(0, 40),
            storeId,
            storeName: String(group.store.storeName || '').slice(0, 160),
            merchantUid: String(group.store.ownerUid),
            governorateId: input.governorateId,
            city: requestedCityKey,
            recipientName: input.recipientName,
            recipientAddress: input.recipientAddress,
            recipientPhone: input.recipientPhone,
            orderNotes: input.orderNotes,
            cardMessage: input.cardMessage,
            paymentMethod: 'not_configured',
            paymentStatus: 'pending_payment_setup',
            status: 'pending_merchant',
            subtotalUSD: group.subtotalUSD,
            platformFeeUSD: commission.feeUSD,
            merchantNetUSD: commission.merchantNetUSD,
            commissionRate: commission.rate,
            commissionConfigVersion: String(commissionConfig.version || 'default-tier-v1'),
            items: group.items,
            itemSummary: group.items.map((item) => item.titleAr || item.titleEn).join('، ').slice(0, 500),
            etaMinutes: 'يحددها المتجر',
            createdAt,
            updatedAt: createdAt
          }
        });
      }
      const totalUSD = Math.round(subOrders.reduce((sum, order) => sum + order.data.subtotalUSD, 0) * 100) / 100;
      const response = {
        masterOrderId: masterRef.id,
        totalUSD,
        paymentStatus: 'pending_payment_setup',
        subOrders: subOrders.map((order) => ({ orderId: order.ref.id, storeId: order.data.storeId, status: order.data.status, subtotalUSD: order.data.subtotalUSD }))
      };

      tx.create(masterRef, {
        masterOrderId: masterRef.id,
        customerUid: uid,
        subOrderIds: response.subOrders.map((order) => order.orderId),
        storeIds,
        governorateId: input.governorateId,
        deliveryCity: input.deliveryCity,
        recipientName: input.recipientName,
        totalUSD,
        paymentMethod: 'not_configured',
        paymentStatus: 'pending_payment_setup',
        status: 'pending_merchant',
        createdAt,
        updatedAt: createdAt
      });
      for (const order of subOrders) tx.create(order.ref, order.data);
      tx.create(idempotencyRef, { customerUid: uid, response, createdAt });
      const auditRef = db.collection('orderAuditEvents').doc();
      tx.create(auditRef, {
        eventType: 'master_order_created',
        masterOrderId: masterRef.id,
        customerUid: uid,
        subOrderIds: response.subOrders.map((order) => order.orderId),
        createdAt
      });
      return { replay: false, response };
    });

    return res.status(outcome.replay ? 200 : 201).json(outcome.response);
  } catch (error) {
    const code = error instanceof Error ? error.message : 'ORDER_CREATION_FAILED';
    const clientErrors = new Set([
      'INVALID_BODY', 'INVALID_ITEMS', 'INVALID_IDEMPOTENCY_KEY', 'MISSING_DELIVERY_DETAILS',
      'INVALID_LINE', 'CUSTOMER_PROFILE_REQUIRED', 'PRODUCT_NOT_FOUND', 'INVALID_PRODUCT_STORE',
      'STORE_NOT_FOUND', 'STORE_NOT_AVAILABLE', 'PRODUCT_NOT_AVAILABLE', 'INVALID_PRODUCT_PRICE',
      'DELIVERY_GOVERNORATE_MISMATCH', 'DELIVERY_CITY_MISMATCH', 'INVALID_DELIVERY_CITY', 'INVALID_PRODUCT_VARIANT',
      'INVALID_SUBTOTAL', 'OWNER_COMMISSION_RATE_NOT_CONFIGURED'
    ]);
    const status = clientErrors.has(code) ? 422 : 500;
    if (status === 500) console.error('Order API error:', code);
    return res.status(status).json({ error: status === 422 ? code : 'ORDER_SERVICE_UNAVAILABLE' });
  }
});


app.patch('/v1/orders/:orderId/status', requireFirebaseUser, async (req, res) => {
  const orderId = String(req.params.orderId || '').trim();
  const nextStatus = String(req.body?.status || '');
  const rejectionReason = typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason.trim().slice(0, 300) : '';
  const courierName = typeof req.body?.courierName === 'string' ? req.body.courierName.trim().slice(0, 120) : '';
  const etaMinutes = typeof req.body?.etaMinutes === 'string' ? req.body.etaMinutes.trim().slice(0, 80) : '';
  if (!/^[A-Za-z0-9_-]{1,150}$/.test(orderId) || !['accepted', 'preparing', 'out_for_delivery', 'delivered', 'rejected'].includes(nextStatus)) {
    return res.status(422).json({ error: 'INVALID_ORDER_STATUS_REQUEST' });
  }
  if (nextStatus === 'rejected' && !rejectionReason) return res.status(422).json({ error: 'REJECTION_REASON_REQUIRED' });

  const user = req.firebaseUser;
  const email = String(user.email || '').trim().toLowerCase();
  const isOwner = email === 'abdullah54525@gmail.com' && user.email_verified === true;
  const orderRef = db.collection('orders').doc(orderId);
  const staffRef = db.collection('staffPermissions').doc(user.uid);
  const auditRef = db.collection('orderAuditEvents').doc();
  try {
    await db.runTransaction(async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) throw new Error('ORDER_NOT_FOUND');
      const order = orderSnap.data();
      const isMerchant = order.merchantUid === user.uid;
      let canMonitorOrders = false;
      let canTrackDeliveries = false;
      if (!isOwner && !isMerchant) {
        const staffSnap = await tx.get(staffRef);
        const permission = staffSnap.exists ? staffSnap.data() : {};
        canMonitorOrders = permission.active === true && permission.canMonitorOrders === true;
        canTrackDeliveries = permission.active === true && permission.canTrackDeliveries === true;
      }
      if (!isOwner && !isMerchant && !canMonitorOrders && !canTrackDeliveries) throw new Error('ORDER_UPDATE_FORBIDDEN');
      if (canTrackDeliveries && !canMonitorOrders && !['preparing', 'out_for_delivery', 'delivered'].includes(nextStatus)) {
        throw new Error('DELIVERY_TRACKING_STATUS_FORBIDDEN');
      }
      if (!isValidOrderTransition(order.status, nextStatus)) throw new Error('INVALID_ORDER_TRANSITION');

      const changes = { status: nextStatus, updatedAt: FieldValue.serverTimestamp() };
      if (rejectionReason) changes.rejectionReason = rejectionReason;
      if (courierName) changes.courierName = courierName;
      if (etaMinutes) changes.etaMinutes = etaMinutes;
      tx.update(orderRef, changes);
      tx.create(auditRef, {
        eventType: 'sub_order_status_changed',
        orderId,
        masterOrderId: String(order.masterOrderId || ''),
        storeId: String(order.storeId || ''),
        previousStatus: String(order.status || ''),
        nextStatus,
        actorUid: user.uid,
        actorEmail: email,
        actorRole: isOwner ? 'owner' : isMerchant ? 'merchant' : 'operations',
        ...(rejectionReason ? { rejectionReason } : {}),
        createdAt: FieldValue.serverTimestamp()
      });
    });
    return res.json({ updated: true, orderId, status: nextStatus });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'ORDER_STATUS_UPDATE_FAILED';
    const status = code === 'ORDER_NOT_FOUND' ? 404 : code === 'ORDER_UPDATE_FORBIDDEN' ? 403 : code === 'INVALID_ORDER_TRANSITION' ? 409 : 500;
    if (status === 500) console.error('Order status update error:', code);
    return res.status(status).json({ error: status === 500 ? 'ORDER_STATUS_UPDATE_FAILED' : code });
  }
});

app.post('/v1/admin/commission', requireFirebaseUser, async (req, res) => {
  const email = String(req.firebaseUser.email || '').trim().toLowerCase();
  if (email !== 'abdullah54525@gmail.com' || req.firebaseUser.email_verified !== true) return res.status(403).json({ error: 'OWNER_ONLY' });
  const rate = Number(req.body?.above1000Rate);
  if (!Number.isFinite(rate) || rate < 0 || rate > 0.2) return res.status(422).json({ error: 'INVALID_COMMISSION_RATE' });
  try {
    const configRef = db.collection('platformSettings').doc('commission');
    const auditRef = db.collection('orderAuditEvents').doc();
    const version = String(req.body?.version || 'owner-configured-v1').slice(0, 80);
    await db.runTransaction(async (tx) => {
      tx.set(configRef, { above1000Rate: rate, version, updatedByUid: req.firebaseUser.uid, updatedByEmail: email, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      tx.create(auditRef, { eventType: 'commission_rate_updated', above1000Rate: rate, version, updatedByUid: req.firebaseUser.uid, updatedByEmail: email, createdAt: FieldValue.serverTimestamp() });
    });
    return res.json({ saved: true, above1000Rate: rate, version });
  } catch (error) {
    console.error('Commission configuration error:', error instanceof Error ? error.message : 'unknown');
    return res.status(500).json({ error: 'COMMISSION_CONFIGURATION_FAILED' });
  }
});

app.use((error, _req, res, _next) => {
  console.error('Order API request error:', error instanceof Error ? error.message : 'unknown');
  if (!res.headersSent) return res.status(400).json({ error: 'INVALID_REQUEST' });
});

const port = Number(process.env.PORT || 8080);
app.listen(port, '0.0.0.0', () => console.log(`SYRIANA CADEAU order API listening on ${port}`));
