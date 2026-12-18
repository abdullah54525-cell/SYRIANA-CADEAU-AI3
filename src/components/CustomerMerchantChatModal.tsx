import { CheckCircle2, Lock, MessageSquare, PlusCircle, Send, ShieldAlert, Store, User, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  convertQuoteToCartProduct,
  isChatAudioMuted,
  sendChatMessage,
  setChatAudioMuted,
  subscribeChannelMessages,
} from '../services/chatService';
import { AppUser, ChatMessage, CustomQuote, StoreProduct, UserProfile } from '../types';

interface Props {
  isOpen: boolean;
  storeId: string;
  storeName: string;
  customerUid?: string;
  currentUser: AppUser | null;
  profile: UserProfile | null;
  currentRole: 'customer' | 'merchant' | 'admin' | 'owner';
  onClose: () => void;
  onAddQuoteToCart?: (product: StoreProduct) => void;
}

export function CustomerMerchantChatModal({
  isOpen,
  storeId,
  storeName,
  customerUid: suppliedCustomerUid,
  currentUser,
  profile,
  currentRole,
  onClose,
  onAddQuoteToCart,
}: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [audioMuted, setAudioMuted] = useState(isChatAudioMuted);
  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false);
  const [quoteTitle, setQuoteTitle] = useState('');
  const [quoteAmount, setQuoteAmount] = useState('');
  const [quoteDetails, setQuoteDetails] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const customerId = currentRole === 'merchant' ? suppliedCustomerUid || '' : currentUser?.uid || '';
  const channelId = `chat_cust_${storeId}_${customerId}`;

  // Subscribe to channel
  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeChannelMessages(channelId, (msgs) => {
      setMessages(msgs);
    });
    return () => unsub();
  }, [isOpen, channelId]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);


  if (!isOpen || !currentUser || !customerId) return null;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || sending) return;
    setSending(true);

    const senderName =
      currentRole === 'merchant'
        ? storeName
        : profile?.fullName || currentUser?.displayName || 'العميل';

    try {
      await sendChatMessage({
      channelId,
      senderId: currentUser?.uid || (currentRole === 'merchant' ? `merchant-${storeId}` : 'customer-guest'),
      senderName,
      senderRole: currentRole === 'merchant' ? 'merchant' : 'customer',
      text: inputText.trim(),
      });
      setInputText('');
    } catch (error) {
      window.alert(error instanceof Error ? error.message : String(error));
    } finally {
      setSending(false);
    }
  };

  const handleCreateCustomQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(quoteAmount);
    if (!quoteTitle.trim() || isNaN(amount) || amount <= 0) return;

    const quote: CustomQuote = {
      quoteId: `quote-${Date.now()}`,
      storeId,
      storeName,
      customerId,
      title: quoteTitle.trim(),
      details: quoteDetails.trim() || undefined,
      amountUSD: amount,
      status: 'pending',
      createdAt: Date.now(),
    };

    try {
      await sendChatMessage({
        channelId,
        senderId: currentUser?.uid || `merchant-${storeId}`,
        senderName: storeName,
        senderRole: 'merchant',
        text: `عرض سعر إضافي مخصص متفق عليه: "${quote.title}" بقيمة ${amount.toFixed(2)}. يمكنك إضافته لسلتك الآن.`,
        customQuote: quote,
      });
      setQuoteDialogOpen(false);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : String(error));
      return;
    }
    setQuoteTitle('');
    setQuoteAmount('');
    setQuoteDetails('');
  };

  const handleAcceptQuote = async (quote: CustomQuote) => {
    if (!onAddQuoteToCart) return;
    const product = convertQuoteToCartProduct(quote);
    onAddQuoteToCart(product);

    // Send confirmation in chat
    try {
      await sendChatMessage({
        channelId,
        senderId: currentUser?.uid || 'customer-guest',
        senderName: profile?.fullName || 'العميل',
        senderRole: 'customer',
        text: `✅ تم قبول التخصيص وإضافة "${quote.title}" (${quote.amountUSD}) إلى سلة المشتريات بنجاح.`,
      });
    } catch (error) {
      window.alert(error instanceof Error ? error.message : String(error));
    }
  };

  const toggleMute = () => {
    const next = !audioMuted;
    setAudioMuted(next);
    setChatAudioMuted(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white w-full max-w-2xl h-[90vh] max-h-[720px] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-[#DCE5DF]">
        {/* Header - WhatsApp styled luxury banner with masking badge */}
        <div className="bg-[#0D5D43] text-white px-4 sm:px-6 py-4 flex items-center justify-between border-b border-[#0A4733] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#147454] flex items-center justify-center text-[#D4AF37] border border-[#D4AF37]/30 shadow-inner">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg leading-tight">{storeName}</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#147454] text-[#D4AF37] font-semibold border border-[#D4AF37]/30">
                  محادثة داخل المنصة
                </span>
              </div>
              <p className="text-xs text-white/80 flex items-center gap-1.5 mt-0.5">
                <Lock className="w-3 h-3 text-[#D4AF37]" />
                <span>تُحجب الأنماط الشائعة للأرقام • تخضع المحادثة لمراجعة الإدارة</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              title={audioMuted ? 'تشغيل التنبيه الصوتي' : 'كتم التنبيه الصوتي'}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
            >
              {audioMuted ? <VolumeX className="w-4 h-4 text-red-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Security & Audit Banner */}
        <div className="bg-[#FAF3E0] border-b border-[#EADBB6] px-4 py-2 text-[11px] text-[#7A530E] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#A6771E] shrink-0" />
            <span>تُحجب الأرقام المكتشفة تلقائياً. يمكن للمخولين إدارياً مراجعة السجل، ولا يسمح النظام بتعديل الرسائل أو حذفها.</span>
          </div>
          {currentRole === 'merchant' && (
            <button
              type="button"
              onClick={() => setQuoteDialogOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#0D5D43] text-white font-bold hover:bg-[#0A4733] cursor-pointer text-xs transition-colors shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>تسعيرة إضافة مخصصة</span>
            </button>
          )}
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#F6F8F7]">
          {messages.map((msg) => {
            const isMe =
              currentRole === 'merchant'
                ? msg.senderRole === 'merchant'
                : msg.senderRole === 'customer';

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-[#5A6B63]">
                  {msg.senderRole === 'merchant' ? (
                    <Store className="w-3 h-3 text-[#0D5D43]" />
                  ) : (
                    <User className="w-3 h-3 text-[#7F5810]" />
                  )}
                  <span className="font-semibold">{msg.senderName}</span>
                  <span>•</span>
                  <span>{new Date(msg.timestamp).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>

                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 shadow-sm text-sm leading-relaxed ${
                    isMe
                      ? 'bg-[#0D5D43] text-white rounded-br-none'
                      : 'bg-white text-[#16241E] border border-[#E2EAE5] rounded-bl-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>

                  {/* Render Custom Quote Box if present */}
                  {msg.customQuote && (
                    <div className="mt-3 pt-3 border-t border-amber-200/40 bg-amber-50/90 text-[#16241E] -mx-2 px-3 py-2.5 rounded-xl border border-amber-200">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#7F5810] flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>عرض إضافة مخصص متفق عليه</span>
                        </span>
                        <span className="font-mono font-bold text-emerald-800 text-sm">
                          +${msg.customQuote.amountUSD.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold mt-1 text-[#33463E]">{msg.customQuote.title}</p>
                      {msg.customQuote.details && (
                        <p className="text-[11px] text-[#5A6B63] mt-0.5">{msg.customQuote.details}</p>
                      )}

                      {/* If viewer is customer, allow one-click add to cart! */}
                      {currentRole === 'customer' && onAddQuoteToCart && msg.customQuote.ownerUid && msg.customQuote.governorateId && msg.customQuote.category && (
                        <button
                          type="button"
                          onClick={() => handleAcceptQuote(msg.customQuote!)}
                          className="mt-2.5 w-full py-2 px-3 rounded-xl bg-gradient-to-l from-[#7F5810] via-[#C4922A] to-[#7A530E] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm hover:brightness-105 cursor-pointer transition-all"
                        >
                          <PlusCircle className="w-4 h-4" />
                          <span>قبول التخصيص وإضافته إلى سلة الشراء (${msg.customQuote.amountUSD.toFixed(2)})</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-[#DCE5DF] flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="اكتب رسالتك لصاحب المتجر (استفسار عن الهدية، ألوان الورد، وقت التوصيل)..."
            className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-[#DCE5DF] focus:outline-none focus:border-[#0D5D43] bg-[#F9FBFA]"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#0D5D43] hover:bg-[#0A4733] text-white font-bold text-sm flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-40"
          >
            <Send className="w-4 h-4 rtl:rotate-180" />
            <span className="hidden sm:inline">إرسال</span>
          </button>
        </form>

        {/* Merchant Custom Quote Dialog */}
        {quoteDialogOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white w-full max-w-md rounded-2xl p-5 shadow-2xl border border-[#DCE5DF]">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2EAE5]">
                <h4 className="font-bold text-base text-[#16241E]">إضافة بند مخصص / تسعيرة إضافية للعميل</h4>
                <button
                  type="button"
                  onClick={() => setQuoteDialogOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateCustomQuote} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#33463E] mb-1">
                    اسم التخصيص أو الإضافة المتفق عليها
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثلاً: إضافة 10 وردات جوري هولندي أحمر، بطاقة خط عربي يدوية"
                    value={quoteTitle}
                    onChange={(e) => setQuoteTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0D5D43]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#33463E] mb-1">
                    السعر الإضافي المطلوب (USD)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    placeholder="15.00"
                    value={quoteAmount}
                    onChange={(e) => setQuoteAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0D5D43]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#33463E] mb-1">
                    ملاحظات أو تفاصيل إضافية (اختياري)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="ملاحظات حول طريقة التجهيز والاتفاق..."
                    value={quoteDetails}
                    onChange={(e) => setQuoteDetails(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0D5D43]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setQuoteDialogOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-[#5A6B63] hover:bg-[#F3F6F4] cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#0D5D43] text-white font-bold text-xs hover:bg-[#0A4733] cursor-pointer shadow-sm"
                  >
                    إرسال العرض للعميل
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
