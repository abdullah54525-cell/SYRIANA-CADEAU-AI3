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
  quickLoginFallback,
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
} from '../types';

interface StaffPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: AppUser | null;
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
              onClick={() => {
                quickLoginFallback('staff');
              }}
              className="w-full py-2.5 text-xs font-bold bg-[#E4EFE9] text-[#0D5D43] border border-[#0D5D43]/30 rounded-xl hover:bg-[#D5E6DD] transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-[#0D5D43]" />
              <span>
                {lang === 'ar'
                  ? 'الدخول المباشر لمشرف العمليات (تجريبي)'
                  : 'Direct Staff Operations Access (Demo)'}
              </span>
            </button>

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