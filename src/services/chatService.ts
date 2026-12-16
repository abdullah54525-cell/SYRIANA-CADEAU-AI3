import { collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { ChatMessage, ChatPermissionSettings, ChatRestrictionMode, CustomQuote, StoreProduct } from '../types';
import { auth, db } from '../firebase';

const CHAT_STORAGE_KEY = 'sc_chat_messages_v2';
const CHAT_SETTINGS_KEY = 'sc_chat_settings_v2';
const CHAT_MUTE_KEY = 'sc_chat_audio_muted';

const DEFAULT_SETTINGS: ChatPermissionSettings = {
  highManagementAccessUids: [],
  storeManagementAccessUids: [],
  assignedAdmins: [],
  chatRestrictionMode: 'open',
  assignedStaffPerStore: {},
  lastUpdatedBy: 'abdullah54525@gmail.com',
  lastUpdatedAt: Date.now(),
};

// Initial realistic messages
const INITIAL_MESSAGES: ChatMessage[] = [];
/* Previous demo messages intentionally removed. Real conversations come from Firebase. */
/* const INITIAL_MESSAGES: ChatMessage[] = [
  // High Management Channel: Operations & Announcements
  {
    id: 'hm-1',
    channelId: 'high_mgmt_announcements',
    senderId: 'owner-abdullah-superadmin',
    senderName: 'عبدالله (المالك)',
    senderRole: 'owner',
    text: 'توجيه إداري عام: تم تفعيل نظام الدردشة المزدوج (الإدارة العليا وإدارة المتاجر). يرجى من جميع الآدمن والموظفين متابعة تنبيهات التوصيل بدقة وفق صلاحيات المالك.',
    timestamp: Date.now() - 3600000 * 5,
    isAnnouncement: true,
    priority: 'alert',
  },
  {
    id: 'hm-2',
    channelId: 'high_mgmt_announcements',
    senderId: 'admin-01',
    senderName: 'أحمد - الآدمن التنفيذي',
    senderRole: 'admin',
    text: 'تم استلام التوجيه، وقمنا بجدولة مراجعة طلبات الانضمام للمتاجر الجديدة في حلب ودمشق.',
    timestamp: Date.now() - 3600000 * 4,
  },
  {
    id: 'hm-3',
    channelId: 'high_mgmt_alerts',
    senderId: 'staff-01',
    senderName: 'سامر (مراقب التوصيل)',
    senderRole: 'staff',
    text: 'تنبيه توصيل: الطلب SC-100222-B لدى متجر حلويات حلب تأخر 55 دقيقة بسبب ازدحام خان الوزير، تم التواصل مع المتجر للتأكيد.',
    timestamp: Date.now() - 3600000 * 2,
    priority: 'urgent',
  },
  {
    id: 'hm-4',
    channelId: 'high_mgmt_ops',
    senderId: 'owner-abdullah-superadmin',
    senderName: 'عبدالله (المالك)',
    senderRole: 'owner',
    text: 'تم تعيين أداة حصر الدردشة في اللوحة للتحكم في النشر الفوري للآدمن فقط عند الطوارئ.',
    timestamp: Date.now() - 3600000 * 1,
  },

  // Store Management Channel: Store Damascus Roses
  {
    id: 'sm-1',
    channelId: 'store_store-damascus-roses',
    senderId: 'merchant-damascus-01',
    senderName: 'متجر الورد الدمشقي',
    senderRole: 'merchant',
    text: 'السلام عليكم إدارة سريانا، تم تجهيز وتغليف الطلب رقم SC-100231 وهو جاهز لخروج السائق الآن.',
    timestamp: Date.now() - 3600000 * 3,
  },
  {
    id: 'sm-2',
    channelId: 'store_store-damascus-roses',
    senderId: 'admin-01',
    senderName: 'الإدارة (آدمن أحمد)',
    senderRole: 'admin',
    text: 'وعليكم السلام، ممتاز. يرجى رفع إثبات التسليم فور استلام العميل لتحديث حالة الطلب وإضافته لمستحقات الصرف.',
    timestamp: Date.now() - 3600000 * 2.5,
  },
  {
    id: 'sm-3',
    channelId: 'store_store-aleppo-sweets',
    senderId: 'merchant-aleppo-01',
    senderName: 'متجر حلويات حلب الفاخرة',
    senderRole: 'merchant',
    text: 'مرحباً بالإدارة، نود الاستفسار عن موعد اعتماد حوالة شام كاش الدورية للأسبوع الحالي.',
    timestamp: Date.now() - 3600000 * 1.5,
  },
  {
    id: 'sm-4',
    channelId: 'store_store-aleppo-sweets',
    senderId: 'owner-abdullah-superadmin',
    senderName: 'الإدارة العليا (المالك)',
    senderRole: 'owner',
    text: 'أهلاً بكم، تم إدراج أمر الصرف PO-2042 في طابور الاعتماد وسيتم الصرف بعد التدقيق المالي اليوم إن شاء الله.',
    timestamp: Date.now() - 3600000 * 0.8,
  },
]; */

// Audio Chime synthesis using Web Audio API
export function playChatChimeSound(): void {
  try {
    if (isChatAudioMuted()) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    
    // Primary Tone
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880, ctx.currentTime); // A5
    osc1.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
    gain1.gain.setValueAtTime(0.2, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    // Harmonic Tone
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1760, ctx.currentTime); // A6
    gain2.gain.setValueAtTime(0.08, ctx.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);

    osc1.start();
    osc2.start();
    osc1.stop(ctx.currentTime + 0.38);
    osc2.stop(ctx.currentTime + 0.25);
  } catch {
    // Autoplay policy or unsupported
  }
}

