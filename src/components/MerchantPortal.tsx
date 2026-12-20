import {
  BellRing,
  Check,
  DollarSign,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  MessageSquare,
  PackagePlus,
  Plus,
  Printer,
  Settings,
  Store as StoreIcon,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_CARDS, STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { isOwnerEmail } from '../firebase';
import { ChatBoardStoreManagement } from './ChatBoardStoreManagement';
import { CustomerMerchantChatModal } from './CustomerMerchantChatModal';
import { MerchantChatConversation, subscribeMerchantCustomerConversations } from '../services/chatService';
import {
  addStoreProduct,
  deleteStoreProduct,
  activateMerchantRoleForCurrentUser,
  loginUserWithEmail,
  loginWithGoogle,
  logoutUser,
  registerMerchantStore,
  registerUserWithEmail,
  subscribeMerchantOrders,
  subscribeMerchantPayouts,
  subscribeMerchantStores,
  subscribeStorePrivateFinance,
  subscribeStoreProducts,
  updateMerchantOrderStatus,
  updateMerchantStoreDetails,
  updateStoreProduct,
} from '../services/firestoreService';
import {
  AppUser,
  AudienceType,
  Currency,
  GiftOrder,
  Language,
  PayoutTransfer,
  StorePrivateFinance,
  Store,
  StoreCategory,
  StoreProduct,
  UserProfile,
  PlatformCatalogConfig,
} from '../types';
import { playOrderAlertSound } from '../utils/soundAlert';
import { deleteUploadedImage, uploadImageFromDevice } from '../services/mediaService';

interface MerchantPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: AppUser | null;
  profile: UserProfile | null;
  onProfileUpdated: (p: UserProfile) => void;
  platformCatalog?: PlatformCatalogConfig;
}



