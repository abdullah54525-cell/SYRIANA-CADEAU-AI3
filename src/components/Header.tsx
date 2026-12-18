import { ArrowLeft, ArrowRight, Home, Search, ShieldCheck, ShoppingBag, Store, Users } from 'lucide-react';
import { CURRENCIES } from '../data/translations';
import { UI_COPY } from '../data/translations';
import { Currency, Language } from '../types';
import { BrandEmblem } from './BrandLogo';

export type CustomerTab = 'home' | 'governorates' | 'gifts' | 'account';
export type PartnerTab = 'merchant' | 'staff' | 'operations' | 'owner';

interface HeaderProps {
  lang: Language;
  currency: Currency;
  portalMode: 'customer' | 'partners';
  activePartnerTab: PartnerTab;
  showTopHomeBtn: boolean;
  bagCount: number;
  searchOpen: boolean;
  onChangeCurrency: (c: Currency) => void;
  onToggleSearch: () => void;
  onToggleLang: () => void;
  onGoHome: () => void;
  onOpenBag: () => void;
  onSelectPartnerTab: (tab: PartnerTab) => void;
  onExitPartnerConsole: () => void;
  onOpenCustomerAccount: () => void;
}

export function Header({
  lang,
  currency,
  portalMode,
  activePartnerTab,
  showTopHomeBtn,
  bagCount,
  searchOpen,
  onChangeCurrency,
  onToggleSearch,
  onToggleLang,
  onGoHome,
  onOpenBag,
  onSelectPartnerTab,
  onExitPartnerConsole,
  onOpenCustomerAccount,
}: HeaderProps) {
  const t = UI_COPY[lang];
  const ReturnIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  if (portalMode === 'partners') {
    const partnerTabs: Array<{ key: PartnerTab; label: string; icon: typeof Store }> = [
      { key: 'merchant', label: t.nav.merchant, icon: Store },
      { key: 'staff', label: t.nav.staff, icon: Users },
      { key: 'operations', label: lang === 'ar' ? 'مركز العمليات' : 'Operations', icon: ShieldCheck },
      { key: 'owner', label: t.nav.owner, icon: ShieldCheck },
    ];

    return (
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DDE6E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <BrandEmblem className="w-11 h-11 shrink-0 drop-shadow-[0_2px_8px_rgba(166,119,30,0.34)]" />
            <div>
              <div className="font-display text-lg font-bold bg-gradient-to-l from-[#7F5810] via-[#BC8B26] to-[#78520E] bg-clip-text text-transparent leading-tight">
                {lang === 'ar' ? 'سريانا كادو · لوحة الإدارة والشركاء' : 'SYRIANA CADEAU · Control Console'}
              </div>
              <div className="text-[11px] text-[#0D5D43] font-medium">
                {lang === 'ar'
                  ? 'لوحة منفصلة مربوطة بقاعدة البيانات مباشرة'
                  : 'Dedicated Partner & Governance Console'}
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-2 bg-[#F3F6F4] p-1 rounded-xl border border-[#E2EAE5]">
            {partnerTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activePartnerTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onSelectPartnerTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0D5D43] text-white shadow-xs'
                      : 'text-[#42544C] hover:text-[#0D5D43]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5DF] text-[#16241E] hover:border-[#0D5D43] cursor-pointer"
            >
              {lang === 'ar' ? 'EN' : 'العربية'}
            </button>
            <button
              type="button"
              onClick={onExitPartnerConsole}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#E4EFE9] text-[#0D5D43] border border-[#0D5D43]/20 rounded-xl hover:bg-[#D5E6DD] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ReturnIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'ar' ? 'تطبيق العملاء' : 'Storefront App'}</span>
            </button>
          </div>
        </div>

        <div className="md:hidden border-t border-[#E6ECE8] px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {partnerTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activePartnerTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectPartnerTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  active ? 'bg-[#0D5D43] text-white' : 'bg-[#F3F6F4] text-[#42544C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-[#fbf1dc]/95 backdrop-blur-md border-b border-[#ead9b8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Royal Gold Brand Wordmark & Gift Box Emblem (1-click always returns to Home) */}
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2.5 text-start whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C89D3C]"
        >
          <BrandEmblem className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 drop-shadow-[0_2px_10px_rgba(166,119,30,0.36)]" />
          <div className="flex flex-col leading-none">
            <span className="font-display text-xl sm:text-[1.7rem] font-bold tracking-tight bg-gradient-to-l from-[#7F5810] via-[#C4922A] to-[#7A530E] bg-clip-text text-transparent">
              {t.brand}
            </span>
            <span className="text-[9px] tracking-[0.22em] font-semibold text-[#0D5D43] mt-0.5">
              {lang === 'en' ? t.brandSub : 'SYRIANA CADEAU'}
            </span>
          </div>
        </button>

        {/* Action Cluster: Home shortcut (when in subviews), Currency, Bag, Search */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {showTopHomeBtn && (
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#E4EFE9] text-[#0D5D43] rounded-full hover:bg-[#D5E6DD] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.nav.gifts}</span>
            </button>
          )}

          <select
            aria-label={lang === 'ar' ? 'اختر العملة' : 'Select currency'}
            value={currency}
            onChange={(e) => onChangeCurrency(e.target.value as Currency)}
            className="bg-white text-[#16241E] border border-[#DCE5DF] rounded-full px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-[#0D5D43] cursor-pointer max-w-[140px] sm:max-w-[190px]"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} ({c.symbol})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenBag}
            aria-label={t.nav.bag}
            className="relative p-2 text-[#16241E] hover:text-[#0D5D43] rounded-full hover:bg-[#E4EFE9]/70 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
            {bagCount > 0 && (
              <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0D5D43] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {bagCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCustomerAccount}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-full hover:bg-[#0A4733] transition-colors shadow-xs cursor-pointer"
          >
            <span>{lang === 'ar' ? 'تسجيل دخول / إنشاء حساب' : 'Sign In / Register'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSearch}
            aria-label={lang === 'ar' ? 'بحث عن هدية' : 'Search gifts'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-full transition-colors cursor-pointer ${
              searchOpen
                ? 'bg-[#0D5D43] text-white'
                : 'text-[#16241E] hover:text-[#0D5D43] hover:bg-[#E4EFE9]/70'
            }`}
          >
            <Search className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
            <span className="hidden sm:inline text-xs font-semibold">
              {lang === 'ar' ? 'بحث' : 'Search'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
