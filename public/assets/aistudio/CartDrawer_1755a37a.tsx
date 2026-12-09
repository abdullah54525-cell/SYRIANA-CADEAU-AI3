import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Gift,
  Globe,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Store as StoreIcon,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { HERO_IMAGE } from '../data/catalog';
import { CURRENCIES, formatMoney } from '../data/translations';
import {
  createGiftOrder,
  formatAuthError,
  loginWithGoogle,
  parseFirestoreErrorFriendly,
  sanitizeId,
  validateCouponByCode,
} from '../services/firestoreService';
import {
  CartItem,
  Coupon,
  Currency,
  GiftOrder,
  Governorate,
  Language,
  StorePublicConfig,
  SystemConfig,
  UserProfile,
} from '../types';
import { calculateTieredCommission } from '../utils/commission';
import {
  buildUpcomingDeliveryDays,
  buildWhatsAppHref,
  DELIVERY_HOUR_SLOTS,
  getEffectiveStorePublicConfig,
  getStoreOpenStatus,
} from '../utils/storeStatus';
import { OrderTrackingBar } from './OrderTrackingBar';

interface CartDrawerProps {
  isOpen: boolean;
  lang: Language;
  currency: Currency;
  items: CartItem[];
  selectedGovernorate: Governorate;
  systemConfig: SystemConfig;
  storePublicMap: Record<string, StorePublicConfig>;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  onChangeCurrency: (c: Currency) => void;
  onClose: () => void;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onClearBag: () => void;
  onRequireAuth: () => void;
  onTrackOrders: () => void;
}

type CardClass = 'credit' | 'debit';
type PaymentNetwork = 'visa' | 'mastercard' | 'apple_pay' | 'qpay';