export function isChatAudioMuted(): boolean {
  try {
    return localStorage.getItem(CHAT_MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setChatAudioMuted(muted: boolean): void {
  try {
    localStorage.setItem(CHAT_MUTE_KEY, muted ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('sc_chat_mute_change', { detail: { muted } }));
  } catch {
    // LocalStorage error
  }
}

export function getChatPermissionSettings(): ChatPermissionSettings {
  try {
    const raw = localStorage.getItem(CHAT_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveChatPermissionSettings(settings: ChatPermissionSettings): void {
  try {
    localStorage.setItem(CHAT_SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('sc_chat_settings_change', { detail: settings }));
  } catch {
    // LocalStorage error
  }
  void setDoc(doc(db, 'platformConfig', 'chat'), {
    ...settings,
    updatedBy: auth.currentUser?.email || 'owner',
    updatedAt: serverTimestamp(),
  }, { merge: true }).catch(() => {
    // Local settings remain available if Firestore is temporarily offline.
  });
}

export function subscribeChatPermissionSettings(callback: (settings: ChatPermissionSettings) => void): () => void {
  const ref = doc(db, 'platformConfig', 'chat');
  try {
    return onSnapshot(ref, (snap) => {
      if (!snap.exists()) return;
      callback({ ...DEFAULT_SETTINGS, ...snap.data() } as ChatPermissionSettings);
    }, () => undefined);
  } catch {
    return () => undefined;
  }
}

export function getAllChatMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(INITIAL_MESSAGES));
      return INITIAL_MESSAGES;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_MESSAGES;
  }
}

export function sendChatMessage(msg: Omit<ChatMessage, 'id' | 'timestamp'>): ChatMessage {
  const all = getAllChatMessages();
  const newMsg: ChatMessage = {
    ...msg,
    id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    timestamp: Date.now(),
  };

  const updated = [...all, newMsg];
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Quota fallback
  }

  // Play chime for incoming message
  playChatChimeSound();

  // Dispatch live reactive event across components
  window.dispatchEvent(new CustomEvent('sc_new_chat_message', { detail: newMsg }));
  if (auth.currentUser && msg.senderId === auth.currentUser.uid) {
    // The Firestore rule intentionally requires messageId === payload.id so a
    // message can be safely de-duplicated across local and remote listeners.
    void setDoc(doc(db, 'chatChannels', msg.channelId, 'messages', newMsg.id), newMsg).catch(() => {
      // Keep the local message when Firestore is offline or unavailable in preview.
    });
  }
  return newMsg;
}

export function subscribeChannelMessages(channelId: string, callback: (msgs: ChatMessage[]) => void): () => void {
  const filterAndEmit = () => {
    const all = getAllChatMessages();
    const filtered = all.filter((m) => m.channelId === channelId);
    callback(filtered);
  };

  // Initial local call keeps the chat responsive while Firestore connects.
  filterAndEmit();

  let firestoreUnsubscribe: (() => void) | undefined;
  if (auth.currentUser) {
    try {
      const messagesQuery = query(
        collection(db, 'chatChannels', channelId, 'messages'),
        orderBy('timestamp', 'asc'),
        limit(200)
      );
      firestoreUnsubscribe = onSnapshot(messagesQuery, (snap) => {
        const remoteMessages = snap.docs.map((item) => item.data() as ChatMessage);
        const localMessages = getAllChatMessages().filter((item) => item.channelId === channelId);
        const merged = [...remoteMessages, ...localMessages.filter((local) => !remoteMessages.some((remote) => remote.id === local.id))]
          .sort((a, b) => a.timestamp - b.timestamp)
          .slice(-200);
        callback(merged);
      }, () => {
        // Keep the local fallback on permission/network errors.
      });
    } catch {
      // Firestore may be unavailable in preview builds.
    }
  }

  const handleUpdate = () => {
    filterAndEmit();
  };

  window.addEventListener('sc_new_chat_message', handleUpdate);
  window.addEventListener('storage', handleUpdate);

  return () => {
    firestoreUnsubscribe?.();
    window.removeEventListener('sc_new_chat_message', handleUpdate);
    window.removeEventListener('storage', handleUpdate);
  };
}

export function subscribeAllChannels(callback: (msgs: ChatMessage[]) => void): () => void {
  const emit = () => callback(getAllChatMessages());
  emit();

  const handleUpdate = () => emit();
  window.addEventListener('sc_new_chat_message', handleUpdate);
  window.addEventListener('storage', handleUpdate);

  return () => {
    window.removeEventListener('sc_new_chat_message', handleUpdate);
    window.removeEventListener('storage', handleUpdate);
  };
}

// Convert an accepted custom quote into a standard StoreProduct for the Cart
export function convertQuoteToCartProduct(quote: CustomQuote): StoreProduct {
  return {
    productId: `quote-prod-${quote.quoteId}`,
    storeId: quote.storeId,
    storeName: quote.storeName,
    ownerUid: `merchant-${quote.storeId}`,
    governorateId: 'damascus', // default or store gov
    category: 'gifts_antiques',
    titleAr: `[إضافة مخصصة] ${quote.title}`,
    titleEn: `[Custom Request] ${quote.title}`,
    descriptionAr: quote.details || 'بند إضافي متفق عليه ضمن محادثة الواتساب الآمنة مع صاحب المتجر',
    descriptionEn: quote.details || 'Agreed customized request via secure in-app store communication',
    priceUSD: quote.amountUSD,
    imageUrl: `${import.meta.env.BASE_URL}src/assets/images/artisan_gift_wrapping.jpg`,
    active: true,
  };
}

// Helper: check if a user can speak in a channel
export function canUserPostInChannel(
  userRole: 'customer' | 'merchant' | 'admin' | 'owner' | 'staff',
  userUid: string,
  userEmail: string | null,
  channelType: 'high_management' | 'store_management' | 'customer_merchant',
  settings: ChatPermissionSettings,
  storeId?: string
): { allowed: boolean; reasonAr?: string } {
  const isOwner = userEmail === 'abdullah54525@gmail.com' || userRole === 'owner';
  if (isOwner) return { allowed: true };

  const isAssignedAdmin = settings.assignedAdmins.includes(userUid) || userRole === 'admin';

  if (channelType === 'high_management') {
    const hasAccess = settings.highManagementAccessUids.includes(userUid) || isAssignedAdmin;
    if (!hasAccess) {
      return { allowed: false, reasonAr: 'ليس لديك صلاحية الدخول للوحة الإدارة العليا' };
    }

    if (settings.chatRestrictionMode === 'admin_only' && !isAssignedAdmin) {
      return { allowed: false, reasonAr: 'الدردشة محصورة حالياً بالآدمن والمالك فقط بأمر الإدارة' };
    }

    return { allowed: true };
  }

  if (channelType === 'store_management') {
    if (userRole === 'merchant') {
      return { allowed: true };
    }

    const hasAccess = settings.storeManagementAccessUids.includes(userUid) || isAssignedAdmin;
    if (!hasAccess) {
      return { allowed: false, reasonAr: 'ليس لديك صلاحية التحدث في لوحة إدارة المتاجر' };
    }

    if (settings.chatRestrictionMode === 'assigned_staff_only' && storeId) {
      const assigned = settings.assignedStaffPerStore[storeId];
      if (assigned && assigned !== userUid && !isAssignedAdmin) {
        return { allowed: false, reasonAr: 'تم حصر متابعة هذا المتجر بموظف آخر مكلف' };
      }
    }

    return { allowed: true };
  }

  // Customer - Merchant chat
  return { allowed: true };
}
