import { AlertCircle, CheckCircle2, Gift, LogOut, Mail, MapPin, Package, Phone, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import {
  formatAuthError,
  loginUserWithEmail,
  loginWithGoogle,
  logoutUser,
  registerUserWithEmail,
  reportOrderIssue,
  subscribeCustomerOrders,
  updateUserProfileDetails,
} from '../services/firestoreService';
import { Currency, GiftOrder, Language, OrderStatus, UserProfile } from '../types';
import { OrderTrackingBar } from './OrderTrackingBar';

interface CustomerPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  onProfileUpdated: (p: UserProfile) => void;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, { ar: string; en: string }> = {
  pending_merchant: { ar: 'بانتظار قبول المتجر', en: 'Awaiting Store Acceptance' },
  accepted: { ar: 'تم قبول الطلب', en: 'Accepted by Store' },
  preparing: { ar: 'قيد التجهيز والتغليف', en: 'Preparing Gift' },
  out_for_delivery: { ar: 'مع المندوب في الطريق', en: 'Out for Delivery' },
  delivered: { ar: 'تم التسليم بنجاح', en: 'Delivered' },
  rejected: { ar: 'مرفوض من المتجر', en: 'Rejected by Store' },
  cancelled: { ar: 'ملغي من الإدارة', en: 'Cancelled' },
};

export function CustomerPortal({
  lang,
  currency,
  firebaseUser,
  profile,
  onProfileUpdated,
}: CustomerPortalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [residenceLocation, setResidenceLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editResidence, setEditResidence] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const [issueOrder, setIssueOrder] = useState<GiftOrder | null>(null);
  const [issueSubject, setIssueSubject] = useState('');
  const [issueDetails, setIssueDetails] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    if (!firebaseUser) {
      setOrders([]);
      return;
    }
    const unsub = subscribeCustomerOrders(firebaseUser.uid, setOrders);
    return () => unsub();
  }, [firebaseUser]);

  useEffect(() => {
    if (profile) {
      setEditName(profile.fullName);
      setEditResidence(profile.residenceLocation);
      setEditPhone(profile.phone);
    }
  }, [profile]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      if (authMode === 'register') {
        const created = await registerUserWithEmail({
          email,
          password,
          fullName,
          phone,
          residenceLocation,
          role: 'customer',
        });
        onProfileUpdated(created);
      } else {
        await loginUserWithEmail(email, password);
      }
    } catch (err) {
      setAuthError(formatAuthError(err, lang));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const p = await loginWithGoogle('customer');
      onProfileUpdated(p);
    } catch (err) {
      setAuthError(formatAuthError(err, lang));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    await updateUserProfileDetails(firebaseUser.uid, {
      fullName: editName,
      phone: editPhone,
      residenceLocation: editResidence,
    });
    onProfileUpdated({
      ...profile,
      fullName: editName,
      phone: editPhone,
      residenceLocation: editResidence,
    });
    setEditingProfile(false);
    setFeedbackMsg(lang === 'ar' ? 'تم تحديث بيانات حسابك بنجاح.' : 'Profile updated.');
  };

  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueOrder || !firebaseUser || !profile) return;
    await reportOrderIssue({
      order: issueOrder,
      reportedByUid: firebaseUser.uid,
      reporterName: profile.fullName,
      subject: issueSubject,
      details: issueDetails,
    });
    setIssueOrder(null);
    setIssueSubject('');
    setIssueDetails('');
    setFeedbackMsg(
      lang === 'ar'
        ? 'تم إرسال البلاغ لفريق الموظفين لمتابعته فوراً.'
        : 'Support ticket submitted to our staff team.'
    );
  };

  if (!firebaseUser) {
    return (
      <section className="max-w-xl mx-auto px-6 py-12">
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-3xl font-bold text-[#16241E]">
              {lang === 'ar' ? 'حسابي وتتبع الهدايا' : 'My Account & Order Tracking'}
            </h1>
            <p className="text-sm text-[#5A6B63]">
              {lang === 'ar'
                ? 'سجّل دخولك عبر Google أو البريد الإلكتروني لإرسال وتتبع هداياك.'
                : 'Sign in with Google or email to send gifts and track deliveries.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={authLoading}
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
              className={`py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer transition-colors ${
                authMode === 'login' ? 'bg-[#0D5D43] text-white' : 'text-[#5A6B63]'
              }`}
            >
              {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer transition-colors ${
                authMode === 'register' ? 'bg-[#0D5D43] text-white' : 'text-[#5A6B63]'
              }`}
            >
              {lang === 'ar' ? 'إنشاء حساب جديد' : 'Create Account'}
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#5B554E] mb-1">
                    {lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثال: طارق الخطيب' : 'Full Name'}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5B554E] mb-1">
                      {lang === 'ar' ? 'مكان الإقامة (الدولة والمدينة)' : 'Place of Residence'}
                    </label>
                    <input
                      type="text"
                      required
                      value={residenceLocation}
                      onChange={(e) => setResidenceLocation(e.target.value)}
                      placeholder={lang === 'ar' ? 'مثال: الدوحة، قطر' : 'e.g. Doha, Qatar'}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5B554E] mb-1">
                      {lang === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone Number'}
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+974 5500 0000"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums focus:outline-none focus:border-[#007A3D]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
              </label>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B554E] mb-1">
                {lang === 'ar' ? 'الرقم السري' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 text-sm font-semibold bg-[#16241E] text-white rounded-lg hover:bg-[#243830] transition-colors cursor-pointer disabled:opacity-60"
            >
              {authLoading
                ? lang === 'ar'
                  ? 'جاري المعالجة...'
                  : 'Processing...'
                : authMode === 'register'
                  ? lang === 'ar'
                    ? 'إنشاء الحساب بالإيميل'
                    : 'Create Account'
                  : lang === 'ar'
                    ? 'دخول بالإيميل'
                    : 'Sign In with Email'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#0D5D43] font-semibold">
            <User className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'ar' ? 'حساب العميل · تتبع الطلبات' : 'Customer Account'}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#16241E]">
            {profile?.fullName || firebaseUser.email}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#5A6B63]">
            <span>{firebaseUser.email}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#C4922A]" />
              {profile?.residenceLocation || '—'}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums" dir="ltr">
              <Phone className="w-3.5 h-3.5 text-[#C4922A]" />
              {profile?.phone || '—'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setEditingProfile((prev) => !prev)}
            className="px-4 py-2 text-xs font-medium bg-[#F3F6F4] text-[#16241E] border border-[#DCE5DF] rounded-xl hover:bg-[#E4EFE9] cursor-pointer"
          >
            {lang === 'ar' ? 'تعديل الإقامة والهاتف' : 'Edit Residence & Phone'}
          </button>
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#DCE5DF] text-[#5A6B63] rounded-xl hover:text-[#16241E] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3.5 rounded-xl bg-[#EAF4EE] border border-[#B8DEC7] text-xs text-[#0D5D43] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-[#DCE5DF] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end shadow-xs"
        >
          <div>
            <label className="block text-xs text-[#5A6B63] mb-1">
              {lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs text-[#5A6B63] mb-1">
              {lang === 'ar' ? 'مكان الإقامة' : 'Residence'}
            </label>
            <input
              type="text"
              required
              value={editResidence}
              onChange={(e) => setEditResidence(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs text-[#5A6B63] mb-1">
              {lang === 'ar' ? 'رقم الهاتف' : 'Phone'}
            </label>
            <input
              type="tel"
              required
              dir="ltr"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
          </div>
          <button
            type="submit"
            className="py-2.5 px-4 text-xs font-semibold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
          >
            {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
          </button>
        </form>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#16241E]">
              {lang === 'ar' ? 'طلباتي وتتبع الهدايا المباشر' : 'My Gift Orders & Live Tracking'}
            </h2>
            <p className="text-xs text-[#5A6B63]">
              {lang === 'ar'
                ? 'تحديث فوري لكل طلب فرعي: تم استلام الطلب ← جاري التحضير ← الآن بالتوصيل ← تم التسليم'
                : 'Real-time progress per store suborder: Order Received → Preparing → Out for Delivery → Delivered'}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#0D5D43] bg-[#EAF4EE] px-3 py-1.5 rounded-xl tabular-nums">
            {orders.length} {lang === 'ar' ? 'طلبات' : 'orders'}
          </span>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-10 text-center space-y-2 shadow-xs">
            <Package className="w-8 h-8 text-[#C4922A] mx-auto" />
            <p className="text-sm text-[#5A6B63]">
              {lang === 'ar'
                ? 'لم ترسل أي هدايا بعد. اختر محافظة المستلم من الصفحة الرئيسية لإرسال هديتك الأولى وسيظهر شريط التتبع الكامل هنا.'
                : 'No gift orders yet. Select a recipient governorate from Home to send your first gift and see live 4-stage tracking here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {orders.map((order) => {
              const gov = SYRIAN_GOVERNORATES.find((g) => g.id === order.governorateId);
              return (
                <div
                  key={order.orderId}
                  className="bg-white border border-[#DCE5DF] rounded-2xl p-5 space-y-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E7EFEA]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code text-xs text-[#0D5D43] font-semibold">
                          {order.orderId}
                        </span>
                        {order.masterOrderId && (
                          <span className="font-mono-code text-[10px] px-2 py-0.5 rounded bg-[#F3F6F4] text-[#5A6B63]">
                            {order.masterOrderId}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#16241E]">
                        {order.storeName}
                      </h3>
                      <p className="text-xs text-[#5A6B63]">
                        {gov?.name[lang] || order.governorateId} · {order.recipientAddress}
                      </p>
                    </div>
                    <div className="text-end shrink-0">
                      <div className="text-base font-bold text-[#16241E] tabular-nums">
                        {formatMoney(order.totalChargedUSD ?? order.subtotalUSD, currency, lang)}
                      </div>
                      <div
                        className={`inline-block mt-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                          order.status === 'rejected' || order.status === 'cancelled'
                            ? 'bg-red-50 text-red-700'
                            : order.status === 'delivered'
                              ? 'bg-[#0D5D43] text-white'
                              : 'bg-[#EAF4EE] text-[#0D5D43]'
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status]?.[lang] || order.status}
                      </div>
                    </div>
                  </div>

                  <OrderTrackingBar
                    status={order.status}
                    lang={lang}
                    courierName={order.courierName}
                    etaMinutes={order.etaMinutes}
                    rejectionReason={order.rejectionReason}
                    deliveryProof={order.deliveryProof}
                  />

                  <div className="text-xs text-[#42544C] space-y-1.5 bg-[#FAFCFB] border border-[#E7EFEA] rounded-xl p-3.5">
                    <div>
                      <strong className="text-[#16241E]">
                        {lang === 'ar' ? 'الهدية:' : 'Gift:'}
                      </strong>{' '}
                      {order.itemSummary}
                    </div>
                    <div>
                      <strong className="text-[#16241E]">
                        {lang === 'ar' ? 'المستلم:' : 'Recipient:'}
                      </strong>{' '}
                      {order.recipientName} (<span dir="ltr">{order.recipientPhone}</span>)
                    </div>
                    {(order.deliverySlot || order.deliveryDate) && (
                      <div className="flex items-center gap-1.5 text-[#42544C]">
                        <Gift className="w-3.5 h-3.5 text-[#C4922A] shrink-0" />
                        <span>
                          {order.deliverySlot ||
                            `${order.deliveryDate || ''} ${order.deliveryTimeSlot || ''}`}
                          {order.luxuryWrap
                            ? order.giftWrapFeeUSD && order.giftWrapFeeUSD > 0
                              ? lang === 'ar'
                                ? ` · تغليف مدفوع (+${formatMoney(order.giftWrapFeeUSD, currency, lang)})`
                                : ` · Paid Wrap (+${formatMoney(order.giftWrapFeeUSD, currency, lang)})`
                              : lang === 'ar'
                                ? ' · تغليف مجاني فاخر'
                                : ' · Free Luxury Wrap'
                            : ''}
                        </span>
                      </div>
                    )}
                    {order.selectedAdditionals && order.selectedAdditionals.length > 0 && (
                      <div className="text-[11px] text-[#0D5D43] font-medium">
                        <strong>{lang === 'ar' ? 'زوائد المتجر:' : 'Additionals:'}</strong>{' '}
                        {order.selectedAdditionals
                          .map(
                            (a) =>
                              `${lang === 'ar' ? a.titleAr : a.titleEn} (${formatMoney(a.priceUSD, currency, lang)})`
                          )
                          .join(' · ')}
                      </div>
                    )}
                    {order.customerFeeUSD !== undefined && (
                      <div className="text-[11px] text-[#5A6B63] tabular-nums">
                        {lang === 'ar'
                          ? `إجمالي الطلب: ${formatMoney(order.subtotalUSD, currency, lang)} · رسوم الخدمة (${order.customerFeePct ?? 0}%): ${formatMoney(order.customerFeeUSD, currency, lang)}`
                          : `Subtotal: ${formatMoney(order.subtotalUSD, currency, lang)} · Service fee (${order.customerFeePct ?? 0}%): ${formatMoney(order.customerFeeUSD, currency, lang)}`}
                      </div>
                    )}
                    {order.cardMessage && (
                      <div className="flex items-start gap-1.5 text-[#0D5D43]">
                        <Mail className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong>{lang === 'ar' ? 'بطاقة الإهداء:' : 'Card:'}</strong>{' '}
                          {order.cardMessage}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIssueOrder(order)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D5D43] hover:underline cursor-pointer"
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'الإبلاغ عن مشكلة' : 'Report Issue'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {issueOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitIssue}
            className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar'
                ? `بلاغ للطلب ${issueOrder.orderId}`
                : `Report Issue (${issueOrder.orderId})`}
            </h3>
            <input
              type="text"
              required
              value={issueSubject}
              onChange={(e) => setIssueSubject(e.target.value)}
              placeholder={lang === 'ar' ? 'عنوان المشكلة' : 'Issue subject'}
              className="w-full px-3 py-2 text-sm border border-[#DFD7C8] rounded-lg"
            />
            <textarea
              required
              rows={3}
              value={issueDetails}
              onChange={(e) => setIssueDetails(e.target.value)}
              placeholder={lang === 'ar' ? 'اشرح التفاصيل ليتابعها فريق الموظفين...' : 'Describe the issue...'}
              className="w-full px-3 py-2 text-sm border border-[#DFD7C8] rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssueOrder(null)}
                className="px-4 py-2 text-xs font-medium border border-[#D8CFC0] rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'إرسال البلاغ' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
