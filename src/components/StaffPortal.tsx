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
} from '../services/firestoreService';
import {
  AppUser,
  Currency,
  GiftOrder,
  Language,
  OrderStatus,
  StaffPermission,
  Store,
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
  onSavePlatformCatalog?: (config: PlatformCatalogConfig) => Promise<void>;
}

export function StaffPortal({
  lang,
  currency,
  firebaseUser,
  staffPerm,
  platformCatalog,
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
    isOwner || Boolean(staffPerm?.canManageCatalog) || staffPerm?.roleType === 'admin';

  // Direct Staff Auth Form
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activationRequest, setActivationRequest] = useState<StaffActivationRequest | null>(null);
  const [activationBusy, setActivationBusy] = useState(false);
  const [activationMsg, setActivationMsg] = useState('');
  const [showContentPanel, setShowContentPanel] = useState(false);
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
  const [newPayout, setNewPayout] = useState('');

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

      {/* TAB: DELIVERY KANBAN (PDF PAGE 32) */}
      {activeStaffTab === 'delivery_kanban' && (
        <div className="space-y-8 animate-fadeIn">
          {/* Top KPI Cards from PDF Page 30 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E] font-medium">متاجر بانتظار الاعتماد</div>
              <div className="text-2xl font-bold text-[#141517] mt-1 tabular-nums">7</div>
              <div className="text-[10px] text-[#5A6B63]">منذ 24 ساعة</div>
            </div>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E] font-medium">طلبات اليوم</div>
              <div className="text-2xl font-bold text-[#007A3D] mt-1 tabular-nums">214</div>
              <div className="text-[10px] text-emerald-600 font-bold">▲ +6% مقارنة بالأمس</div>
            </div>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E] font-medium">شكاوى مفتوحة</div>
              <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">12</div>
              <div className="text-[10px] text-red-600 font-bold">3 عاجلة تحتاج تدخل</div>
            </div>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="text-xs text-[#5B554E] font-medium">اعتراضات تسوية</div>
              <div className="text-2xl font-bold text-[#141517] mt-1 tabular-nums">3</div>
              <div className="text-[10px] text-[#5A6B63]">قيد المراجعة المالية</div>
            </div>
          </div>

          {/* Kanban Board Columns (Page 32) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#16241E]">
                مراقبة التوصيل المركزية (Delivery Monitoring Kanban)
              </h3>
              <span className="text-xs text-[#5A6B63]">
                المراقبة لا تعني امتلاك المنصة لأسطول توصيل؛ التوصيل مسؤولية كل متجر مستقل
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Col 1: Ready (6) */}
              <div className="bg-[#F8FAF9] border border-[#DCE5DF] rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#E2EAE5] pb-2">
                  <span className="font-bold text-xs text-[#16241E]">1. جاهز للتوصيل (6)</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                </div>
                <div className="space-y-2.5">
                  <div className="p-3 bg-white rounded-xl border border-[#DCE5DF] shadow-xs text-xs space-y-1">
                    <div className="font-mono font-bold text-[#0D5D43]">SC-100240-B</div>
                    <div className="font-semibold text-[#16241E]">حلويات حلب • حلب</div>
                    <div className="text-[11px] text-[#5A6B63]">بقلاوة مشكلة 1 كغ • جاهز بالمتجر</div>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-[#DCE5DF] shadow-xs text-xs space-y-1">
                    <div className="font-mono font-bold text-[#0D5D43]">SC-100241-A</div>
                    <div className="font-semibold text-[#16241E]">ألعاب الشام • دمشق</div>
                    <div className="text-[11px] text-[#5A6B63]">لعبة تركيب خشبية • جاهز للتسليم</div>
                  </div>
                </div>
              </div>

              {/* Col 2: Out for delivery (9) */}
              <div className="bg-[#F8FAF9] border border-[#DCE5DF] rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#E2EAE5] pb-2">
                  <span className="font-bold text-xs text-[#16241E]">2. خارج للتوصيل (9)</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                </div>
                <div className="space-y-2.5">
                  <div className="p-3 bg-white rounded-xl border border-[#DCE5DF] shadow-xs text-xs space-y-1">
                    <div className="font-mono font-bold text-[#0D5D43]">SC-100231-A</div>
                    <div className="font-semibold text-[#16241E]">الورد الدمشقي • دمشق</div>
                    <div className="text-[11px] text-emerald-700 font-bold">باقة ورد فاخرة • متبقي 25 دقيقة</div>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-[#DCE5DF] shadow-xs text-xs space-y-1">
                    <div className="font-mono font-bold text-[#0D5D43]">SC-100237-C</div>
                    <div className="font-semibold text-[#16241E]">شركة تنظيف النخبة • حلب</div>
                    <div className="text-[11px] text-emerald-700 font-bold">طاقم تنظيف في الطريق للعميل</div>
                  </div>
                </div>
              </div>

              {/* Col 3: Delayed (4) */}
              <div className="bg-[#FFF5F5] border border-red-200 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-red-100 pb-2">
                  <span className="font-bold text-xs text-red-900">3. متأخر يحتاج متابعة (4)</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
                </div>
                <div className="space-y-2.5">
                  <div className="p-3 bg-white rounded-xl border border-red-200 shadow-xs text-xs space-y-2">
                    <div className="font-mono font-bold text-red-700">SC-100222-B</div>
                    <div className="text-[#16241E] font-medium">تأخر 55 د • السبب: ازدحام خان الوزير</div>
                    <button
                      type="button"
                      className="w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] cursor-pointer"
                    >
                      تنبيه المتجر بالدردشة
                    </button>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-red-200 shadow-xs text-xs space-y-2">
                    <div className="font-mono font-bold text-red-700">SC-100219-A</div>
                    <div className="text-[#16241E] font-medium">تأخر ساعتين • بلا سبب مسجل</div>
                    <button
                      type="button"
                      className="w-full py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] cursor-pointer"
                    >
                      تصعيد للإدارة العليا
                    </button>
                  </div>
                </div>
              </div>

              {/* Col 4: Delivered (38) */}
              <div className="bg-[#F8FAF9] border border-[#DCE5DF] rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#E2EAE5] pb-2">
                  <span className="font-bold text-xs text-[#0D5D43]">4. مسلّم مع إثبات (38)</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                </div>
                <div className="space-y-2.5">
                  <div className="p-3 bg-white rounded-xl border border-[#DCE5DF] shadow-xs text-xs space-y-1">
                    <div className="font-mono font-bold text-[#0D5D43]">SC-100228-A</div>
                    <div className="font-semibold text-[#16241E]">الورد الدمشقي • المزة</div>
                    <div className="text-[11px] text-emerald-800 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                      إثبات: صورة تسليم موثقة
                    </div>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-[#DCE5DF] shadow-xs text-xs space-y-1">
                    <div className="font-mono font-bold text-[#0D5D43]">SC-100226-A</div>
                    <div className="font-semibold text-[#16241E]">حلويات حلب • الشهباء</div>
                    <div className="text-[11px] text-emerald-800 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                      إثبات: توقيع المستلم موثق
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Store Performance Table (Page 32) */}
          <div className="bg-white border border-[#DCE5DF] rounded-3xl p-6 shadow-sm space-y-3">
            <h4 className="font-bold text-sm text-[#16241E]">أداء المتاجر في التوصيل (آخر 30 يوماً)</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-[#F8FAF9] text-[#42544C] border-b border-[#DCE5DF]">
                    <th className="py-2.5 px-4 font-bold">المتجر</th>
                    <th className="py-2.5 px-4 font-bold">نسبة التسليم بالوقت</th>
                    <th className="py-2.5 px-4 font-bold">متوسط التجهيز</th>
                    <th className="py-2.5 px-4 font-bold">شكاوى التوصيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEFEA]">
                  <tr>
                    <td className="py-2.5 px-4 font-bold">الورد الدمشقي</td>
                    <td className="py-2.5 px-4 text-emerald-700 font-bold">96%</td>
                    <td className="py-2.5 px-4">18 دقيقة</td>
                    <td className="py-2.5 px-4">1 شكوى (محلولة)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-bold">حلويات حلب الفاخرة</td>
                    <td className="py-2.5 px-4 text-emerald-700 font-bold">88%</td>
                    <td className="py-2.5 px-4">31 دقيقة</td>
                    <td className="py-2.5 px-4 text-amber-700 font-bold">4 شكاوى</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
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
              {[
                ...CATEGORY_CARDS.map((item) => ({ id: item.id, label: platformCatalog?.categoryLabels?.[item.id] || STORE_CATEGORY_LABELS[item.id as StoreCategory] || item.label })),
                ...(platformCatalog?.customCategories || []).map((item) => ({ id: item.id, label: item.label })),
              ].filter((item) => !(platformCatalog?.hiddenCategoryIds || []).includes(item.id)).map((item) => (
                <option key={item.id} value={item.id}>{item.label[lang]}</option>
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
      {activeStaffTab === 'stores' && (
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
                  {STORE_CATEGORY_LABELS[st.category as StoreCategory]?.[lang] || platformCatalog?.customCategories?.find((item) => item.id === st.category)?.label[lang] || st.category}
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
            <div className="space-y-8">
              <PlatformContentPanel
                lang={lang}
                stores={stores}
                content={{
                  banners: platformCatalog.banners || [],
                  featuredStores: platformCatalog.featuredStores || [],
                  offers: platformCatalog.offers || [],
                }}
                onSave={async (next) => {
                  await onSavePlatformCatalog({
                    ...platformCatalog,
                    banners: next.banners,
                    featuredStores: next.featuredStores,
                    offers: next.offers,
                  });
                }}
              />
              <PlatformCatalogPanel
                lang={lang}
                config={platformCatalog}
                onSave={onSavePlatformCatalog}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
