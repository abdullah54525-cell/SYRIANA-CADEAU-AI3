import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Gift,
  Lock,
  LogOut,
  MessageCircle,
  PackageCheck,
  PackageX,
  Plus,
  Printer,
  Settings,
  ShieldCheck,
  Sparkles,
  Store as StoreIcon,
  Trash2,
  Truck,
  Upload,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PROD_IMAGES,
  STORE_CATEGORY_LABELS,
  SYRIAN_GOVERNORATES,
} from '../data/catalog';
import {
  addStoreProduct,
  deleteStoreProduct,
  formatAuthError,
  formatTimestampDateTime,
  loginUserWithEmail,
  loginWithGoogle,
  logoutUser,
  parseFirestoreErrorFriendly,
  registerMerchantStore,
  registerUserWithEmail,
  requestSettlementCycleChange,
  sanitizeId,
  subscribeMerchantOrders,
  subscribeMerchantPayouts,
  subscribeMerchantSettlementRequests,
  subscribeMerchantStores,
  subscribeStoreProducts,
  updateMerchantOrderStatus,
  updateMerchantStoreDetails,
  updateStoreAdditionals,
  updateStoreProduct,
} from '../services/firestoreService';
import {
  AudienceType,
  Currency,
  GiftOrder,
  Language,
  OrderStatus,
  PayoutTransfer,
  SettlementRequest,
  Store,
  StoreAdditional,
  StoreCategory,
  StorePermissions,
  StoreProduct,
  SystemConfig,
  UserProfile,
} from '../types';
import { DEFAULT_SYSTEM_CONFIG, formatStoreMoney } from '../utils/commission';
import { playOrderAlertSound } from '../utils/soundAlert';
import { getStoreOpenStatus } from '../utils/storeStatus';

