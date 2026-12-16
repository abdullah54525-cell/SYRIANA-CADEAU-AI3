import { useEffect, useMemo, useState } from 'react';
import { subscribeAllChannels } from '../services/chatService';
import { AppUser, ChatMessage } from '../types';

interface Props {
  currentUser: AppUser | null;
  canMonitor: boolean;
  lang: 'ar' | 'en';
}

export function CustomerChatMonitor({ currentUser, canMonitor, lang }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedChannel, setSelectedChannel] = useState('');

  useEffect(() => {
    if (!currentUser || !canMonitor) {
      setMessages([]);
      return;
    }
    return subscribeAllChannels((all) => setMessages(all.filter((m) => m.channelId.startsWith('chat_cust_'))));
  }, [currentUser, canMonitor]);

  const conversations = useMemo(() => {
    const grouped = new Map<string, ChatMessage[]>();
    for (const message of messages) {
      const channel = grouped.get(message.channelId) || [];
      channel.push(message);
      grouped.set(message.channelId, channel);
    }
    return [...grouped.entries()].map(([channelId, entries]) => ({
      channelId,
      messages: entries.sort((a, b) => a.timestamp - b.timestamp),
    })).sort((a, b) => (b.messages.at(-1)?.timestamp || 0) - (a.messages.at(-1)?.timestamp || 0));
  }, [messages]);

  if (!canMonitor) return null;
  const active = conversations.find((conversation) => conversation.channelId === selectedChannel) || conversations[0];

  return (
    <section className="bg-white border border-[#DCE5DF] rounded-2xl p-5 space-y-4">
      <div>
        <h3 className="font-bold text-base text-[#16241E]">{lang === 'ar' ? 'مراجعة محادثات العملاء والمتاجر' : 'Customer–merchant chat review'}</h3>
        <p className="text-xs text-[#5A6B63] mt-1">{lang === 'ar' ? 'للمخولين فقط. الرسائل محفوظة في Firestore ولا يمكن تعديلها أو حذفها عبر التطبيق. هذه ليست محادثة مشفرة طرفياً.' : 'Authorized personnel only. Messages are stored in Firestore and cannot be edited or deleted through the app. This is not end-to-end encrypted.'}</p>
      </div>
      <div className="grid md:grid-cols-[minmax(180px,1fr)_2fr] gap-4 min-h-60">
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {conversations.length === 0 ? <p className="text-sm text-[#5A6B63]">{lang === 'ar' ? 'لا توجد محادثات محفوظة بعد.' : 'No saved conversations yet.'}</p> : conversations.map((conversation) => {
            const last = conversation.messages.at(-1)!;
            return <button key={conversation.channelId} type="button" onClick={() => setSelectedChannel(conversation.channelId)} className={`w-full text-start p-3 rounded-xl border ${active?.channelId === conversation.channelId ? 'border-[#0D5D43] bg-[#EAF3EE]' : 'border-[#E2EAE5] hover:bg-[#F8FAF9]'}`}>
              <span className="block text-xs font-semibold truncate">{last.storeId || conversation.channelId}</span>
              <span className="block text-[11px] text-[#5A6B63] truncate">{last.text}</span>
              <span className="block text-[10px] text-[#7D756C] mt-1">{new Date(last.timestamp).toLocaleString(lang === 'ar' ? 'ar-SY' : 'en')}</span>
            </button>;
          })}
        </div>
        <div className="space-y-2 max-h-96 overflow-y-auto rounded-xl bg-[#F8FAF9] p-3">
          {active?.messages.map((message) => <div key={message.id} className="rounded-lg bg-white border border-[#E2EAE5] p-3">
            <div className="flex justify-between gap-2 text-[10px] text-[#5A6B63]"><span className="font-semibold">{message.senderName} · {message.senderRole}</span><time>{new Date(message.timestamp).toLocaleString(lang === 'ar' ? 'ar-SY' : 'en')}</time></div>
            <p className="text-sm text-[#16241E] mt-1 whitespace-pre-wrap">{message.text}</p>
            {message.customQuote && <p className="text-xs mt-2 text-[#7F5810]">{message.customQuote.title} · ${message.customQuote.amountUSD.toFixed(2)}</p>}
          </div>)}
        </div>
      </div>
    </section>
  );
}
