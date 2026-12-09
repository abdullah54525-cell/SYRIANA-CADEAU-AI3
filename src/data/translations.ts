import { Currency, Language } from '../types';

export interface CurrencyMeta {
  code: Currency;
  symbol: string;
  rateFromUSD: number;
  nameAr: string;
  nameEn: string;
  decimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', symbol: '$', rateFromUSD: 1, nameAr: 'الدولار الأمريكي (USD)', nameEn: 'US Dollar (USD)', decimals: 2 },
  { code: 'EUR', symbol: '€', rateFromUSD: 0.92, nameAr: 'اليورو الأوروبي (EUR)', nameEn: 'Euro (EUR)', decimals: 2 },
  { code: 'GBP', symbol: '£', rateFromUSD: 0.79, nameAr: 'الجنيه الإسترليني (GBP)', nameEn: 'British Pound (GBP)', decimals: 2 },
  { code: 'QAR', symbol: 'ر.ق', rateFromUSD: 3.64, nameAr: 'الريال القطري (QAR)', nameEn: 'Qatari Riyal (QAR)', decimals: 0 },
  { code: 'SAR', symbol: 'ر.س', rateFromUSD: 3.75, nameAr: 'الريال السعودي (SAR)', nameEn: 'Saudi Riyal (SAR)', decimals: 0 },
  { code: 'AED', symbol: 'د.إ', rateFromUSD: 3.67, nameAr: 'الدرهم الإماراتي (AED)', nameEn: 'UAE Dirham (AED)', decimals: 0 },
  { code: 'KWD', symbol: 'د.ك', rateFromUSD: 0.307, nameAr: 'الدينار الكويتي (KWD)', nameEn: 'Kuwaiti Dinar (KWD)', decimals: 2 },
  { code: 'BHD', symbol: 'د.ب', rateFromUSD: 0.376, nameAr: 'الدينار البحريني (BHD)', nameEn: 'Bahraini Dinar (BHD)', decimals: 2 },
  { code: 'OMR', symbol: 'ر.ع', rateFromUSD: 0.385, nameAr: 'الريال العماني (OMR)', nameEn: 'Omani Rial (OMR)', decimals: 2 },
  { code: 'TRY', symbol: '₺', rateFromUSD: 34.5, nameAr: 'الليرة التركية (TRY)', nameEn: 'Turkish Lira (TRY)', decimals: 0 },
  { code: 'SYP', symbol: 'ل.س', rateFromUSD: 13500, nameAr: 'الليرة السورية (SYP)', nameEn: 'Syrian Pound (SYP)', decimals: 0 },
  { code: 'JOD', symbol: 'د.أ', rateFromUSD: 0.709, nameAr: 'الدينار الأردني (JOD)', nameEn: 'Jordanian Dinar (JOD)', decimals: 2 },
  { code: 'EGP', symbol: 'ج.م', rateFromUSD: 49.5, nameAr: 'الجنيه المصري (EGP)', nameEn: 'Egyptian Pound (EGP)', decimals: 0 },
  { code: 'CAD', symbol: 'C$', rateFromUSD: 1.39, nameAr: 'الدولار الكندي (CAD)', nameEn: 'Canadian Dollar (CAD)', decimals: 2 },
  { code: 'AUD', symbol: 'A$', rateFromUSD: 1.54, nameAr: 'الدولار الأسترالي (AUD)', nameEn: 'Australian Dollar (AUD)', decimals: 2 },
  { code: 'CHF', symbol: 'CHF', rateFromUSD: 0.88, nameAr: 'الفرنك السويسري (CHF)', nameEn: 'Swiss Franc (CHF)', decimals: 2 },
];