async function compressProductImageFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image file'));
    image.src = dataUrl;
  });

  const maxSide = 640;
  let w = img.naturalWidth || 640;
  let h = img.naturalHeight || 480;
  if (w > maxSide || h > maxSide) {
    if (w >= h) {
      h = Math.round((h * maxSide) / w);
      w = maxSide;
    } else {
      w = Math.round((w * maxSide) / h);
      h = maxSide;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl.slice(0, 110000);
  ctx.drawImage(img, 0, 0, w, h);

  for (const q of [0.8, 0.65, 0.5, 0.35]) {
    const out = canvas.toDataURL('image/jpeg', q);
    if (out.length <= 85000) return out;
  }
  return canvas.toDataURL('image/jpeg', 0.25);
}

interface MerchantPortalProps {
  lang: Language;
  currency: Currency;
  systemConfig?: SystemConfig;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  onProfileUpdated: (p: UserProfile) => void;
}

const PRESET_PRODUCT_IMAGES = [
  { label: 'فاشن · Fashion & Watches', url: PROD_IMAGES.fashion },
  { label: 'أحذية · Luxury Shoes', url: PROD_IMAGES.shoes },
  { label: 'ساعات · Watches & Accessories', url: PROD_IMAGES.accessories },
  { label: 'إلكترونيات · Tech & Mobiles', url: PROD_IMAGES.electronics },
  { label: 'ضيافة وحلويات · Sweets Coffret', url: PROD_IMAGES.sweetsCoffret },
  { label: 'أدوات منزلية · Heritage Homeware', url: PROD_IMAGES.home_appliances },
  { label: 'عطور · Fine Perfume', url: PROD_IMAGES.perfumes },
  { label: 'بخور ومباخر · Oud & Incense', url: PROD_IMAGES.oud },
  { label: 'باقة ورد دمشقي · Damask Roses', url: PROD_IMAGES.roses },
  { label: 'هدايا وتحف صدف · Mother-of-Pearl', url: PROD_IMAGES.pearl },
];

const DEFAULT_STORE_PERMS: StorePermissions = {
  canReceiveOrders: true,
  canRejectOrders: true,
  canDeliverOrders: true,
  canManageProducts: true,
  canViewFinancials: true,
};

export function MerchantPortal({
  lang,
  systemConfig = DEFAULT_SYSTEM_CONFIG,
  firebaseUser,
  profile,
  onProfileUpdated,
}: MerchantPortalProps) {
  const sypOnly = systemConfig.storeCurrencyMode === 'syp_only';
  const sypRate = Math.max(100, Number(systemConfig.sypExchangeRate ?? 13500));
  const [storeCurrency, setStoreCurrency] = useState<'SYP' | 'USD'>(sypOnly ? 'SYP' : 'SYP');

  useEffect(() => {
    if (sypOnly) setStoreCurrency('SYP');
  }, [sypOnly]);

  const fmtStore = (amountUSD: number) =>
    formatStoreMoney(amountUSD, sypOnly ? 'SYP' : storeCurrency, sypRate, lang);

  const fmtSecondaryStore = (amountUSD: number) => {
    if (sypOnly) return '';
    return storeCurrency === 'SYP'
      ? formatStoreMoney(amountUSD, 'USD', sypRate, lang)
      : formatStoreMoney(amountUSD, 'SYP', sypRate, lang);
  };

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
  const [whatsappNumber, setWhatsappNumber] = useState('+963 9');
  const [payoutMethod, setPayoutMethod] = useState<'iban' | 'sham_cash'>('sham_cash');
  const [payoutAccount, setPayoutAccount] = useState('');
  const [govId, setGovId] = useState(SYRIAN_GOVERNORATES[0].id);
  const [city, setCity] = useState(
    SYRIAN_GOVERNORATES[0].cities[0]?.ar || SYRIAN_GOVERNORATES[0].name.ar
  );
  const [category, setCategory] = useState<StoreCategory>('fashion');
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('23:00');
  const [giftWrapEnabled, setGiftWrapEnabled] = useState(true);
  const [giftWrapType, setGiftWrapType] = useState<'free' | 'paid'>('free');
  const [giftWrapPriceUSD, setGiftWrapPriceUSD] = useState('5');
  const [deliveryFeeUSD, setDeliveryFeeUSD] = useState('0');
  const [minOrderUSD, setMinOrderUSD] = useState('15');
  const [prepSlaMinutes, setPrepSlaMinutes] = useState('45');

  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [payouts, setPayouts] = useState<PayoutTransfer[]>([]);
  const [settlementRequests, setSettlementRequests] = useState<SettlementRequest[]>([]);

  // Store Edit Profile Panel
  const [showStoreSettings, setShowStoreSettings] = useState(false);
  const [editStoreName, setEditStoreName] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editStorePhone, setEditStorePhone] = useState('');
  const [editWhatsappNumber, setEditWhatsappNumber] = useState('');
  const [editStoreCity, setEditStoreCity] = useState('');
  const [editPayoutMethod, setEditPayoutMethod] = useState<'iban' | 'sham_cash'>('sham_cash');
  const [editPayoutAccount, setEditPayoutAccount] = useState('');
  const [editOpenTime, setEditOpenTime] = useState('09:00');
  const [editCloseTime, setEditCloseTime] = useState('23:00');
  const [editManuallyClosed, setEditManuallyClosed] = useState(false);
  const [editGiftWrapEnabled, setEditGiftWrapEnabled] = useState(true);
  const [editGiftWrapType, setEditGiftWrapType] = useState<'free' | 'paid'>('free');
  const [editGiftWrapPriceUSD, setEditGiftWrapPriceUSD] = useState('5');
  const [editDeliveryFee, setEditDeliveryFee] = useState('0');
  const [editMinOrder, setEditMinOrder] = useState('0');
  const [editPrepSla, setEditPrepSla] = useState('45');
  const [merchantFeedback, setMerchantFeedback] = useState('');

  // Store Additionals (الزوائد والإضافات)
  const [newAddonAr, setNewAddonAr] = useState('');
  const [newAddonEn, setNewAddonEn] = useState('');
  const [newAddonPriceUSD, setNewAddonPriceUSD] = useState('5');

  // Settlement Cycle Change Request
  const [requestedCycle, setRequestedCycle] = useState<'weekly' | 'monthly'>('monthly');
  const [cycleRequestNote, setCycleRequestNote] = useState('');

  // New Product Form (including Promo / Before-Offer Price & Direct Image Upload)
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [priceUSD, setPriceUSD] = useState('95');
  const [originalPriceUSD, setOriginalPriceUSD] = useState('');
  const [stockQty, setStockQty] = useState('25');
  const [imageUrl, setImageUrl] = useState(PROD_IMAGES.fashion);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [audience, setAudience] = useState<AudienceType>('unisex');
  const [sizesText, setSizesText] = useState('S, M, L, XL');

  // Edit Existing Product Modal
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const [editProdTitleAr, setEditProdTitleAr] = useState('');
  const [editProdTitleEn, setEditProdTitleEn] = useState('');
  const [editProdPrice, setEditProdPrice] = useState('');
  const [editProdOriginalPrice, setEditProdOriginalPrice] = useState('');
  const [editProdStock, setEditProdStock] = useState('25');
  const [editProdOutOfStock, setEditProdOutOfStock] = useState(false);
  const [editProdImage, setEditProdImage] = useState('');
  const [editProdDesc, setEditProdDesc] = useState('');

  // Order courier, delivery proof & independent muteable audio alert tracking
  const [courierDraft, setCourierDraft] = useState<Record<string, string>>({});
  const [proofDraft, setProofDraft] = useState<Record<string, string>>({});
  const [alertMuted, setAlertMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sc_merchant_alert_muted') === 'true';
    } catch {
      return false;
    }
  });
  const alertMutedRef = useRef<boolean>(alertMuted);
  useEffect(() => {
    alertMutedRef.current = alertMuted;
    try {
      localStorage.setItem('sc_merchant_alert_muted', String(alertMuted));
    } catch {
      // Ignore storage error
    }
  }, [alertMuted]);

  const initialOrdersLoadedRef = useRef<boolean>(false);
  const seenOrderIdsRef = useRef<Set<string>>(new Set());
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
      setSettlementRequests([]);
      initialOrdersLoadedRef.current = false;
      seenOrderIdsRef.current.clear();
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
      const pendingOrders = list.filter((o) => o.status === 'pending_merchant');
      if (!initialOrdersLoadedRef.current) {
        list.forEach((o) => seenOrderIdsRef.current.add(o.orderId));
        initialOrdersLoadedRef.current = true;
      } else {
        const brandNew = pendingOrders.filter((o) => !seenOrderIdsRef.current.has(o.orderId));
        list.forEach((o) => seenOrderIdsRef.current.add(o.orderId));
        if (brandNew.length > 0) {
          if (!alertMutedRef.current) {
            playOrderAlertSound();
          }
          setNewOrderToast(
            lang === 'ar'
              ? `تنبيه طلب جديد! وصلك ${brandNew.length} طلب جديد (${brandNew[0].orderId}) — إجمالي بانتظار الرد: ${pendingOrders.length}`
              : `New Order Alert! ${brandNew.length} new order(s) (${brandNew[0].orderId}) awaiting response.`
          );
        }
      }
    });
    const u4 = subscribeMerchantPayouts(firebaseUser.uid, setPayouts);
    const u5 = subscribeMerchantSettlementRequests(firebaseUser.uid, setSettlementRequests);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, [firebaseUser, lang]);

  const activeStore = stores.find((s) => s.storeId === selectedStoreId) || stores[0] || null;
  const storePerms: StorePermissions = activeStore?.storePermissions || DEFAULT_STORE_PERMS;
  const activeOpenStatus = activeStore ? getStoreOpenStatus(activeStore) : null;

  useEffect(() => {
    if (!activeStore) return;
    setEditStoreName(activeStore.storeName);
    setEditOwnerName(activeStore.ownerName);
    setEditStorePhone(activeStore.phone);
    setEditWhatsappNumber(activeStore.whatsappNumber || activeStore.phone);
    setEditStoreCity(activeStore.city);
    setEditPayoutMethod(activeStore.payoutMethod);
    setEditPayoutAccount(activeStore.payoutAccount);
    setEditOpenTime(activeStore.openTime || '09:00');
    setEditCloseTime(activeStore.closeTime || '23:00');
    setEditManuallyClosed(Boolean(activeStore.isManuallyClosed));
    setEditGiftWrapEnabled(activeStore.giftWrapEnabled ?? true);
    setEditGiftWrapType(activeStore.giftWrapType === 'paid' ? 'paid' : 'free');
    setEditGiftWrapPriceUSD(String(activeStore.giftWrapPriceUSD ?? 5));
    setEditDeliveryFee(String(activeStore.deliveryFeeUSD ?? 0));
    setEditMinOrder(String(activeStore.minOrderUSD ?? 0));
    setEditPrepSla(String(activeStore.prepSlaMinutes ?? 45));
    setRequestedCycle(activeStore.settlementCycle === 'monthly' ? 'weekly' : 'monthly');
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

  const storeSettlementReqs = useMemo(() => {
    if (!activeStore) return settlementRequests;
    return settlementRequests.filter((r) => r.storeId === activeStore.storeId);
  }, [settlementRequests, activeStore]);

  const financialSummary = useMemo(() => {
    const validSalesOrders = storeOrders.filter((o) =>
      ['accepted', 'preparing', 'out_for_delivery', 'delivered'].includes(o.status)
    );
    const grossSalesUSD = validSalesOrders.reduce((s, o) => s + o.subtotalUSD, 0);
    const commissionDeductedUSD = validSalesOrders.reduce(
      (s, o) => s + (o.merchantFeeUSD ?? Math.max(0, o.subtotalUSD - o.merchantNetUSD)),
      0
    );
    const netEarningsUSD = validSalesOrders.reduce((s, o) => s + o.merchantNetUSD, 0);
    const totalReceivedUSD = storePayouts.reduce((s, p) => s + p.amountUSD, 0);
    const remainingBalanceUSD = Math.max(0, netEarningsUSD - totalReceivedUSD);
    return {
      grossSalesUSD,
      commissionDeductedUSD,
      netEarningsUSD,
      totalReceivedUSD,
      remainingBalanceUSD,
      completedCount: validSalesOrders.length,
      deliveredCount: storeOrders.filter((o) => o.status === 'delivered').length,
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
      setAuthError(formatAuthError(err, lang));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const p = await loginWithGoogle('merchant');
      onProfileUpdated(p);
    } catch (err) {
      setAuthError(formatAuthError(err, lang));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegisterStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setMerchantFeedback('');
    try {
      const created = await registerMerchantStore({
        ownerUid: firebaseUser.uid,
        storeName: storeName || ownerName,
        ownerName: ownerName || storeName,
        commercialRegistry,
        nationalId,
        email: firebaseUser.email || authEmail,
        phone: storePhone,
        whatsappNumber: whatsappNumber || storePhone,
        payoutMethod,
        payoutAccount,
        governorateId: govId,
        city,
        category,
        openTime,
        closeTime,
        workingHours: `${openTime} – ${closeTime}`,
        giftWrapEnabled,
        giftWrapType,
        giftWrapPriceUSD: giftWrapType === 'paid' ? Math.max(0, Number(giftWrapPriceUSD) || 0) : 0,
        deliveryFeeUSD: Number(deliveryFeeUSD) || 0,
        minOrderUSD: Number(minOrderUSD) || 0,
        prepSlaMinutes: Math.max(15, Number(prepSlaMinutes) || 45),
      });
      setSelectedStoreId(created.storeId);
      setShowAddAnotherStore(false);
      setStoreName('');
      setOwnerName('');
      setCommercialRegistry('');
      setNationalId('');
      setPayoutAccount('');
      setMerchantFeedback(
        lang === 'ar'
          ? `تم تسجيل متجرك "${created.storeName}" بنجاح وهو الآن قيد اعتماد الإدارة.`
          : `Store "${created.storeName}" registered and awaiting approval.`
      );
    } catch (err) {
      setMerchantFeedback(parseFirestoreErrorFriendly(err, lang));
    }
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore) return;
    try {
      await updateMerchantStoreDetails(activeStore.storeId, {
        storeName: editStoreName,
        ownerName: editOwnerName,
        phone: editStorePhone,
        whatsappNumber: editWhatsappNumber || editStorePhone,
        city: editStoreCity,
        payoutMethod: editPayoutMethod,
        payoutAccount: editPayoutAccount,
        openTime: editOpenTime,
        closeTime: editCloseTime,
        isManuallyClosed: editManuallyClosed,
        workingHours: `${editOpenTime} – ${editCloseTime}`,
        giftWrapEnabled: editGiftWrapEnabled,
        giftWrapType: editGiftWrapType,
        giftWrapPriceUSD:
          editGiftWrapType === 'paid' ? Math.max(0, Number(editGiftWrapPriceUSD) || 0) : 0,
        deliveryFeeUSD: Number(editDeliveryFee) || 0,
        minOrderUSD: Number(editMinOrder) || 0,
        prepSlaMinutes: Math.max(15, Number(editPrepSla) || 45),
        storeRef: activeStore,
      });
      setShowStoreSettings(false);
      setMerchantFeedback(
        lang === 'ar'
          ? 'تم تحديث بيانات المتجر وساعات العمل والتغليف والواتساب.'
          : 'Store hours, WhatsApp, gift wrap & profile updated.'
      );
    } catch (err) {
      setMerchantFeedback(parseFirestoreErrorFriendly(err, lang));
    }
  };

  const handleToggleManualOpenClosed = async () => {
    if (!activeStore) return;
    const nextClosed = !Boolean(activeStore.isManuallyClosed);
    try {
      await updateMerchantStoreDetails(activeStore.storeId, {
        storeName: activeStore.storeName,
        ownerName: activeStore.ownerName,
        phone: activeStore.phone,
        whatsappNumber: activeStore.whatsappNumber || activeStore.phone,
        city: activeStore.city,
        payoutMethod: activeStore.payoutMethod,
        payoutAccount: activeStore.payoutAccount,
        openTime: activeStore.openTime || '09:00',
        closeTime: activeStore.closeTime || '23:00',
        isManuallyClosed: nextClosed,
        storeRef: activeStore,
      });
      setEditManuallyClosed(nextClosed);
      setMerchantFeedback(
        nextClosed
          ? lang === 'ar'
            ? 'تم وضع المتجر كـ «مغلق مؤقتاً» أمام العملاء.'
            : 'Store set to Temporarily Closed.'
          : lang === 'ar'
            ? 'تم فتح المتجر للعملاء حسب أوقات العمل.'
            : 'Store reopened for customers.'
      );
    } catch (err) {
      setMerchantFeedback(parseFirestoreErrorFriendly(err, lang));
    }
  };

  const handleAddStoreAdditional = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore || !newAddonAr.trim()) return;
    const current = activeStore.additionals || [];
    const nextItem: StoreAdditional = {
      id: sanitizeId(`addon-${Date.now()}`),
      titleAr: newAddonAr.trim(),
      titleEn: (newAddonEn.trim() || newAddonAr.trim()).trim(),
      priceUSD: Math.max(0, Number(newAddonPriceUSD) || 0),
      active: true,
    };
    try {
      await updateStoreAdditionals(activeStore, [...current, nextItem]);
      setNewAddonAr('');
      setNewAddonEn('');
      setNewAddonPriceUSD('5');
      setMerchantFeedback(
        lang === 'ar' ? 'تمت إضافة الخيار للزوائد بنجاح.' : 'Store additional item saved.'
      );
    } catch (err) {
      setMerchantFeedback(parseFirestoreErrorFriendly(err, lang));
    }
  };

  const handleToggleStoreAdditional = async (id: string) => {
    if (!activeStore) return;
    const next = (activeStore.additionals || []).map((a) =>
      a.id === id ? { ...a, active: !a.active } : a
    );
    await updateStoreAdditionals(activeStore, next);
  };

  const handleRemoveStoreAdditional = async (id: string) => {
    if (!activeStore) return;
    const next = (activeStore.additionals || []).filter((a) => a.id !== id);
    await updateStoreAdditionals(activeStore, next);
  };

  const handleUploadImage = async (file: File | undefined, target: 'add' | 'edit') => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const compressed = await compressProductImageFile(file);
      if (target === 'add') {
        setImageUrl(compressed);
      } else {
        setEditProdImage(compressed);
      }
      setMerchantFeedback(
        lang === 'ar' ? 'تم رفع وضغط صورة الصنف بنجاح.' : 'Product photo uploaded and optimized.'
      );
    } catch (err) {
      setMerchantFeedback(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRequestSettlementCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore) return;
    await requestSettlementCycleChange({
      store: activeStore,
      requestedCycle,
      note: cycleRequestNote,
    });
    setCycleRequestNote('');
    setMerchantFeedback(
      lang === 'ar'
        ? 'تم إرسال طلب تعديل دورة التسوية بنجاح وبانتظار موافقة المالك.'
        : 'Settlement cycle change request submitted for owner review.'
    );
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore || !storePerms.canManageProducts || activeStore.status === 'banned') return;
    const parsedSizes =
      activeStore.category === 'fashion' || activeStore.category === 'shoes'
        ? sizesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
    const origNum = Number(originalPriceUSD);

    try {
      await addStoreProduct({
        store: activeStore,
        titleAr,
        titleEn: titleEn || titleAr,
        descriptionAr: descAr,
        descriptionEn: descAr,
        priceUSD: Number(priceUSD) || 50,
        ...(origNum > 0 ? { originalPriceUSD: origNum } : {}),
        stockQty: Math.max(0, Number(stockQty) || 0),
        outOfStock: Number(stockQty) === 0,
        imageUrl: imageUrl || PROD_IMAGES[activeStore.category] || PROD_IMAGES.roses,
        audience:
          activeStore.category === 'fashion' || activeStore.category === 'shoes'
            ? audience
            : undefined,
        sizes: parsedSizes,
      });
      setTitleAr('');
      setTitleEn('');
      setDescAr('');
      setOriginalPriceUSD('');
      setStockQty('25');
      setMerchantFeedback(
        lang === 'ar'
          ? `تم نشر المنتج بنجاح في محافظة ${SYRIAN_GOVERNORATES.find((g) => g.id === activeStore.governorateId)?.name.ar}.`
          : 'Product published to your governorate storefront.'
      );
    } catch (err) {
      setMerchantFeedback(parseFirestoreErrorFriendly(err, lang));
    }
  };

  const openEditProductModal = (prod: StoreProduct) => {
    setEditingProduct(prod);
    setEditProdTitleAr(prod.titleAr);
    setEditProdTitleEn(prod.titleEn);
    setEditProdPrice(String(prod.priceUSD));
    setEditProdOriginalPrice(prod.originalPriceUSD ? String(prod.originalPriceUSD) : '');
    setEditProdStock(String(prod.stockQty ?? 25));
    setEditProdOutOfStock(Boolean(prod.outOfStock || prod.stockQty === 0));
    setEditProdImage(prod.imageUrl);
    setEditProdDesc(prod.descriptionAr || '');
  };

  const handleSaveEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !storePerms.canManageProducts) return;
    const origNum = Number(editProdOriginalPrice);
    await updateStoreProduct(editingProduct.productId, {
      titleAr: editProdTitleAr,
      titleEn: editProdTitleEn || editProdTitleAr,
      priceUSD: Number(editProdPrice) || editingProduct.priceUSD,
      originalPriceUSD: origNum > 0 ? origNum : 0,
      stockQty: Math.max(0, Number(editProdStock) || 0),
      outOfStock: editProdOutOfStock || Number(editProdStock) === 0,
      imageUrl: editProdImage || editingProduct.imageUrl,
      descriptionAr: editProdDesc,
      descriptionEn: editProdDesc,
    });
    setEditingProduct(null);
    setMerchantFeedback(
      lang === 'ar'
        ? 'تم تحديث بيانات المنتج والأسعار وحالة التوفر.'
        : 'Product, offer pricing & stock updated.'
    );
  };

  const handleStatusChange = async (order: GiftOrder, status: OrderStatus) => {
    if (status === 'rejected') {
      setRejectTarget(order);
      return;
    }
    const proof =
      status === 'delivered'
        ? proofDraft[order.orderId]?.trim() || `OTP-${Math.floor(1000 + Math.random() * 9000)}`
        : undefined;
    await updateMerchantOrderStatus({
      orderId: order.orderId,
      status,
      courierName: courierDraft[order.orderId] || order.courierName,
      deliveryProof: proof,
    });
    setMerchantFeedback(
      lang === 'ar'
        ? status === 'delivered'
          ? `تم تسليم طلب رقم ${order.orderId}${proof ? ` · إثبات التسليم: ${proof}` : ''}`
          : `تم تحديث حالة الطلب ${order.orderId}`
        : `Order ${order.orderId} updated to ${status}.`
    );
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    await updateMerchantOrderStatus({
      orderId: rejectTarget.orderId,
      status: 'rejected',
      rejectionReason: rejectionReason || 'Out of stock today',
    });
    setRejectTarget(null);
    setRejectionReason('');
  };

  if (!firebaseUser) {
    return (
      <section className="max-w-xl mx-auto px-6 py-12">
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-7 space-y-6 shadow-xs">
          <div className="space-y-1.5 text-center">
            <h1 className="font-display text-3xl font-bold text-[#16241E]">
              {lang === 'ar' ? 'بوابة أصحاب المتاجر السورية' : 'Syrian Merchants Portal'}
            </h1>
            <p className="text-sm text-[#5A6B63]">
              {lang === 'ar'
                ? 'سجّل دخولك عبر Google أو البريد لإدارة متجرك، العروض، الطلبات، وكشوفات الحساب.'
                : 'Sign in with Google or email to manage stores, offers, orders & live payouts.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={authBusy}
            className="w-full py-3 text-sm font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] transition-colors cursor-pointer disabled:opacity-60"
          >
            {lang === 'ar' ? 'الدخول السريع بحساب Google' : 'Continue with Google'}
          </button>

          <div className="relative flex items-center">
            <div className="grow border-t border-[#E2EAE5]" />
            <span className="shrink mx-3 text-[11px] text-[#5A6B63]">
              {lang === 'ar' ? 'أو بالبريد الإلكتروني' : 'Or via Email'}
            </span>
            <div className="grow border-t border-[#E2EAE5]" />
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 bg-[#F3F6F4] rounded-xl">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                authMode === 'login' ? 'bg-[#0D5D43] text-white' : 'text-[#5A6B63]'
              }`}
            >
              {lang === 'ar' ? 'دخول تاجر مسجل' : 'Merchant Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                authMode === 'register' ? 'bg-[#0D5D43] text-white' : 'text-[#5A6B63]'
              }`}
            >
              {lang === 'ar' ? 'إنشاء حساب تاجر جديد' : 'New Merchant Account'}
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
                  placeholder={lang === 'ar' ? 'الاسم الكامل لصاحب المتجر' : 'Owner Full Name'}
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
              placeholder="merchant@store.sy"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 text-sm font-semibold bg-[#16241E] text-white rounded-lg hover:bg-[#243830] cursor-pointer"
            >
              {authBusy
                ? lang === 'ar'
                  ? 'جاري المعالجة...'
                  : 'Processing...'
                : authMode === 'register'
                  ? lang === 'ar'
                    ? 'إنشاء حساب تاجر'
                    : 'Register Merchant Account'
                  : lang === 'ar'
                    ? 'دخول بالإيميل'
                    : 'Sign In'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header & Store Switcher */}
      <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#0D5D43]">
            {lang === 'ar'
              ? 'نظام تشغيل التجار · SYRIANA CADEAU Merchant OS'
              : 'SYRIANA CADEAU · Merchant Operating System'}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#16241E]">
            {activeStore ? activeStore.storeName : profile?.fullName || firebaseUser.email}
          </h1>
          <div className="text-xs text-[#5A6B63]">
            UID: <span className="font-mono-code select-all">{firebaseUser.uid}</span> ·{' '}
            {firebaseUser.email}
            {activeStore && (
              <>
                {' '}
                ·{' '}
                <span className="font-semibold text-[#0D5D43]">
                  {lang === 'ar'
                    ? `دورة التسوية: ${activeStore.settlementCycle === 'monthly' ? 'شهرية' : 'أسبوعية'}`
                    : `Settlement: ${activeStore.settlementCycle || 'weekly'}`}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Strictly SYP & USD Store Accounting Currency Control */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F3F6F4] border border-[#DCE5DF] text-xs">
            <button
              type="button"
              onClick={() => setStoreCurrency('SYP')}
              className={`px-2.5 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                sypOnly || storeCurrency === 'SYP'
                  ? 'bg-[#0D5D43] text-white'
                  : 'text-[#42544C] hover:text-[#16241E]'
              }`}
            >
              {lang === 'ar' ? 'ل.س (SYP)' : 'SYP'}
            </button>
            {!sypOnly && (
              <button
                type="button"
                onClick={() => setStoreCurrency('USD')}
                className={`px-2.5 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                  storeCurrency === 'USD'
                    ? 'bg-[#0D5D43] text-white'
                    : 'text-[#42544C] hover:text-[#16241E]'
                }`}
              >
                USD ($)
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAlertMuted((m) => !m)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border cursor-pointer transition-colors ${
              alertMuted
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-[#EAF4EE] border-[#0D5D43]/30 text-[#0D5D43]'
            }`}
          >
            {alertMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>
              {alertMuted
                ? lang === 'ar'
                  ? 'الصوت مكتوم'
                  : 'Muted'
                : lang === 'ar'
                  ? 'تنبيهات الصوت مفعّلة'
                  : 'Sound On'}
            </span>
          </button>

          {stores.length > 0 && (
            <select
              value={activeStore?.storeId || ''}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="px-3 py-2 text-xs font-semibold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl text-[#16241E]"
            >
              {stores.map((st) => (
                <option key={st.storeId} value={st.storeId}>
                  {st.storeName} (
                  {SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang]})
                </option>
              ))}
            </select>
          )}

          {activeStore && (
            <>
              <button
                type="button"
                onClick={() => setShowStoreSettings((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl text-[#16241E] hover:bg-[#E4EFE9] cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[#0D5D43]" />
                <span>{lang === 'ar' ? 'الساعات والتغليف والإعدادات' : 'Hours, Wrap & Settings'}</span>
              </button>

              {storePerms.canViewFinancials && (
                <button
                  type="button"
                  onClick={() => setShowStatementModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094632] cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'كشف حساب المتجر' : 'Account Statement'}</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setShowAddAnotherStore((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#0D5D43] text-[#0D5D43] rounded-xl hover:bg-[#EAF4EE] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'إضافة متجر جديد' : 'Add Another Store'}</span>
          </button>

          <button
            type="button"
            onClick={() => void logoutUser()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[#DCE5DF] rounded-xl hover:bg-[#F3F6F4] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'خروج' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {sypOnly && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'ar'
              ? `تم إيقاف الدفع والتسوية بالدولار من لوحة التحكم — جميع حسابات ودفعات المتاجر بالليرة السورية فقط (سعر الصرف المعتمد: 1 USD = ${sypRate.toLocaleString()} ل.س).`
              : `USD settlement is paused by management — store accounting is currently SYP-only (Rate: 1 USD = ${sypRate.toLocaleString()} SYP).`}
          </span>
        </div>
      )}

      {/* Real-time Audio Order Notification Toast */}
      {newOrderToast && (
        <div className="p-4 rounded-2xl bg-[#0D5D43] text-white flex items-center justify-between gap-4 shadow-md border-2 border-[#C89D3C]">
          <div className="flex items-center gap-3">
            <BellRing className="w-5 h-5 text-[#F3DF9C] animate-bounce shrink-0" />
            <span className="text-sm font-bold">{newOrderToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setNewOrderToast(null)}
            className="px-3 py-1 text-xs bg-white/15 rounded-lg hover:bg-white/25 cursor-pointer"
          >
            {lang === 'ar' ? 'تمت الرؤية' : 'Dismiss'}
          </button>
        </div>
      )}

      {merchantFeedback && (
        <div className="p-3.5 rounded-xl bg-[#EAF4EE] border border-[#B8DEC7] text-xs text-[#0D5D43] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{merchantFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setMerchantFeedback('')}
            className="text-[#0D5D43] hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Store Registration Form */}
      {(!activeStore || showAddAnotherStore) && (
        <form
          onSubmit={handleRegisterStore}
          className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#141517]">
                {lang === 'ar'
                  ? 'تسجيل متجر في المحافظة المحددة'
                  : 'Register Store in Target Governorate'}
              </h2>
              <p className="text-xs text-[#5B554E]">
                {lang === 'ar'
                  ? 'أكمل البيانات التجارية والتشغيلية ليتمكن المالك أو فريق الإدارة من اعتماد متجرك فوراً.'
                  : 'Complete commercial & operational details for instant admin approval.'}
              </p>
            </div>
            {activeStore && (
              <button
                type="button"
                onClick={() => setShowAddAnotherStore(false)}
                className="p-2 text-[#5B554E] hover:text-[#141517] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم المتجر' : 'Store Name'}
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم الكامل لصاحب المتجر' : 'Owner Full Name'}
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="text"
              value={commercialRegistry}
              onChange={(e) => setCommercialRegistry(e.target.value)}
              placeholder={
                lang === 'ar' ? 'رقم السجل التجاري (اختياري)' : 'Commercial Registry # (optional)'
              }
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="text"
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              placeholder={lang === 'ar' ? 'الرقم الوطني للمالك (اختياري)' : 'Owner National ID'}
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="tel"
              required
              dir="ltr"
              value={storePhone}
              onChange={(e) => setStorePhone(e.target.value)}
              placeholder="+963 9..."
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as StoreCategory)}
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            >
              {(Object.keys(STORE_CATEGORY_LABELS) as StoreCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {STORE_CATEGORY_LABELS[cat][lang]}
                </option>
              ))}
            </select>

            <select
              value={govId}
              onChange={(e) => setGovId(e.target.value)}
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            >
              {SYRIAN_GOVERNORATES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name[lang]}
                </option>
              ))}
            </select>

            {selectedGov.cities.length > 0 ? (
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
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
                placeholder={lang === 'ar' ? 'المدينة / الحي' : 'City / District'}
                className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              />
            )}

            <select
              value={payoutMethod}
              onChange={(e) => setPayoutMethod(e.target.value as 'iban' | 'sham_cash')}
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            >
              <option value="sham_cash">
                {lang === 'ar' ? 'شام كاش (Sham Cash)' : 'Sham Cash'}
              </option>
              <option value="iban">
                {lang === 'ar' ? 'تحويل بنكي / IBAN' : 'Bank Account / IBAN'}
              </option>
            </select>

            <input
              type="text"
              required
              dir="ltr"
              value={payoutAccount}
              onChange={(e) => setPayoutAccount(e.target.value)}
              placeholder={
                payoutMethod === 'iban'
                  ? 'SY / QAR IBAN Account...'
                  : 'Sham Cash Wallet / Phone'
              }
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg font-mono-code"
            />
            <input
              type="tel"
              dir="ltr"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder={lang === 'ar' ? 'واتساب خدمة العملاء (+963...)' : 'WhatsApp (+963...)'}
              className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[#5B554E] mb-0.5">
                  {lang === 'ar' ? 'وقت الفتح' : 'Open Time'}
                </label>
                <input
                  type="time"
                  value={openTime}
                  onChange={(e) => setOpenTime(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#5B554E] mb-0.5">
                  {lang === 'ar' ? 'وقت الإغلاق' : 'Close Time'}
                </label>
                <input
                  type="time"
                  value={closeTime}
                  onChange={(e) => setCloseTime(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={giftWrapEnabled ? giftWrapType : 'none'}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === 'none') {
                    setGiftWrapEnabled(false);
                  } else {
                    setGiftWrapEnabled(true);
                    setGiftWrapType(v as 'free' | 'paid');
                  }
                }}
                className="col-span-2 px-2.5 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              >
                <option value="free">{lang === 'ar' ? 'تغليف هدايا مجاني' : 'Free Gift Wrap'}</option>
                <option value="paid">{lang === 'ar' ? 'تغليف هدايا مدفوع' : 'Paid Gift Wrap'}</option>
                <option value="none">{lang === 'ar' ? 'بدون تغليف خاص' : 'No Special Wrap'}</option>
              </select>
              <input
                type="number"
                min="0"
                step="0.5"
                disabled={!giftWrapEnabled || giftWrapType !== 'paid'}
                value={giftWrapPriceUSD}
                onChange={(e) => setGiftWrapPriceUSD(e.target.value)}
                placeholder="$"
                className="px-2.5 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg disabled:opacity-40"
                title={lang === 'ar' ? 'سعر التغليف ($)' : 'Wrap Price USD'}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min="0"
                step="0.5"
                value={deliveryFeeUSD}
                onChange={(e) => setDeliveryFeeUSD(e.target.value)}
                placeholder={lang === 'ar' ? 'توصيل $' : 'Deliv $'}
                className="px-2.5 py-2.5 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                title={lang === 'ar' ? 'رسوم التوصيل ($)' : 'Delivery Fee USD'}
              />
              <input
                type="number"
                min="0"
                value={minOrderUSD}
                onChange={(e) => setMinOrderUSD(e.target.value)}
                placeholder={lang === 'ar' ? 'حد أدنى $' : 'Min $'}
                className="px-2.5 py-2.5 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                title={lang === 'ar' ? 'الحد الأدنى للطلب ($)' : 'Min Order USD'}
              />
              <input
                type="number"
                min="15"
                value={prepSlaMinutes}
                onChange={(e) => setPrepSlaMinutes(e.target.value)}
                placeholder="SLA min"
                className="px-2.5 py-2.5 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                title={lang === 'ar' ? 'مهلة التجهيز (دقيقة)' : 'Prep SLA Minutes'}
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-3 text-sm font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] cursor-pointer"
          >
            {lang === 'ar' ? 'إرسال طلب تسجيل المتجر' : 'Submit Store Registration'}
          </button>
        </form>
      )}

      {activeStore && (
        <>
          {activeStore.status === 'banned' && (
            <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-400 text-red-900 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-base">
                <AlertTriangle className="w-5 h-5 text-red-700 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'تم حظر وطرد هذا المتجر من التطبيق لمخالفة سياسة المتجر'
                    : 'This store has been banned/expelled from the marketplace for policy violations'}
                </span>
              </div>
              {activeStore.banReason && (
                <p className="text-xs font-medium">
                  {lang === 'ar' ? `السبب المسجل: ${activeStore.banReason}` : `Reason: ${activeStore.banReason}`}
                </p>
              )}
            </div>
          )}

          {/* Store Settings Editor (Hours, Manual Open/Close, WhatsApp, Gift Wrap) */}
          {showStoreSettings && (
            <form
              onSubmit={handleSaveStoreSettings}
              className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#16241E]">
                  {lang === 'ar'
                    ? 'تعديل بيانات المتجر وساعات الفتح والإغلاق والتغليف والواتساب'
                    : 'Store Profile, Open/Close Hours, Gift Wrap & WhatsApp'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowStoreSettings(false)}
                  className="text-xs text-[#5A6B63] hover:text-[#16241E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={editStoreName}
                  onChange={(e) => setEditStoreName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم المتجر' : 'Store Name'}
                  className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
                <input
                  type="text"
                  required
                  value={editOwnerName}
                  onChange={(e) => setEditOwnerName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم المالك' : 'Owner Name'}
                  className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={editStorePhone}
                  onChange={(e) => setEditStorePhone(e.target.value)}
                  placeholder={lang === 'ar' ? 'الهاتف' : 'Phone'}
                  className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={editWhatsappNumber}
                  onChange={(e) => setEditWhatsappNumber(e.target.value)}
                  placeholder={lang === 'ar' ? 'واتساب المتجر (+963...)' : 'Store WhatsApp'}
                  className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
                <input
                  type="text"
                  required
                  value={editStoreCity}
                  onChange={(e) => setEditStoreCity(e.target.value)}
                  placeholder={lang === 'ar' ? 'المدينة' : 'City'}
                  className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
                <select
                  value={editPayoutMethod}
                  onChange={(e) => setEditPayoutMethod(e.target.value as 'iban' | 'sham_cash')}
                  className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                >
                  <option value="sham_cash">Sham Cash</option>
                  <option value="iban">IBAN / Bank</option>
                </select>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={editPayoutAccount}
                  onChange={(e) => setEditPayoutAccount(e.target.value)}
                  placeholder={lang === 'ar' ? 'حساب التحويل' : 'Payout Account'}
                  className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-mono-code"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#5A6B63] mb-0.5">
                      {lang === 'ar' ? 'الفتح (توقيت سوريا)' : 'Open Time'}
                    </label>
                    <input
                      type="time"
                      value={editOpenTime}
                      onChange={(e) => setEditOpenTime(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#5A6B63] mb-0.5">
                      {lang === 'ar' ? 'الإغلاق (توقيت سوريا)' : 'Close Time'}
                    </label>
                    <input
                      type="time"
                      value={editCloseTime}
                      onChange={(e) => setEditCloseTime(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 items-end">
                  <div className="col-span-2">
                    <label className="block text-[10px] text-[#5A6B63] mb-0.5">
                      {lang === 'ar' ? 'خيار تغليف الهدايا للعميل' : 'Customer Gift Wrap'}
                    </label>
                    <select
                      value={editGiftWrapEnabled ? editGiftWrapType : 'none'}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === 'none') {
                          setEditGiftWrapEnabled(false);
                        } else {
                          setEditGiftWrapEnabled(true);
                          setEditGiftWrapType(v as 'free' | 'paid');
                        }
                      }}
                      className="w-full px-2.5 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    >
                      <option value="free">{lang === 'ar' ? 'تغليف مجاني' : 'Free Wrap'}</option>
                      <option value="paid">{lang === 'ar' ? 'تغليف مدفوع' : 'Paid Wrap'}</option>
                      <option value="none">{lang === 'ar' ? 'غير مفعّل' : 'Disabled'}</option>
                    </select>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    disabled={!editGiftWrapEnabled || editGiftWrapType !== 'paid'}
                    value={editGiftWrapPriceUSD}
                    onChange={(e) => setEditGiftWrapPriceUSD(e.target.value)}
                    placeholder="$"
                    className="px-2.5 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl disabled:opacity-40"
                    title={lang === 'ar' ? 'سعر التغليف ($)' : 'Wrap Fee ($)'}
                  />
                </div>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={editDeliveryFee}
                  onChange={(e) => setEditDeliveryFee(e.target.value)}
                  placeholder={lang === 'ar' ? 'رسوم التوصيل ($)' : 'Delivery Fee USD'}
                  className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={editMinOrder}
                    onChange={(e) => setEditMinOrder(e.target.value)}
                    placeholder={lang === 'ar' ? 'الحد الأدنى $' : 'Min Order $'}
                    className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                  />
                  <input
                    type="number"
                    min="15"
                    value={editPrepSla}
                    onChange={(e) => setEditPrepSla(e.target.value)}
                    placeholder={lang === 'ar' ? 'التجهيز (د)' : 'SLA min'}
                    className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                  />
                </div>
                <label className="flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl bg-amber-50 border border-amber-200 text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editManuallyClosed}
                    onChange={(e) => setEditManuallyClosed(e.target.checked)}
                    className="accent-amber-700"
                  />
                  <span>
                    {lang === 'ar' ? 'إغلاق المتجر مؤقتاً الآن' : 'Manually Close Store Now'}
                  </span>
                </label>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'حفظ كافة إعدادات المتجر' : 'Save Store Settings'}
              </button>
            </form>
          )}

          {/* Approval, Live Open/Closed Status & Permissions Banner */}
          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <StoreIcon className="w-5 h-5 text-[#0D5D43]" />
                <span className="font-bold text-base text-[#16241E]">{activeStore.storeName}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    activeStore.status === 'approved'
                      ? 'bg-[#EAF4EE] text-[#0D5D43]'
                      : activeStore.status === 'suspended' || activeStore.status === 'banned'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {activeStore.status === 'approved'
                    ? lang === 'ar'
                      ? 'معتمد ونشط'
                      : 'Approved & Active'
                    : activeStore.status === 'banned'
                      ? lang === 'ar'
                        ? 'محظور لمخالفة السياسة'
                        : 'Banned'
                      : activeStore.status === 'suspended'
                        ? lang === 'ar'
                          ? 'موقوف مؤقتاً'
                          : 'Suspended'
                        : lang === 'ar'
                          ? 'بانتظار الاعتماد'
                          : 'Pending Approval'}
                </span>
                {activeOpenStatus && (
                  <button
                    type="button"
                    onClick={() => void handleToggleManualOpenClosed()}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer border ${
                      activeOpenStatus.isOpen
                        ? 'bg-[#EAF4EE] text-[#0D5D43] border-[#0D5D43]/30'
                        : 'bg-amber-50 text-amber-800 border-amber-300'
                    }`}
                    title={lang === 'ar' ? 'اضغط لتبديل الفتح/الإغلاق المؤقت' : 'Click to toggle open/closed'}
                  >
                    {lang === 'ar' ? activeOpenStatus.statusLabelAr : activeOpenStatus.statusLabelEn}
                  </button>
                )}
              </div>
              <div className="text-xs text-[#5A6B63] flex flex-wrap items-center gap-3">
                <span>
                  {SYRIAN_GOVERNORATES.find((g) => g.id === activeStore.governorateId)?.name[lang]} ·{' '}
                  {activeStore.city}
                </span>
                <span>•</span>
                <span>{STORE_CATEGORY_LABELS[activeStore.category][lang]}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#C4922A]" />
                  {activeStore.openTime || '09:00'} – {activeStore.closeTime || '23:00'}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-[#0D5D43]">
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span dir="ltr">{activeStore.whatsappNumber || activeStore.phone}</span>
                </span>
                <span>•</span>
                <span>
                  {activeStore.payoutMethod === 'iban' ? 'IBAN' : 'Sham Cash'}:{' '}
                  <span className="font-mono-code">{activeStore.payoutAccount}</span>
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              {[
                [storePerms.canReceiveOrders, lang === 'ar' ? 'استلام طلبات' : 'Receive'],
                [storePerms.canRejectOrders, lang === 'ar' ? 'رفض طلبات' : 'Reject'],
                [storePerms.canDeliverOrders, lang === 'ar' ? 'تسليم طلبات' : 'Deliver'],
                [storePerms.canManageProducts, lang === 'ar' ? 'إدارة المنتجات والعروض' : 'Products'],
                [storePerms.canViewFinancials, lang === 'ar' ? 'الحسابات والدفعات' : 'Financials'],
              ].map(([allowed, label], idx) => (
                <span
                  key={idx}
                  className={`px-2 py-0.5 rounded-full font-bold ${
                    allowed ? 'bg-[#EAF4EE] text-[#0D5D43]' : 'bg-[#F3F6F4] text-[#9AA5A0] line-through'
                  }`}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* 5 Automated Financial KPI Cards (Strictly SYP & USD) */}
          {storePerms.canViewFinancials ? (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 shadow-xs">
                <div className="text-[11px] text-[#5A6B63]">
                  {lang === 'ar' ? 'الطلبات المسلّمة / المقبولة' : 'Delivered / Active'}
                </div>
                <div className="text-2xl font-bold text-[#16241E] mt-1 tabular-nums">
                  {financialSummary.deliveredCount} / {financialSummary.completedCount}
                </div>
                <div className="text-[10px] text-amber-700 mt-0.5">
                  {storeOrders.filter((o) => o.status === 'pending_merchant').length}{' '}
                  {lang === 'ar' ? 'بانتظار الرد' : 'pending'}
                </div>
              </div>
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 shadow-xs">
                <div className="text-[11px] text-[#5A6B63]">
                  {lang === 'ar' ? 'إجمالي مبيعاتك (كم بعت)' : 'Gross Sales'}
                </div>
                <div className="text-lg font-bold text-[#16241E] mt-1 tabular-nums">
                  {fmtStore(financialSummary.grossSalesUSD)}
                </div>
                {fmtSecondaryStore(financialSummary.grossSalesUSD) && (
                  <div className="text-[10px] text-[#5A6B63] tabular-nums">
                    {fmtSecondaryStore(financialSummary.grossSalesUSD)}
                  </div>
                )}
              </div>
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 shadow-xs">
                <div className="text-[11px] text-[#5A6B63]">
                  {lang === 'ar' ? 'العمولة المخصومة' : 'Deducted Commission'}
                </div>
                <div className="text-lg font-bold text-amber-800 mt-1 tabular-nums">
                  -{fmtStore(financialSummary.commissionDeductedUSD)}
                </div>
                {fmtSecondaryStore(financialSummary.commissionDeductedUSD) && (
                  <div className="text-[10px] text-[#5A6B63] tabular-nums">
                    -{fmtSecondaryStore(financialSummary.commissionDeductedUSD)}
                  </div>
                )}
              </div>
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 shadow-xs">
                <div className="text-[11px] text-[#5A6B63]">
                  {lang === 'ar' ? 'كم لك بعد العمولة (الصافي)' : 'Net Earned (After Fee)'}
                </div>
                <div className="text-lg font-bold text-[#0D5D43] mt-1 tabular-nums">
                  {fmtStore(financialSummary.netEarningsUSD)}
                </div>
                {fmtSecondaryStore(financialSummary.netEarningsUSD) && (
                  <div className="text-[10px] text-[#0D5D43]/80 tabular-nums">
                    {fmtSecondaryStore(financialSummary.netEarningsUSD)}
                  </div>
                )}
              </div>
              <div className="bg-[#EAF4EE] border border-[#0D5D43]/25 rounded-2xl p-4 shadow-xs">
                <div className="text-[11px] text-[#0D5D43] font-semibold">
                  {lang === 'ar' ? 'كم باقي لك الآن' : 'Remaining Balance'}
                </div>
                <div className="text-lg font-bold text-[#0D5D43] mt-1 tabular-nums">
                  {fmtStore(financialSummary.remainingBalanceUSD)}
                </div>
                <div className="text-[10px] text-[#42544C] mt-0.5 tabular-nums">
                  {lang === 'ar' ? 'اندفع لك:' : 'Paid to you:'}{' '}
                  {fmtStore(financialSummary.totalReceivedUSD)}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'صلاحية الاطلاع على الحسابات والمستحقات المالية مقيّدة حالياً لهذا المتجر من قبل الإدارة.'
                  : 'Financial & payout ledger access is currently restricted for this store by Operations.'}
              </span>
            </div>
          )}

          {/* Orders & Fulfillment Section */}
          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#16241E]">
                  {lang === 'ar'
                    ? `طلبات المتجر وتجهيز الهدايا (${storeOrders.length})`
                    : `Store Orders & Delivery Tracking (${storeOrders.length})`}
                </h2>
                <p className="text-xs text-[#5A6B63]">
                  {lang === 'ar'
                    ? 'اقبل الطلب، تابع التجهيز والمندوب، وسجّل إثبات التسليم ليظهر فوراً «تم تسليم طلب رقم ...».'
                    : 'Accept or reject orders, assign courier, and confirm delivery with OTP/proof.'}
                </p>
              </div>
            </div>

            {storeOrders.length === 0 ? (
              <p className="text-sm text-[#5A6B63] py-6 text-center">
                {lang === 'ar'
                  ? 'لا توجد طلبات واردة لهذا المتجر بعد.'
                  : 'No orders received for this store yet.'}
              </p>
            ) : (
              <div className="space-y-4">
                {storeOrders.map((order) => (
                  <div
                    key={order.orderId}
                    className={`p-5 rounded-2xl border space-y-4 ${
                      order.status === 'pending_merchant'
                        ? 'bg-amber-50/40 border-amber-300'
                        : order.status === 'delivered'
                          ? 'bg-[#F4FAF6] border-[#0D5D43]/30'
                          : 'bg-[#FAFCFB] border-[#DCE5DF]'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-code text-xs font-bold text-[#0D5D43]">
                            {order.orderId}
                          </span>
                          <span className="font-mono-code text-[11px] text-[#5A6B63]">
                            {formatTimestampDateTime(order.createdAt, lang)}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-[#DCE5DF] font-semibold">
                            {order.status}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EAF4EE] text-[#0D5D43] font-semibold">
                            {order.paymentStatus === 'sandbox_test'
                              ? 'Sandbox'
                              : lang === 'ar'
                                ? 'مدفوع إلكترونياً'
                                : 'Paid Online'}
                          </span>
                        </div>

                        {/* Explicit Delivered Stamp */}
                        {order.status === 'delivered' && (
                          <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0D5D43] text-white text-xs font-bold">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>
                              {lang === 'ar'
                                ? `تم تسليم طلب رقم ${order.orderId}`
                                : `Delivered Order #${order.orderId}`}
                            </span>
                            <span className="text-[#D6EDE2] font-normal font-mono-code">
                              ({formatTimestampDateTime(order.updatedAt || order.createdAt, lang)})
                            </span>
                            {order.deliveryProof && (
                              <span className="px-2 py-0.5 rounded bg-white/15 font-mono-code text-[11px]">
                                {order.deliveryProof}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="font-bold text-sm text-[#16241E]">{order.itemSummary}</div>
                        <div className="text-xs text-[#5A6B63]">
                          {lang === 'ar' ? 'المستلم:' : 'Recipient:'} {order.recipientName} (
                          <span dir="ltr">{order.recipientPhone}</span>) · {order.recipientAddress}
                        </div>
                        {(order.deliverySlot || order.deliveryDate || order.luxuryWrap) && (
                          <div className="text-xs text-[#0D5D43] flex flex-wrap items-center gap-1.5">
                            <Gift className="w-3.5 h-3.5 text-[#C4922A]" />
                            <span>
                              {order.deliverySlot ||
                                `${order.deliveryDate || ''} ${order.deliveryTimeSlot || ''}`}
                              {order.luxuryWrap
                                ? order.giftWrapFeeUSD && order.giftWrapFeeUSD > 0
                                  ? lang === 'ar'
                                    ? ` · تغليف مدفوع (+${fmtStore(order.giftWrapFeeUSD)})`
                                    : ` · Paid Wrap (+${fmtStore(order.giftWrapFeeUSD)})`
                                  : lang === 'ar'
                                    ? ' · تغليف مجاني فاخر'
                                    : ' · Free Luxury Wrap'
                                : ''}
                            </span>
                            {order.isStoreClosedAtOrder && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                                {lang === 'ar' ? 'طُلب خارج أوقات الدوام' : 'Placed while closed'}
                              </span>
                            )}
                          </div>
                        )}
                        {order.selectedAdditionals && order.selectedAdditionals.length > 0 && (
                          <div className="text-xs text-[#16241E] bg-[#EAF4EE] px-2.5 py-1 rounded-lg">
                            <strong>{lang === 'ar' ? 'الزوائد المطلوبة:' : 'Additionals:'}</strong>{' '}
                            {order.selectedAdditionals
                              .map(
                                (a) =>
                                  `${lang === 'ar' ? a.titleAr : a.titleEn} (${fmtStore(a.priceUSD)})`
                              )
                              .join(' · ')}
                          </div>
                        )}
                        {order.cardMessage && (
                          <div className="text-xs text-[#0D5D43]">
                            {lang === 'ar' ? 'رسالة البطاقة:' : 'Card Message:'} “
                            {order.cardMessage}”
                          </div>
                        )}
                      </div>

                      {storePerms.canViewFinancials && (
                        <div className="text-end shrink-0 space-y-1">
                          <div className="text-xs text-[#5A6B63] tabular-nums">
                            {lang === 'ar' ? 'قيمة الطلب:' : 'Subtotal:'}{' '}
                            {fmtStore(order.subtotalUSD)}
                          </div>
                          <div className="text-[11px] text-[#7D756C] tabular-nums">
                            {lang === 'ar'
                              ? `عمولة المتجر (${order.merchantFeePct ?? 3}%):`
                              : `Merchant Fee (${order.merchantFeePct ?? 3}%):`}{' '}
                            -
                            {fmtStore(
                              order.merchantFeeUSD ??
                                Math.max(0, order.subtotalUSD - order.merchantNetUSD)
                            )}
                          </div>
                          <div className="text-base font-bold text-[#0D5D43] tabular-nums">
                            {lang === 'ar' ? 'صافي المتجر:' : 'Net Due:'}{' '}
                            {fmtStore(order.merchantNetUSD)}
                          </div>
                        </div>
                      )}
                    </div>

                    {order.status !== 'delivered' &&
                      order.status !== 'rejected' &&
                      order.status !== 'cancelled' && (
                      <div className="pt-3 border-t border-[#E6ECE8] flex flex-wrap items-center gap-2">
                        {storePerms.canDeliverOrders && (
                          <>
                            <input
                              type="text"
                              value={courierDraft[order.orderId] ?? order.courierName ?? ''}
                              onChange={(e) =>
                                setCourierDraft((prev) => ({
                                  ...prev,
                                  [order.orderId]: e.target.value,
                                }))
                              }
                              placeholder={lang === 'ar' ? 'اسم المندوب...' : 'Courier name...'}
                              className="px-3 py-1.5 text-xs bg-white border border-[#DCE5DF] rounded-lg w-40"
                            />
                            <input
                              type="text"
                              value={proofDraft[order.orderId] ?? ''}
                              onChange={(e) =>
                                setProofDraft((prev) => ({
                                  ...prev,
                                  [order.orderId]: e.target.value,
                                }))
                              }
                              placeholder={
                                lang === 'ar'
                                  ? 'رمز OTP / إثبات التسليم'
                                  : 'Delivery OTP / Proof'
                              }
                              className="px-3 py-1.5 text-xs bg-white border border-[#DCE5DF] rounded-lg w-44 font-mono-code"
                            />
                          </>
                        )}

                        {order.status === 'pending_merchant' && (
                          <>
                            {storePerms.canReceiveOrders && (
                              <button
                                type="button"
                                onClick={() => void handleStatusChange(order, 'accepted')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'استلام وقبول الطلب' : 'Accept Order'}</span>
                              </button>
                            )}
                            {storePerms.canRejectOrders && (
                              <button
                                type="button"
                                onClick={() => void handleStatusChange(order, 'rejected')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-red-50 text-red-700 border border-red-200 rounded-lg cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'رفض الطلب' : 'Reject'}</span>
                              </button>
                            )}
                          </>
                        )}

                        {storePerms.canDeliverOrders && order.status === 'accepted' && (
                          <button
                            type="button"
                            onClick={() => void handleStatusChange(order, 'preparing')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg cursor-pointer"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'بدء التحضير' : 'Start Preparing'}</span>
                          </button>
                        )}

                        {storePerms.canDeliverOrders &&
                          (order.status === 'accepted' || order.status === 'preparing') && (
                            <button
                              type="button"
                              onClick={() => void handleStatusChange(order, 'out_for_delivery')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-amber-600 text-white rounded-lg cursor-pointer"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'ar' ? 'الطلب في طريق التوصيل' : 'Out for Delivery'}
                              </span>
                            </button>
                          )}

                        {storePerms.canDeliverOrders && order.status === 'out_for_delivery' && (
                          <button
                            type="button"
                            onClick={() => void handleStatusChange(order, 'delivered')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'ar' ? 'تأكيد التسليم وإرفاق الإثبات' : 'Confirm Delivered'}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Products Catalog, Offer Pricing (Before/After) & Out-of-Stock Management */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-2xl font-bold text-[#16241E]">
                {lang === 'ar' ? 'إضافة منتج جديد مع تسعير العروض' : 'Add Product & Promo Pricing'}
              </h2>
              {!activeStore.canPublishProducts && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  {lang === 'ar'
                    ? 'متجرك بانتظار اعتماد الإدارة لتفعيل نشر المنتجات للعملاء.'
                    : 'Your store awaits admin approval to publish live products.'}
                </div>
              )}
              {!storePerms.canManageProducts && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {lang === 'ar'
                    ? 'صلاحية إضافة وتعديل المنتجات موقوفة حالياً لهذا المتجر.'
                    : 'Product management is currently disabled for this store.'}
                </div>
              )}

              <form onSubmit={handleAddProduct} className="space-y-3">
                <input
                  type="text"
                  required
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم المنتج بالعربية' : 'Product Title (Arabic)'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم المنتج بالإنجليزية' : 'Product Title (English)'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <textarea
                  rows={2}
                  value={descAr}
                  onChange={(e) => setDescAr(e.target.value)}
                  placeholder={lang === 'ar' ? 'وصف قصير للهدية' : 'Short gift description'}
                  className="w-full px-3.5 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5A6B63] mb-1">
                      {lang === 'ar' ? 'السعر الحالي / بعد العرض ($)' : 'Sale / Current ($)'}
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="0.5"
                      value={priceUSD}
                      onChange={(e) => setPriceUSD(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5A6B63] mb-1">
                      {lang === 'ar' ? 'السعر قبل العرض (اختياري)' : 'Before Offer ($)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={originalPriceUSD}
                      onChange={(e) => setOriginalPriceUSD(e.target.value)}
                      placeholder="120"
                      className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5A6B63] mb-1">
                      {lang === 'ar' ? 'الكمية بالمخزون' : 'Stock Qty'}
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={stockQty}
                      onChange={(e) => setStockQty(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                    />
                  </div>
                </div>

                {Number(originalPriceUSD) > Number(priceUSD) && Number(priceUSD) > 0 && (
                  <div className="text-xs font-bold text-[#0D5D43] bg-[#EAF4EE] px-3 py-1.5 rounded-lg">
                    {lang === 'ar'
                      ? `معاينة العرض: خصم ${Math.round(((Number(originalPriceUSD) - Number(priceUSD)) / Number(originalPriceUSD)) * 100)}% (من $${originalPriceUSD} إلى $${priceUSD})`
                      : `Offer Preview: -${Math.round(((Number(originalPriceUSD) - Number(priceUSD)) / Number(originalPriceUSD)) * 100)}% off`}
                  </div>
                )}

                {(activeStore.category === 'fashion' || activeStore.category === 'shoes') && (
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={audience}
                      onChange={(e) => setAudience(e.target.value as AudienceType)}
                      className="px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                    >
                      <option value="unisex">{lang === 'ar' ? 'الجميع' : 'Unisex'}</option>
                      <option value="men">{lang === 'ar' ? 'رجالي' : 'Men'}</option>
                      <option value="women">{lang === 'ar' ? 'نسائي' : 'Women'}</option>
                      <option value="kids">{lang === 'ar' ? 'أطفال' : 'Kids'}</option>
                    </select>
                    <input
                      type="text"
                      value={sizesText}
                      onChange={(e) => setSizesText(e.target.value)}
                      placeholder="S, M, L, XL"
                      className="px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-[10px] font-semibold text-[#5A6B63]">
                    {lang === 'ar'
                      ? 'صورة الصنف (رفع مباشر من الجهاز أو اختيار جاهز أو رابط)'
                      : 'Product Photo (Upload File, Choose Preset, or URL)'}
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#EAF4EE] border border-[#0D5D43]/30 text-xs font-bold text-[#0D5D43] cursor-pointer hover:bg-[#D9ECE2]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingImage
                          ? lang === 'ar'
                            ? 'جاري التحميل...'
                            : 'Uploading...'
                          : lang === 'ar'
                            ? 'تحميل صورة من جهازك'
                            : 'Upload Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => void handleUploadImage(e.target.files?.[0], 'add')}
                      />
                    </label>
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt="preview"
                        className="w-10 h-10 rounded-lg object-cover border border-[#DCE5DF]"
                      />
                    )}
                  </div>
                  <select
                    value={PRESET_PRODUCT_IMAGES.some((p) => p.url === imageUrl) ? imageUrl : ''}
                    onChange={(e) => {
                      if (e.target.value) setImageUrl(e.target.value);
                    }}
                    className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  >
                    <option value="">{lang === 'ar' ? 'أو اختر صورة مقترحة من المعرض' : 'Or choose gallery preset'}</option>
                    {PRESET_PRODUCT_IMAGES.map((img) => (
                      <option key={img.label} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... or uploaded image"
                    className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg font-mono-code"
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    !activeStore.canPublishProducts ||
                    !storePerms.canManageProducts ||
                    activeStore.status === 'banned'
                  }
                  className="w-full py-3 text-sm font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] cursor-pointer disabled:opacity-50"
                >
                  {lang === 'ar' ? 'نشر الصنف في المتجر' : 'Publish Product'}
                </button>
              </form>

              {/* Merchant Store Additionals (الزوائد) Manager */}
              <div className="pt-4 border-t border-[#E6ECE8] space-y-3">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#16241E]">
                  <Sparkles className="w-4 h-4 text-[#C4922A]" />
                  <span>
                    {lang === 'ar'
                      ? 'الزوائد والإضافات السريعة (تظهر للعميل قبل الدفع)'
                      : 'Store Additionals (Shown before checkout)'}
                  </span>
                </div>
                <form onSubmit={handleAddStoreAdditional} className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={newAddonAr}
                    onChange={(e) => setNewAddonAr(e.target.value)}
                    placeholder={lang === 'ar' ? 'إضافة (مثلاً: بالون)' : 'Additional AR'}
                    className="col-span-2 px-2.5 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={newAddonPriceUSD}
                    onChange={(e) => setNewAddonPriceUSD(e.target.value)}
                    placeholder="$"
                    className="px-2.5 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />
                  <input
                    type="text"
                    value={newAddonEn}
                    onChange={(e) => setNewAddonEn(e.target.value)}
                    placeholder={lang === 'ar' ? 'الاسم بالإنجليزية (اختياري)' : 'English label'}
                    className="col-span-2 px-2.5 py-1.5 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg cursor-pointer"
                  >
                    {lang === 'ar' ? '+ إضافة' : '+ Add'}
                  </button>
                </form>

                {(activeStore.additionals || []).length > 0 && (
                  <div className="space-y-1.5">
                    {(activeStore.additionals || []).map((addon) => (
                      <div
                        key={addon.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#FAFCFB] border border-[#DCE5DF] text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => void handleToggleStoreAdditional(addon.id)}
                          className={`flex-1 text-start truncate cursor-pointer ${
                            addon.active ? 'font-bold text-[#16241E]' : 'line-through text-[#9AA5A0]'
                          }`}
                        >
                          {lang === 'ar' ? addon.titleAr : addon.titleEn} · {fmtStore(addon.priceUSD)}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveStoreAdditional(addon.id)}
                          className="text-red-600 hover:bg-red-50 p-1 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-2xl font-bold text-[#16241E]">
                {lang === 'ar'
                  ? `المنتجات والأسعار والمخزون (${storeProducts.length})`
                  : `Catalog, Offers & Stock (${storeProducts.length})`}
              </h2>
              {storeProducts.length === 0 ? (
                <p className="text-sm text-[#5A6B63] py-6 text-center">
                  {lang === 'ar' ? 'لم تقم بإضافة منتجات بعد.' : 'No products added yet.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {storeProducts.map((prod) => {
                    const isOut = Boolean(prod.outOfStock || prod.stockQty === 0);
                    const lowStock = !isOut && (prod.stockQty ?? 25) <= 5;
                    const hasOffer = Boolean(prod.originalPriceUSD && prod.originalPriceUSD > prod.priceUSD);
                    const discountPct = hasOffer
                      ? Math.round(((prod.originalPriceUSD! - prod.priceUSD) / prod.originalPriceUSD!) * 100)
                      : 0;

                    return (
                      <div
                        key={prod.productId}
                        className={`p-3.5 rounded-xl border flex gap-3 ${
                          isOut ? 'border-red-200 bg-red-50/40' : 'border-[#DCE5DF] bg-[#FAFCFB]'
                        }`}
                      >
                        <img
                          src={prod.imageUrl}
                          alt={prod.titleAr}
                          className={`w-16 h-16 rounded-lg object-cover shrink-0 ${isOut ? 'grayscale opacity-70' : ''}`}
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="text-sm font-bold text-[#16241E] truncate">
                            {lang === 'ar' ? prod.titleAr : prod.titleEn}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-bold text-[#0D5D43] tabular-nums">
                              {fmtStore(prod.priceUSD)}
                            </span>
                            {hasOffer && (
                              <>
                                <span className="line-through text-[#5A6B63] text-[11px] tabular-nums">
                                  {fmtStore(prod.originalPriceUSD!)}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-[#C89D3C]/20 text-[#78520E] text-[10px] font-bold">
                                  -{discountPct}%
                                </span>
                              </>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isOut ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                                <PackageX className="w-3 h-3" />
                                {lang === 'ar' ? 'نفذت الكمية · Out of Stock' : 'Out of Stock'}
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  lowStock
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : 'bg-[#EAF4EE] text-[#0D5D43]'
                                }`}
                              >
                                {lowStock && <AlertTriangle className="w-3 h-3" />}
                                {lang === 'ar' ? 'المخزون:' : 'Stock:'} {prod.stockQty ?? 25}
                              </span>
                            )}
                          </div>

                          {storePerms.canManageProducts && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => openEditProductModal(prod)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white border border-[#DCE5DF] rounded-md hover:bg-[#F3F6F4] cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'تعديل' : 'Edit'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateStoreProduct(prod.productId, { outOfStock: !isOut })
                                }
                                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                                  isOut
                                    ? 'bg-[#EAF4EE] text-[#0D5D43] border-[#0D5D43]/30'
                                    : 'bg-red-50 text-red-700 border-red-200'
                                }`}
                              >
                                <PackageX className="w-3 h-3" />
                                <span>
                                  {isOut
                                    ? lang === 'ar'
                                      ? 'إعادة التوفر'
                                      : 'Restock'
                                    : lang === 'ar'
                                      ? 'نفذت الكمية'
                                      : 'Out of Stock'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateStoreProduct(prod.productId, { active: !prod.active })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white border border-[#DCE5DF] rounded-md hover:bg-[#F3F6F4] cursor-pointer"
                              >
                                {prod.active ? (
                                  <Eye className="w-3 h-3 text-[#0D5D43]" />
                                ) : (
                                  <EyeOff className="w-3 h-3 text-[#5A6B63]" />
                                )}
                                <span>
                                  {prod.active
                                    ? lang === 'ar'
                                      ? 'مرئي'
                                      : 'Active'
                                    : lang === 'ar'
                                      ? 'مخفي'
                                      : 'Hidden'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteStoreProduct(prod.productId)}
                                className="p-1 text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Settlement Cycle Governance & Detailed Payout History with Date/Time/Method */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-[#0D5D43]" />
                <h2 className="font-display text-xl font-bold text-[#16241E]">
                  {lang === 'ar'
                    ? 'دورة تسوية مستحقات المتجر'
                    : 'Merchant Settlement Cycle'}
                </h2>
              </div>
              <div className="p-3.5 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/20 text-xs flex items-center justify-between">
                <span className="font-semibold text-[#16241E]">
                  {lang === 'ar' ? 'الدورة المعتمدة حالياً:' : 'Active Settlement Cycle:'}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#0D5D43] text-white font-bold">
                  {activeStore.settlementCycle === 'monthly'
                    ? lang === 'ar'
                      ? 'شهرية (Monthly)'
                      : 'Monthly'
                    : lang === 'ar'
                      ? 'أسبوعية (Weekly)'
                      : 'Weekly'}
                </span>
              </div>

              <form onSubmit={handleRequestSettlementCycle} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRequestedCycle('weekly')}
                    className={`py-2 text-xs font-bold rounded-xl border cursor-pointer ${
                      requestedCycle === 'weekly'
                        ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                        : 'bg-[#F3F6F4] text-[#42544C] border-[#DCE5DF]'
                    }`}
                  >
                    {lang === 'ar' ? 'طلب دورة أسبوعية' : 'Request Weekly'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRequestedCycle('monthly')}
                    className={`py-2 text-xs font-bold rounded-xl border cursor-pointer ${
                      requestedCycle === 'monthly'
                        ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                        : 'bg-[#F3F6F4] text-[#42544C] border-[#DCE5DF]'
                    }`}
                  >
                    {lang === 'ar' ? 'طلب دورة شهرية' : 'Request Monthly'}
                  </button>
                </div>
                <input
                  type="text"
                  value={cycleRequestNote}
                  onChange={(e) => setCycleRequestNote(e.target.value)}
                  placeholder={lang === 'ar' ? 'ملاحظة للإدارة (اختياري)' : 'Note for admin (optional)'}
                  className="w-full px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 text-xs font-bold bg-[#16241E] text-white rounded-xl hover:bg-[#243830] cursor-pointer"
                >
                  {lang === 'ar'
                    ? 'إرسال طلب تغيير دورة التسوية للموافقة'
                    : 'Submit Cycle Change Request'}
                </button>
              </form>

              {storeSettlementReqs.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#E6ECE8]">
                  <div className="text-xs font-bold text-[#5A6B63]">
                    {lang === 'ar' ? 'سجل طلبات التسوية:' : 'Recent Cycle Requests:'}
                  </div>
                  {storeSettlementReqs.map((req) => (
                    <div
                      key={req.requestId}
                      className="text-xs p-2.5 rounded-lg bg-[#FAFCFB] border border-[#E6ECE8] flex items-center justify-between"
                    >
                      <span>
                        {req.requestedCycle === 'monthly'
                          ? lang === 'ar'
                            ? 'دورة شهرية'
                            : 'Monthly'
                          : lang === 'ar'
                            ? 'دورة أسبوعية'
                            : 'Weekly'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          req.status === 'approved'
                            ? 'bg-[#EAF4EE] text-[#0D5D43]'
                            : req.status === 'rejected'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {storePerms.canViewFinancials && (
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#0D5D43]" />
                    <h2 className="font-display text-xl font-bold text-[#16241E]">
                      {lang === 'ar'
                        ? `سجل الدفعات المستلمة بالتاريخ والوقت (${storePayouts.length})`
                        : `Payout History & Dates (${storePayouts.length})`}
                    </h2>
                  </div>
                </div>
                {storePayouts.length === 0 ? (
                  <p className="text-xs text-[#5A6B63] py-6 text-center">
                    {lang === 'ar'
                      ? 'لم تُسجّل دفعات محوّلة بعد. ستظهر كل دفعة بالتاريخ والوقت وطريقة التحويل فور تنفيذها.'
                      : 'No payout transfers recorded yet. Each transfer with date, time & method appears here.'}
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {storePayouts.map((pay) => (
                      <div
                        key={pay.payoutId}
                        className="p-3.5 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-code font-bold text-[#0D5D43]">
                            {formatTimestampDateTime(pay.createdAt, lang)}
                          </span>
                          <span className="font-bold text-sm text-[#16241E] tabular-nums">
                            {fmtStore(pay.amountUSD)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[#5A6B63]">
                          <span>
                            {pay.payoutMethod === 'iban'
                              ? lang === 'ar'
                                ? 'تحويل بنكي IBAN'
                                : 'Bank Transfer (IBAN)'
                              : lang === 'ar'
                                ? 'شام كاش (Sham Cash)'
                                : 'Sham Cash'}{' '}
                            · <span className="font-mono-code">{pay.payoutAccount}</span>
                          </span>
                          <span className="font-mono-code text-[11px]">Ref: {pay.referenceNumber}</span>
                        </div>
                        {pay.notes && <div className="text-[11px] text-[#5A6B63]">{pay.notes}</div>}
                      </div>
                    ))}
                  </div>
                )}

                <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25 flex items-center justify-between text-xs font-bold text-[#0D5D43]">
                  <span>{lang === 'ar' ? 'الرصيد المتبقي لك بعد خصم الدفعات:' : 'Remaining Balance:'}</span>
                  <span className="tabular-nums text-sm">
                    {fmtStore(financialSummary.remainingBalanceUSD)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditProduct}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#16241E]">
                {lang === 'ar' ? 'تعديل المنتج والعروض والمخزون' : 'Edit Product, Offer & Stock'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 text-[#5A6B63] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              value={editProdTitleAr}
              onChange={(e) => setEditProdTitleAr(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Title'}
              className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
            />
            <input
              type="text"
              required
              value={editProdTitleEn}
              onChange={(e) => setEditProdTitleEn(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Title'}
              className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
            />
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] font-semibold text-[#5A6B63] mb-1">
                  {lang === 'ar' ? 'السعر الحالي ($)' : 'Current ($)'}
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.5"
                  value={editProdPrice}
                  onChange={(e) => setEditProdPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[#5A6B63] mb-1">
                  {lang === 'ar' ? 'قبل العرض ($)' : 'Before Offer ($)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={editProdOriginalPrice}
                  onChange={(e) => setEditProdOriginalPrice(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[#5A6B63] mb-1">
                  {lang === 'ar' ? 'المخزون' : 'Stock Qty'}
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={editProdStock}
                  onChange={(e) => setEditProdStock(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-800 cursor-pointer">
              <input
                type="checkbox"
                checked={editProdOutOfStock}
                onChange={(e) => setEditProdOutOfStock(e.target.checked)}
                className="accent-red-600"
              />
              <span>
                {lang === 'ar'
                  ? 'تحديد المنتج كـ «نفذت الكمية / Out of Stock»'
                  : 'Mark as Out of Stock'}
              </span>
            </label>

            <textarea
              rows={2}
              value={editProdDesc}
              onChange={(e) => setEditProdDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
            />
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF4EE] border border-[#0D5D43]/30 text-xs font-bold text-[#0D5D43] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'تغيير الصورة من جهازك' : 'Upload New Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => void handleUploadImage(e.target.files?.[0], 'edit')}
                  />
                </label>
                {editProdImage && (
                  <img
                    src={editProdImage}
                    alt="edit-preview"
                    className="w-9 h-9 rounded-lg object-cover border border-[#DCE5DF]"
                  />
                )}
              </div>
              <input
                type="text"
                required
                dir="ltr"
                value={editProdImage}
                onChange={(e) => setEditProdImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-xs border border-[#DCE5DF] rounded-xl font-mono-code"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
            >
              {lang === 'ar' ? 'حفظ التغييرات' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReject}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-xl font-bold text-[#16241E]">
              {lang === 'ar'
                ? `سبب رفض الطلب ${rejectTarget.orderId}`
                : `Rejection Reason (${rejectTarget.orderId})`}
            </h3>
            <textarea
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'اذكر السبب للعميل والإدارة (مثال: نفذت الكمية اليوم)...'
                  : 'Reason for rejection...'
              }
              className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-red-600 text-white rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'تأكيد الرفض' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Account Statement Modal (Strictly SYP & USD) */}
      {showStatementModal && activeStore && storePerms.canViewFinancials && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE5DF] rounded-2xl max-w-3xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E6ECE8] pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#16241E]">
                  {lang === 'ar'
                    ? `كشف حساب متجر: ${activeStore.storeName}`
                    : `Store Account Statement: ${activeStore.storeName}`}
                </h3>
                <p className="text-xs text-[#5A6B63]">
                  SYRIANA CADEAU · {sypOnly ? (lang === 'ar' ? 'الليرة السورية فقط' : 'SYP Only') : (lang === 'ar' ? 'الليرة السورية والدولار الأمريكي' : 'SYP & USD')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowStatementModal(false)}
                  className="p-1.5 text-[#5A6B63] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                <div className="text-[#5A6B63]">
                  {lang === 'ar' ? 'إجمالي المبيعات' : 'Gross Sales'}
                </div>
                <div className="text-base font-bold text-[#16241E] mt-1 tabular-nums">
                  {fmtStore(financialSummary.grossSalesUSD)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                <div className="text-[#5A6B63]">
                  {lang === 'ar' ? 'صافي المستحق' : 'Net Earned'}
                </div>
                <div className="text-base font-bold text-[#0D5D43] mt-1 tabular-nums">
                  {fmtStore(financialSummary.netEarningsUSD)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                <div className="text-[#5A6B63]">
                  {lang === 'ar' ? 'إجمالي المدفوع' : 'Total Paid'}
                </div>
                <div className="text-base font-bold text-[#16241E] mt-1 tabular-nums">
                  {fmtStore(financialSummary.totalReceivedUSD)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25">
                <div className="text-[#0D5D43] font-bold">
                  {lang === 'ar' ? 'الرصيد المتبقي' : 'Remaining'}
                </div>
                <div className="text-base font-bold text-[#0D5D43] mt-1 tabular-nums">
                  {fmtStore(financialSummary.remainingBalanceUSD)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-xs text-[#16241E]">
                {lang === 'ar' ? 'الطلبات المحتسبة:' : 'Credited Orders:'}
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6ECE8] text-[#5A6B63]">
                      <th className="py-2 px-2 text-start">ID</th>
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'المنتجات' : 'Items'}</th>
                      <th className="py-2 px-2 text-end">{lang === 'ar' ? 'المبلغ' : 'Gross'}</th>
                      <th className="py-2 px-2 text-end">{lang === 'ar' ? 'صافي المتجر' : 'Net'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {financialSummary.validSalesOrders.map((o) => (
                      <tr key={o.orderId} className="border-b border-[#F3F6F4]">
                        <td className="py-2 px-2 font-mono-code text-[#0D5D43]">{o.orderId}</td>
                        <td className="py-2 px-2 font-mono-code text-[11px]">
                          {formatTimestampDateTime(o.createdAt, lang)}
                        </td>
                        <td className="py-2 px-2">{o.itemSummary}</td>
                        <td className="py-2 px-2 text-end tabular-nums">
                          {fmtStore(o.subtotalUSD)}
                        </td>
                        <td className="py-2 px-2 text-end font-bold tabular-nums">
                          {fmtStore(o.merchantNetUSD)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {storePayouts.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-[#16241E]">
                  {lang === 'ar' ? 'الدفعات المستلمة:' : 'Received Payouts:'}
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6ECE8] text-[#5A6B63]">
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'التاريخ والوقت' : 'Date & Time'}</th>
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'طريقة الدفع' : 'Method'}</th>
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'المرجع' : 'Ref #'}</th>
                        <th className="py-2 px-2 text-end">{lang === 'ar' ? 'المبلغ المدفوع' : 'Amount'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {storePayouts.map((p) => (
                        <tr key={p.payoutId} className="border-b border-[#F3F6F4]">
                          <td className="py-2 px-2 font-mono-code text-[#0D5D43]">
                            {formatTimestampDateTime(p.createdAt, lang)}
                          </td>
                          <td className="py-2 px-2">
                            {p.payoutMethod === 'iban' ? 'IBAN' : 'Sham Cash'} ({p.payoutAccount})
                          </td>
                          <td className="py-2 px-2 font-mono-code">{p.referenceNumber}</td>
                          <td className="py-2 px-2 text-end font-bold tabular-nums">
                            -{fmtStore(p.amountUSD)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
