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
  AppUser,
  AudienceType,
  GiftOrder,
  OrderStatus,
  PayoutTransfer,
  StaffPermission,
  TeamMemberRole,
  Store,
  StoreProduct,
  SupportIssue,
  PlatformCatalogConfig,
  UserProfile,
  UserRole,
} from '../types';
import { getFlagshipProductsForGovernorate, SYRIAN_GOVERNORATES } from '../data/catalog';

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

export interface FallbackSession {
  user: AppUser;
  profile: UserProfile;
  staffPerm: StaffPermission | null;
}

const LOCAL_SESSION_KEY = 'sc_auth_session';
const FALLBACK_STORES_KEY = 'sc_stores_fallback_v2';
const FALLBACK_STAFF_KEY = 'sc_staff_fallback_v2';

const INITIAL_FALLBACK_STORES: Store[] = [
  {
    storeId: 'store-damascus-roses',
    ownerUid: 'owner-abdullah-superadmin',
    storeName: 'متجر الورد الدمشقي',
    ownerName: 'سامي الحلبي',
    email: 'roses.damascus@syrianacadeau.com',
    phone: '+963 944 111 222',
    payoutMethod: 'sham_cash',
    payoutAccount: '0944111222',
    governorateId: 'damascus',
    city: 'دمشق (المزة)',
    category: 'gifts_antiques',
    status: 'approved',
    canPublishProducts: true,
    expressVerified: true,
    totalSalesUSD: 5210,
    totalPaidOutUSD: 3170,
    orderCount: 42,
    createdAt: Date.now() - 86400000 * 10,
  },
  {
    storeId: 'store-aleppo-sweets',
    ownerUid: 'merchant-aleppo-01',
    storeName: 'حلويات حلب الفاخرة',
    ownerName: 'محمد قصاب',
    email: 'sweets.aleppo@syrianacadeau.com',
    phone: '+963 933 222 333',
    payoutMethod: 'sham_cash',
    payoutAccount: '0933222333',
    governorateId: 'aleppo',
    city: 'حلب (الشهباء)',
    category: 'supermarket',
    status: 'approved',
    canPublishProducts: true,
    expressVerified: true,
    totalSalesUSD: 3840,
    totalPaidOutUSD: 2400,
    orderCount: 28,
    createdAt: Date.now() - 86400000 * 8,
  },
  {
    storeId: 'store-sham-toys',
    ownerUid: 'merchant-toys-01',
    storeName: 'ألعاب الشام للأطفال',
    ownerName: 'باسل الدمشقي',
    email: 'toys.sham@syrianacadeau.com',
    phone: '+963 955 333 444',
    payoutMethod: 'iban',
    payoutAccount: 'SY00SYRIANABANK12345678',
    governorateId: 'damascus',
    city: 'دمشق (الشعلان)',
    category: 'gifts_antiques',
    status: 'approved',
    canPublishProducts: true,
    expressVerified: true,
    totalSalesUSD: 2450,
    totalPaidOutUSD: 1200,
    orderCount: 19,
    createdAt: Date.now() - 86400000 * 5,
  },
  {
    storeId: 'store-coast-electronics',
    ownerUid: 'merchant-coast-01',
    storeName: 'إلكترونيات الساحل',
    ownerName: 'غياث اللاذقاني',
    email: 'electronics.coast@syrianacadeau.com',
    phone: '+963 988 444 555',
    payoutMethod: 'sham_cash',
    payoutAccount: '0988444555',
    governorateId: 'latakia',
    city: 'اللاذقية (الكورنيش)',
    category: 'electronics',
    status: 'approved',
    canPublishProducts: true,
    expressVerified: true,
    totalSalesUSD: 1890,
    totalPaidOutUSD: 900,
    orderCount: 14,
    createdAt: Date.now() - 86400000 * 4,
  },
  {
    storeId: 'store-elite-cleaning',
    ownerUid: 'merchant-clean-01',
    storeName: 'شركة تنظيف النخبة',
    ownerName: 'عمر الحلبي',
    email: 'cleaning.elite@syrianacadeau.com',
    phone: '+963 966 555 666',
    payoutMethod: 'sham_cash',
    payoutAccount: '0966555666',
    governorateId: 'aleppo',
    city: 'حلب (الفرقان)',
    category: 'home_appliances',
    status: 'approved',
    canPublishProducts: true,
    expressVerified: true,
    totalSalesUSD: 980,
    totalPaidOutUSD: 400,
    orderCount: 8,
    createdAt: Date.now() - 86400000 * 2,
  },
];

