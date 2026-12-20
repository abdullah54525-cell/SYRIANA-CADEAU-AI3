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
import { CATEGORY_CARDS, STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { isOwnerEmail } from '../firebase';
import {
  createStaffActivationRequest,
  fetchMyStaffActivationRequest,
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
  reassignStoresToCategory,
  renameGovernorateCity,
} from '../services/firestoreService';
import {
  AppUser,
  Currency,
  GiftOrder,
  Language,
  OrderStatus,
  StaffPermission,
  Store,
  StoreProduct,
  StoreCategory,
  SupportIssue,
  PlatformCatalogConfig,
  StaffActivationRequest,
} from '../types';
import { ChatBoardHighManagement } from './ChatBoardHighManagement';
import { ChatBoardStoreManagement } from './ChatBoardStoreManagement';
import { PlatformCatalogPanel } from './PlatformCatalogPanel';
import { PlatformContentPanel } from './PlatformContentPanel';
import { CustomerChatMonitor } from './CustomerChatMonitor';


interface StaffPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: AppUser | null;
  staffPerm: StaffPermission | null;
  onGoCustomerAuth: () => void;
  platformCatalog?: PlatformCatalogConfig;
  products: StoreProduct[];
  onSavePlatformCatalog?: (config: PlatformCatalogConfig) => Promise<void>;
}

