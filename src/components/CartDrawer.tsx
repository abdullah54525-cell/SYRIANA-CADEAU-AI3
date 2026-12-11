import { CheckCircle2, CreditCard, Globe, MessageSquare, Minus, Plus, ShieldCheck, Store, Trash2, X } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useState } from 'react';
import { CURRENCIES, formatMoney } from '../data/translations';
import { createGiftOrder } from '../services/firestoreService';
import { AppUser, CartItem, Currency, GiftOrder, Governorate, Language, UserProfile } from '../types';
import { OrderTrackingBar } from './OrderTrackingBar';

interface CartDrawerProps {
  isOpen: boolean;
  lang: Language;
  currency: Currency;
  items: CartItem[];
  selectedGovernorate: Governorate;
  firebaseUser: AppUser | null;
  profile: UserProfile | null;
  onChangeCurrency: (c: Currency) => void;
  onClose: () => void;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onClearBag: () => void;
  onRequireAuth: () => void;
  onTrackOrders: () => void;
  onOpenStoreChat?: (storeId: string, storeName: string) => void;
}

type CardClass = 'credit' | 'debit';
type PaymentNetwork = 'visa' | 'mastercard' | 'apple_pay' | 'qpay';

export function CartDrawer({
  isOpen,
  lang,
  currency,
  items,
  selectedGovernorate,
  firebaseUser,
  profile,
  onChangeCurrency,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
  onRequireAuth,
  onTrackOrders,
  onOpenStoreChat,
}: CartDrawerProps) {
  const [recipientName, setRecipientName] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('+963 9');
  const [orderNotes, setOrderNotes] = useState('');
  const [cardMessage, setCardMessage] = useState(
    lang === 'ar' ? 'كل عام وأنتم بخير ومحبة من القلب.' : 'With warmest love from afar.'
  );
  const [cardClass, setCardClass] = useState<CardClass>('credit');
  const [network, setNetwork] = useState<PaymentNetwork>('visa');
  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [freeTestMode, setFreeTestMode] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrders, setConfirmedOrders] = useState<GiftOrder[]>([]);

  if (!isOpen) return null;

  const handleQuickFillTestData = () => {
    if (!recipientName.trim()) {
      setRecipientName(lang === 'ar' ? 'سارة الأحمد (تجربة)' : 'Sara Al-Ahmad (Test)');
    }
    if (!recipientAddress.trim()) {
      setRecipientAddress(
        lang === 'ar'
          ? `${selectedGovernorate.name.ar} - الشارع الرئيسي - بناء الياسمين`
          : `${selectedGovernorate.name.en} - Main Street - Yasmin Bldg`
      );
    }
    if (!recipientPhone.trim() || recipientPhone.trim() === '+963 9') {
      setRecipientPhone('+963 944 000 111');
    }
  };

  const subtotalUSD = items.reduce((s, item) => s + item.product.priceUSD * item.quantity, 0);
  const selectedCurrencyMeta = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];

  const resolvedPaymentMethod = (): GiftOrder['paymentMethod'] => {
    if (network === 'apple_pay') return 'apple_pay';
    if (network === 'qpay') return 'qpay';
    if (network === 'mastercard') {
      return cardClass === 'debit' ? 'debit_mastercard' : 'credit_mastercard';
    }
    return cardClass === 'debit' ? 'debit_visa' : 'credit_visa';
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onRequireAuth();
      return;
    }
    setErrorMsg('');
    setSubmitting(true);

    try {
      const byStore = new Map<string, CartItem[]>();
      items.forEach((item) => {
        const list = byStore.get(item.product.storeId) || [];
        list.push(item);
        byStore.set(item.product.storeId, list);
      });

      const method = resolvedPaymentMethod();
      const paymentLabel = freeTestMode
        ? `${lang === 'ar' ? 'طلب تجريبي مجاني (بدون خصم)' : 'Free Test Mode ($0 Charged)'} · ${currency}`
        : network === 'visa' || network === 'mastercard'
          ? `${cardClass === 'credit' ? 'Credit' : 'Debit'} ${network.toUpperCase()} (${currency})`
          : `${network.toUpperCase()} (${currency})`;

      const createdList: GiftOrder[] = [];
      for (const [storeId, storeItems] of byStore.entries()) {
        const first = storeItems[0].product;
        const storeSubtotal = storeItems.reduce(
          (s, i) => s + i.product.priceUSD * i.quantity,
          0
        );
        const summary = storeItems
          .map(
            (i) =>
              `${i.quantity}x ${lang === 'ar' ? i.product.titleAr : i.product.titleEn}${
                i.selectedSize ? ` (${i.selectedSize})` : ''
              }`
          )
          .join(' + ');

        const mergedNotes = [
          orderNotes.trim(),
          `${lang === 'ar' ? 'الدفع' : 'Payment'}: ${paymentLabel} · ${formatMoney(storeSubtotal, currency, lang)}`,
        ]
          .filter(Boolean)
          .join(' | ');

        const created = await createGiftOrder({
          customerUid: firebaseUser.uid,
          customerName: profile?.fullName || firebaseUser.email || 'Diaspora Sender',
          customerResidence: profile?.residenceLocation || 'Abroad',
          customerPhone: profile?.phone || '+974 0000 0000',
          storeId,
          storeName: first.storeName,
          merchantUid: first.ownerUid,
          governorateId: first.governorateId,
          recipientName,
          recipientAddress,
          recipientPhone,
          orderNotes: mergedNotes,
          cardMessage,
          paymentMethod: method,
          subtotalUSD: storeSubtotal,
          itemSummary: summary,
          etaMinutes: `${selectedGovernorate.etaMinutes} min`,
        });
        createdList.push(created);
      }

      setConfirmedOrders(createdList);
      onClearBag();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrders([]);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-[#F4F2EC] h-full flex flex-col border-s border-[#CBC5B7] shadow-2xl">
        <div className="px-6 py-5 bg-gradient-to-r from-[#064E2B] to-[#0B6639] text-white border-b-2 border-[#C89D3C] flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-white">
            {confirmedOrders.length > 0
              ? lang === 'ar'
                ? 'تم تأكيد وإرسال هديتك!'
                : 'Gift Order Confirmed!'
              : lang === 'ar'
                ? 'حقيبة الهدايا والدفع الدولي'
                : 'Gift Bag & Global Checkout'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-[#F3DF9C] hover:text-white rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedOrders.length > 0 ? (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#0D5D43] font-bold">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'تم تأكيد طلبك وإرسال إشعار فوري للمتجر'
                    : 'Order Confirmed · Instant Alert Sent to Store'}
                </span>
              </div>
              {confirmedOrders.map((ord) => (
                <div
                  key={ord.orderId}
                  className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] text-xs space-y-3"
                >
                  <div className="space-y-1">
                    <div className="font-mono-code font-bold text-[#0D5D43]">{ord.orderId}</div>
                    <div className="font-semibold text-[#16241E]">{ord.storeName}</div>
                    <div className="text-[#5A6B63]">
                      {ord.recipientName} · {ord.recipientAddress}
                    </div>
                  </div>
                  <OrderTrackingBar
                    status={ord.status}
                    lang={lang}
                    etaMinutes={ord.etaMinutes}
                    compact
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrders([]);
                  onTrackOrders();
                }}
                className="w-full py-3 text-sm font-bold bg-[#0D5D43] hover:bg-[#094632] text-white rounded-xl cursor-pointer transition-colors"
              >
                {lang === 'ar'
                  ? 'عرض التتبع الكامل في حسابي'
                  : 'Track Full Order in My Account'}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-2.5 text-xs font-semibold bg-[#F3F6F4] text-[#42544C] rounded-xl hover:bg-[#E4EFE9] cursor-pointer transition-colors"
              >
                {lang === 'ar' ? 'إغلاق ومتابعة التصفح' : 'Continue Browsing'}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#4B4E52]">
              {lang === 'ar'
                ? 'حقيبة الهدايا فارغة حالياً. اختر المحافظة وأضف هديتك.'
                : 'Your gift bag is empty. Choose a governorate and add a gift.'}
            </div>
          ) : (
            <>
              {/* Single Store Exclusive Notification & Direct WhatsApp Chat */}
              <div className="p-3.5 rounded-2xl bg-[#EAF3EE] border border-[#C6DDD1] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#0D5D43] text-[#D4AF37] flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-[#0D5D43] block">{items[0].product.storeName}</span>
                    <span className="text-[11px] text-[#42544C]">
                      {lang === 'ar'
                        ? 'تجهيز وتوصيل مستقل بواسطة هذا المتجر مباشرةً'
                        : 'Independent fulfillment by this store directly'}
                    </span>
                  </div>
                </div>
                {onOpenStoreChat && (
                  <button
                    type="button"
                    onClick={() => onOpenStoreChat(items[0].product.storeId, items[0].product.storeName)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D5D43] text-white font-bold text-[11px] hover:bg-[#094632] cursor-pointer shadow-xs transition-colors shrink-0"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{lang === 'ar' ? 'محادثة المتجر (واتساب مشفر)' : 'Masked Store Chat'}</span>
                  </button>
                )}
              </div>

              {/* Bag Items */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.cartItemId}
                    className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 flex gap-3.5"
                  >
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.titleAr}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#141517] truncate">
                          {lang === 'ar' ? item.product.titleAr : item.product.titleEn}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cartItemId)}
                          className="text-[#7D756C] hover:text-[#CE1126] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-[11px] text-[#007A3D] truncate font-medium">
                        {item.product.storeName}
                        {item.selectedSize
                          ? ` · ${lang === 'ar' ? 'القياس' : 'Size'}: ${item.selectedSize}`
                          : ''}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#CBC5B7] rounded-md bg-[#F4F2EC]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, -1)}
                            className="p-1 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, 1)}
                            className="p-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#141517] tabular-nums">
                          {formatMoney(item.product.priceUSD * item.quantity, currency, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recipient Address, Notes & Global Payment Form */}
              <form id="diaspora-checkout-form" onSubmit={handleCheckout} className="space-y-4">
                {!firebaseUser && (
                  <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#CE1126]/50 text-xs space-y-2">
                    <p className="font-semibold text-[#CE1126]">
                      {lang === 'ar'
                        ? 'يرجى تسجيل الدخول أو إنشاء حساب عميل قبل إتمام الدفع أونلاين:'
                        : 'Please sign in or create your customer account before paying online:'}
                    </p>
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="px-4 py-2 bg-[#007A3D] text-white rounded-lg font-semibold cursor-pointer"
                    >
                      {lang === 'ar' ? 'تسجيل الدخول / إنشاء حساب' : 'Sign In / Register'}
                    </button>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                    {errorMsg}
                  </div>
                )}

                {/* Recipient Details */}
                <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#007A3D]">
                      {lang === 'ar'
                        ? `بيانات المستلم في محافظة ${selectedGovernorate.name.ar}`
                        : `Recipient Details in ${selectedGovernorate.name.en}`}
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickFillTestData}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#E4EFE9] text-[#0D5D43] hover:bg-[#D5E6DD] cursor-pointer"
                    >
                      {lang === 'ar' ? 'تعبئة بيانات تجربة سريعة' : 'Auto-fill Test Info'}
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم المستلم الكامل' : 'Recipient Full Name'}
                    className="w-full px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />

                  <input
                    type="text"
                    required
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'العنوان التفصيلي (الحي، الشارع، البناء...)'
                        : 'Full Delivery Address'
                    }
                    className="w-full px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />

                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="+963 9..."
                    className="w-full px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
                  />

                  <textarea
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'ملاحظات على الطلب (اختياري، مثلاً وقت التسليم أو تنسيق خاص)'
                        : 'Order notes (optional)'
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />

                  <input
                    type="text"
                    value={cardMessage}
                    onChange={(e) => setCardMessage(e.target.value)}
                    placeholder={lang === 'ar' ? 'رسالة بطاقة الإهداء' : 'Gift card dedication'}
                    className="w-full px-3 py-2 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                  />
                </div>

                {/* Multi-Currency Selector + Free Test Sandbox & Credit/Debit Visa/Mastercard */}
                <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#EAF4EE] border border-[#0D5D43]/25">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#0D5D43]">
                        {lang === 'ar'
                          ? 'وضع التجربة المجانية (بدون دفع حقيقي)'
                          : 'Free Test Mode (Zero Real Charge)'}
                      </div>
                      <p className="text-[11px] text-[#42544C]">
                        {lang === 'ar'
                          ? 'يتيح لك إرسال طلبات حقيقية لقاعدة البيانات ولوحة التحكم مجاناً دون الحاجة لبطاقة بنكية.'
                          : 'Sends live test orders to Firestore & Control Console without needing a real bank card.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFreeTestMode((v) => !v)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0 ${
                        freeTestMode
                          ? 'bg-[#0D5D43] text-white'
                          : 'bg-white border border-[#CBC5B7] text-[#4B4E52]'
                      }`}
                    >
                      {freeTestMode
                        ? lang === 'ar'
                          ? 'مفعّل (تجربة مجانية)'
                          : 'Enabled (Free)'
                        : lang === 'ar'
                          ? 'تفعيل التجربة المجانية'
                          : 'Enable Free Test'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#141517]">
                      <Globe className="w-4 h-4 text-[#007A3D]" />
                      <span>
                        {lang === 'ar'
                          ? 'اختر عملة بلدك وطريقة الدفع'
                          : 'Select Currency & Payment Method'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#5B554E] mb-1">
                      {lang === 'ar'
                        ? 'عملة الدفع (أجنبية، خليجية، عربية، تركية أو سورية)'
                        : 'Payment Currency (Global, Gulf, Arab, TRY, SYP)'}
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => onChangeCurrency(e.target.value as Currency)}
                      className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {lang === 'ar' ? c.nameAr : c.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Card Class Toggle: Credit Card vs Debit Card */}
                  <div>
                    <div className="text-[11px] font-medium text-[#5B554E] mb-1.5">
                      {lang === 'ar' ? 'نوع البطاقة البنكية:' : 'Card Type:'}
                    </div>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-[#EAE7DF] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setCardClass('credit')}
                        className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                          cardClass === 'credit'
                            ? 'bg-[#007A3D] text-white'
                            : 'text-[#4B4E52] hover:text-[#141517]'
                        }`}
                      >
                        {lang === 'ar' ? 'بطاقة ائتمانية (Credit Card)' : 'Credit Card'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCardClass('debit')}
                        className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                          cardClass === 'debit'
                            ? 'bg-[#007A3D] text-white'
                            : 'text-[#4B4E52] hover:text-[#141517]'
                        }`}
                      >
                        {lang === 'ar' ? 'بطاقة خصم مباشر (Debit Card)' : 'Debit Card'}
                      </button>
                    </div>
                  </div>

                  {/* Network Selection: Visa / Mastercard / Apple Pay / Gulf Networks */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {(
                      [
                        ['visa', lang === 'ar' ? 'فيزا (Visa)' : 'Visa'],
                        ['mastercard', lang === 'ar' ? 'ماستركارد (Mastercard)' : 'Mastercard'],
                        ['apple_pay', 'Apple Pay'],
                        ['qpay', lang === 'ar' ? 'بطاقات الخليج (QPay / مدى)' : 'Gulf Cards (QPay)'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setNetwork(id)}
                        className={`flex items-center justify-center gap-1.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                          network === id
                            ? 'bg-[#EAF4EE] border-[#007A3D] text-[#073B21] font-bold'
                            : 'bg-[#F4F2EC] border-[#CBC5B7] text-[#4B4E52]'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  {(network === 'visa' || network === 'mastercard') && !freeTestMode && (
                    <div className="p-3.5 rounded-lg bg-[#F4F2EC] border border-[#DCD7CB] space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#007A3D]">
                        <span>
                          {cardClass === 'credit'
                            ? lang === 'ar'
                              ? `بطاقة ائتمان ${network.toUpperCase()}`
                              : `Credit ${network.toUpperCase()}`
                            : lang === 'ar'
                              ? `بطاقة خصم مباشر ${network.toUpperCase()}`
                              : `Debit ${network.toUpperCase()}`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#4B4E52]">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#007A3D]" />
                          {selectedCurrencyMeta.code}
                        </span>
                      </div>
                      <input
                        type="text"
                        required={!freeTestMode}
                        value={cardholderName}
                        onChange={(e) => setCardholderName(e.target.value)}
                        placeholder={lang === 'ar' ? 'الاسم على البطاقة' : 'Cardholder Name'}
                        className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded"
                      />
                      <input
                        type="text"
                        required={!freeTestMode}
                        dir="ltr"
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4532 •••• •••• ••••"
                        className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded font-mono-code tabular-nums"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required={!freeTestMode}
                          dir="ltr"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="MM/YY"
                          className="px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded font-mono-code tabular-nums"
                        />
                        <input
                          type="password"
                          required={!freeTestMode}
                          dir="ltr"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          placeholder="CVV"
                          className="px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded font-mono-code tabular-nums"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </form>
            </>
          )}
        </div>

        {items.length > 0 && confirmedOrders.length === 0 && (
          <div className="p-6 bg-[#FCFBF8] border-t border-[#DCD7CB] space-y-3">
            <div className="flex justify-between items-center text-base font-bold text-[#141517]">
              <span>
                {lang === 'ar'
                  ? `الإجمالي (${selectedCurrencyMeta.code})`
                  : `Total (${selectedCurrencyMeta.code})`}
              </span>
              <span className="tabular-nums text-[#007A3D]">
                {formatMoney(subtotalUSD, currency, lang)}
              </span>
            </div>
            {currency !== 'USD' && (
              <div className="flex justify-between items-center text-[11px] text-[#5B554E]">
                <span>{lang === 'ar' ? 'المعادل المرجعي بالدولار' : 'USD Reference'}</span>
                <span className="tabular-nums">{formatMoney(subtotalUSD, 'USD', lang)}</span>
              </div>
            )}
            <button
              type="submit"
              form="diaspora-checkout-form"
              disabled={submitting}
              className="w-full py-3.5 text-sm font-bold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? lang === 'ar'
                  ? 'جاري تأكيد وإرسال الطلب...'
                  : 'Submitting Order...'
                : freeTestMode
                  ? lang === 'ar'
                    ? 'إرسال طلب تجريبي مجاني (بدون دفع)'
                    : 'Send Free Test Order ($0 Charged)'
                  : lang === 'ar'
                    ? `ادفع أونلاين (${formatMoney(subtotalUSD, currency, lang)})`
                    : `Pay Online (${formatMoney(subtotalUSD, currency, lang)})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}