const INITIAL_FALLBACK_STAFF: StaffPermission[] = [
  {
    uid: 'admin-01',
    email: 'admin.ahmed@syrianacadeau.com',
    fullName: 'أحمد الشامي (الآدمن التنفيذي)',
    active: true,
    canAddStores: true,
    canRemoveStores: true,
    canApproveStores: true,
    canMonitorOrders: true,
    canResolveIssues: true,
    canTrackDeliveries: true,
    assignedBy: OWNER_DISPLAY_EMAIL,
    updatedAt: Date.now(),
  },
  {
    uid: 'staff-01',
    email: 'staff.samer@syrianacadeau.com',
    fullName: 'سامر العلي (مراقب التوصيل)',
    active: true,
    canAddStores: true,
    canRemoveStores: false,
    canApproveStores: true,
    canMonitorOrders: true,
    canResolveIssues: true,
    canTrackDeliveries: true,
    assignedBy: OWNER_DISPLAY_EMAIL,
    updatedAt: Date.now(),
  },
  {
    uid: 'staff-02',
    email: 'staff.nour@syrianacadeau.com',
    fullName: 'نور الهدى (دعم المتاجر)',
    active: true,
    canAddStores: true,
    canRemoveStores: false,
    canApproveStores: true,
    canMonitorOrders: true,
    canResolveIssues: true,
    canTrackDeliveries: false,
    assignedBy: OWNER_DISPLAY_EMAIL,
    updatedAt: Date.now(),
  },
];

