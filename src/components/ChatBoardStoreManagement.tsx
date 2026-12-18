import { AlertCircle, CheckCircle2, Lock, MessageSquare, Send, ShieldCheck, Store, UserCheck, Users, Volume2, VolumeX } from 'lucide-react';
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
import { AppUser, ChatMessage, ChatPermissionSettings, StaffPermission, Store as StoreRecord, UserProfile } from '../types';

interface Props {
  currentUser: AppUser | null;
  profile: UserProfile | null;
  staffPerm: StaffPermission | null;
  userRole: 'owner' | 'admin' | 'staff' | 'merchant';
  selectedStoreIdOverride?: string;
  stores?: StoreRecord[];
}

const STAFF_MEMBERS: Array<{ uid: string; name: string }> = [];

export function ChatBoardStoreManagement({
  currentUser,
  profile,
  staffPerm,
  userRole,
  selectedStoreIdOverride,
  stores = [],
}: Props) {
  const registeredStores = stores.map((store) => ({
    id: store.storeId,
    nameAr: store.storeName,
    gov: store.governorateId,
    unread: 0,
    lastActive: 'متصل',
  }));
  const [selectedStoreId, setSelectedStoreId] = useState(
    selectedStoreIdOverride || registeredStores[0]?.id || ''
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [audioMuted, setAudioMuted] = useState(isChatAudioMuted);
  const [settings, setSettings] = useState<ChatPermissionSettings>(getChatPermissionSettings);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedStoreId && registeredStores[0]?.id) setSelectedStoreId(registeredStores[0].id);
  }, [registeredStores, selectedStoreId]);

  const isOwner = currentUser?.email === 'abdullah54525@gmail.com' || userRole === 'owner';
  const isAdmin = isOwner || settings.assignedAdmins.includes(currentUser?.uid || '') || userRole === 'admin';
  const channelId = `store_${selectedStoreId}`;

  // Subscribe to store channel
  useEffect(() => {
    const unsub = subscribeChannelMessages(channelId, setMessages);
    return () => unsub();
  }, [channelId]);

  useEffect(() => subscribeChatPermissionSettings(setSettings), []);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const assignedStaffUid = settings.assignedStaffPerStore[selectedStoreId];
  const assignedStaffName = STAFF_MEMBERS.find((s) => s.uid === assignedStaffUid)?.name;

  const permission = canUserPostInChannel(
    isOwner ? 'owner' : isAdmin ? 'admin' : userRole === 'merchant' ? 'merchant' : 'staff',
    currentUser?.uid || 'guest-user',
    currentUser?.email || null,
    'store_management',
    settings,
    selectedStoreId
  );

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || sending) return;
    if (!permission.allowed) return;
    setSending(true);

    const currentStore = registeredStores.find((s) => s.id === selectedStoreId);
    const senderName =
      userRole === 'merchant'
        ? currentStore?.nameAr || 'صاحب المتجر'
        : profile?.fullName || currentUser?.displayName || (isOwner ? 'عبدالله (المالك)' : 'إدارة سريانا');

    try {
      await sendChatMessage({
      channelId,
      senderId: currentUser?.uid || (userRole === 'merchant' ? `merchant-${selectedStoreId}` : 'mgmt-staff'),
      senderName,
      senderRole: userRole === 'merchant' ? 'merchant' : isOwner ? 'owner' : isAdmin ? 'admin' : 'staff',
      text: inputText.trim(),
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

  const handleAssignWorker = async (workerUid: string) => {
    if (!isAdmin && !isOwner) return;
    const nextMapping = { ...settings.assignedStaffPerStore };
    if (!workerUid) {
      delete nextMapping[selectedStoreId];
    } else {
      nextMapping[selectedStoreId] = workerUid;
    }
    const updated: ChatPermissionSettings = {
      ...settings,
      assignedStaffPerStore: nextMapping,
      lastUpdatedBy: currentUser?.email || 'Admin',
      lastUpdatedAt: Date.now(),
    };
    try { await saveChatPermissionSettings(updated); }
    catch (error) { window.alert(error instanceof Error ? error.message : String(error)); }
  };

  const activeStore = registeredStores.find((s) => s.id === selectedStoreId);

  if (registeredStores.length === 0) {
    return (
      <div className="rounded-xl border border-[#DCD7CB] bg-[#FCFBF8] p-6 text-sm text-[#5B554E]">
        {userRole === 'owner' ? 'لا توجد متاجر مسجلة بعد. أضف متجرًا من لوحة إدارة المتاجر.' : 'لا توجد متاجر متاحة للدردشة حاليًا.'}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-[#DCE5DF] shadow-sm overflow-hidden flex flex-col md:flex-row min-h-[640px]">
      {/* Sidebar: Store Channels */}
      <div className="w-full md:w-80 bg-[#F8FAF9] border-b md:border-b-0 md:border-l border-[#DCE5DF] p-4 flex flex-col shrink-0">
        <div className="flex items-center justify-between pb-3 border-b border-[#E2EAE5]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#0D5D43] flex items-center justify-center text-white">
              <Store className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#16241E]">لوحة إدارة المتاجر</h3>
              <p className="text-[10px] text-[#5A6B63]">تواصل المتاجر مع الإدارة</p>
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

        {/* Worker Assignment Tool (أداة حصر الدردشة بعامل/موظف محدد) */}
        <div className="my-3 p-3 rounded-2xl bg-white border border-[#DCE5DF] shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#16241E] mb-1">
            <span className="flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#0D5D43]" />
              <span>حصر التعامل بموظف/عامل</span>
            </span>
            {isAdmin && <span className="text-[10px] text-[#7F5810] bg-amber-50 px-1.5 py-0.5 rounded">تحكم الآدمن</span>}
          </div>
          <p className="text-[11px] text-[#5A6B63] mb-2 leading-relaxed">
            تخصيص موظف مسؤول عن الرد على متجر ({activeStore?.nameAr}):
          </p>

          {isAdmin ? (
            <select
              value={assignedStaffUid || ''}
              onChange={(e) => handleAssignWorker(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#DCE5DF] bg-[#F9FBFA] text-[#16241E] focus:outline-none focus:border-[#0D5D43]"
            >
              <option value="">متاح لجميع الموظفين (غير محصور)</option>
              {STAFF_MEMBERS.map((s) => (
                <option key={s.uid} value={s.uid}>
                  حصر بـ: {s.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="text-xs font-semibold px-2 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-700">
              المكلف: {assignedStaffName || 'متاح لجميع الموظفين'}
            </div>
          )}
        </div>

        {/* Store List */}
        <div className="flex-1 space-y-1.5 overflow-y-auto">
          <div className="text-[11px] font-bold text-[#5A6B63] px-2 py-1 uppercase tracking-wider">
            المتاجر المشتركة
          </div>
          {registeredStores.map((s) => {
            const active = selectedStoreId === s.id;
            const assigned = settings.assignedStaffPerStore[s.id];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedStoreId(s.id)}
                className={`w-full text-right p-3 rounded-2xl transition-all cursor-pointer flex flex-col gap-1 ${
                  active
                    ? 'bg-[#0D5D43] text-white shadow-sm'
                    : 'bg-white hover:bg-[#EAF3EE] text-[#16241E] border border-[#E2EAE5]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs">{s.nameAr}</span>
                  {s.unread > 0 && !active && (
                    <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {s.unread}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[10px] opacity-80">
                  <span>{s.gov} • {s.lastActive}</span>
                  {assigned && (
                    <span className="text-amber-200 font-medium">مكلف</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Chat Stream */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Active Store Header */}
        <div className="px-5 py-3.5 border-b border-[#DCE5DF] flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E3EFE9] text-[#0D5D43] flex items-center justify-center font-bold">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#16241E]">{activeStore?.nameAr}</h4>
              <p className="text-xs text-[#5A6B63]">
                محادثة إدارية رسمية حول الطلبات، كشوفات الصرف، والجاهزية
              </p>
            </div>
          </div>

          {assignedStaffName && (
            <div className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
              الموظف المكلف: {assignedStaffName.split(' ')[0]}
            </div>
          )}
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F8FAF9]">
          {messages.map((m) => {
            const isStore = m.senderRole === 'merchant';
            const isMe = m.senderId === currentUser?.uid;

            return (
              <div
                key={m.id}
                className={`flex flex-col ${isStore ? 'items-start' : 'items-end'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-[#5A6B63]">
                  <span className={`font-bold ${isStore ? 'text-blue-700' : 'text-[#0D5D43]'}`}>
                    {m.senderName}
                  </span>
                  <span>•</span>
                  <span>{new Date(m.timestamp).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-xs text-sm leading-relaxed ${
                    isStore
                      ? 'bg-white text-[#16241E] border border-[#E2EAE5] rounded-bl-none'
                      : 'bg-[#0D5D43] text-white rounded-br-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <div className="p-3 bg-white border-t border-[#DCE5DF]">
          {permission.allowed ? (
            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`اكتب رسالة إلى ${activeStore?.nameAr}...`}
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
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{permission.reasonAr || 'الدردشة محصورة بالموظف المكلف بهذا المتجر.'}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
