import { collection, collectionGroup, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore';
import { ChatMessage, ChatPermissionSettings, ChatRestrictionMode, CustomQuote, StoreCategory, StoreProduct } from '../types';
import { auth, db } from '../firebase';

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

export function playChatChimeSound(): void {
  try {
    if (isChatAudioMuted()) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
    gain1.gain.setValueAtTime(0.2, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1760, ctx.currentTime);
    gain2.gain.setValueAtTime(0.08, ctx.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc1.connect(gain1); gain1.connect(ctx.destination);
    osc2.connect(gain2); gain2.connect(ctx.destination);
    osc1.start(); osc2.start();
    osc1.stop(ctx.currentTime + 0.38); osc2.stop(ctx.currentTime + 0.25);
  } catch { /* autoplay policy or unsupported */ }
}

export function isChatAudioMuted(): boolean {
  try { return localStorage.getItem(CHAT_MUTE_KEY) === 'true'; } catch { return false; }
}

export function setChatAudioMuted(muted: boolean): void {
  try {
    localStorage.setItem(CHAT_MUTE_KEY, muted ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('sc_chat_mute_change', { detail: { muted } }));
  } catch { /* LocalStorage error */ }
}

export function getChatPermissionSettings(): ChatPermissionSettings {
  try {
    const raw = localStorage.getItem(CHAT_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch { return DEFAULT_SETTINGS; }
}

export async function saveChatPermissionSettings(settings: ChatPermissionSettings): Promise<void> {
  await setDoc(doc(db, 'platformConfig', 'chat'), {
    ...settings, updatedBy: auth.currentUser?.email || 'owner', updatedAt: serverTimestamp(),
  }, { merge: true });
  try {
    localStorage.setItem(CHAT_SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('sc_chat_settings_change', { detail: settings }));
  } catch { /* LocalStorage is only a cache; Firestore has already saved the settings. */ }
}

export function subscribeChatPermissionSettings(callback: (settings: ChatPermissionSettings) => void): () => void {
  const ref = doc(db, 'platformConfig', 'chat');
  try {
    return onSnapshot(ref, (snap) => {
      if (snap.exists()) callback({ ...DEFAULT_SETTINGS, ...snap.data() } as ChatPermissionSettings);
    }, () => undefined);
  } catch { return () => undefined; }
}

function maskPhoneNumbers(text: string): string {
  return text.replace(/\+?\d(?:[\s().-]*\d){6,}/g, '[رقم محجوب]');
}

function getChannelParticipants(channelId: string, currentUid: string, senderRole: string) {
  if (!channelId.startsWith('chat_cust_')) throw new Error('Invalid customer chat channel.');
  const suffix = channelId.slice('chat_cust_'.length);
  const separator = suffix.lastIndexOf('_');
  if (separator < 1) throw new Error('Invalid customer chat participants.');
  const storeId = suffix.slice(0, separator);
  const customerUid = suffix.slice(separator + 1);
  if (!storeId || !customerUid) throw new Error('Invalid customer chat participants.');
  if (senderRole === 'customer' && customerUid !== currentUid) throw new Error('You can only send as yourself.');
  return { storeId, customerUid };
}

export async function sendChatMessage(msg: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<ChatMessage> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('سجّل الدخول أولاً لاستخدام الدردشة.');
  const text = maskPhoneNumbers(msg.text).slice(0, 4000);
  const newMsg: ChatMessage = { ...msg, text, id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, timestamp: Date.now() };
  if (msg.channelId.startsWith('chat_cust_')) {
    const participants = getChannelParticipants(msg.channelId, currentUser.uid, msg.senderRole);
    const storeId = msg.storeId || participants.storeId;
    const customerUid = msg.customerUid || participants.customerUid;
    if (storeId !== participants.storeId || customerUid !== participants.customerUid) throw new Error('بيانات المحادثة غير متطابقة.');
    // Resolve the merchant from a privacy-safe public profile, not from a product.
    // Legacy stores without a public profile retain the product-based fallback.
    const publicStoreSnap = await getDoc(doc(db, 'storePublicProfiles', storeId));
    let storeData: Record<string, unknown> | null = publicStoreSnap.exists()
      ? publicStoreSnap.data()
      : null;
    if (!storeData) {
      const storeProducts = await getDocs(query(collection(db, 'products'), where('storeId', '==', storeId), limit(1)));
      if (!storeProducts.empty) storeData = storeProducts.docs[0].data();
    }
    if (!storeData) throw new Error('تعذر العثور على بيانات المتجر العامة. يرجى تحديث بيانات المتجر أو التواصل مع الدعم.');
    const merchantUid = String(storeData.ownerUid || '');
    if (!merchantUid) throw new Error('لا يوجد حساب موثّق لصاحب هذا المتجر.');
    if (msg.senderRole === 'merchant' && currentUser.uid !== merchantUid) throw new Error('هذا الحساب غير مخوّل بالرد باسم المتجر.');
    if (msg.senderRole === 'customer' && currentUser.uid !== customerUid) throw new Error('هذا الحساب غير مخوّل لهذه المحادثة.');
    newMsg.storeId = storeId; newMsg.customerUid = customerUid; newMsg.merchantUid = merchantUid;
    if (newMsg.customQuote) {
      newMsg.customQuote = {
        ...newMsg.customQuote, ownerUid: merchantUid,
        governorateId: String(storeData.governorateId || ''),
        city: String(storeData.city || ''),
        category: storeData.category as StoreCategory,
        title: maskPhoneNumbers(newMsg.customQuote.title),
        details: newMsg.customQuote.details ? maskPhoneNumbers(newMsg.customQuote.details) : undefined,
      };
    }
  } else {
    const internalChannel = msg.channelId.startsWith('high_mgmt_') || msg.channelId.startsWith('store_');
    if (!internalChannel) throw new Error('قناة الدردشة غير معروفة.');
    const permissionSnap = await getDoc(doc(db, 'staffPermissions', currentUser.uid));
    const permission = permissionSnap.exists() ? permissionSnap.data() : null;
    const owner = currentUser.email?.toLowerCase() === 'abdullah54525@gmail.com';
    if (!owner && permission?.active !== true) throw new Error('ليس لديك صلاحية لهذه القناة.');
    if (!owner && msg.channelId.startsWith('high_mgmt_') && permission?.canAccessHighMgmtChat !== true && permission?.roleType !== 'admin') throw new Error('ليس لديك صلاحية لدردشة الإدارة العليا.');
    if (!owner && msg.channelId.startsWith('store_') && permission?.canMonitorOrders !== true && permission?.roleType !== 'admin') throw new Error('ليس لديك صلاحية لدردشة إدارة المتاجر.');
    newMsg.senderId = currentUser.uid;
  }
  await setDoc(doc(db, 'chatChannels', msg.channelId, 'messages', newMsg.id), newMsg);
  playChatChimeSound();
  window.dispatchEvent(new CustomEvent('sc_new_chat_message', { detail: newMsg }));
  return newMsg;
}

export function subscribeChannelMessages(channelId: string, callback: (msgs: ChatMessage[]) => void): () => void {
  if (!auth.currentUser) { callback([]); return () => undefined; }
  const messagesQuery = query(collection(db, 'chatChannels', channelId, 'messages'), orderBy('timestamp', 'asc'), limit(200));
  return onSnapshot(messagesQuery, (snap) => callback(snap.docs.map((item) => item.data() as ChatMessage)), () => callback([]));
}

export function subscribeAllChannels(callback: (msgs: ChatMessage[]) => void): () => void {
  if (!auth.currentUser) { callback([]); return () => undefined; }
  const messagesQuery = query(collectionGroup(db, 'messages'), where('channelId', '>=', 'chat_cust_'), where('channelId', '<=', 'chat_cust_\uf8ff'), orderBy('channelId', 'asc'), limit(200));
  return onSnapshot(messagesQuery, (snap) => callback(snap.docs.map((item) => item.data() as ChatMessage).sort((a, b) => a.timestamp - b.timestamp)), () => callback([]));
}

export async function deleteChatMessageAsOwner(channelId: string, messageId: string, reason: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.email?.trim().toLowerCase() !== 'abdullah54525@gmail.com') {
    throw new Error('حذف الرسائل متاح للمالك حصراً.');
  }
  const cleanReason = reason.trim().slice(0, 500);
  if (!cleanReason) throw new Error('يجب تسجيل سبب الحذف في سجل التدقيق.');
  const messageRef = doc(db, 'chatChannels', channelId, 'messages', messageId);
  const auditRef = doc(db, 'chatAudit', messageId);
  const batch = writeBatch(db);
  batch.set(auditRef, {
    messageId, channelId, deletedByUid: user.uid, deletedByEmail: user.email,
    reason: cleanReason, deletedAt: serverTimestamp(),
  });
  batch.delete(messageRef);
  await batch.commit();
}

export function convertQuoteToCartProduct(quote: CustomQuote): StoreProduct {
  if (!quote.ownerUid || !quote.governorateId || !quote.category) {
    throw new Error('لا يمكن إضافة هذا العرض القديم قبل أن يعيد المتجر إرساله ببيانات موثقة.');
  }
  return {
    productId: `quote-prod-${quote.quoteId}`,
    storeId: quote.storeId,
    storeName: quote.storeName,
    ownerUid: quote.ownerUid,
    governorateId: quote.governorateId,
    ...(quote.city ? { city: quote.city } : {}),
    category: quote.category,
    titleAr: `[إضافة مخصصة] ${quote.title}`,
    titleEn: `[Custom Request] ${quote.title}`,
    descriptionAr: quote.details || 'إضافة مخصصة أرسلها المتجر عبر محادثة المنصة',
    descriptionEn: quote.details || 'Custom item sent by the store in platform chat',
    priceUSD: quote.amountUSD,
    imageUrl: '',
    active: true,
  };
}

export interface MerchantChatConversation {
  channelId: string; storeId: string; storeName: string; customerUid: string; customerName: string; lastMessage: string; timestamp: number;
}

export function subscribeMerchantCustomerConversations(merchantUid: string, callback: (conversations: MerchantChatConversation[]) => void): () => void {
  if (!auth.currentUser || auth.currentUser.uid !== merchantUid) { callback([]); return () => undefined; }
  const messagesQuery = query(collectionGroup(db, 'messages'), where('merchantUid', '==', merchantUid), limit(500));
  return onSnapshot(messagesQuery, (snap) => {
    const latest = new Map<string, MerchantChatConversation>();
    for (const item of snap.docs) {
      const message = item.data() as ChatMessage;
      if (!message.channelId?.startsWith('chat_cust_') || !message.storeId || !message.customerUid) continue;
      const previous = latest.get(message.channelId);
      const isNewest = !previous || (message.timestamp || 0) >= previous.timestamp;
      latest.set(message.channelId, {
        channelId: message.channelId, storeId: message.storeId,
        storeName: message.customQuote?.storeName || previous?.storeName || '',
        customerUid: message.customerUid,
        customerName: message.senderRole === 'customer' ? message.senderName : previous?.customerName || 'العميل',
        lastMessage: isNewest ? message.text : previous!.lastMessage,
        timestamp: isNewest ? message.timestamp || 0 : previous!.timestamp,
      });
    }
    callback([...latest.values()].sort((a, b) => b.timestamp - a.timestamp));
  }, () => callback([]));
}

export function canUserPostInChannel(
  userRole: 'customer' | 'merchant' | 'admin' | 'owner' | 'staff', userUid: string, userEmail: string | null,
  channelType: 'high_management' | 'store_management' | 'customer_merchant',
  settings: ChatPermissionSettings, storeId?: string
): { allowed: boolean; reasonAr?: string } {
  const isOwner = userEmail === 'abdullah54525@gmail.com' || userRole === 'owner';
  if (isOwner) return { allowed: true };
  const isAssignedAdmin = settings.assignedAdmins.includes(userUid) || userRole === 'admin';
  if (channelType === 'high_management') {
    const hasAccess = settings.highManagementAccessUids.includes(userUid) || isAssignedAdmin;
    if (!hasAccess) return { allowed: false, reasonAr: 'ليس لديك صلاحية الدخول للوحة الإدارة العليا' };
    if (settings.chatRestrictionMode === 'admin_only' && !isAssignedAdmin) return { allowed: false, reasonAr: 'الدردشة محصورة حالياً بالآدمن والمالك فقط بأمر الإدارة' };
    return { allowed: true };
  }
  if (channelType === 'store_management') {
    if (userRole === 'merchant') return { allowed: true };
    const hasAccess = settings.storeManagementAccessUids.includes(userUid) || isAssignedAdmin;
    if (!hasAccess) return { allowed: false, reasonAr: 'ليس لديك صلاحية التحدث في لوحة إدارة المتاجر' };
    if (settings.chatRestrictionMode === 'assigned_staff_only' && storeId) {
      const assigned = settings.assignedStaffPerStore[storeId];
      if (assigned && assigned !== userUid && !isAssignedAdmin) return { allowed: false, reasonAr: 'تم حصر متابعة هذا المتجر بموظف آخر مكلف' };
    }
    return { allowed: true };
  }
  return { allowed: true };
}
