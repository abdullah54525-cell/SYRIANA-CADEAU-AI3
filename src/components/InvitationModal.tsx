import { CheckCircle2, Mail, Send, X } from 'lucide-react';
import React, { useState } from 'react';
import { Language } from '../types';

interface InvitationModalProps {
  isOpen: boolean;
  lang: Language;
  onClose: () => void;
}

export function InvitationModal({ isOpen, lang, onClose }: InvitationModalProps) {
  const [email, setEmail] = useState('');
  const [roleInvite, setRoleInvite] = useState<'customer' | 'merchant' | 'staff'>('customer');
  const [sent, setSent] = useState(false);

  if (!isOpen) return null;

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSent(true);
    setTimeout(() => {
      setSent(false);
      setEmail('');
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#DCE5DF] space-y-5 animate-fadeIn">
        <div className="flex items-center justify-between border-b border-[#E2EAE5] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-[#0D5D43]/10 text-[#0D5D43] rounded-xl">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-[#16241E]">
                {lang === 'ar' ? 'دعوة شخص للانضمام إلى سريانا كدو' : 'Invite Person to Syriana Cadeau'}
              </h3>
              <p className="text-xs text-[#5A6B63]">
                {lang === 'ar' ? 'أرسل دعوة رسمية عبر البريد الإلكتروني' : 'Send official email invitation'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#5A6B63] hover:bg-[#F3F6F4] rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {sent ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 bg-emerald-100 text-[#0D5D43] rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="font-bold text-sm text-[#16241E]">
              {lang === 'ar' ? 'تم إرسال دعوة الانضمام بنجاح!' : 'Invitation sent successfully!'}
            </div>
            <p className="text-xs text-[#5A6B63]">
              {lang === 'ar' ? 'سيتم إرسال رابط التفعيل والإعداد للمستلم قريباً.' : 'Activation link will be emailed shortly.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSendInvite} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#33463E]">
                {lang === 'ar' ? 'البريد الإلكتروني للمدعو' : 'Invitee Email Address'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 text-xs bg-[#F8FAF9] border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0D5D43]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#33463E]">
                {lang === 'ar' ? 'نوع الحساب المستهدف' : 'Target Account Role'}
              </label>
              <select
                value={roleInvite}
                onChange={(e) => setRoleInvite(e.target.value as 'customer' | 'merchant' | 'staff')}
                className="w-full px-3.5 py-2.5 text-xs bg-[#F8FAF9] border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0D5D43]"
              >
                <option value="customer">{lang === 'ar' ? 'عميل (متسوق)' : 'Customer (Shopper)'}</option>
                <option value="merchant">{lang === 'ar' ? 'صاحب متجر (بائع)' : 'Merchant (Store Owner)'}</option>
                <option value="staff">{lang === 'ar' ? 'موظف / إداري' : 'Staff / Administrator'}</option>
              </select>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 bg-[#0D5D43] hover:bg-[#0A4733] text-white font-bold text-xs rounded-xl shadow cursor-pointer flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{lang === 'ar' ? 'إرسال الدعوة الآن' : 'Send Invitation Now'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