export function StaffPortal({
  lang,
  currency,
  firebaseUser,
  staffPerm,
  platformCatalog,
  products,
  onSavePlatformCatalog,
}: StaffPortalProps) {
  const isOwner = isOwnerEmail(firebaseUser?.email);
  const hasAccess = isOwner || Boolean(staffPerm?.active);

  const canAddStores = isOwner || Boolean(staffPerm?.canAddStores);
  const canRemoveStores = isOwner || Boolean(staffPerm?.canRemoveStores);
  const canApproveStores = isOwner || Boolean(staffPerm?.canApproveStores);
  const canMonitorOrders = isOwner || Boolean(staffPerm?.canMonitorOrders);
  const canTrackDeliveries = isOwner || Boolean(staffPerm?.canTrackDeliveries);
  const canResolveIssues = isOwner || Boolean(staffPerm?.canResolveIssues);
  const canManageCatalog =
    isOwner || Boolean(staffPerm?.canManageCatalog);

  // Direct Staff Auth Form
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activationRequest, setActivationRequest] = useState<StaffActivationRequest | null>(null);
  const [activationBusy, setActivationBusy] = useState(false);
  const [activationMsg, setActivationMsg] = useState('');
  const [showContentPanel, setShowContentPanel] = useState(false);
  const [catalogMode, setCatalogMode] = useState<'governorates' | 'display' | 'designs'>('governorates');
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
  const [newCategory, setNewCategory] = useState<StoreCategory>('flowers_cakes_sweets');
  const [storeCreationBusy, setStoreCreationBusy] = useState(false);
  const [storeCreationMessage, setStoreCreationMessage] = useState('');

  const [courierDraft, setCourierDraft] = useState<Record<string, string>>({});
  const [resolutionDraft, setResolutionDraft] = useState<Record<string, string>>({});
  const [activeStaffTab, setActiveStaffTab] = useState<
    'delivery_kanban' | 'chat_high_mgmt' | 'chat_store_mgmt' | 'stores' | 'issues'
  >('delivery_kanban');

  const selectedGov = SYRIAN_GOVERNORATES.find((g) => g.id === newGov) || SYRIAN_GOVERNORATES[0];

  useEffect(() => {
    setNewCity(selectedGov.cities[0]?.[lang] || selectedGov.name[lang]);
  }, [newGov, lang, selectedGov]);

  useEffect(() => {
    if (firebaseUser?.email) {
      void fetchMyStaffActivationRequest(firebaseUser.email).then(setActivationRequest);
    }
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
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#0D5D43]"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 text-sm font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] cursor-pointer disabled:opacity-60 transition-colors"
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

          <div className="space-y-2">


            <button
              type="button"
              disabled={authBusy}
              onClick={() => void loginWithGoogle('customer')}
              className="w-full py-2.5 text-sm font-medium border border-[#CBC5B7] rounded-xl hover:border-[#0D5D43] cursor-pointer transition-colors"
            >
              {lang === 'ar' ? 'الدخول بحساب Google' : 'Sign In with Google'}
            </button>
          </div>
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
          <div className="rounded-xl border border-[#DCD7CB] bg-[#F8F6EF] p-4 space-y-2 text-start">
            <p className="text-xs text-[#4B4E52]">
              {lang === 'ar'
                ? 'هل أضافك المالك كموظف؟ أرسل طلب تفعيل بحسابك الحالي ليظهر للمالك والآدمن بضغطة واحدة.'
                : 'Did the owner add you as staff? Send an activation request from this account so the owner or an admin can approve it in one click.'}
            </p>
            {activationRequest && (
              <p className="text-[11px] font-semibold text-[#007A3D]">
                {activationRequest.status === 'pending'
                  ? lang === 'ar'
                    ? 'طلبك بانتظار موافقة الإدارة.'
                    : 'Your request is waiting for approval.'
                  : activationRequest.status === 'approved'
                    ? lang === 'ar'
                      ? 'تمت الموافقة على طلبك، حدّث الصفحة للدخول.'
                      : 'Approved. Refresh to enter.'
                    : lang === 'ar'
                      ? 'تم رفض الطلب. تواصل مع المالك.'
                      : 'Request rejected. Contact the owner.'}
              </p>
            )}
            {activationMsg && <p className="text-[11px] text-[#4B4E52]">{activationMsg}</p>}
            <button
              type="button"
              disabled={activationBusy}
              onClick={async () => {
                if (!firebaseUser?.email) return;
                setActivationBusy(true);
                setActivationMsg('');
                try {
                  await createStaffActivationRequest({
                    email: firebaseUser.email,
                    fullName: firebaseUser.displayName || firebaseUser.email.split('@')[0],
                    phone: firebaseUser.phoneNumber || '',
                  });
                  setActivationRequest(await fetchMyStaffActivationRequest(firebaseUser.email));
                  setActivationMsg(
                    lang === 'ar' ? 'تم إرسال طلب التفعيل.' : 'Activation request sent.'
                  );
                } catch (error) {
                  setActivationMsg(
                    error instanceof Error ? error.message : lang === 'ar' ? 'تعذر إرسال الطلب.' : 'Could not send request.'
                  );
                } finally {
                  setActivationBusy(false);
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#007A3D] px-4 py-2 text-xs font-bold text-white disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {lang === 'ar' ? 'إرسال طلب تفعيل للمالك' : 'Send activation request'}
            </button>
          </div>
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
    if (storeCreationBusy) return;
    setStoreCreationBusy(true);
    setStoreCreationMessage('');
    try {
      await registerMerchantStore({
        ownerUid: newOwnerUid.trim() || firebaseUser.uid,
        storeName: newStoreName,
        ownerName: newOwnerName,
        email: newEmail,
        phone: newPhone,
        governorateId: selectedGov.id,
        city: newCity,
        category: newCategory,
        // Staff-created stores must remain pending until an authorized approval.
        autoApprove: false,
      });
      setNewStoreName('');
      setNewOwnerName('');
      setNewOwnerUid('');
      setNewEmail('');
      setStoreCreationMessage(lang === 'ar'
        ? 'تم إنشاء المتجر وإرساله إلى قائمة انتظار الاعتماد. لم يتم تفعيل النشر بعد.'
        : 'Store created and sent for approval. Publishing is not enabled yet.');
    } catch (error) {
      setStoreCreationMessage(error instanceof Error ? error.message : (lang === 'ar' ? 'تعذر إنشاء المتجر.' : 'Could not create the store.'));
    } finally {
      setStoreCreationBusy(false);
    }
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

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#DCD7CB]">
        {[
          { key: 'delivery_kanban', label: lang === 'ar' ? '🚚 مراقبة التوصيل المركزية (Kanban)' : 'Delivery Monitoring' },
          { key: 'chat_high_mgmt', label: lang === 'ar' ? '💬 لوحة الدردشة: الإدارة العليا' : 'High Mgmt Chat' },
          { key: 'chat_store_mgmt', label: lang === 'ar' ? '🏬 لوحة الدردشة: إدارة المتاجر' : 'Store Mgmt Chat' },
          { key: 'stores', label: lang === 'ar' ? `المتاجر واعتمادها (${stores.length})` : 'Stores' },
          { key: 'issues', label: lang === 'ar' ? `الشكاوى (${issues.length})` : 'Issues' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveStaffTab(tab.key as any)}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeStaffTab === tab.key
                ? 'bg-[#007A3D] text-white'
                : 'bg-[#FCFBF8] text-[#4B4E52] border border-[#DCD7CB] hover:text-[#141517]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* OPERATIONS CONTROL CENTER - LIVE FIRESTORE DATA */}
      {activeStaffTab === 'delivery_kanban' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: lang === 'ar' ? 'متاجر بانتظار الاعتماد' : 'Stores awaiting approval', value: stores.filter((store) => store.status === 'pending').length },
              { label: lang === 'ar' ? 'إجمالي الطلبات المسجلة' : 'Recorded orders', value: orders.length },
              { label: lang === 'ar' ? 'شكاوى تحتاج متابعة' : 'Open support issues', value: issues.filter((issue) => issue.status !== 'resolved').length },
              { label: lang === 'ar' ? 'طلبات قيد التوصيل' : 'Out for delivery', value: orders.filter((order) => order.status === 'out_for_delivery').length },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[#DCD7CB] bg-white p-5">
                <div className="text-xs text-[#5B554E]">{item.label}</div>
                <div className="mt-2 text-2xl font-bold tabular-nums text-[#0D5D43]">{item.value.toLocaleString()}</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs leading-6 text-amber-950">
            {lang === 'ar'
              ? 'مركز متابعة العمليات يعرض البيانات المسجلة فعلياً. لا يوجد أسطول توصيل مركزي؛ المتجر مسؤول عن التسليم، والمنصة تراقب الحالة فقط. الدفع الإلكتروني متوقف حالياً.'
              : 'This operations center shows actual recorded data. Stores handle their own deliveries; the platform monitors status only. Online payments are currently disabled.'}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
            {([
              { status: 'pending_merchant', title: lang === 'ar' ? 'بانتظار قبول المتجر' : 'Awaiting merchant', color: 'border-amber-300' },
              { status: 'preparing', title: lang === 'ar' ? 'قيد التجهيز' : 'Preparing', color: 'border-blue-300' },
              { status: 'out_for_delivery', title: lang === 'ar' ? 'مع المتجر للتسليم' : 'Out for delivery', color: 'border-violet-300' },
              { status: 'delivered', title: lang === 'ar' ? 'تم التسليم' : 'Delivered', color: 'border-emerald-300' },
            ] as const).map((column) => {
              const columnOrders = orders.filter((order) =>
                column.status === 'preparing'
                  ? order.status === 'accepted' || order.status === 'preparing'
                  : order.status === column.status
              );
              return (
                <section key={column.status} className={`min-w-0 rounded-2xl border-t-4 ${column.color} border border-[#DCD7CB] bg-[#FCFBF8] p-3 space-y-3`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#16241E]">{column.title}</h3>
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold tabular-nums">{columnOrders.length}</span>
                  </div>
                  {columnOrders.length === 0 ? (
                    <p className="rounded-lg bg-white p-4 text-center text-xs text-[#777]">{lang === 'ar' ? 'لا توجد طلبات في هذه الحالة' : 'No orders in this status'}</p>
                  ) : columnOrders.map((order) => (
                    <article key={order.orderId} className="rounded-xl border border-[#E5E0D5] bg-white p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#0D5D43]">{order.orderId}</span>
                        <span className="text-[10px] text-[#777]">{order.status}</span>
                      </div>
                      <div className="text-xs font-bold text-[#16241E]">{order.storeName}</div>
                      <div className="text-[11px] text-[#5B554E]">{order.itemSummary}</div>
                      <div className="text-[11px] text-[#5B554E]">{order.governorateId} · {order.recipientAddress}</div>
                      <div className="text-[11px] text-[#5B554E]">{lang === 'ar' ? 'المستلم:' : 'Recipient:'} {order.recipientName} · <span dir="ltr">{order.recipientPhone}</span></div>
                      {order.status !== 'delivered' && order.status !== 'rejected' && (
                        <div className="space-y-2 border-t border-[#EEE] pt-2">
                          <input
                            value={courierDraft[order.orderId] ?? order.courierName ?? ''}
                            onChange={(event) => setCourierDraft((prev) => ({ ...prev, [order.orderId]: event.target.value }))}
                            placeholder={lang === 'ar' ? 'اسم مسؤول التوصيل لدى المتجر' : 'Merchant delivery contact'}
                            className="w-full rounded-lg border border-[#DCD7CB] px-2 py-1.5 text-[11px]"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {(['preparing', 'out_for_delivery', 'delivered'] as const)
                              .filter((nextStatus) => nextStatus !== order.status && (
                                nextStatus === 'preparing' ? order.status === 'accepted' || order.status === 'pending_merchant' :
                                nextStatus === 'out_for_delivery' ? order.status === 'preparing' || order.status === 'accepted' :
                                order.status === 'out_for_delivery'
                              ))
                              .map((nextStatus) => (
                                <button key={nextStatus} type="button" onClick={() => void staffUpdateDeliveryTracking({
                                  orderId: order.orderId,
                                  status: nextStatus,
                                  courierName: courierDraft[order.orderId] ?? order.courierName ?? '',
                                  etaMinutes: order.etaMinutes || '',
                                })} className="rounded-md bg-[#0D5D43] px-2 py-1.5 text-[10px] font-bold text-white">
                                  {nextStatus === 'preparing' ? (lang === 'ar' ? 'بدء التجهيز' : 'Start prep') : nextStatus === 'out_for_delivery' ? (lang === 'ar' ? 'بدء التسليم' : 'Start delivery') : (lang === 'ar' ? 'تأكيد التسليم' : 'Confirm delivered')}
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </article>
                  ))}
                </section>
              );
            })}
          </div>

          <section className="rounded-2xl border border-[#DCD7CB] bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#16241E]">{lang === 'ar' ? 'المتاجر وحالة الاعتماد' : 'Stores & approval status'}</h3>
            {stores.length === 0 ? <p className="text-xs text-[#777]">{lang === 'ar' ? 'لا توجد بيانات متاجر متاحة لحسابك.' : 'No store records are available to this account.'}</p> : (
              <div className="overflow-x-auto"><table className="w-full text-xs text-start">
                <thead><tr className="border-b bg-[#F8FAF9]"><th className="p-2">{lang === 'ar' ? 'المتجر' : 'Store'}</th><th className="p-2">{lang === 'ar' ? 'المحافظة' : 'Governorate'}</th><th className="p-2">{lang === 'ar' ? 'الحالة' : 'Status'}</th><th className="p-2">{lang === 'ar' ? 'الطلبات' : 'Orders'}</th></tr></thead>
                <tbody>{stores.map((store) => <tr key={store.storeId} className="border-b"><td className="p-2 font-bold">{store.storeName}</td><td className="p-2">{store.governorateId}</td><td className="p-2">{store.status}</td><td className="p-2 tabular-nums">{orders.filter((order) => order.storeId === store.storeId).length}</td></tr>)}</tbody>
              </table></div>
            )}
          </section>
        </div>
      )}

      {/* TAB: HIGH MANAGEMENT CHAT */}
      {activeStaffTab === 'chat_high_mgmt' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-4 rounded-2xl bg-[#EAF3EE] border border-[#C6DDD1] text-xs text-[#0D5D43]">
            <span className="font-bold">لوحة الإدارة العليا (High Management): </span>
            تواصل وتوجيهات رسمية بين المالك والآدمن والموظفين مع تنبيهات صوتية قابلة للكتم.
          </div>
          <ChatBoardHighManagement
            currentUser={firebaseUser}
            profile={null}
            staffPerm={staffPerm}
            userRole={isOwner ? 'owner' : 'staff'}
          />
        </div>
      )}

      {/* TAB: STORE MANAGEMENT CHAT */}
      {activeStaffTab === 'chat_store_mgmt' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-4 rounded-2xl bg-[#EAF3EE] border border-[#C6DDD1] text-xs text-[#0D5D43]">
            <span className="font-bold">لوحة إدارة المتاجر: </span>
            قنوات متابعة المتاجر مع إمكانية حصر التعامل بموظف محدد وتنبيهات صوتية فورية.
          </div>
          <ChatBoardStoreManagement
            currentUser={firebaseUser}
            profile={null}
            staffPerm={staffPerm}
            userRole={isOwner ? 'owner' : 'staff'}
            stores={stores}
          />
        </div>
      )}

      {/* Staff Add Store (if permitted and tab is stores) */}
      {activeStaffTab === 'stores' && canAddStores && (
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
            <p className="sm:col-span-2 lg:col-span-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {lang === 'ar'
                ? 'لن نطلب بيانات التحويل أو شام كاش هنا. تُضاف بيانات التسوية لاحقاً عبر مسار مالي آمن بعد اعتماد المتجر.'
                : 'Bank or Sham Cash details are not collected here. Payout details are added later through a secure finance workflow after store approval.'}
            </p>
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
              {[
                ...CATEGORY_CARDS.map((item) => ({ id: item.id, label: platformCatalog?.categoryLabels?.[item.id] || STORE_CATEGORY_LABELS[item.id as StoreCategory] || item.label })),
                ...(platformCatalog?.customCategories || []).map((item) => ({ id: item.id, label: item.label })),
              ].filter((item) => !(platformCatalog?.hiddenCategoryIds || []).includes(item.id)).map((item) => (
                <option key={item.id} value={item.id}>{item.label[lang]}</option>
              ))}
            </select>
          </div>
          {storeCreationMessage && (
            <p role="status" className="rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-xs text-[#4B4E52]">
              {storeCreationMessage}
            </p>
          )}
          <button
            type="submit"
            disabled={storeCreationBusy}
            className="px-5 py-2.5 text-xs font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer disabled:opacity-60"
          >
            {storeCreationBusy
              ? (lang === 'ar' ? 'جارٍ إنشاء المتجر...' : 'Creating store...')
              : (lang === 'ar' ? 'إنشاء المتجر وإرساله للاعتماد' : 'Create Store & Submit for Approval')}
          </button>
        </form>
      )}

      {/* Stores Monitoring & Store-Only Permissions */}
      {activeStaffTab === 'stores' && (
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#141517]">
          {lang === 'ar' ? `مراقبة المتاجر (${stores.length})` : `Stores Governance (${stores.length})`}
        </h2>
        <div dir="ltr" className="grid gap-4 xl:grid-cols-2">
          <section dir={lang === 'ar' ? 'rtl' : 'ltr'} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3"><h3 className="mb-2 text-sm font-bold text-amber-900">{lang === 'ar' ? 'المتاجر بانتظار الاعتماد' : 'Pending approval'}</h3><div className="divide-y divide-[#EAE7DF]">{stores.filter((st) => st.status === 'pending').map((st) => (
            <div
              key={st.storeId}
              className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">{st.storeImageUrl && <img src={st.storeImageUrl} alt={st.storeName} className="h-14 w-14 rounded-lg object-cover" />}<div className="min-w-0">
                <div className="font-semibold text-sm text-[#141517]">{st.storeName}</div>
                <div className="text-xs text-[#5B554E]">
                  {st.ownerName} · {(platformCatalog?.governorateNames?.[st.governorateId]?.[lang] || SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang])} ({st.city}) ·{' '}
                  {STORE_CATEGORY_LABELS[st.category as StoreCategory]?.[lang] || platformCatalog?.customCategories?.find((item) => item.id === st.category)?.label[lang] || st.category}
                </div>
                <div className="mt-1 text-[10px] text-[#6B716C]">{st.email} · {st.phone} · {st.commercialRegistry || '—'} · {st.nationalId || '—'}</div>
                </div></div>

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

          ))}</div></section>
          <section dir={lang === 'ar' ? 'rtl' : 'ltr'} className="rounded-xl border border-[#C6DDD1] bg-[#F8FBF9] p-3"><h3 className="mb-2 text-sm font-bold text-[#073B21]">{lang === 'ar' ? 'المتاجر المعتمدة والمعلقة' : 'Approved & suspended stores'}</h3><div className="divide-y divide-[#EAE7DF]">{stores.filter((st) => st.status !== 'pending').map((st) => (
            <div
              key={st.storeId}
              className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">{st.storeImageUrl && <img src={st.storeImageUrl} alt={st.storeName} className="h-14 w-14 rounded-lg object-cover" />}<div className="min-w-0">
                <div className="font-semibold text-sm text-[#141517]">{st.storeName}</div>
                <div className="text-xs text-[#5B554E]">
                  {st.ownerName} · {(platformCatalog?.governorateNames?.[st.governorateId]?.[lang] || SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang])} ({st.city}) ·{' '}
                  {STORE_CATEGORY_LABELS[st.category as StoreCategory]?.[lang] || platformCatalog?.customCategories?.find((item) => item.id === st.category)?.label[lang] || st.category}
                </div>
                <div className="mt-1 text-[10px] text-[#6B716C]">{st.email} · {st.phone} · {st.commercialRegistry || '—'} · {st.nationalId || '—'}</div>
                </div></div>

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

          ))}</div></section>
        </div>
      </div>
      )}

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
      {/* Support Issues Section */}
      {activeStaffTab === 'issues' && canResolveIssues && (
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

      {canManageCatalog && platformCatalog && onSavePlatformCatalog && (
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#141517]">
                {lang === 'ar' ? 'إدارة محتوى الواجهة' : 'Storefront content control'}
              </h2>
              <p className="text-xs text-[#5B554E] mt-1">
                {lang === 'ar'
                  ? 'البنرات والمتاجر المميزة والعروض وأقسام المتاجر وصور المحافظات — كلها بصلاحيتك.'
                  : 'Banners, featured stores, offers, divisions and governorate images, all under your permission.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowContentPanel((prev) => !prev)}
              className="rounded-lg bg-[#007A3D] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {showContentPanel
                ? lang === 'ar'
                  ? 'إخفاء'
                  : 'Hide'
                : lang === 'ar'
                  ? 'فتح لوحة المحتوى'
                  : 'Open content panel'}
            </button>
          </div>
          {showContentPanel && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2 rounded-xl border border-[#DCD7CB] bg-white p-2">
                <button type="button" onClick={() => setCatalogMode('governorates')} className={`rounded-lg px-3 py-2 text-xs font-bold ${catalogMode === 'governorates' ? 'bg-[#007A3D] text-white' : 'bg-[#F4F2EC] text-[#33463E]'}`}>{lang === 'ar' ? 'المحافظات والمدن' : 'Governorates & Cities'}</button>
                <button type="button" onClick={() => setCatalogMode('display')} className={`rounded-lg px-3 py-2 text-xs font-bold ${catalogMode === 'display' ? 'bg-[#007A3D] text-white' : 'bg-[#F4F2EC] text-[#33463E]'}`}>{lang === 'ar' ? 'مجموعات عرض التطبيق' : 'App Display Groups'}</button>
                <button type="button" onClick={() => setCatalogMode('designs')} className={`rounded-lg px-3 py-2 text-xs font-bold ${catalogMode === 'designs' ? 'bg-[#007A3D] text-white' : 'bg-[#F4F2EC] text-[#33463E]'}`}>{lang === 'ar' ? 'تصاميم التطبيق والعروض' : 'App Designs & Offers'}</button>
              </div>
              {catalogMode === 'governorates' && <PlatformCatalogPanel mode="governorates" lang={lang} config={platformCatalog} stores={stores} onRenameCity={renameGovernorateCity} onReassignStores={async (storeIds, categoryId) => { if (!isOwner) throw new Error(lang === 'ar' ? 'نقل المتاجر بين الأقسام متاح للمالك فقط.' : 'Only the owner can move stores between categories.'); await reassignStoresToCategory(storeIds, categoryId); }} onSave={onSavePlatformCatalog} />}
              {catalogMode === 'display' && <PlatformCatalogPanel mode="display" lang={lang} config={platformCatalog} stores={stores} onReassignStores={async (storeIds, categoryId) => { if (!isOwner) throw new Error(lang === 'ar' ? 'نقل المتاجر بين الأقسام متاح للمالك فقط.' : 'Only the owner can move stores between categories.'); await reassignStoresToCategory(storeIds, categoryId); }} onSave={onSavePlatformCatalog} />}
              {catalogMode === 'designs' && <div className="space-y-8"><PlatformCatalogPanel mode="design" lang={lang} config={platformCatalog} stores={stores} onReassignStores={async (storeIds, categoryId) => { if (!isOwner) throw new Error(lang === 'ar' ? 'نقل المتاجر بين الأقسام متاح للمالك فقط.' : 'Only the owner can move stores between categories.'); await reassignStoresToCategory(storeIds, categoryId); }} onSave={onSavePlatformCatalog} /><PlatformContentPanel lang={lang} stores={stores} products={products} content={{ banners: platformCatalog.banners || [], featuredStores: platformCatalog.featuredStores || [], offers: platformCatalog.offers || [], offerGroups: platformCatalog.offerGroups || [] }} onSave={async (next) => { await onSavePlatformCatalog({ ...platformCatalog, banners: next.banners, featuredStores: next.featuredStores, offers: next.offers, offerGroups: next.offerGroups }); }} /></div>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
