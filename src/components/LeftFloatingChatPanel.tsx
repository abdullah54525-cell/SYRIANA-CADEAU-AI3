import { Bell, CheckCircle2, Lock, MessageSquare, PlusCircle, Send, ShieldCheck, Store, User, Volume2, VolumeX, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  convertQuoteToCartProduct,
  getAllChatMessages,
  getChatPermissionSettings,
  isChatAudioMuted,
  playChatChimeSound,
  sendChatMessage,
  setChatAudioMuted,
  subscribeChannelMessages,
} from '../services/chatService';
import { AppUser, ChatMessage, CustomQuote, StoreProduct, UserProfile } from '../types';

interface LeftFloatingChatPanelProps {
  currentUser: AppUser | null;
  profile: UserProfile | null;
  currentRole: 'customer' | 'merchant' | 'staff' | 'admin' | 'owner';
  lang: 'ar' | 'en';
  onAddQuoteToCart?: (product: StoreProduct) => void;
}

export function LeftFloatingChatPanel({
  currentUser,
  profile,
  currentRole,
  lang,
  onAddQuoteToCart,
}: LeftFloatingChatPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeChannel, setActiveChannel] = useState<'high_mgmt' | 'store_mgmt' | 'customer_chat'>('high_mgmt');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [audioMuted, setAudioMuted] = useState(isChatAudioMuted);
  const [targetStoreId, setTargetStoreId] = useState('store-damascus-roses');
  const [targetStoreName, setTargetStoreName] = useState('متجر الورد الدمشقي');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesLengthRef = useRef(0);

  const channelId =
    activeChannel === 'high_mgmt'
      ? 'high_mgmt_announcements'
      : activeChannel === 'store_mgmt'
        ? `store_${targetStoreId}`
        : `chat_cust_${targetStoreId}_${currentUser?.uid || 'guest'}`;

  // Subscribe to channel
  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeChannelMessages(channelId, (msgs) => {
      // Play chime if new message arrived
      if (msgs.length > messagesLengthRef.current && messagesLengthRef.current > 0) {
        playChatChimeSound();
      }
      messagesLengthRef.current = msgs.length;
      setMessages(msgs);
    });
    return () => unsub();
  }, [isOpen, channelId]);

  // Scroll to bottom
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Initial welcome seed if empty
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const all = getAllChatMessages();
      const existing = all.filter((m) => m.channelId === channelId);
      if (existing.length === 0) {
        sendChatMessage({
          channelId,
          senderId: 'system-bot',
          senderName: lang === 'ar' ? 'نظام سريانا الآمن' : 'Syriana Secure System',
          senderRole: 'owner',
          text:
            lang === 'ar'
              ? 'مرحباً بك في لوحة الدردشة الفورية على اليسار. جميع المحادثات مشفرة وتخضع للرقابة.'
              : 'Welcome to the left-side live chat panel. All communications are secure and monitored.',
        });
      }
    }
  }, [isOpen, messages.length, channelId, lang]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const senderName =
      profile?.fullName ||
      currentUser?.displayName ||
      (currentRole === 'owner' ? 'المالك (عبدالله)' : currentRole === 'merchant' ? targetStoreName : 'مستخدم سريانا');

    sendChatMessage({
      channelId,
      senderId: currentUser?.uid || 'guest-user',
      senderName,
      senderRole: currentRole === 'admin' ? 'admin' : currentRole === 'owner' ? 'owner' : currentRole === 'merchant' ? 'merchant' : 'customer',
      text: inputText.trim(),
    });

    setInputText('');
  };

  const toggleMute = () => {
    const next = !audioMuted;
    setAudioMuted(next);
    setChatAudioMuted(next);
  };

  return (
    <>
      {/* Floating Left Trigger Button */}
      <div className="fixed bottom-6 left-6 z-50">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="group relative flex items-center gap-2.5 px-4 py-3.5 bg-gradient-to-r from-[#0D5D43] to-[#0A4733] text-white rounded-full shadow-2xl hover:shadow-emerald-900/40 border-2 border-[#D4AF37] cursor-pointer transition-all transform hover:scale-105"
        >
          <div className="relative">
            <MessageSquare className="w-5 h-5 text-[#D4AF37]" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#CE1126] rounded-full animate-ping" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#CE1126] rounded-full" />
          </div>
          <span className="font-display font-bold text-xs sm:text-sm tracking-wide">
            {lang === 'ar' ? 'دردشة سريانا (اليسار)' : 'Syriana Chat'}
          </span>
        </button>
      </div>

      {/* Left-Side Floating Chat Sidebar */}
      {isOpen && (
        <div className="fixed inset-y-0 left-0 w-96 max-w-full bg-[#FCFBF8] border-r border-[#DCD7CB] shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ease-out">
          {/* Header */}
          <div className="bg-[#073B21] text-white p-4 flex items-center justify-between border-b border-[#D4AF37]">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-[#D4AF37]/20 rounded-lg">
                <MessageSquare className="w-5 h-5 text-[#D4AF37]" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm">
                  {lang === 'ar' ? 'لوحة الدردشة المباشرة' : 'Live Chat Center'}
                </h3>
                <p className="text-[10px] text-[#6EE7B7]">
                  {lang === 'ar' ? 'تنبيهات صوتية وحماية للخصوصية' : 'Audio Chimes & Privacy Protected'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                title={audioMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                {audioMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-[#6EE7B7]" />}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Channel Selector */}
          <div className="grid grid-cols-3 gap-1 p-2 bg-[#EFECE6] border-b border-[#DCD7CB] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setActiveChannel('high_mgmt')}
              className={`py-2 px-1 rounded-lg text-center truncate cursor-pointer transition-colors ${
                activeChannel === 'high_mgmt' ? 'bg-[#007A3D] text-white shadow-sm' : 'text-[#5B554E] hover:bg-white/60'
              }`}
            >
              {lang === 'ar' ? 'الإدارة العليا' : 'High Mgmt'}
            </button>
            <button
              type="button"
              onClick={() => setActiveChannel('store_mgmt')}
              className={`py-2 px-1 rounded-lg text-center truncate cursor-pointer transition-colors ${
                activeChannel === 'store_mgmt' ? 'bg-[#007A3D] text-white shadow-sm' : 'text-[#5B554E] hover:bg-white/60'
              }`}
            >
              {lang === 'ar' ? 'إدارة المتاجر' : 'Store Mgmt'}
            </button>
            <button
              type="button"
              onClick={() => setActiveChannel('customer_chat')}
              className={`py-2 px-1 rounded-lg text-center truncate cursor-pointer transition-colors ${
                activeChannel === 'customer_chat' ? 'bg-[#007A3D] text-white shadow-sm' : 'text-[#5B554E] hover:bg-white/60'
              }`}
            >
              {lang === 'ar' ? 'دردشة العميل' : 'Customer Chat'}
            </button>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAF9]">
            {messages.map((m) => {
              const isMe = m.senderId === (currentUser?.uid || 'guest-user');
              return (
                <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} space-y-1`}>
                  <div className="flex items-center gap-1 text-[10px] text-[#7D756C] px-1">
                    <span className="font-bold text-[#0D5D43]">{m.senderName}</span>
                    <span className="uppercase text-[9px] bg-[#E5ECE8] px-1 rounded">{m.senderRole}</span>
                  </div>
                  <div
                    className={`p-3 rounded-2xl text-xs max-w-[88%] shadow-sm ${
                      isMe
                        ? 'bg-[#0D5D43] text-white rounded-br-none'
                        : m.senderRole === 'owner'
                          ? 'bg-[#141517] text-[#D4AF37] border border-[#D4AF37]/30 rounded-bl-none'
                          : 'bg-white text-[#141517] border border-[#DCD7CB] rounded-bl-none'
                    }`}
                  >
                    <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                    {m.customQuote && onAddQuoteToCart && (
                      <div className="mt-2.5 pt-2 border-t border-white/20 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span>{m.customQuote.title}</span>
                          <span className="text-[#6EE7B7]">${m.customQuote.amountUSD.toFixed(2)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (m.customQuote && onAddQuoteToCart) {
                              const prod = convertQuoteToCartProduct(m.customQuote);
                              onAddQuoteToCart(prod);
                            }
                          }}
                          className="w-full py-1.5 bg-[#D4AF37] hover:bg-[#C29F2F] text-[#141517] font-bold rounded-lg text-center cursor-pointer flex items-center justify-center gap-1.5 shadow"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'قبول السعر وإضافته للسلة' : 'Accept & Add to Cart'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] text-[#9A9288] px-1">
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSend} className="p-3 bg-white border-t border-[#DCD7CB] flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={lang === 'ar' ? 'اكتب رسالتك هنا... (أرقام الهواتف مخفية)' : 'Type message here...'}
              className="flex-1 px-3.5 py-2.5 text-xs bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl focus:outline-none focus:border-[#007A3D] text-[#141517]"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="p-2.5 bg-[#007A3D] hover:bg-[#006130] disabled:opacity-50 text-white rounded-xl cursor-pointer shadow-sm transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