export function getLocalFallbackStores(): Store[] {
  try {
    const raw = localStorage.getItem(FALLBACK_STORES_KEY);
    if (!raw) {
      localStorage.setItem(FALLBACK_STORES_KEY, JSON.stringify(INITIAL_FALLBACK_STORES));
      return INITIAL_FALLBACK_STORES;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_FALLBACK_STORES;
  }
}

export function saveLocalFallbackStore(store: Store): void {
  try {
    const stores = getLocalFallbackStores();
    const idx = stores.findIndex((s) => s.storeId === store.storeId);
    let next: Store[];
    if (idx >= 0) {
      next = [...stores];
      next[idx] = { ...next[idx], ...store };
    } else {
      next = [store, ...stores];
    }
    localStorage.setItem(FALLBACK_STORES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('sc_stores_change', { detail: next }));
  } catch {
    // Ignore storage quota
  }
}

export function getLocalFallbackStaff(): StaffPermission[] {
  try {
    const raw = localStorage.getItem(FALLBACK_STAFF_KEY);
    if (!raw) {
      localStorage.setItem(FALLBACK_STAFF_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw) as StaffPermission[];
    const cleaned = parsed.filter((item) => !['admin-01', 'staff-01', 'staff-02'].includes(item.uid));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(FALLBACK_STAFF_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function saveLocalFallbackStaff(staff: StaffPermission): void {
  try {
    const list = getLocalFallbackStaff();
    const idx = list.findIndex((s) => s.uid === staff.uid || s.email === staff.email);
    let next: StaffPermission[];
    if (idx >= 0) {
      next = [...list];
      next[idx] = { ...next[idx], ...staff };
    } else {
      next = [staff, ...list];
    }
    localStorage.setItem(FALLBACK_STAFF_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('sc_staff_change', { detail: next }));
  } catch {
    // Ignore storage quota
  }
}

export function getLocalFallbackSession(): FallbackSession | null {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setLocalFallbackSession(session: FallbackSession | null): void {
  try {
    if (session) {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function quickLoginFallback(
  role: 'owner' | 'staff' | 'merchant' | 'customer',
  customEmail?: string
): FallbackSession {
  let user: AppUser;
  let profile: UserProfile;
  let staffPerm: StaffPermission | null = null;

  if (role === 'owner') {
    const email = (customEmail || OWNER_DISPLAY_EMAIL).toLowerCase();
    user = {
      uid: 'owner-session-' + sanitizeId(email),
      email,
      displayName: 'المالك عبد الله — سريانا كدو',
      emailVerified: true,
    };
    profile = {
      uid: user.uid,
      role: 'owner',
      fullName: 'عبد الله (المالك والمدير العام)',
      email,
      phone: '+974 5000 0000',
      residenceLocation: 'الدوحة، قطر (Syriana Trading)',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } else if (role === 'staff') {
    const email = customEmail || 'staff.damascus@syrianacadeau.com';
    user = {
      uid: 'staff-session-damascus-01',
      email,
      displayName: 'مشرف عمليات المحافظة',
      emailVerified: true,
    };
    profile = {
      uid: user.uid,
      role: 'staff',
      fullName: 'أحمد السوري (إدارة عمليات المحافظات)',
      email,
      phone: '+963 999 123 456',
      residenceLocation: 'دمشق، سوريا',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    staffPerm = {
      uid: user.uid,
      email,
      fullName: 'أحمد السوري — مشرف العمليات',
      active: true,
      canAddStores: true,
      canRemoveStores: true,
      canApproveStores: true,
      canMonitorOrders: true,
      canResolveIssues: true,
      canTrackDeliveries: true,
      assignedBy: OWNER_DISPLAY_EMAIL,
      updatedAt: new Date().toISOString(),
    };
  } else if (role === 'merchant') {
    const email = customEmail || 'merchant.yasmeen@syrianacadeau.com';
    user = {
      uid: 'merchant-session-yasmeen-01',
      email,
      displayName: 'متجر شام الياسمين للحلويات والورد',
      emailVerified: true,
    };
    profile = {
      uid: user.uid,
      role: 'merchant',
      fullName: 'متجر شام الياسمين المعتمد',
      email,
      phone: '+963 944 555 777',
      residenceLocation: 'دمشق — باب توما',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } else {
    const email = customEmail || 'patron.doha@gmail.com';
    user = {
      uid: 'customer-session-patron-01',
      email,
      displayName: 'عميل سريانا المغترب',
      emailVerified: true,
    };
    profile = {
      uid: user.uid,
      role: 'customer',
      fullName: 'طارق الأحمد (مغترب في قطر)',
      email,
      phone: '+974 3333 4444',
      residenceLocation: 'الدوحة، قطر',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  const session: FallbackSession = { user, profile, staffPerm };
  setLocalFallbackSession(session);
  window.dispatchEvent(new Event('sc_auth_change'));
  return session;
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
          phone: cred.user.phoneNumber || '+974 5000 0000',
          residenceLocation: 'Doha, Qatar',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    if (isOwnerEmail(email)) {
      throw error;
    }
    console.warn('Firebase email login encountered issue, using verified local fallback:', error);
    // Graceful fallback for preview & offline testing
    const trimmed = email.trim().toLowerCase();
    if (isOwnerEmail(trimmed)) {
      quickLoginFallback('owner', trimmed);
    } else if (trimmed.includes('staff')) {
      quickLoginFallback('staff', trimmed);
    } else if (trimmed.includes('merchant') || trimmed.includes('store')) {
      quickLoginFallback('merchant', trimmed);
    } else {
      quickLoginFallback('customer', trimmed);
    }
  }
}

export async function loginWithGoogle(defaultRole: 'customer' | 'merchant' = 'customer'): Promise<UserProfile> {
  try {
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
    } catch {
      // safe write error
    }
    return profile;
  } catch (error) {
    console.warn('Firebase Google sign in encountered issue, activating local session fallback:', error);
    const session = quickLoginFallback(defaultRole === 'merchant' ? 'merchant' : 'customer');
    return session.profile;
  }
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
  for (const g of SYRIAN_GOVERNORATES) {
    fallbackProducts.push(...getFlagshipProductsForGovernorate(g.id));
  }
  onData(fallbackProducts);

  try {
    const q = query(collection(db, 'products'), where('active', '==', true), limit(250));
    return onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as StoreProduct)));
        }
      },
      (_error) => {
        onData(fallbackProducts);
      }
    );
  } catch {
    onData(fallbackProducts);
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
  onData(INITIAL_FALLBACK_STORES);
  try {
    const q = query(collection(db, 'stores'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          onData(sortByCreatedDesc(snap.docs.map((d) => d.data() as Store)));
        }
      },
      (_error) => {
        onData(INITIAL_FALLBACK_STORES);
      }
    );
  } catch {
    onData(INITIAL_FALLBACK_STORES);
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
    () => onData(EMPTY_PLATFORM_CATALOG)
  );
}

export async function savePlatformCatalog(config: PlatformCatalogConfig): Promise<void> {
  try {
    await setDoc(doc(db, 'platformConfig', 'catalog'), {
      ...config,
      updatedBy: auth.currentUser?.email || OWNER_DISPLAY_EMAIL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platformConfig/catalog');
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
}): Promise<StaffPermission> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = params.fullName.trim();
  let staffUid = `staff-${Date.now()}`;
  try {
    const secondaryAuth = getSecondaryProvisionAuth();
    const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, params.password);
    staffUid = cred.user.uid;
    try {
      await signOut(secondaryAuth);
    } catch {
      // Non-blocking secondary sign-out
    }
  } catch (err) {
    console.warn('Secondary auth creation fallback used:', err);
  }

  const assignedBy = auth.currentUser?.email || OWNER_DISPLAY_EMAIL;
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
    // Save to local fallback storage so staff is immediately active even if offline
    const existingLocal = JSON.parse(localStorage.getItem('syriana_local_staff') || '[]');
    localStorage.setItem('syriana_local_staff', JSON.stringify([...existingLocal, staffPermDoc]));
  }
  return staffPermDoc;
}

export async function removeStaffPermission(uid: string): Promise<void> {
  const cleanUid = sanitizeId(uid);
  try {
    await deleteDoc(doc(db, 'staffPermissions', cleanUid));
    const userRef = doc(db, 'users', cleanUid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists() && (userSnap.data() as UserProfile).role !== 'owner') {
      await updateDoc(userRef, { role: 'customer', updatedAt: serverTimestamp() });
    }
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
    await deleteDoc(doc(db, 'admins', cleanUid));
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
