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
  Volume2,
  X,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PROD_IMAGES, STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { isOwnerEmail } from '../firebase';
import { ChatBoardStoreManagement } from './ChatBoardStoreManagement';
import { CustomerMerchantChatModal } from './CustomerMerchantChatModal';
import { MerchantChatConversation, subscribeMerchantCustomerConversations } from '../services/chatService';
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
  AppUser,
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
  firebaseUser: AppUser | null;
  profile: UserProfile | null;
  onProfileUpdated: (p: UserProfile) => void;
}

function compressProductImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('يرجى اختيار ملف صورة صالح.'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('ملف الصورة غير صالح.'));
      image.onload = () => {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('تعذر تجهيز الصورة.'));
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const result = canvas.toDataURL('image/jpeg', 0.62);
        if (result.length > 850000) return reject(new Error('حجم الصورة بعد الضغط ما زال كبيراً. اختر صورة أصغر.'));
        resolve(result);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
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
  const [category, setCategory] = useState<StoreCategory>('flowers_cakes_sweets');

  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [payouts, setPayouts] = useState<PayoutTransfer[]>([]);
  const [adminChatOpen, setAdminChatOpen] = useState(false);
  const [customerConversations, setCustomerConversations] = useState<MerchantChatConversation[]>([]);
  const [activeCustomerChat, setActiveCustomerChat] = useState<MerchantChatConversation | null>(null);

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

  useEffect(() => {
    if (!firebaseUser) {
      setCustomerConversations([]);
      return;
    }
    return subscribeMerchantCustomerConversations(firebaseUser.uid, setCustomerConversations);
  }, [firebaseUser]);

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
        setAuthError(`تم إنشاء الحساب وإرسال رابط تفعيل إلى ${p.email}. افتح الرابط من بريدك الإلكتروني ثم سجّل الدخول.`);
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
    if (activeStore.status !== 'approved' || !activeStore.canPublishProducts) {
      setMerchantFeedback(lang === 'ar' ? 'لا يمكن نشر المنتجات قبل اعتماد المتجر من الإدارة.' : 'Store approval is required before publishing products.');
      return;
    }
    const price = Number(priceUSD);
    if (!titleAr.trim() || !Number.isFinite(price) || price <= 0 || !imageUrl.trim()) {
      setMerchantFeedback(lang === 'ar' ? 'أدخل اسم المنتج وسعراً صحيحاً وصورة للمنتج.' : 'Enter a product name, valid price and image.');
      return;
    }
    const isWearable = activeStore.category === 'fashion_shoes_accessories';
    const parsedSizes = isWearable
      ? sizesText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 15)
      : undefined;
    try {
      await addStoreProduct({
        store: activeStore,
        titleAr,
        titleEn: titleEn || titleAr,
        descriptionAr: descAr,
        descriptionEn: descAr,
        priceUSD: price,
        imageUrl,
        ...(isWearable ? { audience } : {}),
        ...(parsedSizes && parsedSizes.length > 0 ? { sizes: parsedSizes } : {}),
      });
      setTitleAr('');
      setTitleEn('');
      setDescAr('');
      setMerchantFeedback(lang === 'ar' ? 'تم حفظ المنتج في متجرك.' : 'Product saved to your store.');
    } catch (error) {
      setMerchantFeedback(error instanceof Error ? error.message : lang === 'ar' ? 'تعذر حفظ المنتج.' : 'Could not save product.');
    }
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

          <div className="space-y-2">


            <button
              type="button"
              disabled={authBusy}
              onClick={() => void loginWithGoogle('merchant').then(onProfileUpdated)}
              className="w-full py-2.5 text-sm font-medium border border-[#CBC5B7] rounded-xl hover:border-[#0D5D43] cursor-pointer transition-colors"
            >
              {lang === 'ar' ? 'الدخول بحساب Google' : 'Continue with Google'}
            </button>
          </div>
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
                <label className="block text-xs font-semibold text-[#33463E]">
                  {lang === 'ar' ? 'رفع صورة من جهازك' : 'Upload image from your device'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        setImageUrl(await compressProductImage(file));
                        setMerchantFeedback(lang === 'ar' ? 'تم تجهيز الصورة. احفظ المنتج لتثبيتها.' : 'Image ready. Save the product to apply it.');
                      } catch (error) {
                        setMerchantFeedback(error instanceof Error ? error.message : 'Image upload failed.');
                      } finally {
                        e.currentTarget.value = '';
                      }
                    }}
                    className="mt-1 block w-full text-xs"
                  />
                </label>
                {imageUrl && <img src={imageUrl} alt="Product preview" className="h-24 w-24 rounded-lg border border-[#DCD7CB] object-cover" />}
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={lang === 'ar' ? 'أو ضع رابط صورة المنتج المباشر' : 'Or custom image URL'}
                  className="w-full px-3 py-2 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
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
