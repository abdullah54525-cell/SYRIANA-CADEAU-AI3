import { AlertTriangle, Bell, CheckCircle2, Lock, MessageSquare, Send, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  canUserPostInChannel,
  getChatPermissionSettings,
  isChatAudioMuted,
  saveChatPermissionSettings,
  sendChatMessage,
  setChatAudioMuted,
  subscribeChatPermissionSettings,
  subscribeChannelMessages,
} from '../services/chatService';
import { AppUser, ChatMessage, ChatPermissionSettings, ChatRestrictionMode, StaffPermission, UserProfile } from '../types';

interface Props {
  currentUser: AppUser | null;
  profile: UserProfile | null;
  staffPerm: StaffPermission | null;
  userRole: 'owner' | 'admin' | 'staff';
}

const CHANNELS = [
  { id: 'high_mgmt_announcements', labelAr: '📢 التوجيهات والقرارات الإدارية العليا', desc: 'التعميمات الرسمية الملزمة لكافة الكوادر' },
  { id: 'high_mgmt_alerts', labelAr: '🚨 طوارئ التوصيل ومتابعة المتاجر المتأخرة', desc: 'تنبيهات فورية لتأخير التوصيل والتصعيدات' },
  { id: 'high_mgmt_ops', labelAr: '💬 غرفة العمليات والنقاش اليومي', desc: 'تنسيق العمل بين الموظفين والآدمن والمالك' },
];