export function CartDrawer({
  isOpen,
  lang,
  currency,
  items,
  selectedGovernorate,
  systemConfig,
  storePublicMap,
  firebaseUser,
  profile,
  onChangeCurrency,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
  onRequireAuth,
  onTrackOrders,
}: CartDrawerProps) {
  const [recipientName, setRecipientName] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('+963 9');

  const [deliveryDayOffset, setDeliveryDayOffset] = useState<number>(0);
  const [deliveryTimeSlotId, setDeliveryTimeSlotId] = useState<string>('express_1_2h');
  const [luxuryWrap, setLuxuryWrap] = useState(true);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [orderNotes, setOrderNotes] = useState('');
  const [cardMessage, setCardMessage] = useState(
    lang === 'ar' ? 'كل عام وأنتم بخير ومحبة من القلب.' : 'With warmest love from afar.'
  );

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState('');

  const [cardClass, setCardClass] = useState<CardClass>('credit');
  const [network, setNetwork] = useState<PaymentNetwork>('visa');
  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [freeTestMode, setFreeTestMode] = useState<boolean>(systemConfig.sandboxPaymentMode);
  const [authBusy, setAuthBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedMasterId, setConfirmedMasterId] = useState('');
  const [confirmedOrders, setConfirmedOrders] = useState<GiftOrder[]>([]);

  useEffect(() => {
    setFreeTestMode(systemConfig.sandboxPaymentMode);
  }, [systemConfig.sandboxPaymentMode]);

  const upcomingDays = useMemo(() => buildUpcomingDeliveryDays(lang), [lang]);

  const groupedStores = useMemo(() => {
    const byStore = new Map<string, CartItem[]>();
    items.forEach((item) => {
      const list = byStore.get(item.product.storeId) || [];
      list.push(item);
      byStore.set(item.product.storeId, list);
    });
    return Array.from(byStore.entries()).map(([storeId, storeItems]) => {
      const productsSubtotalUSD = storeItems.reduce(
        (s, i) => s + i.product.priceUSD * i.quantity,
        0
      );
      return {
        storeId,
        storeName: storeItems[0].product.storeName,
        storeItems,
        productsSubtotalUSD,
      };
    });
  }, [items]);

  const primaryStoreGroup = groupedStores[0] || null;
  const activeStoreId = primaryStoreGroup?.storeId || '';

  useEffect(() => {
    setSelectedAddonIds([]);
  }, [activeStoreId]);

  const storePublicCfg = useMemo(() => {
    if (!primaryStoreGroup) return null;
    return getEffectiveStorePublicConfig(
      primaryStoreGroup.storeId,
      primaryStoreGroup.storeName,
      storePublicMap
    );
  }, [primaryStoreGroup, storePublicMap]);

  const storeOpenStatus = useMemo(() => {
    if (!storePublicCfg) return null;
    return getStoreOpenStatus(storePublicCfg);
  }, [storePublicCfg]);

  const availableAdditionals = useMemo(
    () => (storePublicCfg?.additionals || []).filter((a) => a.active),
    [storePublicCfg]
  );

  const chosenAdditionals = useMemo(
    () => availableAdditionals.filter((a) => selectedAddonIds.includes(a.id)),
    [availableAdditionals, selectedAddonIds]
  );

  const productsSubtotalUSD = useMemo(
    () => Number(items.reduce((s, item) => s + item.product.priceUSD * item.quantity, 0).toFixed(2)),
    [items]
  );

  const wrapFeeUSD = useMemo(() => {
    if (!storePublicCfg || !storePublicCfg.giftWrapEnabled || !luxuryWrap) return 0;
    if (storePublicCfg.giftWrapType === 'paid') {
      return Number(Math.max(0, Number(storePublicCfg.giftWrapPriceUSD || 0)).toFixed(2));
    }
    return 0;
  }, [storePublicCfg, luxuryWrap]);

  const additionalsTotalUSD = useMemo(
    () => Number(chosenAdditionals.reduce((s, a) => s + Number(a.priceUSD || 0), 0).toFixed(2)),
    [chosenAdditionals]
  );

  const subtotalWithExtrasUSD = useMemo(
    () => Number((productsSubtotalUSD + wrapFeeUSD + additionalsTotalUSD).toFixed(2)),
    [productsSubtotalUSD, wrapFeeUSD, additionalsTotalUSD]
  );

  const totalDiscountUSD = useMemo(() => {
    if (!appliedCoupon || subtotalWithExtrasUSD < appliedCoupon.minOrderUSD) return 0;
    return Number(((subtotalWithExtrasUSD * appliedCoupon.discountPct) / 100).toFixed(2));
  }, [appliedCoupon, subtotalWithExtrasUSD]);

  const primaryBreakdown = useMemo(
    () => calculateTieredCommission(subtotalWithExtrasUSD, totalDiscountUSD, systemConfig),
    [subtotalWithExtrasUSD, totalDiscountUSD, systemConfig]
  );

  if (!isOpen) return null;

  const selectedCurrencyMeta = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];

  const handleToggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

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

  const handleApplyCoupon = async () => {
    setCouponFeedback('');
    if (couponInput.trim().length < 3) {
      setCouponFeedback(
        lang === 'ar' ? 'يرجى إدخال كود خصم من 3 أحرف على الأقل.' : 'Enter a valid promo code.'
      );
      return;
    }
    const found = await validateCouponByCode(couponInput);
    if (!found) {
      setAppliedCoupon(null);
      setCouponFeedback(
        lang === 'ar' ? 'كود الخصم غير صالح أو منتهي الصلاحية.' : 'Coupon invalid or inactive.'
      );
      return;
    }
    if (subtotalWithExtrasUSD < found.minOrderUSD) {
      setAppliedCoupon(null);
      setCouponFeedback(
        lang === 'ar'
          ? `الحد الأدنى لتطبيق هذا الكوبون هو ${formatMoney(found.minOrderUSD, currency, lang)}`
          : `Minimum order for this coupon is ${formatMoney(found.minOrderUSD, currency, lang)}`
      );
      return;
    }
    setAppliedCoupon(found);
    setCouponFeedback(
      lang === 'ar'
        ? `تم تطبيق خصم ${found.discountPct}% (${found.code})`
        : `${found.discountPct}% discount applied (${found.code})`
    );
  };

  const resolvedPaymentMethod = (): GiftOrder['paymentMethod'] => {
    if (freeTestMode || systemConfig.sandboxPaymentMode) return 'sandbox_test';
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
    if (!primaryStoreGroup) {
      return;
    }

    if (recipientName.trim().length < 2) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال اسم المستلم (حرفين على الأقل).'
          : 'Please enter the recipient full name (at least 2 characters).'
      );
      return;
    }
    if (recipientAddress.trim().length < 2) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال عنوان التوصيل التفصيلي داخل المحافظة.'
          : 'Please enter the recipient delivery address.'
      );
      return;
    }
    if (recipientPhone.replace(/\s+/g, '').length < 6) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف صحيح للمستلم (6 أرقام على الأقل).'
          : 'Please enter a valid recipient phone number.'
      );
      return;
    }

    setErrorMsg('');
    setSubmitting(true);

    try {
      const masterOrderId = sanitizeId(
        `MSC-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`
      );
      const isSandbox = freeTestMode || systemConfig.sandboxPaymentMode;
      const method = resolvedPaymentMethod();
      const paymentStatus: GiftOrder['paymentStatus'] = isSandbox ? 'sandbox_test' : 'paid_online';
      const paymentLabel = isSandbox
        ? `${lang === 'ar' ? 'طلب تجريبي مجاني بدون دفع' : 'Sandbox Test Mode ($0 Real Charge)'} · ${currency}`
        : network === 'visa' || network === 'mastercard'
          ? `${cardClass === 'credit' ? 'Credit' : 'Debit'} ${network.toUpperCase()} (${currency})`
          : `${network.toUpperCase()} (${currency})`;

      const selectedDayObj = upcomingDays.find((d) => d.offset === deliveryDayOffset) || upcomingDays[0];
      const selectedSlotObj =
        DELIVERY_HOUR_SLOTS.find((s) => s.id === deliveryTimeSlotId) || DELIVERY_HOUR_SLOTS[0];
      const slotText = `${selectedDayObj.label} · ${selectedSlotObj[lang]}`;

      const first = primaryStoreGroup.storeItems[0].product;
      const summary = primaryStoreGroup.storeItems
        .map(
          (i) =>
            `${i.quantity}x ${lang === 'ar' ? i.product.titleAr : i.product.titleEn}${
              i.selectedSize ? ` (${i.selectedSize})` : ''
            }`
        )
        .join(' + ');

      const mergedNotes = [
        orderNotes.trim(),
        `${lang === 'ar' ? 'الدفع' : 'Payment'}: ${paymentLabel}`,
        storePublicCfg?.giftWrapEnabled && luxuryWrap
          ? storePublicCfg.giftWrapType === 'paid'
            ? lang === 'ar'
              ? `تغليف هدايا مدفوع (+$${wrapFeeUSD})`
              : `Paid Gift Wrap (+$${wrapFeeUSD})`
            : lang === 'ar'
              ? 'تغليف هدايا مجاني فاخر'
              : 'Free Luxury Gift Wrap'
          : '',
        chosenAdditionals.length > 0
          ? `${lang === 'ar' ? 'زوائد' : 'Additionals'}: ${chosenAdditionals
              .map((a) => `${lang === 'ar' ? a.titleAr : a.titleEn} ($${a.priceUSD})`)
              .join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const created = await createGiftOrder({
        masterOrderId,
        customerUid: firebaseUser.uid,
        customerName: profile?.fullName || firebaseUser.email || 'Diaspora Sender',
        customerResidence: profile?.residenceLocation || 'Abroad',
        customerPhone: profile?.phone || '+974 0000 0000',
        storeId: primaryStoreGroup.storeId,
        storeName: primaryStoreGroup.storeName,
        merchantUid: first.ownerUid,
        governorateId: first.governorateId,
        recipientName,
        recipientAddress,
        recipientPhone,
        deliverySlot: slotText,
        deliveryDate: selectedDayObj.ymd,
        deliveryTimeSlot: selectedSlotObj[lang],
        isStoreClosedAtOrder: storeOpenStatus ? !storeOpenStatus.isOpen : false,
        luxuryWrap: Boolean(storePublicCfg?.giftWrapEnabled && luxuryWrap),
        giftWrapFeeUSD: wrapFeeUSD,
        selectedAdditionals: chosenAdditionals.map((a) => ({
          id: a.id,
          titleAr: a.titleAr,
          titleEn: a.titleEn,
          priceUSD: a.priceUSD,
        })),
        additionalsTotalUSD,
        orderNotes: mergedNotes,
        cardMessage,
        paymentMethod: method,
        paymentStatus,
        subtotalUSD: subtotalWithExtrasUSD,
        discountUSD: totalDiscountUSD,
        couponCode: appliedCoupon?.code,
        displayCurrency: selectedCurrencyMeta.code,
        fxRateApplied: selectedCurrencyMeta.rateFromUSD,
        systemConfig,
        itemSummary: summary,
        etaMinutes: `${selectedGovernorate.etaMinutes} min`,
      });

      setConfirmedMasterId(masterOrderId);
      setConfirmedOrders([created]);
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponFeedback('');
      setSelectedAddonIds([]);
      onClearBag();
    } catch (err) {
      setErrorMsg(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrders([]);
    setConfirmedMasterId('');
    onClose();
  };

  const whatsappMessageText = primaryStoreGroup
    ? lang === 'ar'
      ? `مرحباً ${primaryStoreGroup.storeName}، أستفسر عن تفاصيل طلبي من سريانا كادو قبل إتمام الدفع: ${primaryStoreGroup.storeItems
          .map((i) => `${i.quantity}x ${i.product.titleAr}`)
          .join('، ')}`
      : `Hello ${primaryStoreGroup.storeName}, I would like to confirm details for my SYRIANA CADEAU order before checkout: ${primaryStoreGroup.storeItems
          .map((i) => `${i.quantity}x ${i.product.titleEn}`)
          .join(', ')}`
    : '';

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

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {confirmedOrders.length > 0 ? (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#0D5D43] font-bold">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'تم تأكيد الطلب وإرساله مباشرة لصاحب المتجر'
                    : 'Order Confirmed · Dispatched Directly to Store Owner'}
                </span>
              </div>
              {confirmedMasterId && (
                <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25 text-xs flex items-center justify-between">
                  <span className="font-semibold text-[#0D5D43]">
                    {lang === 'ar' ? 'رقم الطلب المرجعي:' : 'Reference ID:'}
                  </span>
                  <span className="font-mono-code font-bold text-[#16241E]">{confirmedMasterId}</span>
                </div>
              )}
              {confirmedOrders.map((ord) => (
                <div
                  key={ord.orderId}
                  className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] text-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="font-mono-code font-bold text-[#0D5D43]">{ord.orderId}</div>
                      <div className="font-semibold text-[#16241E]">{ord.storeName}</div>
                      <div className="text-[#5A6B63]">
                        {ord.recipientName} · {ord.recipientAddress}
                      </div>
                      {ord.deliverySlot && (
                        <div className="text-[#0D5D43] font-medium">{ord.deliverySlot}</div>
                      )}
                    </div>
                    <div className="text-end font-bold text-[#0D5D43] tabular-nums">
                      {formatMoney(ord.totalChargedUSD ?? ord.subtotalUSD, currency, lang)}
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
              {/* Single-Store Direct Fulfillment & Open/Closed Status */}
              {primaryStoreGroup && storeOpenStatus && (
                <div className="space-y-2.5">
                  <div className="p-3.5 rounded-xl bg-white border border-[#DCD7CB] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-[#141517]">
                        <StoreIcon className="w-4 h-4 text-[#007A3D] shrink-0" />
                        <span className="truncate">{primaryStoreGroup.storeName}</span>
                      </div>
                      <p className="text-[11px] text-[#5B554E]">
                        {lang === 'ar'
                          ? 'طلب مباشر من متجر واحد — يتولى صاحب المتجر التجهيز والتوصيل بنفسه'
                          : 'Single-store order — prepared & delivered directly by this merchant'}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                        storeOpenStatus.isOpen
                          ? 'bg-[#EAF4EE] text-[#0D5D43]'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {lang === 'ar' ? storeOpenStatus.statusLabelAr : storeOpenStatus.statusLabelEn}
                    </span>
                  </div>

                  {!storeOpenStatus.isOpen && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-bold">
                          {lang === 'ar'
                            ? `تنبيه: المتجر مغلق حالياً (أوقات العمل ${storeOpenStatus.hoursLabel})`
                            : `Notice: Store is currently closed (Hours: ${storeOpenStatus.hoursLabel})`}
                        </div>
                        <p className="text-[11px] text-amber-800">
                          {lang === 'ar'
                            ? 'يمكنك جدولة موعد التوصيل لاحقاً اليوم أو خلال الأيام القادمة (حتى 7 أيام)، وسيستلم التاجر طلبك فور الفتح.'
                            : 'You can schedule delivery for later today or up to 7 days ahead; the store will confirm upon opening.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {storePublicCfg && (
                    <a
                      href={buildWhatsAppHref(storePublicCfg.whatsappNumber, whatsappMessageText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-[#EAF4EE] hover:bg-[#D9ECE2] border border-[#0D5D43]/30 text-xs font-bold text-[#0D5D43] flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? `تواصل مع "${primaryStoreGroup.storeName}" عبر واتساب للتفاصيل قبل الدفع`
                          : `Chat with "${primaryStoreGroup.storeName}" on WhatsApp before payment`}
                      </span>
                    </a>
                  )}
                </div>
              )}

              {/* Cart Items */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.cartItemId}
                    className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 flex gap-3.5"
                  >
                    <img
                      src={item.product.imageUrl || HERO_IMAGE}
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

              {/* Store Additionals (الزوائد) */}
              {availableAdditionals.length > 0 && (
                <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0D5D43]">
                    <Sparkles className="w-4 h-4 text-[#C4922A] shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'إضافات وزوائد اختيارية من المتجر (تُجمع مع الطلب)'
                        : 'Optional Store Additionals (Included in Total)'}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {availableAdditionals.map((addon) => {
                      const checked = selectedAddonIds.includes(addon.id);
                      return (
                        <label
                          key={addon.id}
                          className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#EAF4EE] border-[#0D5D43] text-[#0D5D43] font-bold'
                              : 'bg-[#F4F2EC] border-[#DCD7CB] text-[#141517]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleAddon(addon.id)}
                              className="accent-[#0D5D43]"
                            />
                            <span className="truncate">
                              {lang === 'ar' ? addon.titleAr : addon.titleEn}
                            </span>
                          </span>
                          <span className="tabular-nums font-bold shrink-0">
                            +{formatMoney(addon.priceUSD, currency, lang)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Coupon Box */}
              <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-3.5 space-y-2">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#0D5D43] shrink-0" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder={lang === 'ar' ? 'كود الخصم (اختياري)' : 'Promo / Coupon Code'}
                    className="flex-1 px-3 py-1.5 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg font-mono-code"
                  />
                  <button
                    type="button"
                    onClick={() => void handleApplyCoupon()}
                    className="px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg cursor-pointer"
                  >
                    {lang === 'ar' ? 'تطبيق' : 'Apply'}
                  </button>
                </div>
                {couponFeedback && (
                  <p className="text-[11px] font-medium text-[#0D5D43]">{couponFeedback}</p>
                )}
              </div>

              <form id="diaspora-checkout-form" onSubmit={handleCheckout} className="space-y-4">
                {!firebaseUser && (
                  <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#C89D3C] text-xs space-y-2.5">
                    <p className="font-semibold text-[#16241E]">
                      {lang === 'ar'
                        ? 'سجّل دخولك بسرعة لحفظ الطلب في سجل طلباتك:'
                        : 'Quickly sign in to save and track your gift order:'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={async () => {
                          setErrorMsg('');
                          setAuthBusy(true);
                          try {
                            await loginWithGoogle('customer');
                          } catch (err) {
                            setErrorMsg(formatAuthError(err, lang));
                          } finally {
                            setAuthBusy(false);
                          }
                        }}
                        className="px-4 py-2 bg-[#0D5D43] text-white rounded-lg font-bold cursor-pointer disabled:opacity-60"
                      >
                        {authBusy
                          ? lang === 'ar'
                            ? 'جاري الدخول...'
                            : 'Signing in...'
                          : lang === 'ar'
                            ? 'دخول فوري بحساب Google'
                            : 'Continue with Google'}
                      </button>
                      <button
                        type="button"
                        onClick={onRequireAuth}
                        className="px-3.5 py-2 bg-white border border-[#DCD7CB] text-[#42544C] rounded-lg font-semibold cursor-pointer"
                      >
                        {lang === 'ar' ? 'تسجيل بالإيميل' : 'Email Sign In'}
                      </button>
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                    {errorMsg}
                  </div>
                )}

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
                        ? 'العنوان التفصيلي (المدينة، الحي، الشارع، علامة مميزة...)'
                        : 'Full Delivery Address & Landmark'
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

                  {/* Delivery Scheduling (Same-Day up to 7 Days Ahead + Hour Window) */}
                  <div className="p-3 rounded-xl bg-[#F4F2EC] border border-[#CBC5B7] space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0D5D43]">
                      <CalendarClock className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'تحديد يوم وساعة التوصيل (نفس اليوم أو حتى أسبوع مسبقاً)'
                          : 'Schedule Delivery Day & Time Window (Today up to 7 Days)'}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {upcomingDays.map((day) => (
                        <button
                          key={day.ymd}
                          type="button"
                          onClick={() => {
                            setDeliveryDayOffset(day.offset);
                            if (day.offset > 0 && deliveryTimeSlotId === 'express_1_2h') {
                              setDeliveryTimeSlotId('11:00-13:00');
                            }
                          }}
                          className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors truncate ${
                            deliveryDayOffset === day.offset
                              ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                              : 'bg-white text-[#42544C] border-[#DCD7CB] hover:border-[#0D5D43]'
                          }`}
                          title={day.label}
                        >
                          {day.shortLabel}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#C4922A] shrink-0" />
                      <select
                        value={deliveryTimeSlotId}
                        onChange={(e) => setDeliveryTimeSlotId(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded-lg font-medium"
                      >
                        {DELIVERY_HOUR_SLOTS.filter(
                          (slot) => deliveryDayOffset === 0 || slot.id !== 'express_1_2h'
                        ).map((slot) => (
                          <option key={slot.id} value={slot.id}>
                            {upcomingDays.find((d) => d.offset === deliveryDayOffset)?.label} ·{' '}
                            {slot[lang]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Gift Wrap Choice (Free or Paid as Configured by Merchant) */}
                  {storePublicCfg?.giftWrapEnabled ? (
                    <label
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold rounded-xl border cursor-pointer ${
                        luxuryWrap
                          ? 'bg-[#EAF4EE] border-[#0D5D43] text-[#0D5D43]'
                          : 'bg-[#F4F2EC] border-[#CBC5B7] text-[#42544C]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={luxuryWrap}
                          onChange={(e) => setLuxuryWrap(e.target.checked)}
                          className="accent-[#0D5D43]"
                        />
                        <Gift className="w-4 h-4 text-[#C4922A] shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'تغليف هدايا خاص من المتجر'
                            : 'Store Signature Gift Wrapping'}
                        </span>
                      </span>
                      <span className="tabular-nums font-bold">
                        {storePublicCfg.giftWrapType === 'paid'
                          ? `+${formatMoney(storePublicCfg.giftWrapPriceUSD, currency, lang)}`
                          : lang === 'ar'
                            ? 'مجاني'
                            : 'Free'}
                      </span>
                    </label>
                  ) : (
                    <div className="px-3 py-2 rounded-lg bg-[#F4F2EC] border border-[#DCD7CB] text-[11px] text-[#5B554E]">
                      {lang === 'ar'
                        ? 'التغليف القياسي مشمول مع طلبك.'
                        : 'Standard store packaging included.'}
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'ملاحظات إضافية للمتجر (مثلاً: مناسبة معينة، ألوان التغليف، عنوان دقيق...)'
                        : 'Delivery or preparation notes for the store (optional)'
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

                {/* Sandbox / Currency / Payment Network */}
                <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-lg bg-[#EAF4EE] border border-[#0D5D43]/30">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-[#0D5D43]">
                        {freeTestMode || systemConfig.sandboxPaymentMode
                          ? lang === 'ar'
                            ? '✓ الطلب من غير دفع مفعّل حالياً (للتجربة فقط — مجاني)'
                            : '✓ Order Without Payment Active (Testing Only — $0 Charged)'
                          : lang === 'ar'
                            ? 'تفعيل الطلب التجريبي بدون دفع'
                            : 'Enable Order Without Payment (Testing)'}
                      </div>
                      <p className="text-[11px] text-[#42544C]">
                        {lang === 'ar'
                          ? 'يُنشئ طلباً حقيقياً للتجربة والمتابعة في بوابة التاجر ولوحة التحكم دون أي خصم مالي.'
                          : 'Creates real orders & ledger entries for store & owner testing with zero card charge.'}
                      </p>
                    </div>
                    {systemConfig.sandboxPaymentMode ? (
                      <span className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#0D5D43] text-white shrink-0">
                        {lang === 'ar' ? 'مفعّل للتجربة' : 'Test Mode Active'}
                      </span>
                    ) : (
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
                            ? 'مفعّل للتجربة'
                            : 'Test Mode On'
                          : lang === 'ar'
                            ? 'تفعيل بدون دفع'
                            : 'Order Without Payment'}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#141517]">
                    <Globe className="w-4 h-4 text-[#007A3D]" />
                    <span>
                      {lang === 'ar'
                        ? 'عملة العرض والتحصيل وطريقة الدفع'
                        : 'Currency & Payment Method'}
                    </span>
                  </div>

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

                  {!freeTestMode && !systemConfig.sandboxPaymentMode && (
                    <>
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
                          {lang === 'ar' ? 'بطاقة ائتمانية (Credit)' : 'Credit Card'}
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
                          {lang === 'ar' ? 'بطاقة خصم مباشر (Debit)' : 'Debit Card'}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {(
                          [
                            ['visa', lang === 'ar' ? 'فيزا (Visa)' : 'Visa'],
                            ['mastercard', lang === 'ar' ? 'ماستركارد (Mastercard)' : 'Mastercard'],
                            ['apple_pay', 'Apple Pay'],
                            ['qpay', lang === 'ar' ? 'بطاقات الخليج (QPay)' : 'Gulf Cards (QPay)'],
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

                      {(network === 'visa' || network === 'mastercard') && (
                        <div className="p-3.5 rounded-lg bg-[#F4F2EC] border border-[#DCD7CB] space-y-2.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-[#007A3D]">
                            <span>{`${cardClass.toUpperCase()} ${network.toUpperCase()}`}</span>
                            <span className="inline-flex items-center gap-1 text-[#4B4E52]">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#007A3D]" />
                              {selectedCurrencyMeta.code}
                            </span>
                          </div>
                          <input
                            type="text"
                            value={cardholderName}
                            onChange={(e) => setCardholderName(e.target.value)}
                            placeholder={lang === 'ar' ? 'الاسم على البطاقة' : 'Cardholder Name'}
                            className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded"
                          />
                          <input
                            type="text"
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
                              dir="ltr"
                              maxLength={5}
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(e.target.value)}
                              placeholder="MM/YY"
                              className="px-3 py-2 text-xs bg-white border border-[#CBC5B7] rounded font-mono-code tabular-nums"
                            />
                            <input
                              type="password"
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
                    </>
                  )}
                </div>
              </form>
            </>
          )}
        </div>

        {items.length > 0 && confirmedOrders.length === 0 && (
          <div className="p-5 bg-[#FCFBF8] border-t border-[#DCD7CB] space-y-2.5">
            <div className="space-y-1 text-xs text-[#42544C]">
              <div className="flex justify-between">
                <span>{lang === 'ar' ? 'قيمة المنتجات' : 'Products Subtotal'}</span>
                <span className="tabular-nums font-semibold">
                  {formatMoney(productsSubtotalUSD, currency, lang)}
                </span>
              </div>
              {wrapFeeUSD > 0 && (
                <div className="flex justify-between">
                  <span>{lang === 'ar' ? 'رسوم التغليف الخاص' : 'Signature Gift Wrap'}</span>
                  <span className="tabular-nums font-semibold">
                    +{formatMoney(wrapFeeUSD, currency, lang)}
                  </span>
                </div>
              )}
              {additionalsTotalUSD > 0 && (
                <div className="flex justify-between text-[#0D5D43]">
                  <span>
                    {lang === 'ar'
                      ? `زوائد إضافية (${chosenAdditionals.length})`
                      : `Additionals (${chosenAdditionals.length})`}
                  </span>
                  <span className="tabular-nums font-semibold">
                    +{formatMoney(additionalsTotalUSD, currency, lang)}
                  </span>
                </div>
              )}
              {totalDiscountUSD > 0 && (
                <div className="flex justify-between text-[#0D5D43] font-semibold">
                  <span>
                    {lang === 'ar' ? `خصم (${appliedCoupon?.code})` : `Discount (${appliedCoupon?.code})`}
                  </span>
                  <span className="tabular-nums">-{formatMoney(totalDiscountUSD, currency, lang)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>
                  {lang === 'ar'
                    ? `رسوم خدمة العميل (${primaryBreakdown.customerFeePct}%)`
                    : `Service Fee (${primaryBreakdown.customerFeePct}%)`}
                </span>
                <span className="tabular-nums font-semibold">
                  {formatMoney(primaryBreakdown.customerFeeUSD, currency, lang)}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-center text-base font-bold text-[#141517] pt-2 border-t border-[#E6ECE8]">
              <span>
                {lang === 'ar'
                  ? `الإجمالي النهائي (${selectedCurrencyMeta.code})`
                  : `Final Total (${selectedCurrencyMeta.code})`}
              </span>
              <span className="tabular-nums text-[#007A3D]">
                {formatMoney(primaryBreakdown.totalCustomerPaysUSD, currency, lang)}
              </span>
            </div>

            {currency !== 'USD' && (
              <div className="flex justify-between items-center text-[11px] text-[#5B554E]">
                <span>{lang === 'ar' ? 'المعادل المرجعي بالدولار' : 'USD Ledger Reference'}</span>
                <span className="tabular-nums">
                  {formatMoney(primaryBreakdown.totalCustomerPaysUSD, 'USD', lang)}
                </span>
              </div>
            )}

            {(freeTestMode || systemConfig.sandboxPaymentMode) && (
              <div className="flex justify-between items-center text-xs font-bold text-[#0D5D43] bg-[#EAF4EE] px-3 py-2 rounded-lg">
                <span>
                  {lang === 'ar'
                    ? 'المطلوب للدفع الآن (طلب تجريبي بدون دفع)'
                    : 'Due Now (Testing Without Payment)'}
                </span>
                <span className="tabular-nums">$0.00</span>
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
                : freeTestMode || systemConfig.sandboxPaymentMode
                  ? lang === 'ar'
                    ? 'إرسال الطلب للتجربة (من غير دفع)'
                    : 'Submit Test Order (Without Payment)'
                  : lang === 'ar'
                    ? `تأكيد الطلب (${formatMoney(primaryBreakdown.totalCustomerPaysUSD, currency, lang)})`
                    : `Confirm Order (${formatMoney(primaryBreakdown.totalCustomerPaysUSD, currency, lang)})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