export const UI_COPY = {
  ar: {
    brand: 'سريانا كادو',
    brandSub: 'SYRIANA CADEAU',
    ownerCompany: 'سريانا للتجارة — الدوحة، قطر',
    nav: {
      gifts: 'الرئيسية',
      governorates: 'المحافظات',
      divisions: 'الهدايا',
      account: 'حسابي',
      merchant: 'المتاجر',
      staff: 'الموظفون',
      owner: 'لوحة التحكم',
      bag: 'السلة',
    },
    hero: {
      locationPrompt: 'إلى أين نرسل محبتك؟',
      chooseGov: 'اختر المحافظة',
      kicker: 'هدية تختصر المسافات',
      title: 'بعيد عنهم... قريب بهديتك',
      subtitle: 'أهدِ عائلتك وأحبابك في سورية',
      closing: '«المسافات تبعدكم، والهدايا تجمعكم» · أنت تختار الهدية، ونحن نوصل محبتك.',
      primaryCta: 'أرسل هدية',
      secondaryCta: 'بوابة المتاجر والشركاء',
    },
    steps: {
      step1: 'اختر محافظة أحبابك',
      showAll14: 'عرض الـ ١٤',
      showStrip: 'شريط السحب',
      giftsHeading: 'لكل محبّة، هدية',
      cardNote: 'رسالتك ترافق هديتك',
      step2: 'المدن الكبرى في',
      step3: 'أقسام الهدايا والمتاجر في',
      govBannerLabel: 'التوصيل السريع إلى محافظة',
      allCities: 'جميع المدن والمناطق',
      allCategories: 'كل الأقسام',
      onlyInGovNote: 'متاجر ومستودعات معتمدة داخل محافظة',
      buyNow: 'أضف للهدية',
    },
    footer: {
      company: 'سريانا كدو — بإدارة شركة سريانا للتجارة، الدوحة، قطر.',
      ownerNote: 'إدارة المالك الوحيد: Nabdullah54525@gmaail.com',
      copyright: '© ٢٠٢٦ سريانا للتجارة — قطر. جميع الحقوق محفوظة.',
    },
  },
  en: {
    brand: 'SYRIANA',
    brandSub: 'CADEAU',
    ownerCompany: 'Syriana Trading — Doha, Qatar',
    nav: {
      gifts: 'Home',
      governorates: 'Governorates',
      divisions: 'Gifts',
      account: 'Account',
      merchant: 'Merchants',
      staff: 'Staff',
      owner: 'Admin Panel',
      bag: 'Bag',
    },
    hero: {
      locationPrompt: 'Where shall we send your love?',
      chooseGov: 'Choose governorate',
      kicker: 'A gift that brings you closer',
      title: 'Miles apart, Close at heart.',
      subtitle: 'Send a little love to family in Syria.',
      closing: 'You choose the gift, and we deliver your love.',
      primaryCta: 'Send a gift',
      secondaryCta: 'Partner & Store Portal',
    },
    steps: {
      step1: 'Send love across Syria',
      showAll14: 'All 14',
      showStrip: 'Scroll Strip',
      giftsHeading: 'A gift for every kind of love',
      cardNote: 'Your message, with every gift',
      step2: 'Major Cities in',
      step3: 'Gift Divisions & Stores in',
      govBannerLabel: 'Same-Day Delivery to',
      allCities: 'All Cities & Districts',
      allCategories: 'All Divisions',
      onlyInGovNote: 'Verified stores located strictly inside',
      buyNow: 'Add Gift',
    },
    footer: {
      company: 'SYRIANA CADEAU — Operated by Syriana Trading, Doha, Qatar.',
      ownerNote: 'Sole Owner Governance: Nabdullah54525@gmaail.com',
      copyright: '© 2026 Syriana Trading — Qatar. All Rights Reserved.',
    },
  },
} as const;

export function formatMoney(amountUSD: number, currency: Currency, lang: Language): string {
  const safe = Number.isFinite(amountUSD) ? amountUSD : 0;
  const meta = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
  const converted = safe * meta.rateFromUSD;
  const formatted = converted.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: meta.decimals,
  });

  if (meta.code === 'USD' || meta.code === 'EUR' || meta.code === 'GBP' || meta.code === 'CAD' || meta.code === 'AUD' || meta.code === 'TRY') {
    return `${meta.symbol}${formatted}`;
  }
  return lang === 'ar' ? `${formatted} ${meta.symbol}` : `${formatted} ${meta.code}`;
}