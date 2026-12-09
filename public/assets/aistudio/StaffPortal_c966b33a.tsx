import {
  ArrowLeftRight,
  Ban,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Plus,
  Shield,
  Store as StoreIcon,
  Tag,
  Trash2,
  Truck,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HERO_IMAGE, STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { isOwnerEmail } from '../firebase';
import {
  banOrUnbanMerchantStore,
  cancelOrderByAdminOrStaff,
  deleteStoreProduct,
  editOrderByAdminOrStaff,
  formatAuthError,
  formatTimestampDateTime,
  loginUserWithEmail,
  loginWithGoogle,
  logoutUser,
  parseFirestoreErrorFriendly,
  registerMerchantStore,
  removeProductOfferByAdminOrStaff,
  removeStoreByStaffOrOwner,
  resolveIssueTicket,
  staffUpdateDeliveryTracking,
  subscribeAllOrders,
  subscribeAllProductsForOwner,
  subscribeAllStores,
  subscribeIssuesForStaffOrOwner,
  transferOrderToStore,
  updateStoreCurrencyPolicy,
  updateStoreGovernance,
  updateStoreProduct,
} from '../services/firestoreService';
import {
  Currency,
  GiftOrder,
  Language,
  OrderStatus,
  StaffPermission,
  Store,
  StoreCategory,
  StoreCurrencyMode,
  StorePermissions,
  StoreProduct,
  SupportIssue,
  SystemConfig,
} from '../types';
import { DEFAULT_SYSTEM_CONFIG, formatStoreMoney } from '../utils/commission';
import { playOrderAlertSound } from '../utils/soundAlert';

interface StaffPortalProps {
  lang: Language;
  currency: Currency;
  systemConfig?: SystemConfig;
  firebaseUser: FirebaseUser | null;
  staffPerm: StaffPermission | null;
  onGoCustomerAuth: () => void;
}

const ROLE_TITLE_LABELS = {
  admin: { ar: 'أدمن عمليات (Admin)', en: 'Operations Admin' },
  finance_manager: { ar: 'مدير مالي (Finance)', en: 'Finance Manager' },
  operations: { ar: 'مشرف تشغيل ومتاجر', en: 'Operations Supervisor' },
  support: { ar: 'خدمة العملاء والشكاوى', en: 'Customer Support' },
};

const DEFAULT_STORE_PERMS: StorePermissions = {
  canReceiveOrders: true,
  canRejectOrders: true,
  canDeliverOrders: true,
  canManageProducts: true,
  canViewFinancials: true,
};

const STORE_PERM_ITEMS: Array<{ key: keyof StorePermissions; ar: string; en: string }> = [
  { key: 'canReceiveOrders', ar: 'استلام وقبول الطلبات', en: 'Receive Orders' },
  { key: 'canRejectOrders', ar: 'رفض الطلبات', en: 'Reject Orders' },
  { key: 'canDeliverOrders', ar: 'متابعة وتسليم الطلبات', en: 'Deliver Orders' },
  { key: 'canManageProducts', ar: 'إضافة وتعديل وحذف المنتجات والعروض', en: 'Manage Products & Promos' },
  { key: 'canViewFinancials', ar: 'الاطلاع على الحسابات والدفعات', en: 'View Financials' },
];

export function StaffPortal({
  lang,
  currency,
  systemConfig = DEFAULT_SYSTEM_CONFIG,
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
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [issues, setIssues] = useState<SupportIssue[]>([]);
  const [staffFeedback, setStaffFeedback] = useState('');
  const [staffError, setStaffError] = useState('');

  // Independent Staff Audio Alert Mute State
  const [soundMuted, setSoundMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sc_staff_alert_muted') === '1';
    } catch {
      return false;
    }
  });
  const [newOrderToast, setNewOrderToast] = useState<{
    orderId: string;
    storeName: string;
    totalUSD: number;
  } | null>(null);
  const initialOrdersLoadedRef = useRef(false);
  const seenOrderIdsRef = useRef<Set<string>>(new Set());

  // Store Currency Policy Control State (SYP & USD only)
  const [policyMode, setPolicyMode] = useState<StoreCurrencyMode>(
    systemConfig.storeCurrencyMode || 'both_usd_syp'
  );
  const [policyRate, setPolicyRate] = useState<string>(
    String(systemConfig.sypExchangeRate ?? 13500)
  );
  const [savingPolicy, setSavingPolicy] = useState(false);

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
  const [newPayoutMethod, setNewPayoutMethod] = useState<'iban' | 'sham_cash'>('sham_cash');
  const [newPayout, setNewPayout] = useState('');
  const [newStorePerms, setNewStorePerms] = useState<StorePermissions>(DEFAULT_STORE_PERMS);

  // Store Inspection & Ban Modals
  const [inspectStore, setInspectStore] = useState<Store | null>(null);
  const [banTargetStore, setBanTargetStore] = useState<Store | null>(null);
  const [banReason, setBanReason] = useState('');
  const [banBusy, setBanBusy] = useState(false);

  // Order Edit / Transfer / Cancel Modals
  const [editingOrder, setEditingOrder] = useState<GiftOrder | null>(null);
  const [editRecipientName, setEditRecipientName] = useState('');
  const [editRecipientPhone, setEditRecipientPhone] = useState('');
  const [editRecipientAddress, setEditRecipientAddress] = useState('');
  const [editDeliveryDate, setEditDeliveryDate] = useState('');
  const [editDeliveryTimeSlot, setEditDeliveryTimeSlot] = useState('');
  const [editCourier, setEditCourier] = useState('');
  const [editEta, setEditEta] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<OrderStatus>('pending_merchant');

  const [transferOrder, setTransferOrder] = useState<GiftOrder | null>(null);
  const [transferTargetStoreId, setTransferTargetStoreId] = useState('');
  const [transferReason, setTransferReason] = useState('');

  const [cancelOrderTarget, setCancelOrderTarget] = useState<GiftOrder | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [orderActionBusy, setOrderActionBusy] = useState(false);

  const [courierDraft, setCourierDraft] = useState<Record<string, string>>({});
  const [proofDraft, setProofDraft] = useState<Record<string, string>>({});
  const [resolutionDraft, setResolutionDraft] = useState<Record<string, string>>({});

  const sypRate = systemConfig.sypExchangeRate ?? 13500;
  const sypOnly = systemConfig.storeCurrencyMode === 'syp_only';
  const selectedGov = SYRIAN_GOVERNORATES.find((g) => g.id === newGov) || SYRIAN_GOVERNORATES[0];

  useEffect(() => {
    setPolicyMode(systemConfig.storeCurrencyMode || 'both_usd_syp');
    setPolicyRate(String(systemConfig.sypExchangeRate ?? 13500));
  }, [systemConfig]);

  useEffect(() => {
    try {
      localStorage.setItem('sc_staff_alert_muted', soundMuted ? '1' : '0');
    } catch {
      // Safe fallback
    }
  }, [soundMuted]);

  useEffect(() => {
    setNewCity(selectedGov.cities[0]?.[lang] || selectedGov.name[lang]);
  }, [newGov, lang, selectedGov]);

  useEffect(() => {
    if (!firebaseUser || !hasAccess) return;
    const u1 = subscribeAllStores(setStores);
    const u2 =
      canMonitorOrders || canTrackDeliveries ? subscribeAllOrders(setOrders) : () => undefined;
    const u3 = canResolveIssues ? subscribeIssuesForStaffOrOwner(setIssues) : () => undefined;
    const u4 =
      canAddStores || canApproveStores || canRemoveStores
        ? subscribeAllProductsForOwner(setProducts)
        : () => undefined;
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [
    firebaseUser,
    hasAccess,
    canMonitorOrders,
    canTrackDeliveries,
    canResolveIssues,
    canAddStores,
    canApproveStores,
    canRemoveStores,
  ]);

  // Real-time audio + toast alert when new pending_merchant orders arrive
  useEffect(() => {
    if (!firebaseUser || !hasAccess || (!canMonitorOrders && !canTrackDeliveries)) return;

    const currentIds = new Set(orders.map((o) => o.orderId));
    if (!initialOrdersLoadedRef.current) {
      if (orders.length > 0) {
        seenOrderIdsRef.current = currentIds;
        initialOrdersLoadedRef.current = true;
      } else {
        // Arm listener even if empty on mount
        const timer = setTimeout(() => {
          initialOrdersLoadedRef.current = true;
        }, 1200);
        return () => clearTimeout(timer);
      }
      return;
    }

    const newlyArrived = orders.filter(
      (o) => o.status === 'pending_merchant' && !seenOrderIdsRef.current.has(o.orderId)
    );
    seenOrderIdsRef.current = currentIds;

    if (newlyArrived.length > 0) {
      const latest = newlyArrived[0];
      setNewOrderToast({
        orderId: latest.orderId,
        storeName: latest.storeName,
        totalUSD: latest.totalChargedUSD ?? latest.subtotalUSD,
      });
      if (!soundMuted) {
        playOrderAlertSound();
      }
    }
  }, [orders, firebaseUser, hasAccess, canMonitorOrders, canTrackDeliveries, soundMuted]);

  const inspectStoreProducts = useMemo(() => {
    if (!inspectStore) return [];
    return products.filter((p) => p.storeId === inspectStore.storeId);
  }, [inspectStore, products]);

  const approvedStoresForTransfer = useMemo(() => {
    if (!transferOrder) return [];
    return stores.filter(
      (s) => s.storeId !== transferOrder.storeId && s.status !== 'banned'
    );
  }, [stores, transferOrder]);

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await loginUserWithEmail(staffEmail, staffPassword);
    } catch (err) {
      setAuthError(formatAuthError(err, lang));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await loginWithGoogle('customer');
    } catch (err) {
      setAuthError(formatAuthError(err, lang));
    } finally {
      setAuthBusy(false);
    }
  };

  if (!firebaseUser) {
    return (
      <section className="max-w-lg mx-auto px-6 py-12">
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-8 space-y-5 shadow-xs">
          <div className="text-center space-y-2">
            <Shield className="w-10 h-10 text-[#0D5D43] mx-auto" />
            <h1 className="font-display text-3xl font-bold text-[#16241E]">
              {lang === 'ar' ? 'بوابة موظفي العمليات' : 'Operations Staff Portal'}
            </h1>
            <p className="text-sm text-[#5A6B63]">
              {lang === 'ar'
                ? 'سجّل الدخول بحسابك المعتمد من المالك أو الأدمن لمتابعة المتاجر والطلبات والشكاوى.'
                : 'Sign in with your owner/admin-provisioned staff account to manage operations.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={authBusy}
            className="w-full py-3 text-sm font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] cursor-pointer disabled:opacity-60"
          >
            {lang === 'ar' ? 'الدخول عبر حساب Google المعتمد' : 'Continue with Google'}
          </button>

          <div className="relative flex items-center">
            <div className="grow border-t border-[#E2EAE5]" />
            <span className="shrink mx-3 text-[11px] text-[#5A6B63]">
              {lang === 'ar' ? 'أو بالبريد والرقم السري' : 'Or Email & Password'}
            </span>
            <div className="grow border-t border-[#E2EAE5]" />
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleStaffLogin} className="space-y-4">
            <input
              type="email"
              required
              dir="ltr"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="staff@syrianacadeau.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="password"
              required
              dir="ltr"
              value={staffPassword}
              onChange={(e) => setStaffPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 text-sm font-bold bg-[#16241E] text-white rounded-xl hover:bg-[#243830] cursor-pointer"
            >
              {authBusy
                ? lang === 'ar'
                  ? 'جاري تسجيل الدخول...'
                  : 'Signing In...'
                : lang === 'ar'
                  ? 'دخول الموظف'
                  : 'Staff Sign In'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  if (!hasAccess) {
    return (
      <section className="max-w-xl mx-auto px-6 py-14 text-center space-y-4">
        <Lock className="w-10 h-10 text-[#C4922A] mx-auto" />
        <h1 className="font-display text-3xl font-bold text-[#16241E]">
          {lang === 'ar' ? 'بوابة الموظفين المعتمدين' : 'Authorized Staff Portal'}
        </h1>
        <p className="text-sm text-[#5A6B63]">
          {lang === 'ar'
            ? `الحساب الحالي (${firebaseUser.email}) غير مفوّض حالياً بصلاحيات موظف. يرجى التواصل مع المالك أو الأدمن لتفعيل صلاحياتك.`
            : `Your account (${firebaseUser.email}) does not currently have active staff RBAC permissions. Please contact the Owner or Co-Admin to grant access.`}
        </p>
        <button
          type="button"
          onClick={() => void logoutUser()}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold border border-[#DCE5DF] rounded-xl bg-white cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
        </button>
      </section>
    );
  }

  const handleSaveCurrencyPolicy = async (targetMode: StoreCurrencyMode) => {
    setSavingPolicy(true);
    setStaffError('');
    try {
      const rateNum = Math.max(100, Number(policyRate) || 13500);
      await updateStoreCurrencyPolicy({
        storeCurrencyMode: targetMode,
        sypExchangeRate: rateNum,
        fallbackConfig: systemConfig,
      });
      setPolicyMode(targetMode);
      setStaffFeedback(
        targetMode === 'syp_only'
          ? lang === 'ar'
            ? 'تم إيقاف الدفع والتسوية بالدولار للمتاجر — العملة المعتمدة الآن هي الليرة السورية فقط.'
            : 'USD store settlements disabled — SYP Only mode is now active.'
          : lang === 'ar'
            ? 'تم تفعيل حسابات وتسويات المتاجر بالليرة السورية والدولار الأمريكي معاً.'
            : 'Both USD and SYP store settlements enabled.'
      );
    } catch (err) {
      setStaffError(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleAddStoreByStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAddStores) return;
    setStaffError('');
    try {
      const created = await registerMerchantStore({
        ownerUid: newOwnerUid.trim() || firebaseUser.uid,
        storeName: newStoreName,
        ownerName: newOwnerName,
        email: newEmail || firebaseUser.email || 'store@syrianacadeau.com',
        phone: newPhone,
        payoutMethod: newPayoutMethod,
        payoutAccount: newPayout || 'ShamCash-Pending',
        governorateId: newGov,
        city: newCity,
        category: newCategory,
        autoApprove: canApproveStores,
        storePermissions: newStorePerms,
      });
      setNewStoreName('');
      setNewOwnerName('');
      setNewOwnerUid('');
      setNewEmail('');
      setNewPayout('');
      setStaffFeedback(
        lang === 'ar'
          ? `تمت إضافة المتجر "${created.storeName}" وتحديد صلاحيات صاحبه بنجاح.`
          : `Store "${created.storeName}" created with assigned merchant permissions.`
      );
    } catch (err) {
      setStaffError(parseFirestoreErrorFriendly(err, lang));
    }
  };

  const handleToggleStorePerm = async (store: Store, key: keyof StorePermissions) => {
    const current: StorePermissions = store.storePermissions || DEFAULT_STORE_PERMS;
    const next: StorePermissions = {
      ...current,
      [key]: !current[key],
    };
    await updateStoreGovernance({
      storeId: store.storeId,
      status: store.status,
      canPublishProducts: store.canPublishProducts,
      expressVerified: store.expressVerified,
      storePermissions: next,
    });
    setStaffFeedback(
      lang === 'ar'
        ? `تم تحديث صلاحيات متجر "${store.storeName}".`
        : `Updated merchant permissions for "${store.storeName}".`
    );
  };

  const openEditOrderModal = (ord: GiftOrder) => {
    setEditingOrder(ord);
    setEditRecipientName(ord.recipientName);
    setEditRecipientPhone(ord.recipientPhone);
    setEditRecipientAddress(ord.recipientAddress);
    setEditDeliveryDate(ord.deliveryDate || '');
    setEditDeliveryTimeSlot(ord.deliveryTimeSlot || ord.deliverySlot || '');
    setEditCourier(ord.courierName || '');
    setEditEta(ord.etaMinutes || '60-90 min');
    setEditNotes(ord.orderNotes || '');
    setEditStatus(ord.status);
  };

  const handleSubmitEditOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    setOrderActionBusy(true);
    setStaffError('');
    try {
      await editOrderByAdminOrStaff({
        orderId: editingOrder.orderId,
        recipientName: editRecipientName,
        recipientAddress: editRecipientAddress,
        recipientPhone: editRecipientPhone,
        deliveryDate: editDeliveryDate,
        deliveryTimeSlot: editDeliveryTimeSlot,
        deliverySlot:
          editDeliveryDate && editDeliveryTimeSlot
            ? `${editDeliveryDate} · ${editDeliveryTimeSlot}`
            : editDeliveryTimeSlot,
        courierName: editCourier,
        etaMinutes: editEta,
        orderNotes: editNotes,
        status: editStatus,
      });
      setStaffFeedback(
        lang === 'ar'
          ? `تم تعديل بيانات الطلب رقم ${editingOrder.orderId} بنجاح.`
          : `Order ${editingOrder.orderId} updated.`
      );
      setEditingOrder(null);
    } catch (err) {
      setStaffError(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setOrderActionBusy(false);
    }
  };

  const handleSubmitTransferOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferOrder || !transferTargetStoreId) return;
    const targetStore = stores.find((s) => s.storeId === transferTargetStoreId);
    if (!targetStore) return;
    setOrderActionBusy(true);
    setStaffError('');
    try {
      await transferOrderToStore({
        order: transferOrder,
        targetStore,
        reason: transferReason,
      });
      setStaffFeedback(
        lang === 'ar'
          ? `تم تحويل الطلب رقم ${transferOrder.orderId} إلى متجر "${targetStore.storeName}".`
          : `Order ${transferOrder.orderId} transferred to "${targetStore.storeName}".`
      );
      setTransferOrder(null);
      setTransferTargetStoreId('');
      setTransferReason('');
    } catch (err) {
      setStaffError(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setOrderActionBusy(false);
    }
  };

  const handleSubmitCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelOrderTarget) return;
    setOrderActionBusy(true);
    setStaffError('');
    try {
      await cancelOrderByAdminOrStaff({
        orderId: cancelOrderTarget.orderId,
        reason: cancelReason,
      });
      setStaffFeedback(
        lang === 'ar'
          ? `تم إلغاء الطلب رقم ${cancelOrderTarget.orderId} واستبعاده من المستحقات.`
          : `Order ${cancelOrderTarget.orderId} cancelled.`
      );
      setCancelOrderTarget(null);
      setCancelReason('');
    } catch (err) {
      setStaffError(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setOrderActionBusy(false);
    }
  };

  const handleConfirmBanStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banTargetStore) return;
    setBanBusy(true);
    setStaffError('');
    try {
      const storeProducts = products.filter((p) => p.storeId === banTargetStore.storeId);
      const isCurrentlyBanned = banTargetStore.status === 'banned';
      await banOrUnbanMerchantStore({
        store: banTargetStore,
        ban: !isCurrentlyBanned,
        reason: banReason,
        productsOfStore: storeProducts,
      });
      setStaffFeedback(
        !isCurrentlyBanned
          ? lang === 'ar'
            ? `تم طرد المتجر "${banTargetStore.storeName}" من التطبيق وإيقاف منتجاته فوراً.`
            : `Store "${banTargetStore.storeName}" expelled & products deactivated.`
          : lang === 'ar'
            ? `تمت إعادة تفعيل المتجر "${banTargetStore.storeName}".`
            : `Store "${banTargetStore.storeName}" reinstated.`
      );
      setBanTargetStore(null);
      setBanReason('');
    } catch (err) {
      setStaffError(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setBanBusy(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-7">
      {/* Staff Header with Independent Audio Mute Toggle */}
      <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#0D5D43] font-bold">
            <Shield className="w-4 h-4" />
            <span>{lang === 'ar' ? 'بوابة العمليات والمراقبة RBAC' : 'Operations Staff RBAC Portal'}</span>
            {staffPerm?.roleTitle && (
              <span className="px-2 py-0.5 rounded-full bg-[#EAF4EE] text-[#0D5D43]">
                {ROLE_TITLE_LABELS[staffPerm.roleTitle][lang]}
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#16241E]">
            {staffPerm?.fullName || firebaseUser.email}
          </h1>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[
              [canAddStores, lang === 'ar' ? 'إضافة متاجر' : 'Add Stores'],
              [canApproveStores, lang === 'ar' ? 'اعتماد وطرد متاجر' : 'Approve & Expel'],
              [canRemoveStores, lang === 'ar' ? 'حذف متاجر ومنتجات' : 'Delete Stores/Items'],
              [canMonitorOrders, lang === 'ar' ? 'تعديل وتحويل الطلبات' : 'Edit/Transfer Orders'],
              [canTrackDeliveries, lang === 'ar' ? 'تتبع التوصيل' : 'Track Delivery'],
              [canResolveIssues, lang === 'ar' ? 'حل الشكاوى' : 'Resolve Issues'],
            ].map(([allowed, label], idx) => (
              <span
                key={idx}
                className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                  allowed ? 'bg-[#EAF4EE] text-[#0D5D43]' : 'bg-[#F3F6F4] text-[#9AA5A0] line-through'
                }`}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {(canMonitorOrders || canTrackDeliveries) && (
            <button
              type="button"
              onClick={() => setSoundMuted((m) => !m)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border cursor-pointer transition-colors ${
                soundMuted
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-[#EAF4EE] text-[#0D5D43] border-[#0D5D43]/25'
              }`}
            >
              {soundMuted ? (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'صوت التنبيه: مكتوم' : 'Alert Sound: Muted'}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'صوت التنبيه: مفعّل' : 'Alert Sound: On'}</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#DCE5DF] rounded-xl hover:bg-[#F3F6F4] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'خروج' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {/* Incoming New Order Toast Notification */}
      {newOrderToast && (
        <div className="p-4 rounded-2xl bg-[#0D5D43] text-white flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-[#F3DF9C]" />
            </div>
            <div>
              <div className="font-bold">
                {lang === 'ar'
                  ? `طلب جديد وارد رقم ${newOrderToast.orderId} — متجر «${newOrderToast.storeName}»`
                  : `New Incoming Order ${newOrderToast.orderId} — "${newOrderToast.storeName}"`}
              </div>
              <div className="text-[11px] text-[#D6EDE2] tabular-nums">
                {formatStoreMoney(newOrderToast.totalUSD, 'SYP', sypRate, lang)}
                {!sypOnly && ` (${formatStoreMoney(newOrderToast.totalUSD, 'USD', sypRate, lang)})`}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNewOrderToast(null)}
            className="px-3 py-1.5 bg-white text-[#0D5D43] text-xs font-bold rounded-lg cursor-pointer"
          >
            {lang === 'ar' ? 'حسناً' : 'Dismiss'}
          </button>
        </div>
      )}

      {staffFeedback && (
        <div className="p-3.5 rounded-xl bg-[#EAF4EE] border border-[#B8DEC7] text-xs text-[#0D5D43] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{staffFeedback}</span>
          </div>
          <button type="button" onClick={() => setStaffFeedback('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {staffError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-2">
          <span>{staffError}</span>
          <button type="button" onClick={() => setStaffError('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Store Currency Policy Control Card (SYP & USD Only / Disable USD -> SYP Only) */}
      <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#0D5D43]" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#16241E]">
                {lang === 'ar'
                  ? 'عملة حسابات ودفع المتاجر (الليرة السورية والدولار فقط)'
                  : 'Store Payout Currency Control (SYP & USD Only)'}
              </h2>
              <p className="text-xs text-[#5A6B63]">
                {lang === 'ar'
                  ? 'تُحسب أرصدة المتاجر بالليرة السورية والدولار الأمريكي فقط، ويمكنك إيقاف الدفع بالدولار واعتماد الليرة السورية فقط من هنا.'
                  : 'Store balances settle strictly in SYP & USD. Disable USD settlements here to switch all stores to SYP only.'}
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              policyMode === 'syp_only'
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-[#EAF4EE] text-[#0D5D43] border border-[#0D5D43]/20'
            }`}
          >
            {policyMode === 'syp_only'
              ? lang === 'ar'
                ? 'الحالة: ليرة سورية فقط (الدولار موقوف)'
                : 'Active: SYP Only (USD Stopped)'
              : lang === 'ar'
                ? 'الحالة: الدولار + الليرة السورية'
                : 'Active: USD + SYP'}
          </span>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#5A6B63]">
              {lang === 'ar' ? 'سعر صرف 1$ بالليرة السورية:' : '1 USD -> SYP Rate:'}
            </label>
            <input
              type="number"
              min="100"
              step="100"
              value={policyRate}
              onChange={(e) => setPolicyRate(e.target.value)}
              className="px-3 py-2 text-xs font-bold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl w-36 tabular-nums"
            />
          </div>

          <button
            type="button"
            disabled={savingPolicy}
            onClick={() => void handleSaveCurrencyPolicy('both_usd_syp')}
            className={`px-4 py-2 text-xs font-bold rounded-xl border cursor-pointer disabled:opacity-60 ${
              policyMode === 'both_usd_syp'
                ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                : 'bg-white text-[#16241E] border-[#DCE5DF] hover:border-[#0D5D43]'
            }`}
          >
            {lang === 'ar' ? 'تفعيل الدولار + الليرة السورية' : 'Enable USD + SYP'}
          </button>

          <button
            type="button"
            disabled={savingPolicy}
            onClick={() => void handleSaveCurrencyPolicy('syp_only')}
            className={`px-4 py-2 text-xs font-bold rounded-xl border cursor-pointer disabled:opacity-60 ${
              policyMode === 'syp_only'
                ? 'bg-amber-700 text-white border-amber-700'
                : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
            }`}
          >
            {lang === 'ar' ? 'إيقاف الدولار — ليرة سورية فقط' : 'Stop USD — SYP Only'}
          </button>
        </div>
      </div>

      {/* Add Store by Staff */}
      {canAddStores && (
        <form
          onSubmit={handleAddStoreByStaff}
          className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#0D5D43]" />
            <h2 className="font-display text-xl font-bold text-[#16241E]">
              {lang === 'ar' ? 'إضافة صاحب متجر جديد وتحديد صلاحياته' : 'Onboard Store & Assign Permissions'}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم المتجر' : 'Store Name'}
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
            <input
              type="text"
              required
              value={newOwnerName}
              onChange={(e) => setNewOwnerName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم صاحب المتجر' : 'Owner Name'}
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="store@email.sy"
              dir="ltr"
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
            <input
              type="text"
              value={newOwnerUid}
              onChange={(e) => setNewOwnerUid(e.target.value)}
              placeholder={lang === 'ar' ? 'UID صاحب المتجر (لربط حسابه)' : 'Merchant UID'}
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-mono-code"
            />
            <input
              type="tel"
              required
              dir="ltr"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+963 9..."
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
            <select
              value={newGov}
              onChange={(e) => setNewGov(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            >
              {SYRIAN_GOVERNORATES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name[lang]}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              placeholder={lang === 'ar' ? 'المدينة' : 'City'}
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as StoreCategory)}
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            >
              {(Object.keys(STORE_CATEGORY_LABELS) as StoreCategory[]).map((c) => (
                <option key={c} value={c}>
                  {STORE_CATEGORY_LABELS[c][lang]}
                </option>
              ))}
            </select>
            <select
              value={newPayoutMethod}
              onChange={(e) => setNewPayoutMethod(e.target.value as 'iban' | 'sham_cash')}
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            >
              <option value="sham_cash">{lang === 'ar' ? 'شام كاش (Sham Cash)' : 'Sham Cash'}</option>
              <option value="iban">{lang === 'ar' ? 'تحويل بنكي IBAN' : 'Bank Transfer IBAN'}</option>
            </select>
            <input
              type="text"
              value={newPayout}
              onChange={(e) => setNewPayout(e.target.value)}
              placeholder={lang === 'ar' ? 'رقم حساب شام كاش أو IBAN' : 'Sham Cash / IBAN Account'}
              className="px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl lg:col-span-3"
            />
          </div>

          <div className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] space-y-2.5">
            <div className="text-xs font-bold text-[#16241E]">
              {lang === 'ar' ? 'صلاحيات صاحب المتجر:' : 'Merchant Portal Permissions:'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
              {STORE_PERM_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 p-2 rounded-lg bg-white border border-[#DCE5DF] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={newStorePerms[item.key]}
                    onChange={(e) =>
                      setNewStorePerms((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="accent-[#0D5D43]"
                  />
                  <span className="font-semibold">{lang === 'ar' ? item.ar : item.en}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
          >
            {lang === 'ar' ? 'إضافة المتجر وتفعيل الصلاحيات' : 'Add Store with Permissions'}
          </button>
        </form>
      )}

      {/* Stores Governance, Catalog Inspection & Ban/Expel Controls */}
      {(canApproveStores || canRemoveStores || canAddStores) && (
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <StoreIcon className="w-5 h-5 text-[#0D5D43]" />
            <h2 className="font-display text-2xl font-bold text-[#16241E]">
              {lang === 'ar'
                ? `إدارة المتاجر ومعاينة العروض والأصناف (${stores.length})`
                : `Stores, Catalog Inspection & Expulsion (${stores.length})`}
            </h2>
          </div>
          <div className="space-y-3">
            {stores.map((st) => {
              const perms: StorePermissions = st.storePermissions || DEFAULT_STORE_PERMS;
              const storeProdsCount = products.filter((p) => p.storeId === st.storeId).length;
              const isBanned = st.status === 'banned';
              return (
                <div
                  key={st.storeId}
                  className={`p-4 rounded-xl border space-y-3 ${
                    isBanned
                      ? 'bg-red-50/60 border-red-200'
                      : 'bg-[#FAFCFB] border-[#DCE5DF]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#16241E]">{st.storeName}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isBanned
                              ? 'bg-red-100 text-red-800'
                              : st.status === 'approved'
                                ? 'bg-[#EAF4EE] text-[#0D5D43]'
                                : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {isBanned
                            ? lang === 'ar'
                              ? 'مطرود / محظور'
                              : 'Banned / Expelled'
                            : st.status}
                        </span>
                      </div>
                      <div className="text-[#5A6B63]">
                        {st.ownerName} · {SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang]} (
                        {st.city}) · {storeProdsCount} {lang === 'ar' ? 'صنف منشور' : 'products'}
                      </div>
                      {isBanned && st.banReason && (
                        <div className="text-[11px] font-semibold text-red-700">
                          {lang === 'ar' ? 'سبب الطرد:' : 'Ban Reason:'} {st.banReason}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectStore(st)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white border border-[#DCE5DF] hover:border-[#0D5D43] text-[#16241E] rounded-lg cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#0D5D43]" />
                        <span>
                          {lang === 'ar' ? `معاينة المعروض (${storeProdsCount})` : `Inspect (${storeProdsCount})`}
                        </span>
                      </button>

                      {canApproveStores && !isBanned && (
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
                          className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                            st.status === 'approved'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-[#0D5D43] text-white'
                          }`}
                        >
                          {st.status === 'approved' ? (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'إيقاف مؤقت' : 'Suspend'}</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'اعتماد' : 'Approve'}</span>
                            </>
                          )}
                        </button>
                      )}

                      {(canApproveStores || canRemoveStores) && (
                        <button
                          type="button"
                          onClick={() => {
                            setBanTargetStore(st);
                            setBanReason(st.banReason || '');
                          }}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                            isBanned
                              ? 'bg-[#0D5D43] text-white'
                              : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                          }`}
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>
                            {isBanned
                              ? lang === 'ar'
                                ? 'إعادة تفعيل المتجر'
                                : 'Reinstate Store'
                              : lang === 'ar'
                                ? 'طرد التاجر'
                                : 'Expel Merchant'}
                          </span>
                        </button>
                      )}

                      {canRemoveStores && (
                        <button
                          type="button"
                          onClick={() => void removeStoreByStaffOrOwner(st.storeId)}
                          title={lang === 'ar' ? 'إزالة المتجر نهائياً' : 'Remove Store'}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {(canApproveStores || canAddStores) && !isBanned && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E6ECE8]">
                      <span className="text-[11px] font-bold text-[#5A6B63] me-1">
                        {lang === 'ar' ? 'صلاحيات التاجر:' : 'Store Permissions:'}
                      </span>
                      {STORE_PERM_ITEMS.map((item) => {
                        const enabled = perms[item.key];
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => void handleToggleStorePerm(st, item.key)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                              enabled
                                ? 'bg-[#EAF4EE] text-[#0D5D43] border-[#0D5D43]/30'
                                : 'bg-white text-[#9AA5A0] border-[#DCE5DF] line-through'
                            }`}
                          >
                            {lang === 'ar' ? item.ar : item.en}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Orders Monitoring, Edit, Transfer, Cancel & Delivery Tracking */}
      {(canMonitorOrders || canTrackDeliveries) && (
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-[#0D5D43]" />
            <h2 className="font-display text-2xl font-bold text-[#16241E]">
              {lang === 'ar'
                ? `مراقبة الطلبات والتعديل والتحويل والتسليم (${orders.length})`
                : `Orders Governance, Transfer & Tracking (${orders.length})`}
            </h2>
          </div>

          <div className="space-y-3">
            {orders.map((ord) => {
              const isTerminal = ord.status === 'delivered' || ord.status === 'rejected' || ord.status === 'cancelled';
              return (
                <div
                  key={ord.orderId}
                  className={`p-4 rounded-xl border space-y-3 text-xs ${
                    ord.status === 'cancelled'
                      ? 'bg-red-50/40 border-red-200'
                      : 'bg-[#FAFCFB] border-[#DCE5DF]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-code font-bold text-[#0D5D43]">{ord.orderId}</span> ·{' '}
                      <span className="font-mono-code text-[11px] text-[#5A6B63]">
                        {formatTimestampDateTime(ord.createdAt, lang)}
                      </span>{' '}
                      · <span className="font-bold text-[#16241E]">{ord.storeName}</span> ·{' '}
                      <span className="text-[#5A6B63]">
                        {SYRIAN_GOVERNORATES.find((g) => g.id === ord.governorateId)?.name[lang]}
                      </span>
                    </div>
                    <div className="font-bold text-[#16241E] tabular-nums">
                      {formatMoney(ord.totalChargedUSD ?? ord.subtotalUSD, currency, lang)} ·{' '}
                      <span className="text-[#0D5D43]">
                        {lang === 'ar' ? 'صافي المتجر:' : 'Net:'}{' '}
                        {formatStoreMoney(ord.merchantNetUSD, 'SYP', sypRate, lang)}
                        {!sypOnly && ` (${formatStoreMoney(ord.merchantNetUSD, 'USD', sypRate, lang)})`}
                      </span>{' '}
                      ·{' '}
                      <span
                        className={
                          ord.status === 'cancelled' || ord.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-[#0D5D43]'
                        }
                      >
                        {ord.status === 'delivered'
                          ? lang === 'ar'
                            ? `تم تسليم طلب رقم ${ord.orderId}`
                            : `Delivered #${ord.orderId}`
                          : ord.status}
                      </span>
                    </div>
                  </div>

                  <div className="text-[#5A6B63] space-y-1">
                    <div>
                      {ord.itemSummary} → <strong>{ord.recipientName}</strong> ({ord.recipientAddress} ·{' '}
                      <span dir="ltr">{ord.recipientPhone}</span>)
                    </div>
                    {(ord.deliverySlot || ord.deliveryDate || ord.orderNotes) && (
                      <div className="text-[11px] text-[#42544C]">
                        {ord.deliverySlot ? `${lang === 'ar' ? 'الموعد:' : 'Schedule:'} ${ord.deliverySlot}` : ''}
                        {ord.orderNotes ? ` · ${lang === 'ar' ? 'ملاحظات:' : 'Notes:'} ${ord.orderNotes}` : ''}
                      </div>
                    )}
                    {ord.selectedAdditionals && ord.selectedAdditionals.length > 0 && (
                      <div className="text-[11px] text-[#0D5D43] font-semibold">
                        {lang === 'ar' ? 'الإضافات:' : 'Additionals:'}{' '}
                        {ord.selectedAdditionals.map((a) => (lang === 'ar' ? a.titleAr : a.titleEn)).join('، ')}
                      </div>
                    )}
                  </div>

                  {/* Governance Buttons: Edit / Transfer Store / Cancel Order */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6ECE8]">
                    <button
                      type="button"
                      onClick={() => openEditOrderModal(ord)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#DCE5DF] hover:border-[#0D5D43] rounded-lg font-bold text-[#16241E] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#0D5D43]" />
                      <span>{lang === 'ar' ? 'تعديل الطلب' : 'Edit Order'}</span>
                    </button>

                    {!isTerminal && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setTransferOrder(ord);
                            const firstAlt = stores.find(
                              (s) => s.storeId !== ord.storeId && s.status !== 'banned'
                            );
                            setTransferTargetStoreId(firstAlt?.storeId || '');
                            setTransferReason('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#EAF4EE] text-[#0D5D43] border border-[#0D5D43]/25 rounded-lg font-bold cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'تحويل لمتجر آخر' : 'Transfer Store'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setCancelOrderTarget(ord);
                            setCancelReason('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg font-bold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'إلغاء الطلب' : 'Cancel Order'}</span>
                        </button>
                      </>
                    )}
                  </div>

                  {canTrackDeliveries && !isTerminal && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6ECE8]">
                      <input
                        type="text"
                        value={courierDraft[ord.orderId] ?? ord.courierName ?? ''}
                        onChange={(e) =>
                          setCourierDraft((prev) => ({
                            ...prev,
                            [ord.orderId]: e.target.value,
                          }))
                        }
                        placeholder={lang === 'ar' ? 'اسم المندوب' : 'Courier name'}
                        className="px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-lg w-40"
                      />
                      <input
                        type="text"
                        value={proofDraft[ord.orderId] ?? ''}
                        onChange={(e) =>
                          setProofDraft((prev) => ({
                            ...prev,
                            [ord.orderId]: e.target.value,
                          }))
                        }
                        placeholder={lang === 'ar' ? 'رمز OTP / إثبات' : 'Delivery proof'}
                        className="px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-lg w-36 font-mono-code"
                      />
                      {(['out_for_delivery', 'delivered'] as OrderStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            void staffUpdateDeliveryTracking({
                              orderId: ord.orderId,
                              status: st,
                              courierName:
                                courierDraft[ord.orderId] || ord.courierName || 'Store Courier',
                              etaMinutes: ord.etaMinutes,
                              deliveryProof:
                                st === 'delivered'
                                  ? proofDraft[ord.orderId]?.trim() || 'Verified by Staff'
                                  : undefined,
                            })
                          }
                          className="px-3 py-1.5 bg-[#0D5D43] text-white font-semibold rounded-lg cursor-pointer"
                        >
                          {st === 'out_for_delivery'
                            ? lang === 'ar'
                              ? 'تحديث: قيد التوصيل'
                              : 'Mark Out for Delivery'
                            : lang === 'ar'
                              ? 'تأكيد التسليم'
                              : 'Mark Delivered'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Support Issues Resolution */}
      {canResolveIssues && (
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#0D5D43]" />
            <h2 className="font-display text-2xl font-bold text-[#16241E]">
              {lang === 'ar' ? `تذاكر وحل المشاكل (${issues.length})` : 'Support Issues Resolution'}
            </h2>
          </div>

          {issues.length === 0 ? (
            <p className="text-xs text-[#5A6B63]">
              {lang === 'ar' ? 'لا توجد مشاكل مفتوحة.' : 'No open issues.'}
            </p>
          ) : (
            <div className="space-y-3">
              {issues.map((iss) => (
                <div
                  key={iss.issueId}
                  className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] text-xs space-y-2"
                >
                  <div className="flex justify-between font-bold text-[#16241E]">
                    <span>
                      {iss.subject} ({iss.orderId})
                    </span>
                    <span className="text-[#0D5D43]">{iss.status}</span>
                  </div>
                  <p className="text-[#5A6B63]">
                    {iss.reporterName}: {iss.details}
                  </p>
                  {iss.status !== 'resolved' ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <input
                        type="text"
                        value={resolutionDraft[iss.issueId] ?? ''}
                        onChange={(e) =>
                          setResolutionDraft((prev) => ({
                            ...prev,
                            [iss.issueId]: e.target.value,
                          }))
                        }
                        placeholder={lang === 'ar' ? 'ملاحظة الحل...' : 'Resolution note...'}
                        className="flex-1 px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-lg"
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
                        className="px-4 py-1.5 bg-[#0D5D43] text-white font-bold rounded-lg cursor-pointer"
                      >
                        {lang === 'ar' ? 'تم الحل' : 'Resolve'}
                      </button>
                    </div>
                  ) : (
                    <div className="text-[#0D5D43] font-semibold">
                      {lang === 'ar' ? 'الحل:' : 'Resolution:'} {iss.resolutionNote}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inspect Store Catalog Modal */}
      {inspectStore && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE5DF] rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6ECE8] pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#16241E]">
                  {lang === 'ar'
                    ? `معاينة منتجات وعروض متجر: ${inspectStore.storeName}`
                    : `Store Catalog Inspection: ${inspectStore.storeName}`}
                </h3>
                <p className="text-xs text-[#5A6B63]">
                  {inspectStore.ownerName} · {inspectStore.city} · {inspectStoreProducts.length}{' '}
                  {lang === 'ar' ? 'صنف' : 'items'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(canApproveStores || canRemoveStores) && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectStore;
                      setInspectStore(null);
                      setBanTargetStore(target);
                      setBanReason(target.banReason || '');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-red-50 text-red-700 border border-red-200 rounded-lg cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>
                      {inspectStore.status === 'banned'
                        ? lang === 'ar'
                          ? 'إعادة التفعيل'
                          : 'Reinstate'
                        : lang === 'ar'
                          ? 'طرد المتجر'
                          : 'Expel Store'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInspectStore(null)}
                  className="p-1.5 text-[#5A6B63] hover:text-[#16241E] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {inspectStoreProducts.length === 0 ? (
              <p className="text-xs text-[#5A6B63] py-8 text-center">
                {lang === 'ar'
                  ? 'لم يقم هذا المتجر بنشر أصناف خاصة به حتى الآن.'
                  : 'This store has not published any custom items yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inspectStoreProducts.map((p) => {
                  const hasOffer = Boolean(p.originalPriceUSD && p.originalPriceUSD > p.priceUSD);
                  return (
                    <div
                      key={p.productId}
                      className="p-3.5 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] flex gap-3 text-xs"
                    >
                      <img
                        src={p.imageUrl || HERO_IMAGE}
                        alt={p.titleAr}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 rounded-lg object-cover shrink-0 bg-[#E3EDE7]"
                      />
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="font-bold text-sm text-[#16241E] truncate">
                          {lang === 'ar' ? p.titleAr : p.titleEn}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 tabular-nums">
                          <span className="font-bold text-[#0D5D43]">
                            {formatMoney(p.priceUSD, currency, lang)}
                          </span>
                          {hasOffer && (
                            <span className="line-through text-[#84958D]">
                              {formatMoney(p.originalPriceUSD!, currency, lang)}
                            </span>
                          )}
                          <span className="text-[10px] text-[#5A6B63]">
                            · {p.active ? (lang === 'ar' ? 'ظاهر' : 'Active') : (lang === 'ar' ? 'مخفي' : 'Hidden')}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {hasOffer && (
                            <button
                              type="button"
                              onClick={() =>
                                void removeProductOfferByAdminOrStaff({
                                  productId: p.productId,
                                  productTitle: p.titleEn,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-md font-bold cursor-pointer"
                            >
                              <Tag className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'حذف العرض المخالف' : 'Remove Offer'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void updateStoreProduct(p.productId, { active: !p.active })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#DCE5DF] rounded-md font-semibold cursor-pointer"
                          >
                            {p.active ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3 text-[#0D5D43]" />}
                            <span>{p.active ? (lang === 'ar' ? 'إخفاء' : 'Hide') : (lang === 'ar' ? 'إظهار' : 'Show')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteStoreProduct(p.productId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-md font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>{lang === 'ar' ? 'حذف الصنف' : 'Delete Item'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ban / Expel Store Confirmation Modal */}
      {banTargetStore && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmBanStore}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-xl font-bold text-[#16241E]">
              {banTargetStore.status === 'banned'
                ? lang === 'ar'
                  ? `إعادة تفعيل المتجر: ${banTargetStore.storeName}`
                  : `Reinstate Store: ${banTargetStore.storeName}`
                : lang === 'ar'
                  ? `طرد المتجر من التطبيق: ${banTargetStore.storeName}`
                  : `Expel Merchant: ${banTargetStore.storeName}`}
            </h3>
            <p className="text-xs text-[#5A6B63]">
              {banTargetStore.status === 'banned'
                ? lang === 'ar'
                  ? 'سيتم رفع الحظر وإتاحة صلاحية نشر المنتجات لهذا المتجر مجدداً.'
                  : 'Reinstates publishing access and removes the ban notice.'
                : lang === 'ar'
                  ? 'سيتم طرد التاجر فوراً وإيقاف عرض جميع أصنافه وعروضه في التطبيق لعدم التزامه بالسياسة.'
                  : 'Immediately expels the merchant from the marketplace and deactivates all published items.'}
            </p>
            {banTargetStore.status !== 'banned' && (
              <textarea
                required
                rows={3}
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب سبب الطرد أو المخالفة...' : 'Policy violation reason...'}
                className="w-full px-3 py-2 text-xs border border-[#DCE5DF] rounded-xl bg-[#FAFCFB]"
              />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBanTargetStore(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={banBusy}
                className={`px-4 py-2 text-xs font-bold text-white rounded-xl cursor-pointer ${
                  banTargetStore.status === 'banned' ? 'bg-[#0D5D43]' : 'bg-red-700'
                }`}
              >
                {banTargetStore.status === 'banned'
                  ? lang === 'ar'
                    ? 'تأكيد إعادة التفعيل'
                    : 'Confirm Reinstate'
                  : lang === 'ar'
                    ? 'تأكيد الطرد وإيقاف المنتجات'
                    : 'Confirm Expulsion'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitEditOrder}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#E6ECE8] pb-3">
              <h3 className="font-display text-xl font-bold text-[#16241E]">
                {lang === 'ar' ? `تعديل الطلب ${editingOrder.orderId}` : `Edit Order ${editingOrder.orderId}`}
              </h3>
              <button type="button" onClick={() => setEditingOrder(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5A6B63]" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'اسم المستلم' : 'Recipient Name'}</span>
                <input
                  type="text"
                  required
                  value={editRecipientName}
                  onChange={(e) => setEditRecipientName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'هاتف المستلم' : 'Recipient Phone'}</span>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={editRecipientPhone}
                  onChange={(e) => setEditRecipientPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold">{lang === 'ar' ? 'عنوان التوصيل' : 'Recipient Address'}</span>
                <input
                  type="text"
                  required
                  value={editRecipientAddress}
                  onChange={(e) => setEditRecipientAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'تاريخ التوصيل' : 'Delivery Date'}</span>
                <input
                  type="date"
                  value={editDeliveryDate}
                  onChange={(e) => setEditDeliveryDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'وقت التوصيل' : 'Time Slot'}</span>
                <input
                  type="text"
                  value={editDeliveryTimeSlot}
                  onChange={(e) => setEditDeliveryTimeSlot(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'المندوب' : 'Courier'}</span>
                <input
                  type="text"
                  value={editCourier}
                  onChange={(e) => setEditCourier(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'حالة الطلب' : 'Status'}</span>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-semibold"
                >
                  <option value="pending_merchant">pending_merchant</option>
                  <option value="accepted">accepted</option>
                  <option value="preparing">preparing</option>
                  <option value="out_for_delivery">out_for_delivery</option>
                  <option value="delivered">delivered</option>
                  <option value="rejected">rejected</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold">{lang === 'ar' ? 'ملاحظات الطلب' : 'Order Notes'}</span>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
              <button
                type="submit"
                disabled={orderActionBusy}
                className="px-5 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transfer Order to Another Store Modal */}
      {transferOrder && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitTransferOrder}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-xl font-bold text-[#16241E]">
              {lang === 'ar'
                ? `تحويل الطلب ${transferOrder.orderId} إلى متجر آخر`
                : `Transfer Order ${transferOrder.orderId}`}
            </h3>
            <p className="text-xs text-[#5A6B63]">
              {lang === 'ar'
                ? `المتجر الحالي: ${transferOrder.storeName}. سيتم إعادة الطلب كطلب جديد بانتظار قبول المتجر المختار.`
                : `Current Store: ${transferOrder.storeName}. Order will be reassigned as pending acceptance.`}
            </p>
            <div className="space-y-3 text-xs">
              <select
                required
                value={transferTargetStoreId}
                onChange={(e) => setTransferTargetStoreId(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-semibold"
              >
                <option value="">{lang === 'ar' ? 'اختر المتجر البديل...' : 'Select target store...'}</option>
                {approvedStoresForTransfer.map((st) => (
                  <option key={st.storeId} value={st.storeId}>
                    {st.storeName} — {SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang]} ({st.city})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder={lang === 'ar' ? 'سبب التحويل (اختياري)' : 'Transfer reason (optional)'}
                className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferOrder(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={orderActionBusy || !transferTargetStoreId}
                className="px-5 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer disabled:opacity-50"
              >
                {lang === 'ar' ? 'تأكيد التحويل' : 'Confirm Transfer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cancel Order Modal */}
      {cancelOrderTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitCancelOrder}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-xl font-bold text-[#16241E]">
              {lang === 'ar'
                ? `إلغاء الطلب رقم ${cancelOrderTarget.orderId}`
                : `Cancel Order ${cancelOrderTarget.orderId}`}
            </h3>
            <p className="text-xs text-[#5A6B63]">
              {lang === 'ar'
                ? 'سيتم تغيير حالة الطلب إلى ملغي واستبعاده تلقائياً من حسابات المبيعات والمستحقات.'
                : 'Order will be marked cancelled and excluded automatically from active sales & payouts.'}
            </p>
            <textarea
              rows={3}
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={lang === 'ar' ? 'سبب الإلغاء...' : 'Cancellation reason...'}
              className="w-full px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOrderTarget(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'تراجع' : 'Keep Order'}
              </button>
              <button
                type="submit"
                disabled={orderActionBusy}
                className="px-5 py-2 text-xs font-bold bg-red-700 text-white rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'تأكيد الإلغاء' : 'Confirm Cancellation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