export function MerchantPortal({
  lang,
  currency,
  firebaseUser,
  profile,
  onProfileUpdated,
  platformCatalog,
}: MerchantPortalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [storeRegistrationBusy, setStoreRegistrationBusy] = useState(false);
  const [storeSettingsBusy, setStoreSettingsBusy] = useState(false);
  const [addProductBusy, setAddProductBusy] = useState(false);
  const [deleteProductBusyId, setDeleteProductBusyId] = useState('');
  const [productActionBusyId, setProductActionBusyId] = useState('');
  const [editProductBusy, setEditProductBusy] = useState(false);
  const [orderActionBusyId, setOrderActionBusyId] = useState('');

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
  const [category, setCategory] = useState<StoreCategory | string>('fashion');
  const [categorySectionId, setCategorySectionId] = useState('');
  const [storeImageUrl, setStoreImageUrl] = useState('');
  const [storeImageBusy, setStoreImageBusy] = useState(false);

  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [payouts, setPayouts] = useState<PayoutTransfer[]>([]);
  const [privateFinance, setPrivateFinance] = useState<StorePrivateFinance | null>(null);
  const [adminChatOpen, setAdminChatOpen] = useState(false);
  const [customerConversations, setCustomerConversations] = useState<MerchantChatConversation[]>([]);
  const [activeCustomerChat, setActiveCustomerChat] = useState<MerchantChatConversation | null>(null);

  // Store Edit Profile Panel
  const [showStoreSettings, setShowStoreSettings] = useState(false);
  const [editStoreName, setEditStoreName] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editStorePhone, setEditStorePhone] = useState('');
  const [editPayoutMethod, setEditPayoutMethod] = useState<'iban' | 'sham_cash'>('sham_cash');
  const [editPayoutAccount, setEditPayoutAccount] = useState('');
  const [merchantFeedback, setMerchantFeedback] = useState('');

  // New Product Form
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [priceUSD, setPriceUSD] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [audience, setAudience] = useState<AudienceType>('unisex');
  const [sizesText, setSizesText] = useState('S, M, L, XL');

  // Edit Existing Product Modal
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const [editProdTitleAr, setEditProdTitleAr] = useState('');
  const [editProdTitleEn, setEditProdTitleEn] = useState('');
  const [editProdPrice, setEditProdPrice] = useState('');
  const [editProdImage, setEditProdImage] = useState('');
  const [editProdDesc, setEditProdDesc] = useState('');
  const [editProdAudience, setEditProdAudience] = useState<AudienceType>('unisex');
  const [editProdSizesText, setEditProdSizesText] = useState('');

  // Order courier input & audio alert tracking
  const [courierDraft, setCourierDraft] = useState<Record<string, string>>({});
  const prevPendingCountRef = useRef<number>(0);
  const [newOrderToast, setNewOrderToast] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<GiftOrder | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showStatementModal, setShowStatementModal] = useState(false);

  useEffect(() => {
    if (!firebaseUser) {
      setCustomerConversations([]);
      return;
    }
    return subscribeMerchantCustomerConversations(firebaseUser.uid, setCustomerConversations);
  }, [firebaseUser]);

  const selectedGovBase = SYRIAN_GOVERNORATES.find((g) => g.id === govId) || SYRIAN_GOVERNORATES[0];
  const selectedGov = { ...selectedGovBase, name: platformCatalog?.governorateNames?.[selectedGovBase.id] || selectedGovBase.name, cities: platformCatalog?.governorateCities?.[selectedGovBase.id] || selectedGovBase.cities };
  const merchantCategoryRows = platformCatalog?.categoryRows?.length ? platformCatalog.categoryRows.filter((row) => row.visible) : [
    { id: 'fashion', title: { ar: 'الأزياء والهدايا', en: 'Fashion & Gifts' }, categoryIds: ['flowers_cakes_sweets', 'kids_toys', 'fashion_shoes_accessories'], visible: true, order: 0 },
    { id: 'shopping', title: { ar: 'الإلكترونيات والتسوق', en: 'Electronics & Shopping' }, categoryIds: ['home_supplies', 'electronics_telecom', 'gift_stores'], visible: true, order: 1 },
    { id: 'food', title: { ar: 'المطاعم والمناسبات', en: 'Restaurants & Occasions' }, categoryIds: ['restaurants_cafes', 'flowers_cakes_sweets', 'cleaning_companies'], visible: true, order: 2 },
  ];
  const allMerchantSections = (platformCatalog?.customCategories || []).filter((section) =>
    section.parentCategoryId === category || merchantCategoryRows.find((row) => row.id === category)?.categoryIds?.includes(section.parentCategoryId || '')
  );
  const legacyMerchantSections = CATEGORY_CARDS
    .filter((item) => merchantCategoryRows.find((row) => row.id === category)?.categoryIds?.includes(item.id) && !allMerchantSections.some((section) => section.id === item.id))
    .map((item) => ({ id: item.id, label: platformCatalog?.categoryLabels?.[item.id] || STORE_CATEGORY_LABELS[item.id as StoreCategory] || item.label, subLabel: item.label, image: platformCatalog?.categoryImages?.[item.id] || item.image, parentCategoryId: category }));
  const merchantSections = [...allMerchantSections, ...legacyMerchantSections]
    .filter((section) => !(platformCatalog?.hiddenCategoryIds || []).includes(section.id));
  const allSectionsForCategory = (categoryId: string) => {
    const row = merchantCategoryRows.find((item) => item.id === categoryId);
    const configured = (platformCatalog?.customCategories || []).filter((section) =>
      section.parentCategoryId === categoryId || row?.categoryIds?.includes(section.parentCategoryId || '')
    );
    return [...configured.map((section) => ({ id: section.id })), ...CATEGORY_CARDS.filter((item) => row?.categoryIds?.includes(item.id) && !configured.some((section) => section.id === item.id)).map((item) => ({ id: item.id }))];
  };

  useEffect(() => {
    setCity(selectedGov.cities[0]?.[lang] || selectedGov.name[lang]);
  }, [govId, lang, selectedGov]);

  useEffect(() => {
    if (merchantSections.length > 0 && !merchantSections.some((section) => section.id === categorySectionId)) {
      setCategorySectionId(merchantSections[0].id);
    }
  }, [category, platformCatalog, categorySectionId]);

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
    setEditPayoutMethod(privateFinance?.payoutMethod || 'sham_cash');
    setEditPayoutAccount(privateFinance?.payoutAccount || '');
  }, [activeStore, privateFinance]);

  useEffect(() => {
    if (!activeStore) { setPrivateFinance(null); return; }
    return subscribeStorePrivateFinance(activeStore.storeId, setPrivateFinance);
  }, [activeStore?.storeId]);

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

  const readableAuthError = (error: unknown): string => {
    const raw = error instanceof Error ? error.message : String(error);
    const code = raw.match(/auth\/[a-z-]+/)?.[0] || '';
    const messages: Record<string, { ar: string; en: string }> = {
      'auth/email-already-in-use': { ar: 'هذا البريد مسجل مسبقاً. اختر «دخول التاجر» بدلاً من إنشاء حساب جديد.', en: 'This email is already registered. Choose Merchant Sign In instead.' },
      'auth/invalid-email': { ar: 'صيغة البريد الإلكتروني غير صحيحة.', en: 'The email address is invalid.' },
      'auth/weak-password': { ar: 'كلمة المرور ضعيفة. استخدم 6 أحرف أو أكثر.', en: 'Password is too weak. Use at least 6 characters.' },
      'auth/network-request-failed': { ar: 'تعذر الاتصال بخدمة التسجيل. تحقق من الإنترنت ثم أعد المحاولة.', en: 'Could not reach the sign-up service. Check your connection and retry.' },
      'auth/operation-not-allowed': { ar: 'إنشاء الحساب بالبريد متوقف في إعدادات Firebase Authentication.', en: 'Email/password sign-up is disabled in Firebase Authentication.' },
      'auth/too-many-requests': { ar: 'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.', en: 'Too many attempts. Wait a moment and try again.' },
    };
    if (messages[code]) return messages[code][lang];
    let detail = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed.error) detail = parsed.error;
    } catch { /* Keep the original error text. */ }
    if (/permission-denied|Missing or insufficient permissions/i.test(detail)) {
      return lang === 'ar'
        ? 'رفضت قاعدة بيانات Firestore حفظ بيانات الحساب أو المتجر. لم يتم اعتماد التسجيل؛ أُظهرنا سبب المشكلة بدلاً من إخفائها.'
        : 'Firestore denied saving the account or store data. Registration was not completed.';
    }
    return detail || (lang === 'ar' ? 'تعذر إكمال التسجيل. حاول مرة أخرى.' : 'Registration could not be completed. Please retry.');
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      if (authMode === 'register') {
        if (authPassword.length < 6) throw new Error('auth/weak-password');
        const p = await registerUserWithEmail({
          email: authEmail.trim(),
          password: authPassword,
          fullName: authName.trim(),
          phone: authPhone.trim(),
          residenceLocation: 'Syria',
          role: 'merchant',
        });
        onProfileUpdated(p);
        setMerchantFeedback(lang === 'ar'
          ? `تم إنشاء حساب التاجر بنجاح (${p.email}). أكمل الآن بيانات متجرك في النموذج التالي؛ سيبقى المتجر بانتظار اعتماد الإدارة.`
          : `Merchant account created (${p.email}). Complete your store details in the next form; the store will await platform approval.`);
      } else {
        await loginUserWithEmail(authEmail.trim(), authPassword);
        const merchantProfile = await activateMerchantRoleForCurrentUser();
        onProfileUpdated(merchantProfile);
      }
    } catch (err) {
      setAuthError(readableAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleMerchantSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const p = await loginWithGoogle('merchant');
      onProfileUpdated(p);
    } catch (error) {
      setAuthError(readableAuthError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegisterStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      setMerchantFeedback(lang === 'ar' ? 'انتهت جلسة الدخول. سجّل الدخول مجدداً ثم أعد تسجيل المتجر.' : 'Your sign-in session expired. Sign in again before registering the store.');
      return;
    }
    if (!storeName.trim() || !ownerName.trim() || !storePhone.trim() || !city.trim() || !storeImageUrl.trim()) {
      setMerchantFeedback(lang === 'ar' ? 'يرجى إدخال اسم المتجر واسم المالك ورقم الهاتف والمدينة ورفع صورة المتجر.' : 'Enter the store name, owner name, phone number, city, and store image.');
      return;
    }
    if (merchantSections.length === 0 || !categorySectionId) {
      setMerchantFeedback(lang === 'ar' ? 'اختر قسم الكاتجوري الذي يتبعه متجرك.' : 'Select the category section for your store.');
      return;
    }
    if (!commercialRegistry.trim() && !nationalId.trim()) {
      setMerchantFeedback(lang === 'ar'
        ? 'أدخل رقم السجل التجاري أو رقم الهوية الوطنية على الأقل.'
        : 'Enter either a commercial registration number or a national ID.');
      return;
    }
    setMerchantFeedback('');
    setStoreRegistrationBusy(true);
    try {
      const created = await registerMerchantStore({
        ownerUid: firebaseUser.uid,
        storeName: storeName.trim(),
        ownerName: ownerName.trim(),
        commercialRegistry,
        nationalId,
        email: firebaseUser.email || authEmail,
        phone: storePhone.trim(),
        governorateId: govId,
        city: city.trim(),
        category,
        ...(categorySectionId ? { categorySectionId } : {}),
        storeImageUrl,
        autoApprove: isOwnerEmail(firebaseUser.email),
      });
      setSelectedStoreId(created.storeId);
      setShowAddAnotherStore(false);
      setStoreName('');
      setStoreImageUrl('');
      setCategorySectionId('');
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
            ? 'تم حفظ طلب تسجيل المتجر بنجاح. أصبح بانتظار اعتماد الإدارة قبل نشر المنتجات.'
            : 'Store registration saved successfully and is awaiting platform approval before products can be published.'
      );
    } catch (error) {
      setMerchantFeedback(readableAuthError(error));
    } finally {
      setStoreRegistrationBusy(false);
    }
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore || storeSettingsBusy) return;
    if (!editStoreName.trim() || !editOwnerName.trim() || !editStorePhone.trim()) {
      setMerchantFeedback(lang === 'ar'
        ? 'أدخل اسم المتجر واسم المالك ورقم الهاتف.'
        : 'Enter the store name, owner name, and phone number.');
      return;
    }
    setStoreSettingsBusy(true);
    setMerchantFeedback('');
    try {
      await updateMerchantStoreDetails(activeStore.storeId, {
        storeName: editStoreName.trim(),
        ownerName: editOwnerName.trim(),
        phone: editStorePhone.trim(),
      });
      setShowStoreSettings(false);
      setMerchantFeedback(lang === 'ar' ? 'تم تحديث بيانات المتجر بنجاح.' : 'Store profile updated successfully.');
    } catch (error) {
      setMerchantFeedback(error instanceof Error
        ? error.message
        : lang === 'ar' ? 'تعذر تحديث بيانات المتجر. حاول مرة أخرى.' : 'Could not update store details. Please try again.');
    } finally {
      setStoreSettingsBusy(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore) return;
    if (activeStore.status !== 'approved' || activeStore.canPublishProducts !== true) {
      setMerchantFeedback(lang === 'ar'
        ? 'لا يمكن نشر المنتجات قبل اعتماد المتجر وتفعيل صلاحية النشر من الإدارة.'
        : 'Your store must be approved and publishing enabled before adding products.');
      return;
    }
    const normalizedTitle = titleAr.trim();
    const price = Number(priceUSD);
    if (!normalizedTitle || !Number.isFinite(price) || price <= 0 || !imageUrl.trim()) {
      setMerchantFeedback(lang === 'ar'
        ? 'أدخل اسم المنتج وسعراً أكبر من صفر واختر صورة صالحة.'
        : 'Enter a product name, a price greater than zero, and a valid image.');
      return;
    }
    const isWearable = activeStore.category === 'fashion' || activeStore.category === 'fashion_shoes_accessories';
    const parsedSizes = isWearable
      ? sizesText.split(',').map((size) => size.trim()).filter(Boolean).slice(0, 15)
      : undefined;
    if (isWearable && (!parsedSizes || parsedSizes.length === 0)) {
      setMerchantFeedback(lang === 'ar'
        ? 'أدخل مقاساً واحداً على الأقل لهذا المنتج.'
        : 'Enter at least one size for this fashion product.');
      return;
    }

    if (addProductBusy) return;
    setAddProductBusy(true);
    setMerchantFeedback('');
    try {
      await addStoreProduct({
        store: activeStore,
        titleAr: normalizedTitle,
        titleEn: titleEn.trim() || normalizedTitle,
        descriptionAr: descAr.trim(),
        descriptionEn: descAr.trim(),
        priceUSD: price,
        imageUrl: imageUrl.trim(),
        ...(isWearable ? { audience, sizes: parsedSizes } : {}),
      });
      setTitleAr('');
      setTitleEn('');
      setImageUrl('');
      setDescAr('');
      setSizesText('');
      setMerchantFeedback(lang === 'ar'
        ? 'تم حفظ المنتج بنجاح في متجرك.'
        : 'Product saved successfully to your store.');
    } catch (error) {
      setMerchantFeedback(error instanceof Error
        ? error.message
        : lang === 'ar' ? 'تعذر حفظ المنتج. تحقق من الاتصال وصلاحيات المتجر.' : 'Could not save the product. Check your connection and store permissions.');
    } finally {
      setAddProductBusy(false);
    }
  };

  const openEditProduct = (prod: StoreProduct) => {
    setEditingProduct(prod);
    setEditProdTitleAr(prod.titleAr);
    setEditProdTitleEn(prod.titleEn);
    setEditProdPrice(String(prod.priceUSD));
    setEditProdImage(prod.imageUrl);
    setEditProdDesc(prod.descriptionAr || '');
    setEditProdAudience(prod.audience || 'unisex');
    setEditProdSizesText((prod.sizes || []).join(', '));
  };

  const handleSaveEditedProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const normalizedTitle = editProdTitleAr.trim();
    const price = Number(editProdPrice);
    if (!normalizedTitle || !Number.isFinite(price) || price <= 0 || !editProdImage.trim()) {
      setMerchantFeedback(lang === 'ar'
        ? 'أدخل اسم المنتج وسعراً أكبر من صفر واختر صورة صالحة.'
        : 'Enter a product name, a price greater than zero, and a valid image.');
      return;
    }
    const previousImage = editingProduct.imageUrl;
    const isWearable = activeStore?.category === 'fashion' || activeStore?.category === 'fashion_shoes_accessories';
    const parsedSizes = isWearable
      ? editProdSizesText.split(',').map((size) => size.trim()).filter(Boolean).slice(0, 15)
      : undefined;
    if (isWearable && (!parsedSizes || parsedSizes.length === 0)) {
      setMerchantFeedback(lang === 'ar'
        ? 'أدخل مقاساً واحداً على الأقل لهذا المنتج.'
        : 'Enter at least one size for this fashion product.');
      return;
    }
    setMerchantFeedback('');
    setEditProductBusy(true);
    try {
      await updateStoreProduct(editingProduct.productId, {
        titleAr: normalizedTitle,
        titleEn: editProdTitleEn.trim() || normalizedTitle,
        priceUSD: price,
        imageUrl: editProdImage.trim(),
        descriptionAr: editProdDesc.trim(),
        descriptionEn: editProdDesc.trim(),
        ...(isWearable ? { audience: editProdAudience, sizes: parsedSizes } : {}),
      });
      if (previousImage !== editProdImage.trim()) await deleteUploadedImage(previousImage).catch(() => undefined);
      setEditingProduct(null);
      setMerchantFeedback(lang === 'ar' ? 'تم تعديل تفاصيل المنتج وسعره ومقاساته بنجاح.' : 'Product details, price and sizes updated successfully.');
    } catch (error) {
      setMerchantFeedback(error instanceof Error
        ? error.message
        : lang === 'ar' ? 'تعذر تعديل المنتج. حاول مرة أخرى.' : 'Could not update the product. Please try again.');
    } finally {
      setEditProductBusy(false);
    }
  };

  const handleAcceptOrder = async (order: GiftOrder) => {
    if (orderActionBusyId) return;
    setOrderActionBusyId(order.orderId);
    setMerchantFeedback('');
    try {
      await updateMerchantOrderStatus({
        orderId: order.orderId,
        status: 'accepted',
        courierName:
          courierDraft[order.orderId]?.trim() ||
          (lang === 'ar' ? 'فريق توصيل المتجر' : 'Store Delivery Team'),
      });
      setMerchantFeedback(lang === 'ar' ? 'تم قبول الطلب وإرسال التحديث.' : 'Order accepted and status updated.');
    } catch (error) {
      setMerchantFeedback(error instanceof Error
        ? error.message
        : lang === 'ar' ? 'تعذر قبول الطلب. تحقق من الاتصال وحاول مجدداً.' : 'Could not accept the order. Check your connection and retry.');
    } finally {
      setOrderActionBusyId('');
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || orderActionBusyId) return;
    setOrderActionBusyId(rejectTarget.orderId);
    setMerchantFeedback('');
    try {
      await updateMerchantOrderStatus({
        orderId: rejectTarget.orderId,
        status: 'rejected',
        rejectionReason: rejectionReason.trim() || 'Unavailable stock',
      });
      setRejectTarget(null);
      setRejectionReason('');
      setMerchantFeedback(lang === 'ar' ? 'تم رفض الطلب وتسجيل السبب.' : 'Order rejected and reason recorded.');
    } catch (error) {
      setMerchantFeedback(error instanceof Error
        ? error.message
        : lang === 'ar' ? 'تعذر رفض الطلب. حاول مرة أخرى.' : 'Could not reject the order. Please retry.');
    } finally {
      setOrderActionBusyId('');
    }
  };

  const handleToggleProductActive = async (product: StoreProduct) => {
    if (productActionBusyId) return;
    setProductActionBusyId(product.productId);
    setMerchantFeedback('');
    try {
      await updateStoreProduct(product.productId, { active: !product.active });
      setMerchantFeedback(lang === 'ar'
        ? (product.active ? 'تم إيقاف عرض المنتج.' : 'تم تفعيل عرض المنتج.')
        : (product.active ? 'Product listing paused.' : 'Product listing activated.'));
    } catch (error) {
      setMerchantFeedback(error instanceof Error
        ? error.message
        : lang === 'ar' ? 'تعذر تغيير حالة المنتج.' : 'Could not change product status.');
    } finally {
      setProductActionBusyId('');
    }
  };

  const handleDeleteProduct = async (product: StoreProduct) => {
    if (deleteProductBusyId) return;
    setDeleteProductBusyId(product.productId);
    setMerchantFeedback('');
    try {
      await deleteStoreProduct(product.productId);
      await deleteUploadedImage(product.imageUrl).catch(() => undefined);
      setMerchantFeedback(lang === 'ar' ? 'تم حذف المنتج من المتجر.' : 'Product deleted from your store.');
    } catch (error) {
      setMerchantFeedback(error instanceof Error
        ? error.message
        : lang === 'ar' ? 'تعذر حذف المنتج. حاول مرة أخرى.' : 'Could not delete the product. Please retry.');
    } finally {
      setDeleteProductBusyId('');
    }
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

          <div className="space-y-2">


            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleMerchantSignIn()}
              className="w-full py-2.5 text-sm font-medium border border-[#CBC5B7] rounded-xl hover:border-[#0D5D43] cursor-pointer transition-colors"
            >
              {lang === 'ar' ? 'الدخول بحساب Google' : 'Continue with Google'}
            </button>
          </div>
        </div>
      </section>
    );
  }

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
                    {(platformCatalog?.governorateNames?.[st.governorateId]?.[lang] || SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang])})
                  </option>
                ))}
              </select>
            )}
          </div>
          {activeStore && (
        <div className="bg-white border border-[#DCE5DF] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[#16241E]">{lang === 'ar' ? 'رسائل العملاء قبل الطلب' : 'Pre-order customer chats'}</h2>
            <span className="text-xs text-[#5A6B63]">{customerConversations.filter((c) => c.storeId === activeStore.storeId).length}</span>
          </div>
          {customerConversations.filter((c) => c.storeId === activeStore.storeId).length === 0 ? (
            <p className="text-sm text-[#5A6B63]">{lang === 'ar' ? 'لا توجد محادثات بعد.' : 'No conversations yet.'}</p>
          ) : customerConversations.filter((c) => c.storeId === activeStore.storeId).map((conversation) => (
            <button key={conversation.channelId} type="button" onClick={() => setActiveCustomerChat(conversation)} className="w-full text-right p-3 rounded-lg border border-[#E2EAE5] hover:bg-[#F4F8F5]">
              <div className="font-semibold text-sm">{conversation.customerName}</div>
              <div className="text-xs text-[#5A6B63] truncate">{conversation.lastMessage}</div>
            </button>
          ))}
        </div>
      )}

      {activeStore && (
            <p className="text-xs text-[#5B554E]">
              {(platformCatalog?.governorateNames?.[activeStore.governorateId]?.[lang] || SYRIAN_GOVERNORATES.find((g) => g.id === activeStore.governorateId)?.name[lang])} ·{' '}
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
              {lang === 'ar' ? 'تحديث بيانات المتجر' : 'Update Store Details'}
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
            <input
              type="text"
              value={`${activeStore.city} · ${SYRIAN_GOVERNORATES.find((g) => g.id === activeStore.governorateId)?.name[lang] || ''}`}
              disabled
              readOnly
              aria-label={lang === 'ar' ? 'موقع المتجر المسجل ولا يمكن تغييره من حساب المتجر' : 'Registered store location; only platform management can change it'}
              className="px-3 py-2 text-sm bg-[#ECEAE4] border border-[#CBC5B7] rounded-lg text-[#6B665E] cursor-not-allowed"
            />
            <p className="text-xs text-amber-800">{lang === 'ar' ? 'بيانات الحساب البنكي غير متاحة حالياً حتى يتم اعتماد آلية تحقق آمنة.' : 'Bank details are unavailable until a secure verification workflow is approved.'}</p>
          </div>
          <button
            type="submit"
            disabled={storeSettingsBusy}
            className="px-5 py-2.5 text-xs font-bold bg-[#007A3D] text-white rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            {storeSettingsBusy
              ? lang === 'ar' ? 'جارٍ الحفظ...' : 'Saving...'
              : lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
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
                  ? 'أدخل اسم المتجر واسم المالك ورقم الهاتف، وأحد مستندات التعريف: السجل التجاري أو الهوية الوطنية. بيانات التحويل غير مطلوبة الآن وستضاف لاحقاً عبر إجراء آمن.'
                  : 'Enter store and owner details, phone number, and either a commercial registration number or national ID. Payout details are not collected at this stage.'}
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
                required={!commercialRegistry.trim()}
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="01010000000"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
              />
            </div>

            <p className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">{lang === 'ar' ? 'لا يتم طلب أو تفعيل حساب تحويل أثناء التسجيل حالياً. ستتم إضافة الحساب لاحقاً بعد التحقق منه واعتماده.' : 'Payout accounts are not collected or activated during registration. Verified details can be added later.'}</p>
            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'المحافظة (مسجل ضمنها فقط)' : 'Governorate'}
              </label>
              <select
                value={govId}
                onChange={(e) => setGovId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              >
                {SYRIAN_GOVERNORATES.map((baseGov) => { const g = { ...baseGov, name: platformCatalog?.governorateNames?.[baseGov.id] || baseGov.name, cities: platformCatalog?.governorateCities?.[baseGov.id] || baseGov.cities }; return (
                  <option key={g.id} value={g.id}>
                    {g.name[lang]}
                  </option>
                ); })}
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
              <label className="block text-xs font-medium text-[#5B554E] mb-1">{lang === 'ar' ? 'الكاتجوري الرئيسية' : 'Main category'}</label>
              <select value={category} onChange={(e) => { const nextId = e.target.value; setCategory(nextId); const firstSection = allSectionsForCategory(nextId)[0]; setCategorySectionId(firstSection?.id || ''); }} className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg" required>
                {merchantCategoryRows.map((row) => <option key={row.id} value={row.id}>{row.title[lang]}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">{lang === 'ar' ? 'قسم الكاتجوري' : 'Category section'}</label>
              <select value={categorySectionId} onChange={(e) => setCategorySectionId(e.target.value)} className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg" required>
                <option value="">{merchantSections.length ? (lang === 'ar' ? 'اختر القسم' : 'Select a section') : (lang === 'ar' ? 'لا توجد أقسام فرعية بعد' : 'No sections configured yet')}</option>
                {merchantSections.map((section) => <option key={section.id} value={section.id}>{section.label[lang]}</option>)}
              </select>
              <p className="mt-1 text-[10px] text-[#6B716C]">{lang === 'ar' ? 'تظهر هنا الأقسام التي أنشأتها الإدارة لهذا الكاتجوري فقط.' : 'Only sections created by the platform for this category appear here.'}</p>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#5B554E] mb-1">{lang === 'ar' ? 'صورة المحل' : 'Store image'}</label>
              {storeImageUrl && <img src={storeImageUrl} alt="Store" className="mb-2 h-28 w-40 rounded-lg object-cover" />}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#007A3D] px-4 py-2.5 text-xs font-bold text-white">
                <Upload className="h-4 w-4" />{storeImageBusy ? (lang === 'ar' ? 'جارٍ الرفع...' : 'Uploading...') : (lang === 'ar' ? 'رفع صورة المحل' : 'Upload store image')}
                <input type="file" accept="image/*" className="hidden" disabled={storeImageBusy} onChange={async (event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; if (!file) return; setStoreImageBusy(true); try { const image = await uploadImageFromDevice(file, 'store', `store-${firebaseUser?.uid || 'merchant'}`); setStoreImageUrl(image); } catch (error) { setMerchantFeedback(error instanceof Error ? error.message : lang === 'ar' ? 'تعذر رفع صورة المحل.' : 'Could not upload store image.'); } finally { setStoreImageBusy(false); } }} />
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={storeRegistrationBusy}
            className="px-6 py-3 text-sm font-semibold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            {storeRegistrationBusy
              ? lang === 'ar' ? 'جارٍ حفظ طلب المتجر...' : 'Saving store registration...'
              : lang === 'ar' ? 'إرسال طلب تسجيل المتجر' : 'Submit Store Registration'}
          </button>
        </form>
      ) : (
        <>
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-950">
            {lang === 'ar'
              ? 'تنبيه مالي: بوابة الدفع الإلكتروني متوقفة. قيمة الطلبات وحصة المتجر أرقام تقديرية من الطلبات المسجلة وليست مبالغ محصلة أو مستحقة للصرف تلقائياً. التحويلات المعروضة هي التحويلات المسجلة في النظام فقط.'
              : 'Financial notice: online payments are disabled. Order value and merchant share are estimates from recorded orders, not collected funds or automatically payable amounts. Transfers shown are only those recorded in the system.'}
          </div>
          {/* Financial KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'قيمة الطلبات المسجلة' : 'Recorded Order Value'}
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-1 tabular-nums">
                {formatMoney(financialSummary.grossSalesUSD, currency, lang)}
              </div>
            </div>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'حصة متجرك التقديرية غير المحصلة' : 'Estimated Merchant Share (not collected)'}
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-1 tabular-nums">
                {formatMoney(financialSummary.netEarningsUSD, currency, lang)}
              </div>
            </div>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'التحويلات المسجلة' : 'Recorded Transfers'}
              </div>
              <div className="text-2xl font-bold text-[#007A3D] mt-1 tabular-nums">
                {formatMoney(financialSummary.totalReceivedUSD, currency, lang)}
              </div>
            </div>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'الرصيد التقديري غير المسوى' : 'Estimated Unsettled Balance'}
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

              {customerConversations.filter((conversation) => !activeStore || conversation.storeId === activeStore.storeId).length > 0 && (
                <div className="rounded-xl border border-[#EADBB6] bg-[#FAF3E0] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#7A530E]">{lang === 'ar' ? 'محادثات العملاء قبل الطلب' : 'Pre-order customer chats'}</h3>
                    <span className="text-[10px] text-[#A6771E]">{lang === 'ar' ? 'الأرقام محجوبة والسجل مراقب' : 'Masked numbers · monitored history'}</span>
                  </div>
                  {customerConversations.filter((conversation) => !activeStore || conversation.storeId === activeStore.storeId).map((conversation) => (
                    <div key={conversation.channelId} className="flex items-center justify-between gap-2 rounded-lg bg-white/70 px-3 py-2">
                      <div className="min-w-0"><p className="text-xs font-bold text-[#33463E]">{conversation.customerName}</p><p className="truncate text-[10px] text-[#6A706C]">{conversation.lastMessage}</p></div>
                      <button type="button" onClick={() => setActiveCustomerChat(conversation)} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0D5D43] px-2.5 py-1.5 text-[10px] font-bold text-white cursor-pointer"><MessageSquare className="h-3 w-3" />{lang === 'ar' ? 'فتح' : 'Open'}</button>
                    </div>
                  ))}
                </div>
              )}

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
                          <button
                            type="button"
                            onClick={() => {
                              const conversation = customerConversations.find((item) => item.customerUid === ord.customerUid && item.storeId === ord.storeId);
                              if (conversation) setActiveCustomerChat(conversation);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D5D43]/25 bg-[#EAF4EE] px-2.5 py-1.5 text-[11px] font-bold text-[#0D5D43] cursor-pointer hover:bg-[#DCEEE3]"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            {lang === 'ar' ? 'محادثة آمنة مع العميل' : 'Secure customer chat'}
                          </button>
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
                    min="0.01"
                    step="0.01"
                    value={priceUSD}
                    onChange={(e) => setPriceUSD(e.target.value)}
                    placeholder="Price USD"
                    className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
                  />
                  <label className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs font-bold cursor-pointer">
                    <Upload className="h-4 w-4" />{lang === 'ar' ? 'اختيار صورة من الجهاز' : 'Choose image'}
                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file || !activeStore) return;
                      try { setImageUrl(await uploadImageFromDevice(file, 'products', activeStore.storeId)); }
                      catch (error) { setMerchantFeedback(error instanceof Error ? error.message : 'Image upload failed'); }
                    }} />
                  </label>
                </div>
                {imageUrl && <img src={imageUrl} alt="" className="h-24 w-32 rounded-lg border object-cover" />}
                {activeStore.category === 'fashion_shoes_accessories' && (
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
                        (activeStore.category as string) === 'shoes' || activeStore.category === 'fashion_shoes_accessories' ? '39, 40, 41, 42, 43' : 'S, M, L, XL'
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
                  disabled={!activeStore.canPublishProducts || addProductBusy}
                  className="w-full py-2.5 text-sm font-bold bg-[#007A3D] text-white rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {addProductBusy
                    ? lang === 'ar' ? 'جارٍ نشر المنتج...' : 'Publishing...'
                    : lang === 'ar' ? 'نشر المنتج في متجرك' : 'Publish Product'}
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
                          onClick={() => void handleToggleProductActive(prod)}
                          disabled={Boolean(productActionBusyId) || Boolean(deleteProductBusyId)}
                          className="p-1.5 text-[#5B554E] hover:text-[#007A3D] cursor-pointer disabled:opacity-50"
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
                          onClick={() => void handleDeleteProduct(prod)}
                          disabled={Boolean(deleteProductBusyId)}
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
              min="0.01"
              step="0.01"
              value={editProdPrice}
              onChange={(e) => setEditProdPrice(e.target.value)}
              placeholder="Price USD"
              className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
            />
            <div className="flex items-center gap-3">
              {editProdImage && <img src={editProdImage} alt="" className="h-16 w-20 rounded-lg object-cover" />}
              <label className="inline-flex items-center gap-2 rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs font-bold cursor-pointer">
                <Upload className="h-4 w-4" />{lang === 'ar' ? 'استبدال الصورة من الجهاز' : 'Replace image'}
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file || !editingProduct) return;
                  try { setEditProdImage(await uploadImageFromDevice(file, 'products', editingProduct.storeId)); }
                  catch (error) { setMerchantFeedback(error instanceof Error ? error.message : 'Image upload failed'); }
                }} />
              </label>
            </div>
            {editingProduct.category === 'fashion_shoes_accessories' && (
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editProdAudience}
                  onChange={(e) => setEditProdAudience(e.target.value as AudienceType)}
                  className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                >
                  <option value="men">{lang === 'ar' ? 'رجالي' : 'Men'}</option>
                  <option value="women">{lang === 'ar' ? 'نسائي' : 'Women'}</option>
                  <option value="kids">{lang === 'ar' ? 'أطفال' : 'Kids'}</option>
                  <option value="unisex">{lang === 'ar' ? 'الكل / مشترك' : 'Unisex'}</option>
                </select>
                <input
                  type="text"
                  required
                  value={editProdSizesText}
                  onChange={(e) => setEditProdSizesText(e.target.value)}
                  placeholder={lang === 'ar' ? 'المقاسات مفصولة بفواصل' : 'Sizes separated by commas'}
                  className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
              </div>
            )}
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
                disabled={editProductBusy}
                className="px-4 py-2 text-xs font-bold bg-[#007A3D] text-white rounded-lg cursor-pointer disabled:opacity-50"
              >
                {editProductBusy
                  ? lang === 'ar' ? 'جارٍ الحفظ...' : 'Saving...'
                  : lang === 'ar' ? 'حفظ التعديلات' : 'Save'}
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
                  {activeStore.storeName} · {privateFinance ? `${privateFinance.payoutMethod.toUpperCase()}: ${privateFinance.payoutAccount}` : (lang === 'ar' ? 'بيانات الحساب غير متاحة' : 'Account details unavailable')}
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
                        · {pay.payoutMethod}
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
      {activeCustomerChat && activeStore && (
        <CustomerMerchantChatModal
          isOpen={true}
          storeId={activeCustomerChat.storeId}
          storeName={activeStore.storeName}
          customerUid={activeCustomerChat.customerUid}
          currentUser={firebaseUser}
          profile={profile}
          currentRole="merchant"
          onClose={() => setActiveCustomerChat(null)}
        />
      )}
    </section>
  );
}