export function ChatBoardHighManagement({ currentUser, profile, staffPerm, userRole }: Props) {
  const [activeChannelId, setActiveChannelId] = useState('high_mgmt_announcements');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [audioMuted, setAudioMuted] = useState(isChatAudioMuted);
  const [settings, setSettings] = useState<ChatPermissionSettings>(getChatPermissionSettings);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isOwner = currentUser?.email === 'abdullah54525@gmail.com' || userRole === 'owner';
  const isAdmin = isOwner || settings.assignedAdmins.includes(currentUser?.uid || '') || userRole === 'admin';

  // Listen to messages in active channel
  useEffect(() => {
    const unsub = subscribeChannelMessages(activeChannelId, setMessages);
    return () => unsub();
  }, [activeChannelId]);

  useEffect(() => subscribeChatPermissionSettings(setSettings), []);

  // Listen to settings changes
  useEffect(() => {
    const handleSettingsChange = (e: Event) => {
      const customEvent = e as CustomEvent<ChatPermissionSettings>;
      if (customEvent.detail) setSettings(customEvent.detail);
    };
    window.addEventListener('sc_chat_settings_change', handleSettingsChange);
    return () => window.removeEventListener('sc_chat_settings_change', handleSettingsChange);
  }, []);

  // Scroll on message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const basePermission = canUserPostInChannel(
    isOwner ? 'owner' : isAdmin ? 'admin' : 'staff',
    currentUser?.uid || 'guest-staff',
    currentUser?.email || null,
    'high_management',
    settings
  );
  const permission = userRole === 'owner' || staffPerm?.canAccessHighMgmtChat
    ? basePermission
    : { allowed: false, reasonAr: 'لم يمنحك المالك صلاحية دردشة الإدارة العليا' };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || sending) return;
    if (!permission.allowed) return;
    setSending(true);
    try {
      await sendChatMessage({
      channelId: activeChannelId,
      senderId: currentUser?.uid || 'staff-user',
      senderName: profile?.fullName || currentUser?.displayName || (isOwner ? 'عبدالله (المالك)' : 'الموظف'),
      senderRole: isOwner ? 'owner' : isAdmin ? 'admin' : 'staff',
      text: inputText.trim(),
      isAnnouncement: activeChannelId === 'high_mgmt_announcements' && (isOwner || isAdmin),
      });
      setInputText('');
    } catch (error) {
      window.alert(error instanceof Error ? error.message : String(error));
    } finally {
      setSending(false);
    }
  };

  const handleToggleMute = () => {
    const next = !audioMuted;
    setAudioMuted(next);
    setChatAudioMuted(next);
  };

  const handleUpdateRestrictionMode = async (mode: ChatRestrictionMode) => {
    if (!isAdmin && !isOwner) return;
    const updated: ChatPermissionSettings = {
      ...settings,
      chatRestrictionMode: mode,
      lastUpdatedBy: currentUser?.email || 'Admin',
      lastUpdatedAt: Date.now(),
    };
    try { await saveChatPermissionSettings(updated); }
    catch (error) { window.alert(error instanceof Error ? error.message : String(error)); }
  };

  return (
    <div className="bg-white rounded-3xl border border-[#DCE5DF] shadow-sm overflow-hidden flex flex-col md:flex-row min-h-[640px]">
      {/* Sidebar: Channels & Controls */}
      <div className="w-full md:w-80 bg-[#F8FAF9] border-b md:border-b-0 md:border-l border-[#DCE5DF] p-4 flex flex-col shrink-0">
        <div className="flex items-center justify-between pb-3 border-b border-[#E2EAE5]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#0D5D43] flex items-center justify-center text-white">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#16241E]">لوحة الإدارة العليا</h3>
              <p className="text-[10px] text-[#5A6B63]">المالك • الآدمن • الموظفين</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            title={audioMuted ? 'تشغيل التنبيه الصوتي' : 'كتم التنبيه الصوتي'}
            className="p-1.5 rounded-lg border border-[#DCE5DF] bg-white hover:bg-[#EAF3EE] text-[#0D5D43] cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
          </button>
        </div>

        {/* Chat Restriction Control Tool (أداة حصر الدردشة) */}
        <div className="my-3 p-3 rounded-2xl bg-white border border-[#DCE5DF] shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#16241E] mb-1.5">
            <span className="flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#0D5D43]" />
              <span>أداة حصر الدردشة</span>
            </span>
            {isAdmin && <span className="text-[10px] text-[#7F5810] bg-amber-50 px-1.5 py-0.5 rounded">تحكم الآدمن</span>}
          </div>
          <p className="text-[11px] text-[#5A6B63] mb-2 leading-relaxed">
            تحديد صلاحية التحدث في قنوات الإدارة العليا لمنع التشتت أثناء الطوارئ:
          </p>

          {isAdmin ? (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleUpdateRestrictionMode('open')}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  settings.chatRestrictionMode === 'open'
                    ? 'bg-[#0D5D43] text-white shadow-xs'
                    : 'bg-[#F3F6F4] text-[#42544C] hover:bg-[#E2EAE5]'
                }`}
              >
                مفتوح للجميع
              </button>
              <button
                type="button"
                onClick={() => handleUpdateRestrictionMode('admin_only')}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  settings.chatRestrictionMode === 'admin_only'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-[#F3F6F4] text-[#42544C] hover:bg-[#E2EAE5]'
                }`}
              >
                حصر بالآدمن فقط
              </button>
            </div>
          ) : (
            <div className="text-xs font-semibold px-2 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-700">
              الحالة الحالية: {settings.chatRestrictionMode === 'admin_only' ? 'مغلقة (للآدمن فقط)' : 'مفتوحة للجميع'}
            </div>
          )}
        </div>

        {/* Channel List */}
        <div className="flex-1 space-y-1.5">
          <div className="text-[11px] font-bold text-[#5A6B63] px-2 py-1 uppercase tracking-wider">
            قنوات الإدارة العليا
          </div>
          {CHANNELS.map((ch) => {
            const active = activeChannelId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChannelId(ch.id)}
                className={`w-full text-right p-3 rounded-2xl transition-all cursor-pointer flex flex-col gap-0.5 ${
                  active
                    ? 'bg-[#0D5D43] text-white shadow-sm'
                    : 'bg-white hover:bg-[#EAF3EE] text-[#16241E] border border-[#E2EAE5]'
                }`}
              >
                <span className="font-bold text-xs leading-tight">{ch.labelAr}</span>
                <span className={`text-[10px] line-clamp-1 ${active ? 'text-white/80' : 'text-[#5A6B63]'}`}>
                  {ch.desc}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-[#E2EAE5] text-[11px] text-[#5A6B63] flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>متصل بالنظام الداخلي • تنبيه صوتي {audioMuted ? 'مكتوم' : 'مفعّل'}</span>
        </div>
      </div>

      {/* Main Chat Container */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Channel Header */}
        <div className="px-5 py-3.5 border-b border-[#DCE5DF] flex items-center justify-between bg-white shrink-0">
          <div>
            <h4 className="font-bold text-sm text-[#16241E]">
              {CHANNELS.find((c) => c.id === activeChannelId)?.labelAr}
            </h4>
            <p className="text-xs text-[#5A6B63]">
              {CHANNELS.find((c) => c.id === activeChannelId)?.desc}
            </p>
          </div>
          {settings.chatRestrictionMode === 'admin_only' && (
            <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold border border-amber-200 flex items-center gap-1">
              <Lock className="w-3 h-3" />
              <span>محصورة بالآدمن</span>
            </span>
          )}
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F8FAF9]">
          {messages.map((m) => {
            const isMe = m.senderId === currentUser?.uid;
            const isHighNotice = m.isAnnouncement || m.priority === 'alert';

            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-[#5A6B63]">
                  <span className={`font-bold ${m.senderRole === 'owner' ? 'text-[#7F5810]' : m.senderRole === 'admin' ? 'text-[#0D5D43]' : 'text-gray-700'}`}>
                    {m.senderName}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-gray-100 text-gray-600 font-medium">
                    {m.senderRole === 'owner' ? 'المالك' : m.senderRole === 'admin' ? 'آدمن' : 'موظف'}
                  </span>
                  <span>•</span>
                  <span>{new Date(m.timestamp).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-xs text-sm leading-relaxed ${
                    isHighNotice
                      ? 'bg-amber-50 text-[#7A530E] border border-amber-300 ring-2 ring-amber-100'
                      : isMe
                      ? 'bg-[#0D5D43] text-white rounded-br-none'
                      : 'bg-white text-[#16241E] border border-[#E2EAE5] rounded-bl-none'
                  }`}
                >
                  {isHighNotice && (
                    <div className="flex items-center gap-1 text-[11px] font-bold text-amber-900 mb-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>توجيه رسمي معتمد</span>
                    </div>
                  )}
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Post Form or Restriction Notice */}
        <div className="p-3 bg-white border-t border-[#DCE5DF]">
          {permission.allowed ? (
            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="اكتب التوجيه أو الاستفسار التشغيلي..."
                className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-[#DCE5DF] focus:outline-none focus:border-[#0D5D43] bg-[#F9FBFA]"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#0D5D43] hover:bg-[#0A4733] text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-40"
              >
                <Send className="w-4 h-4 rtl:rotate-180" />
                <span>إرسال</span>
              </button>
            </form>
          ) : (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{permission.reasonAr || 'الدردشة مغلقة حالياً أو محصورة بالآدمن والمالك.'}</span>
            </div>
          )}
        </div>
      </div>


    </div>
  );
}
