import { useState } from 'react';
import { CreditCard, Info, LockKeyhole, MessageSquare, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { auth } from '../firebase';
import { submitTrustedOrder } from '../services/orderApi';
import { CURRENCIES, formatMoney } from '../data/translations';
import { AppUser, CartItem, Currency, Governorate, Language, UserProfile } from '../types';
import { canonicalDeliveryCity, deliveryCityLabel, isDeliveryCityMatch } from '../utils/deliveryArea';

interface CartDrawerProps {
  isOpen: boolean;
  lang: Language;
  currency: Currency;
  items: CartItem[];
  selectedGovernorate: Governorate;
  deliveryCity: string | null;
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

export function CartDrawer({
  isOpen,
  lang,
  currency,
  items,
  selectedGovernorate,
  deliveryCity,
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
  const [recipientName, setRecipientName] = useState(profile?.fullName || '');
  const [recipientAddress, setRecipientAddress] = useState(profile?.residenceLocation || '');
  const [recipientPhone, setRecipientPhone] = useState(profile?.phone || firebaseUser?.phoneNumber || '');
  const [orderNotes, setOrderNotes] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => globalThis.crypto.randomUUID());
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState('');
  const orderApiConfigured = Boolean(import.meta.env.VITE_ORDER_API_URL?.trim());
  const canSubmitOrder = Boolean(
    orderApiConfigured && firebaseUser && auth.currentUser &&
    items.length > 0 && deliveryCity && items.every((item) => item.product.governorateId === selectedGovernorate.id && (!deliveryCity || isDeliveryCityMatch(selectedGovernorate.id, deliveryCity, item.product.city))) &&
    recipientName.trim() && recipientAddress.trim() && recipientPhone.trim() &&
    !submittingOrder
  );

  const handleSubmitOrder = async () => {
    if (!canSubmitOrder || !auth.currentUser) return;
    setSubmittingOrder(true);
    setOrderError('');
    setOrderSuccess('');
    try {
      const idToken = await auth.currentUser.getIdToken();
      const result = await submitTrustedOrder(idToken, {
        idempotencyKey,
        governorateId: selectedGovernorate.id,
        deliveryCity: canonicalDeliveryCity(selectedGovernorate.id, deliveryCity, selectedGovernorate.cities) || deliveryCity || '',
        recipientName,
        recipientAddress,
        recipientPhone,
        orderNotes,
        cardMessage: items.map((item) => item.cardMessage).filter(Boolean).join(' | ').slice(0, 500),
        items: items.map((item) => ({
          productId: item.product.productId,
          quantity: item.quantity,
          selectedSize: item.selectedSize || '',
          cardMessage: item.cardMessage || '',
        })),
      });
      setOrderSuccess(isArabic ? `تم إرسال الطلب بنجاح. رقم الطلب: ${result.masterOrderId}` : `Order sent successfully. Reference: ${result.masterOrderId}`);
      setIdempotencyKey(globalThis.crypto.randomUUID());
      onClearBag();
    } catch (error) {
      setOrderError(error instanceof Error ? error.message : (isArabic ? 'تعذر إرسال الطلب حالياً.' : 'Could not submit the order.'));
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (!isOpen) return null;

  const totalUSD = items.reduce((sum, item) => sum + item.product.priceUSD * item.quantity, 0);
  const currencyMeta = CURRENCIES.find((entry) => entry.code === currency) || CURRENCIES[0];
  const deliveryAreaValid = items.every(
    (item) => item.product.governorateId === selectedGovernorate.id &&
      (!deliveryCity || isDeliveryCityMatch(selectedGovernorate.id, deliveryCity, item.product.city))
  );
  const deliveryCityName = deliveryCityLabel(selectedGovernorate.id, deliveryCity, lang);
  const storeBreakdown = Array.from(
    items.reduce((groups, item) => {
      const current = groups.get(item.product.storeId) || {
        storeId: item.product.storeId,
        storeName: item.product.storeName,
        subtotalUSD: 0,
        itemCount: 0,
      };
      current.subtotalUSD += item.product.priceUSD * item.quantity;
      current.itemCount += item.quantity;
      groups.set(item.product.storeId, current);
      return groups;
    }, new Map<string, { storeId: string; storeName: string; subtotalUSD: number; itemCount: number }>()
  ).values());

  const isArabic = lang === 'ar';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg bg-[#F4F2EC] h-full flex flex-col border-s border-[#CBC5B7] shadow-2xl">
        <div className="px-6 py-5 bg-gradient-to-r from-[#064E2B] to-[#0B6639] text-white border-b-2 border-[#C89D3C] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#F3DF9C]" />
            <h2 className="font-display text-2xl font-bold">
              {isArabic ? 'سلة الهدايا' : 'Gift Bag'}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label={isArabic ? 'إغلاق' : 'Close'} className="p-2 text-[#F3DF9C] hover:text-white rounded-lg hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#4B4E52]">
              {orderSuccess || (isArabic ? 'السلة فارغة حالياً. اختر هدية لإضافتها.' : 'Your bag is empty. Browse gifts to add one.')}
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-[#EAF3EE] border border-[#C6DDD1] p-4 space-y-2">
                <div className="flex items-start gap-2.5">
                  <Info className="w-4 h-4 mt-0.5 text-[#0D5D43] shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-[#0D5D43]">
                      {isArabic ? `طلب دفع واحد · ${storeBreakdown.length} متجر` : `One checkout · ${storeBreakdown.length} ${storeBreakdown.length === 1 ? 'store' : 'stores'}`}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#42544C]">
                      {isArabic
                        ? 'بعد ربط بوابة دفع Marketplace، ستُحصّل دفعة واحدة، ثم يُنشأ طلب مستقل لكل متجر ويُحسب نصيبه تلقائياً. لم تُفعّل البوابة أو التحويلات بعد؛ لذلك لن نطلب بيانات بطاقة أو نسجل طلباً كمدفوع الآن.'
                        : 'Once a marketplace payment provider is connected, one charge will create a separate order and allocation for each store. The provider and automatic payouts are not connected yet, so no card details are collected and no order is marked paid.'}
                    </p>
                  </div>
                </div>
                <div className="text-[11px] text-[#42544C]">
                  {isArabic ? 'منطقة التسليم:' : 'Delivery area:'}{' '}
                  <span className="font-semibold">
                    {selectedGovernorate.name[lang]} · {deliveryCityName || (isArabic ? 'كل مدن المحافظة' : 'All cities in this governorate')}
                  </span>
                </div>
                {!deliveryAreaValid && (
                  <p role="alert" className="text-[11px] font-semibold text-red-700">
                    {isArabic
                      ? 'توجد متاجر خارج وجهة التسليم المختارة. لا يمكن متابعة الطلب قبل إزالة العناصر غير المتوافقة أو إعادة اختيار الوجهة.'
                      : 'Some stores are outside the selected delivery area. Remove the incompatible items or change the destination before ordering.'}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.cartItemId} className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 flex gap-3.5">
                    <img src={item.product.imageUrl} alt={isArabic ? item.product.titleAr : item.product.titleEn} referrerPolicy="no-referrer" className="w-16 h-16 rounded-lg object-cover shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#141517] truncate">{isArabic ? item.product.titleAr : item.product.titleEn}</h3>
                        <button type="button" aria-label={isArabic ? 'إزالة المنتج' : 'Remove item'} onClick={() => onRemoveItem(item.cartItemId)} className="text-[#7D756C] hover:text-[#CE1126] cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-[11px] text-[#007A3D] truncate font-medium">
                        {item.product.storeName}
                        {item.product.city ? ` · ${deliveryCityLabel(item.product.governorateId, item.product.city, lang) || item.product.city}` : ''}
                        {item.selectedSize ? ` · ${isArabic ? 'القياس' : 'Size'}: ${item.selectedSize}` : ''}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center border border-[#CBC5B7] rounded-md bg-[#F4F2EC]">
                          <button type="button" aria-label={isArabic ? 'تقليل الكمية' : 'Decrease quantity'} onClick={() => onUpdateQuantity(item.cartItemId, -1)} className="p-1.5 cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                          <span className="px-2.5 text-xs font-semibold tabular-nums">{item.quantity}</span>
                          <button type="button" aria-label={isArabic ? 'زيادة الكمية' : 'Increase quantity'} onClick={() => onUpdateQuantity(item.cartItemId, 1)} className="p-1.5 cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                        </div>
                        <span className="text-sm font-bold text-[#141517] tabular-nums">{formatMoney(item.product.priceUSD * item.quantity, currency, lang)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <section className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-[#0D5D43]">{isArabic ? 'التوزيع التقديري حسب المتجر' : 'Estimated store breakdown'}</h3>
                {storeBreakdown.map((store) => (
                  <div key={store.storeId} className="flex items-center justify-between gap-3 text-xs border-t border-[#E8E3D9] pt-3 first:border-0 first:pt-0">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#16241E] truncate">{store.storeName}</p>
                      <p className="text-[10px] text-[#6A706C]">{store.itemCount} {isArabic ? 'قطعة' : store.itemCount === 1 ? 'item' : 'items'}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold tabular-nums">{formatMoney(store.subtotalUSD, currency, lang)}</span>
                      {onOpenStoreChat && <button type="button" aria-label={isArabic ? `مراسلة ${store.storeName}` : `Chat with ${store.storeName}`} onClick={() => onOpenStoreChat(store.storeId, store.storeName)} className="p-1.5 text-[#0D5D43] hover:bg-[#E4EFE9] rounded-lg"><MessageSquare className="w-3.5 h-3.5" /></button>}
                    </div>
                  </div>
                ))}
              </section>

              <section className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold text-[#16241E]">{isArabic ? 'عملة العرض' : 'Display currency'}</div>
                <select value={currency} onChange={(event) => onChangeCurrency(event.target.value as Currency)} className="w-full px-3 py-2.5 text-sm font-medium bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#007A3D]">
                  {CURRENCIES.map((entry) => <option key={entry.code} value={entry.code}>{isArabic ? entry.nameAr : entry.nameEn}</option>)}
                </select>
              </section>

              <section className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#16241E]"><CreditCard className="w-4 h-4 text-[#0D5D43]" />{isArabic ? 'طريقة الدفع عند التفعيل' : 'Payment method when enabled'}</div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EFD7] px-2 py-1 text-[10px] font-bold text-[#8A6817]"><LockKeyhole className="w-3 h-3" />{isArabic ? 'غير مفعّل' : 'Disabled'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Visa Credit', ar: 'فيزا كريدت' },
                    { label: 'Visa Debit', ar: 'فيزا ديبت' },
                    { label: 'Mastercard Credit', ar: 'ماستر كارد كريدت' },
                    { label: 'Mastercard Debit', ar: 'ماستر كارد ديبت' },
                  ].map((method) => (
                    <div key={method.label} className="flex items-center gap-2 rounded-lg border border-[#E1DDD2] bg-[#F4F2EC] px-2.5 py-2 text-[11px] font-semibold text-[#7D756C] opacity-75">
                      <span className="h-3.5 w-3.5 rounded-full border border-[#9BA9A1]" />
                      <span>{isArabic ? method.ar : method.label}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] leading-relaxed text-[#6A706C]">{isArabic ? 'ستظهر هذه الخيارات بعد التعاقد مع وسيط دفع وربط التحقق الخادمي. لن يتم حفظ أو طلب بيانات البطاقة الآن.' : 'These options will activate after a payment provider and server-side verification are connected. Card details are not collected now.'}</p>
              </section>

              {!firebaseUser ? (
                <button type="button" onClick={onRequireAuth} className="w-full py-3 text-sm font-bold bg-white text-[#0D5D43] border border-[#0D5D43]/30 rounded-xl hover:bg-[#EAF3EE] cursor-pointer">
                  {isArabic ? 'تسجيل الدخول قبل الدفع' : 'Sign in before checkout'}
                </button>
              ) : (
                <button type="button" onClick={onTrackOrders} className="w-full py-2.5 text-xs font-semibold bg-white text-[#42544C] border border-[#DCD7CB] rounded-xl hover:bg-[#F3F6F4] cursor-pointer">
                  {isArabic ? `الحساب: ${profile?.fullName || firebaseUser.email || ''} · عرض طلباتي` : `Signed in as ${profile?.fullName || firebaseUser.email || 'customer'} · View my orders`}
                </button>
              )}
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 bg-[#FCFBF8] border-t border-[#DCD7CB] space-y-3">
            <div className="flex justify-between items-center text-base font-bold text-[#141517]">
              <span>{isArabic ? `الإجمالي التقديري (${currencyMeta.code})` : `Estimated total (${currencyMeta.code})`}</span>
              <span className="tabular-nums text-[#007A3D]">{formatMoney(totalUSD, currency, lang)}</span>
            </div>
            {currency !== 'USD' && <div className="flex justify-between items-center text-[11px] text-[#5B554E]"><span>{isArabic ? 'المعادل المرجعي بالدولار' : 'USD reference'}</span><span className="tabular-nums">{formatMoney(totalUSD, 'USD', lang)}</span></div>}
            {orderApiConfigured && firebaseUser ? (
              <section className="space-y-2.5 rounded-xl border border-[#DCD7CB] bg-white p-4">
                <h3 className="text-xs font-bold text-[#0D5D43]">{isArabic ? 'بيانات استلام الهدية' : 'Gift recipient details'}</h3>
                <input value={recipientName} onChange={(event) => setRecipientName(event.target.value)} maxLength={100} required placeholder={isArabic ? 'اسم المستلم' : 'Recipient name'} className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2.5 text-sm" />
                <input value={recipientPhone} onChange={(event) => setRecipientPhone(event.target.value)} maxLength={40} required placeholder={isArabic ? 'هاتف المستلم' : 'Recipient phone'} className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2.5 text-sm" />
                <textarea value={recipientAddress} onChange={(event) => setRecipientAddress(event.target.value)} maxLength={300} required rows={2} placeholder={isArabic ? 'عنوان التسليم بالتفصيل' : 'Full delivery address'} className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2.5 text-sm" />
                <textarea value={orderNotes} onChange={(event) => setOrderNotes(event.target.value)} maxLength={500} rows={2} placeholder={isArabic ? 'ملاحظات إضافية (اختياري)' : 'Additional notes (optional)'} className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2.5 text-sm" />
                {!deliveryCity && <p className="text-[11px] text-amber-700">{isArabic ? 'اختر مدينة التسليم أولاً.' : 'Select a delivery city first.'}</p>}
              </section>
            ) : (
              <p className="text-center text-[10px] text-[#6A706C]">
                {isArabic ? 'إنشاء الطلبات سيظهر بعد نشر عنوان خدمة الطلبات الآمنة.' : 'Order submission will be enabled after the secure order API URL is configured.'}
              </p>
            )}
            {orderError && <p role="alert" className="text-xs text-red-700">{orderError}</p>}
            {orderSuccess && <p role="status" className="text-xs font-semibold text-green-800">{orderSuccess}</p>}
            <button type="button" onClick={handleSubmitOrder} disabled={!canSubmitOrder} className="w-full py-3.5 text-sm font-bold bg-[#0D5D43] text-white rounded-lg disabled:bg-[#9BA9A1] disabled:cursor-not-allowed">
              {submittingOrder ? (isArabic ? 'جارٍ إرسال الطلب...' : 'Submitting order...') : (isArabic ? 'إرسال الطلب إلى المتاجر' : 'Send order to stores')}
            </button>
            <p className="text-center text-[10px] text-[#6A706C]">
              {isArabic ? 'هذا طلب بانتظار موافقة المتاجر، وليس عملية دفع. لن تُخصم أموال ولن يُسجّل كمدفوع.' : 'This submits a request for merchant acceptance, not a payment. No funds are charged and the order is not marked paid.'}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={onClearBag} className="flex-1 py-2.5 text-xs font-semibold bg-white text-[#5B554E] border border-[#DCD7CB] rounded-lg hover:bg-[#F3F6F4] cursor-pointer">{isArabic ? 'إفراغ السلة' : 'Clear bag'}</button>
              <button type="button" onClick={onClose} className="flex-1 py-2.5 text-xs font-semibold bg-[#0D5D43] text-white rounded-lg hover:bg-[#094632] cursor-pointer">{isArabic ? 'متابعة التصفح' : 'Continue browsing'}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
