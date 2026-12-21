import { getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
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
  AppUser,
  AudienceType,
  GiftOrder,
  OrderStatus,
  PayoutTransfer,
  StorePrivateFinance,
  StaffPermission,
  TeamMemberRole,
  Store,
  StoreProduct,
  SupportIssue,
  PlatformCatalogConfig,
  PublicStoreDirectoryEntry,
  PlatformContentConfig,
  StaffActivationRequest,
  UserProfile,
  UserRole,
} from '../types';
import { getFlagshipProductsForGovernorate, SYRIAN_GOVERNORATES } from '../data/catalog';
import { updateTrustedOrderStatus } from './orderApi';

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
  // Normalize before creating the Auth identity so the Firebase token email and
  // the Firestore profile email use the same canonical value in security rules.
  const cleanEmail = params.email.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Verification delivery is non-blocking; the profile write remains mandatory.
  }
  const actualRole: UserRole = isOwnerEmail(cleanEmail) ? 'owner' : params.role;
  const profile: UserProfile = {
    uid: cred.user.uid,
    role: actualRole,
    fullName: params.fullName.trim(),
    email: (cred.user.email || cleanEmail).toLowerCase(),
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
    // Do not strand a newly-created Auth account with no Firestore profile:
    // remove this just-created identity so the user can retry registration.
    try {
      await deleteUser(cred.user);
    } catch (cleanupError) {
      console.error('Could not roll back the new Auth identity after profile creation failed.', cleanupError);
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${cred.user.uid}`);
  }
  return profile;
}

export function getLocalFallbackStores(): Store[] {
  return [];
}

export function saveLocalFallbackStore(_store: Store): void {
  // Firestore is the only source of truth for stores.
}

export function getLocalFallbackStaff(): StaffPermission[] {
  return [];
}

export function saveLocalFallbackStaff(_staff: StaffPermission): void {
  // Firestore is the only source of truth for staff permissions.
}

export function getLocalFallbackSession(): null {
  try { localStorage.removeItem('sc_auth_session'); } catch { /* optional storage */ }
  return null;
}

export function setLocalFallbackSession(_session: null): void {
  try { localStorage.removeItem('sc_auth_session'); } catch { /* optional storage */ }
}

export function quickLoginFallback(
  _role: 'owner' | 'staff' | 'merchant' | 'customer',
  _customEmail?: string
): never {
  throw new Error('Demo sign-in is disabled. Use a real authenticated account.');
}

export async function loginUserWithEmail(email: string, password: string): Promise<void> {
  try {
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
          phone: cred.user.phoneNumber || '',
          residenceLocation: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (existing.role !== 'owner') {
        // Repair an older owner profile that was incorrectly created as a customer.
        await setDoc(
          doc(db, 'users', cred.user.uid),
          {
            role: 'owner',
            email: (cred.user.email || OWNER_DISPLAY_EMAIL).toLowerCase(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    }
  } catch (error) {
    console.warn('Firebase email login failed; no local/demo account was created.', error);
    throw error;
  }
}

export async function activateMerchantRoleForCurrentUser(): Promise<UserProfile> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Sign in before registering a merchant store.');

  const profile = await fetchUserProfile(currentUser.uid);
  if (!profile) throw new Error('Your account profile is missing. Sign out and sign in again.');

  if (profile.role === 'customer') {
    await updateDoc(doc(db, 'users', currentUser.uid), {
      role: 'merchant',
      updatedAt: serverTimestamp(),
    });
    const upgraded = await fetchUserProfile(currentUser.uid);
    if (!upgraded) throw new Error('Merchant profile could not be refreshed after role activation.');
    return upgraded;
  }

  if (profile.role !== 'merchant' && profile.role !== 'owner') {
    throw new Error('This account role cannot register a merchant store. Use the staff or owner console.');
  }
  return profile;
}

export async function loginWithGoogle(defaultRole: 'customer' | 'merchant' = 'customer'): Promise<UserProfile> {
  try {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    const existing = await fetchUserProfile(cred.user.uid);
    if (existing) {
      if (isOwnerEmail(cred.user.email)) {
        await ensureOwnerAdminDoc(cred.user.uid, cred.user.email);
        if (existing.role !== 'owner') {
          await setDoc(doc(db, 'users', cred.user.uid), {
            role: 'owner',
            email: (cred.user.email || OWNER_DISPLAY_EMAIL).toLowerCase(),
            updatedAt: serverTimestamp(),
          }, { merge: true });
          const ownerProfile = await fetchUserProfile(cred.user.uid);
          if (!ownerProfile) throw new Error('Owner profile could not be refreshed after role repair.');
          return ownerProfile;
        }
      }
      if (defaultRole === 'merchant' && existing.role === 'customer') {
        await updateDoc(doc(db, 'users', cred.user.uid), {
          role: 'merchant',
          updatedAt: serverTimestamp(),
        });
        const upgraded = await fetchUserProfile(cred.user.uid);
        if (!upgraded) throw new Error('Merchant profile could not be refreshed after role activation.');
        return upgraded;
      }
      if (defaultRole === 'merchant' && existing.role !== 'merchant' && existing.role !== 'owner') {
        throw new Error('This account role cannot register a merchant store. Use the staff or owner console.');
      }
      return existing;
    }

    const role: UserRole = isOwnerEmail(cred.user.email) ? 'owner' : defaultRole;
    const profile: UserProfile = {
      uid: cred.user.uid,
      role,
      fullName: cred.user.displayName || cred.user.email?.split('@')[0] || '',
      email: (cred.user.email || '').toLowerCase(),
      phone: cred.user.phoneNumber || '',
      residenceLocation: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', cred.user.uid), profile);
      if (role === 'owner') {
        await ensureOwnerAdminDoc(cred.user.uid, profile.email);
      }
    } catch (error) {
      // Never report a successful Google sign-in profile when Firestore rejected it.
      handleFirestoreError(error, OperationType.WRITE, `users/${cred.user.uid}`);
    }
    return profile;
  } catch (error) {
    console.warn('Firebase Google sign in failed; no local/demo account was created.', error);
    throw error;
  }
}

/** Same-origin Google sign-in used by the owner console. */
export async function loginOwnerWithGoogleRedirect(): Promise<void> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithRedirect(auth, provider);
}

export async function logoutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
  setLocalFallbackSession(null);
  window.dispatchEvent(new Event('sc_auth_change'));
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
  const fallbackProducts: StoreProduct[] = [];
  onData([]);

  try {
    const q = query(collection(db, 'products'), where('active', '==', true), limit(250));
    return onSnapshot(
      q,
      (snap) => {
        // A product may remain active in its own record while its store is suspended.
        // Hide it from public listings without changing the merchant's active/inactive choice.
        onData(sortByCreatedDesc(
          snap.docs
            .map((d) => d.data() as StoreProduct)
            .filter((product) => product.storeSuspended !== true)
        ));
      },
      () => {
        onData([]);
      }
    );
  } catch {
    onData([]);
    return () => {};
  }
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
  payoutMethod?: 'iban' | 'sham_cash';
  payoutAccount?: string;
  governorateId: string;
  city: string;
  category: Store['category'];
  categorySectionId?: string;
  storeImageUrl?: string;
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
    governorateId: params.governorateId,
    city: params.city.trim(),
    category: params.category,
    ...(params.categorySectionId ? { categorySectionId: params.categorySectionId } : {}),
    ...(params.storeImageUrl ? { storeImageUrl: params.storeImageUrl.trim() } : {}),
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
    const batch = writeBatch(db);
    // Bank details are intentionally not collected or stored until a verified payout-account workflow exists.
    batch.set(doc(db, 'stores', storeId), storeDoc);
    // Public directory profile contains no phone, email, national ID, or payout data.
    batch.set(doc(db, 'storePublicProfiles', storeId), {
      storeId,
      ownerUid: params.ownerUid,
      storeName: storeDoc.storeName,
      governorateId: storeDoc.governorateId,
      city: storeDoc.city,
      category: storeDoc.category,
      ...(storeDoc.categorySectionId ? { categorySectionId: storeDoc.categorySectionId } : {}),
      ...(storeDoc.storeImageUrl ? { storeImageUrl: storeDoc.storeImageUrl } : {}),
      isVisible: Boolean(params.autoApprove),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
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
    payoutMethod?: 'iban' | 'sham_cash';
    payoutAccount?: string;
  }
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'stores', storeId), {
      storeName: updates.storeName.trim(),
      ownerName: updates.ownerName.trim(),
      phone: updates.phone.trim(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'storePublicProfiles', storeId), {
      storeName: updates.storeName.trim(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
    await batch.commit();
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
    category: params.store.categorySectionId || params.store.category,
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
/**
 * Fail-closed legacy placeholder. Orders must only be created by a trusted
 * server endpoint after it re-reads products, stores, and owner commission
 * settings. Client-provided totals and the former hard-coded 10% fee are
 * never authoritative. The current Spark deployment has no order backend.
 */
export async function createGiftOrder(_params: {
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
  subtotalUSD: number;
  itemSummary: string;
  etaMinutes: string;
}): Promise<GiftOrder> {
  throw new Error('Order creation is unavailable until the secure server-side order service is deployed.');
}

export function subscribeCustomerOrders(
  customerUid: string,
  onData: (orders: GiftOrder[]) => void
): () => void {
  const q = query(collection(db, 'orders'), where('customerUid', '==', customerUid), limit(80));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as GiftOrder))),
    () => onData([])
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
    () => onData([])
  );
}

export async function updateMerchantOrderStatus(params: {
  orderId: string;
  status: OrderStatus;
  rejectionReason?: string;
  courierName?: string;
}): Promise<void> {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('AUTHENTICATION_REQUIRED');
    const idToken = await currentUser.getIdToken();
    await updateTrustedOrderStatus(idToken, params);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'orders/' + params.orderId);
  }
}

export async function staffUpdateDeliveryTracking(params: {
  orderId: string;
  status: OrderStatus;
  courierName: string;
  etaMinutes: string;
}): Promise<void> {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('AUTHENTICATION_REQUIRED');
    const idToken = await currentUser.getIdToken();
    await updateTrustedOrderStatus(idToken, {
      orderId: params.orderId,
      status: params.status,
      courierName: params.courierName,
      etaMinutes: params.etaMinutes,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'orders/' + params.orderId);
  }
}


export function subscribeStorePrivateFinance(
  storeId: string,
  onData: (finance: StorePrivateFinance | null) => void
): () => void {
  return onSnapshot(
    doc(db, 'storePrivateFinance', storeId),
    (snap) => onData(snap.exists() ? (snap.data() as StorePrivateFinance) : null),
    () => onData(null)
  );
}

export function subscribeAllStorePrivateFinance(
  onData: (finance: StorePrivateFinance[]) => void
): () => void {
  const q = query(collection(db, 'storePrivateFinance'), limit(1000));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => d.data() as StorePrivateFinance)), () => onData([]));
}

/** Owner-only cleanup: permanently remove all unverified legacy bank-account details.
 * Keeps merchant balances and payout history; removes only account identifiers/methods.
 */
export async function purgeLegacyBankAccountData(): Promise<{ privateAccounts: number; stores: number; payouts: number }> {
  if (!auth.currentUser || !isOwnerEmail(auth.currentUser.email)) {
    throw new Error('Only the owner can remove legacy bank-account data.');
  }
  const [storeSnap, payoutSnap, privateFinanceSnap] = await Promise.all([
    getDocs(collection(db, 'stores')),
    getDocs(collection(db, 'payouts')),
    getDocs(collection(db, 'storePrivateFinance')),
  ]);
  const storeDocs = storeSnap.docs.filter((d) => 'payoutAccount' in d.data() || 'payoutMethod' in d.data());
  const payoutDocs = payoutSnap.docs.filter((d) => 'payoutAccount' in d.data());
  const privateDocs = privateFinanceSnap.docs;
  const operations: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  for (const item of storeDocs) {
    operations.push((batch) => batch.update(doc(db, 'stores', item.id), {
      payoutAccount: deleteField(),
      payoutMethod: deleteField(),
      updatedAt: serverTimestamp(),
    }));
  }
  for (const item of payoutDocs) {
    operations.push((batch) => batch.update(doc(db, 'payouts', item.id), { payoutAccount: deleteField() }));
  }
  for (const item of privateDocs) {
    operations.push((batch) => batch.delete(doc(db, 'storePrivateFinance', item.id)));
  }
  for (let i = 0; i < operations.length; i += 400) {
    const batch = writeBatch(db);
    operations.slice(i, i + 400).forEach((operation) => operation(batch));
    await batch.commit();
  }
  return { privateAccounts: privateDocs.length, stores: storeDocs.length, payouts: payoutDocs.length };
}

// --- Staff & Owner Governance ---
export async function syncPublicStoreDirectory(stores: Store[]): Promise<void> {
  if (!isOwnerEmail(auth.currentUser?.email) || stores.length === 0) return;
  for (let offset = 0; offset < stores.length; offset += 400) {
    const batch = writeBatch(db);
    stores.slice(offset, offset + 400).forEach((store) => {
      batch.set(doc(db, 'storePublicProfiles', store.storeId), {
        storeId: store.storeId,
        ownerUid: store.ownerUid,
        storeName: store.storeName,
        governorateId: store.governorateId,
        city: store.city,
        category: store.category,
        ...(store.categorySectionId ? { categorySectionId: store.categorySectionId } : {}),
        ...(store.storeImageUrl ? { storeImageUrl: store.storeImageUrl } : {}),
        isVisible: store.status === 'approved' && store.canPublishProducts === true,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    });
    await batch.commit();
  }
}

export function subscribePublicStores(onData: (stores: PublicStoreDirectoryEntry[]) => void): () => void {
  const q = query(collection(db, 'storePublicProfiles'), limit(500));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((item) => item.data() as PublicStoreDirectoryEntry).filter((store) => store.isVisible === true));
  }, () => onData([]));
}

export function subscribeAllStores(onData: (stores: Store[]) => void): () => void {
  onData([]);
  try {
    const q = query(collection(db, 'stores'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as Store)));
      },
      () => {
        onData([]);
      }
    );
  } catch {
    onData([]);
    return () => {};
  }
}

const EMPTY_PLATFORM_CATALOG: PlatformCatalogConfig = {
  governorateImages: {},
  governorateCities: {},
  categoryImages: {},
  categoryLabels: {},
  hiddenCategoryIds: [],
  customCategories: [],
};

export function subscribePlatformCatalog(onData: (config: PlatformCatalogConfig) => void): () => void {
  const ref = doc(db, 'platformConfig', 'catalog');
  return onSnapshot(
    ref,
    (snap) => onData(snap.exists() ? ({ ...EMPTY_PLATFORM_CATALOG, ...snap.data() } as PlatformCatalogConfig) : EMPTY_PLATFORM_CATALOG),
    (error) => {
      // Keep the last known catalog in the UI; replacing it with an empty object
      // would make saved cities, category names and images appear to disappear.
      console.error('Platform catalog subscription failed:', error);
    }
  );
}

export async function savePlatformCatalog(config: PlatformCatalogConfig): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('يجب تسجيل الدخول بحساب المالك أو موظف لديه صلاحية إدارة الكتالوج.');
  }

  const apiUrl = (import.meta.env.VITE_ORDER_API_URL || 'https://syriana-cadeau-order-api-mhwe.onrender.com')
    .trim()
    .replace(/\/$/, '');
  const token = await user.getIdToken();
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/v1/platform/catalog`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ config }),
    });
  } catch {
    throw new Error('تعذر الاتصال بخدمة حفظ إعدادات المنصة. تحقق من اتصال الإنترنت ثم أعد المحاولة.');
  }
  const result = await response.json().catch(() => ({})) as { error?: string; saved?: boolean };
  if (!response.ok || result.saved !== true) {
    const code = typeof result.error === 'string' ? result.error : 'CATALOG_SAVE_FAILED';
    if (code === 'CATALOG_WRITE_FORBIDDEN') {
      throw new Error('رفض الخادم حفظ الكتالوج: تحقق من بريد المالك الموثق أو صلاحية إدارة الكتالوج للموظف.');
    }
    if (code === 'CATALOG_CONFIG_TOO_LARGE') {
      throw new Error('حجم إعدادات الكتالوج كبير جداً. قلّل عدد الصور أو البنرات ثم أعد المحاولة.');
    }
    throw new Error(code);
  }
}

export function subscribeAllOrders(onData: (orders: GiftOrder[]) => void): () => void {
  onData([]);
  try {
    const q = query(collection(db, 'orders'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as GiftOrder)));
        }
      },
      (_error) => {
        onData([]);
      }
    );
  } catch {
    onData([]);
    return () => {};
  }
}

export async function updateStoreGovernance(params: {
  storeId: string;
  status: Store['status'];
  canPublishProducts: boolean;
  expressVerified: boolean;
}): Promise<void> {
  try {
    const hideProducts = params.status !== 'approved' || !params.canPublishProducts;
    // Change only the visibility flag, preserving each merchant's active/inactive choice.
    // Process in safe Firestore batch sizes before changing the store's approval state.
    const productSnapshot = await getDocs(
      query(collection(db, 'products'), where('storeId', '==', params.storeId))
    );
    for (let offset = 0; offset < productSnapshot.docs.length; offset += 450) {
      const batch = writeBatch(db);
      productSnapshot.docs.slice(offset, offset + 450).forEach((product) => {
        batch.update(product.ref, { storeSuspended: hideProducts });
      });
      await batch.commit();
    }

    const isVisible = params.status === 'approved' && params.canPublishProducts;
    const batch = writeBatch(db);
    batch.update(doc(db, 'stores', params.storeId), {
      status: params.status,
      canPublishProducts: params.canPublishProducts,
      expressVerified: params.expressVerified,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'storePublicProfiles', params.storeId), {
      isVisible,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${params.storeId} governance/products`);
  }
}

export async function updateStoreImage(storeId: string, imageUrl: string): Promise<void> {
  if (!storeId || !imageUrl.startsWith('https://')) throw new Error('رابط صورة المتجر غير صالح.');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'stores', storeId), { storeImageUrl: imageUrl, updatedAt: serverTimestamp() });
    batch.set(doc(db, 'storePublicProfiles', storeId), { storeImageUrl: imageUrl, updatedAt: serverTimestamp() }, { merge: true });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}/storeImageUrl`);
  }
}

export async function renameGovernorateCity(governorateId: string, oldCityNames: string[], newCityName: string): Promise<void> {
  const oldNames = new Set(oldCityNames.map((name) => name.trim().toLocaleLowerCase()).filter(Boolean));
  const nextCity = newCityName.trim();
  if (!governorateId || oldNames.size === 0 || !nextCity) throw new Error('بيانات تغيير اسم المدينة غير مكتملة.');
  try {
    const [storesSnap, productsSnap, publicSnap] = await Promise.all([
      getDocs(query(collection(db, 'stores'), where('governorateId', '==', governorateId))),
      getDocs(query(collection(db, 'products'), where('governorateId', '==', governorateId))),
      getDocs(query(collection(db, 'storePublicProfiles'), where('governorateId', '==', governorateId))),
    ]);
    const writes = [
      ...storesSnap.docs.filter((item) => oldNames.has(String(item.data().city || '').trim().toLocaleLowerCase())).map((item) => ({ ref: item.ref, data: { city: nextCity, updatedAt: serverTimestamp() } })),
      ...productsSnap.docs.filter((item) => oldNames.has(String(item.data().city || '').trim().toLocaleLowerCase())).map((item) => ({ ref: item.ref, data: { city: nextCity } })),
      ...publicSnap.docs.filter((item) => oldNames.has(String(item.data().city || '').trim().toLocaleLowerCase())).map((item) => ({ ref: item.ref, data: { city: nextCity, updatedAt: serverTimestamp() } })),
    ];
    for (let offset = 0; offset < writes.length; offset += 450) {
      const batch = writeBatch(db);
      writes.slice(offset, offset + 450).forEach((write) => batch.update(write.ref, write.data));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `governorates/${governorateId}/cities`);
  }
}

export async function reassignStoresToCategory(storeIds: string[], categoryId: string): Promise<void> {
  if (!storeIds.length || !categoryId.trim()) return;
  try {
    // Firestore batches are limited to 500 writes; keep a safety margin.
    for (let offset = 0; offset < storeIds.length; offset += 450) {
      const batch = writeBatch(db);
      storeIds.slice(offset, offset + 450).forEach((storeId) => {
        batch.update(doc(db, 'stores', storeId), {
          category: categoryId,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'stores/*/category');
  }
}

export async function removeStoreByStaffOrOwner(storeId: string): Promise<void> {
  while (true) {
    const products = await getDocs(query(collection(db, 'products'), where('storeId', '==', storeId), limit(400)));
    if (products.empty) break;
    const batch = writeBatch(db);
    products.docs.forEach((product) => batch.delete(product.ref));
    await batch.commit();
  }
  try {
    // Remove the private store record and its public directory profile atomically.
    // Staff deletion is permitted only when the matching store is removed in the same batch.
    const batch = writeBatch(db);
    batch.delete(doc(db, 'stores', storeId));
    batch.delete(doc(db, 'storePublicProfiles', storeId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stores/${storeId}`);
  }
}

// --- Owner Staff Permissions & Direct Staff Provisioning ---
export async function fetchAllStaffPermissions(): Promise<StaffPermission[]> {
  try {
    const snap = await getDocs(query(collection(db, 'staffPermissions'), limit(100)));
    return snap.docs.map((d) => d.data() as StaffPermission);
  } catch {
    return [];
  }
}

export async function fetchAllUsersForOwner(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return sortByCreatedDesc(snap.docs.map((d) => d.data() as UserProfile));
  } catch {
    return [];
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
    if (perm.roleType === 'admin') {
      batch.set(doc(db, 'admins', uid), { uid, email: perm.email.toLowerCase(), updatedAt: serverTimestamp() }, { merge: true });
    } else {
      batch.delete(doc(db, 'admins', uid));
    }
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
  roleType?: TeamMemberRole;
  canAddStores: boolean;
  canRemoveStores: boolean;
  canApproveStores: boolean;
  canMonitorOrders: boolean;
  canResolveIssues: boolean;
  canTrackDeliveries: boolean;
  canManageCatalog?: boolean;
  canManageAccounting?: boolean;
  canExecutePayouts?: boolean;
  canManageTeam?: boolean;
  canAccessHighMgmtChat?: boolean;
  canViewPayoutAccounts?: boolean;
}): Promise<StaffPermission> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = params.fullName.trim();
  // Wait for Firebase's persisted session to finish restoring before checking the
  // privileged identity. A stale/null currentUser must never be treated as an owner.
  await auth.authStateReady();
  const sessionUser = auth.currentUser;
  if (!sessionUser) {
    throw new Error('Owner session is not ready. Sign in again with the owner account.');
  }
  await sessionUser.reload();
  await sessionUser.getIdToken(true);
  const ownerUser = auth.currentUser;
  if (!ownerUser || !isOwnerEmail(ownerUser.email)) {
    throw new Error('Only the authenticated owner (abdullah54525@gmail.com) may create staff accounts. Sign out and sign in with the owner account.');
  }
  if (!ownerUser.emailVerified) {
    throw new Error('Verify the owner email address before creating staff accounts.');
  }
  if (!cleanEmail || !cleanName || !params.password) throw new Error('Name, email, and password are required.');
  const assignedBy = ownerUser.email || OWNER_DISPLAY_EMAIL;
  const secondaryAuth = getSecondaryProvisionAuth();
  const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, params.password);
  const staffUid = cred.user.uid;
  const staffPermDoc: StaffPermission = {
    uid: staffUid,
    email: cleanEmail,
    fullName: cleanName,
    roleType: params.roleType || 'employee',
    active: true,
    canAddStores: params.canAddStores,
    canRemoveStores: params.canRemoveStores,
    canApproveStores: params.canApproveStores,
    canMonitorOrders: params.canMonitorOrders,
    canResolveIssues: params.canResolveIssues,
    canTrackDeliveries: params.canTrackDeliveries,
    canManageCatalog: Boolean(params.canManageCatalog),
    canManageAccounting: Boolean(params.canManageAccounting),
    canExecutePayouts: Boolean(params.canExecutePayouts),
    canManageTeam: Boolean(params.canManageTeam),
    canAccessHighMgmtChat: Boolean(params.canAccessHighMgmtChat),
    canViewPayoutAccounts: Boolean(params.canViewPayoutAccounts),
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
      phone: params.phone?.trim() || '',
      residenceLocation: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'staffPermissions', staffUid), staffPermDoc);
    if (staffPermDoc.roleType === 'admin') {
      batch.set(doc(db, 'admins', staffUid), { uid: staffUid, email: cleanEmail, createdAt: serverTimestamp() });
    }
    await batch.commit();
    await signOut(secondaryAuth);
    return staffPermDoc;
  } catch (error) {
    try { await deleteUser(cred.user); } catch { /* account cleanup is best-effort; never substitute a local identity */ }
    try { await signOut(secondaryAuth); } catch { /* no-op */ }
    handleFirestoreError(error, OperationType.WRITE, `staffPermissions/${staffUid}`);
    throw error;
  }
}

/** Owner-only reset of administrative access. Keeps the owner and all merchant/customer profiles intact.
 * Firebase Authentication identities are not deleted by this client-side operation.
 */
export async function clearAllNonOwnerAdminAccounts(): Promise<{ staff: number; admins: number; demotedUsers: number }> {
  if (!auth.currentUser || !isOwnerEmail(auth.currentUser.email)) {
    throw new Error('Only the owner can clear administrative accounts.');
  }
  const [staffSnap, adminSnap, usersSnap] = await Promise.all([
    getDocs(collection(db, 'staffPermissions')),
    getDocs(collection(db, 'admins')),
    getDocs(collection(db, 'users')),
  ]);
  const staffDocs = staffSnap.docs.filter((item) => !isOwnerEmail(String(item.data().email || '')));
  const adminDocs = adminSnap.docs.filter((item) => !isOwnerEmail(String(item.data().email || '')));
  const userDocs = usersSnap.docs.filter((item) => {
    const data = item.data() as UserProfile;
    return !isOwnerEmail(data.email) && (data.role === 'staff' || (data.role as string) === 'admin');
  });
  const operations: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  staffDocs.forEach((item) => operations.push((batch) => batch.delete(item.ref)));
  adminDocs.forEach((item) => operations.push((batch) => batch.delete(item.ref)));
  userDocs.forEach((item) => operations.push((batch) => batch.update(item.ref, {
    role: 'customer',
    updatedAt: serverTimestamp(),
  })));
  for (let index = 0; index < operations.length; index += 400) {
    const batch = writeBatch(db);
    operations.slice(index, index + 400).forEach((operation) => operation(batch));
    await batch.commit();
  }
  return { staff: staffDocs.length, admins: adminDocs.length, demotedUsers: userDocs.length };
}

export async function removeStaffPermission(uid: string): Promise<void> {
  const cleanUid = sanitizeId(uid);
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'staffPermissions', cleanUid));
    batch.delete(doc(db, 'admins', cleanUid));
    const userRef = doc(db, 'users', cleanUid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists() && (userSnap.data() as UserProfile).role !== 'owner') {
      batch.update(userRef, { role: 'customer', updatedAt: serverTimestamp() });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staffPermissions/${cleanUid}`);
  }
}

export async function fetchAllAdminRecords(): Promise<Array<{ uid: string; email: string }>> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(100)));
    return snap.docs.map((item) => ({
      uid: item.id,
      email: String(item.data().email || ''),
    }));
  } catch {
    return [];
  }
}

export async function removeAdminRecord(uid: string): Promise<void> {
  const cleanUid = sanitizeId(uid);
  if (!cleanUid) return;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'admins', cleanUid));
    const staffRef = doc(db, 'staffPermissions', cleanUid);
    const staffSnap = await getDoc(staffRef);
    if (staffSnap.exists()) {
      batch.update(staffRef, {
        roleType: 'employee',
        canAccessHighMgmtChat: false,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${cleanUid}`);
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
    () => onData([])
  );
}

export function subscribeAllPayouts(onData: (payouts: PayoutTransfer[]) => void): () => void {
  const q = query(collection(db, 'payouts'), limit(100));
  return onSnapshot(
    q,
    (snap) => onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as PayoutTransfer))),
    () => onData([])
  );
}

/**
 * Direct browser-side payout execution is intentionally disabled.
 * Real payouts must be performed by a trusted server workflow with
 * balance checks, idempotency, approval controls, and an immutable ledger.
 */
export async function executeOwnerPayoutTransfer(_params: {
  store: Store;
  amountUSD: number;
  referenceNumber: string;
  notes: string;
}): Promise<PayoutTransfer> {
  throw new Error('التحويلات المالية متوقفة مؤقتاً. يجب تنفيذها عبر خدمة مالية آمنة على الخادم.');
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
    () => onData([])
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
  // Never turn a Firestore permission/quota/network failure into fake zero metrics.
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
}

// --- Platform content: banners, featured stores, offers (owner / admin / staff managed) ---

export const EMPTY_PLATFORM_CONTENT: PlatformContentConfig = {
  banners: [],
  featuredStores: [],
  offers: [],
};

export function subscribePlatformContent(onData: (config: PlatformContentConfig) => void): () => void {
  // Stored inside the existing platformConfig/catalog document so no extra security
  // rules are required for the owner, admin and staff dashboards to save it.
  const ref = doc(db, 'platformConfig', 'catalog');
  return onSnapshot(
    ref,
    (snap) => {
      const data = snap.exists() ? (snap.data() as Partial<PlatformContentConfig>) : {};
      onData({
        banners: Array.isArray(data.banners) ? data.banners : [],
        featuredStores: Array.isArray(data.featuredStores) ? data.featuredStores : [],
        offers: Array.isArray(data.offers) ? data.offers : [],
        updatedAt: data.updatedAt,
        updatedBy: data.updatedBy,
      });
    },
    () => onData(EMPTY_PLATFORM_CONTENT)
  );
}

export async function savePlatformContent(config: PlatformContentConfig): Promise<void> {
  try {
    await setDoc(
      doc(db, 'platformConfig', 'catalog'),
      {
        banners: config.banners.slice(0, 3),
        featuredStores: config.featuredStores.slice(0, 8),
        offers: config.offers.slice(0, 12),
        updatedBy: auth.currentUser?.email || OWNER_DISPLAY_EMAIL,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platformConfig/catalog');
  }
}

// --- Staff self-activation: an employee signs up, then the owner/admin/staff approves ---

function requestKeyForEmail(email: string): string {
  return sanitizeId(email.trim().toLowerCase().replace(/[.@]/g, '-'));
}

export async function createStaffActivationRequest(params: {
  email: string;
  fullName: string;
  phone?: string;
  requestedRole?: TeamMemberRole;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in first.');
  const cleanEmail = params.email.trim().toLowerCase();
  const key = requestKeyForEmail(cleanEmail);
  try {
    await setDoc(
      doc(db, 'staffRequests', key),
      {
        email: cleanEmail,
        fullName: params.fullName.trim(),
        phone: params.phone?.trim() || '',
        uid: user.uid,
        requestedRole: params.requestedRole || 'employee',
        status: 'pending',
        requestedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffRequests/${key}`);
  }
}

export function subscribeStaffActivationRequests(
  onData: (requests: StaffActivationRequest[]) => void
): () => void {
  try {
    const q = query(collection(db, 'staffRequests'), limit(100));
    return onSnapshot(
      q,
      (snap) => onData(snap.docs.map((d) => d.data() as StaffActivationRequest)),
      () => onData([])
    );
  } catch {
    onData([]);
    return () => {};
  }
}

export async function fetchMyStaffActivationRequest(email: string): Promise<StaffActivationRequest | null> {
  if (!email) return null;
  try {
    const snap = await getDoc(doc(db, 'staffRequests', requestKeyForEmail(email)));
    return snap.exists() ? (snap.data() as StaffActivationRequest) : null;
  } catch {
    return null;
  }
}

export async function approveStaffActivationRequest(
  request: StaffActivationRequest,
  roleType: TeamMemberRole = 'employee'
): Promise<void> {
  const uid = sanitizeId(request.uid);
  const batch = writeBatch(db);
  batch.set(doc(db, 'staffPermissions', uid), {
    uid,
    email: request.email.toLowerCase(),
    fullName: request.fullName || request.email,
    roleType,
    active: true,
    canAddStores: false,
    canRemoveStores: false,
    canApproveStores: false,
    canMonitorOrders: false,
    canResolveIssues: false,
    canTrackDeliveries: false,
    canManageCatalog: false,
    canManageAccounting: false,
    canExecutePayouts: false,
    canManageTeam: false,
    canAccessHighMgmtChat: false,
    assignedBy: auth.currentUser?.email || OWNER_DISPLAY_EMAIL,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', uid), {
    uid,
    role: 'staff',
    fullName: request.fullName || request.email,
    email: request.email.toLowerCase(),
    phone: request.phone || '',
    residenceLocation: '',
    updatedAt: serverTimestamp(),
  }, { merge: true });
  if (roleType === 'admin') {
    batch.set(doc(db, 'admins', uid), { uid, email: request.email.toLowerCase(), updatedAt: serverTimestamp() }, { merge: true });
  }
  batch.set(
    doc(db, 'staffRequests', requestKeyForEmail(request.email)),
    { status: 'approved', reviewedBy: auth.currentUser?.email || OWNER_DISPLAY_EMAIL, reviewedAt: serverTimestamp() },
    { merge: true }
  );
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffPermissions/${uid}`);
  }
}

export async function rejectStaffActivationRequest(request: StaffActivationRequest): Promise<void> {
  try {
    await setDoc(
      doc(db, 'staffRequests', requestKeyForEmail(request.email)),
      { status: 'rejected', reviewedBy: auth.currentUser?.email || OWNER_DISPLAY_EMAIL, reviewedAt: serverTimestamp() },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'staffRequests');
  }
}

export async function sendAccountPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}
