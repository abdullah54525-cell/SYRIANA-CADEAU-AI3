import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, MapPin, ShoppingBag, Store as StoreIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { HERO_IMAGE, PROD_IMAGES, STORE_CATEGORY_LABELS } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { Governorate, Language, PlatformCatalogConfig, PublicStoreDirectoryEntry, StoreProduct } from '../types';
import { canonicalDeliveryCity, isDeliveryCityMatch } from '../utils/deliveryArea';

interface Props {
  lang: Language;
  currency: Parameters<typeof formatMoney>[1];
  selectedGovernorate: Governorate;
  governorates: Governorate[];
  deliveryCity: string | null;
  hasSelectedDestination: boolean;
  liveProducts: StoreProduct[];
  publicStores: PublicStoreDirectoryEntry[];
  platformCatalog?: PlatformCatalogConfig;
  onSelectGovernorate: (id: string) => void;
  onSelectDeliveryCity: (city: string | null) => void;
  onChooseCategory: (id: string) => void;
  onChooseStore: (storeId: string, governorateId: string, city: string) => void;
  onAddToBag: (product: StoreProduct) => void;
}

type Tile = { id: string; label: string; image: string; category: string };
const occasionLabels = ['هدايا التخرج', 'أعياد الزواج', 'هدايا المواليد', 'هدايا العروس', 'هدايا الأهل والأحباب', 'لكل المناسبات'];
const tileRows: Array<{ id: string; title: string; icon: string; tiles: Tile[] }> = [
  { id: 'fashion', title: 'الأزياء والهدايا', icon: '🎁', tiles: [
    { id: 'cake', label: 'محلات الكيك', image: PROD_IMAGES.flowersCakes, category: 'flowers_cakes_sweets' },
    { id: 'newborn', label: 'محلات المواليد', image: PROD_IMAGES.toys, category: 'kids_toys' },
    { id: 'women', label: 'ملابس نسائية', image: `${import.meta.env.BASE_URL}src/assets/images/cat_luxury_fashion_1796689510852.jpg`, category: 'fashion_shoes_accessories' },
    { id: 'men', label: 'ملابس رجالية', image: `${import.meta.env.BASE_URL}src/assets/images/div_fashion_atelier_1796692278230.jpg`, category: 'fashion_shoes_accessories' },
    { id: 'kids', label: 'ملابس أطفال', image: `${import.meta.env.BASE_URL}src/assets/images/div_beauty_baby_1796692279915.jpg`, category: 'kids_toys' },
    { id: 'lingerie', label: 'محلات لانجري', image: `${import.meta.env.BASE_URL}src/assets/images/gift_fashion_watches.jpg`, category: 'fashion_shoes_accessories' },
    { id: 'shoes', label: 'محلات الأحذية', image: PROD_IMAGES.shoes, category: 'fashion_shoes_accessories' },
  ] },
  { id: 'shopping', title: 'الإلكترونيات والتسوق', icon: '▣', tiles: [
    { id: 'appliances', label: 'أجهزة كهربائية', image: PROD_IMAGES.home_appliances, category: 'home_supplies' },
    { id: 'electronics', label: 'إلكترونيات', image: PROD_IMAGES.electronics, category: 'electronics_telecom' },
    { id: 'phones', label: 'اتصالات وهواتف', image: PROD_IMAGES.electronicsDevices, category: 'electronics_telecom' },
    { id: 'recharge', label: 'تعبئة رصيد', image: PROD_IMAGES.mobileBundles, category: 'electronics_telecom' },
    { id: 'watches', label: 'إكسسوارات وساعات', image: PROD_IMAGES.accessories, category: 'gift_stores' },
    { id: 'antiques', label: 'تحف وهدايا', image: PROD_IMAGES.pearl, category: 'gift_stores' },
  ] },
  { id: 'food', title: 'المطاعم والمناسبات', icon: '🍴', tiles: [
    { id: 'restaurants', label: 'مطاعم', image: `${import.meta.env.BASE_URL}src/assets/images/div_dining_gourmet_1796692279409.jpg`, category: 'restaurants_cafes' },
    { id: 'cafes', label: 'كافيهات', image: `${import.meta.env.BASE_URL}src/assets/images/cat_brass_coffee_1796689511056.jpg`, category: 'restaurants_cafes' },
    { id: 'halls', label: 'صالات أفراح', image: `${import.meta.env.BASE_URL}src/assets/images/occasion_gift_celebration.jpg`, category: 'restaurants_cafes' },
    { id: 'sweets', label: 'حلويات شرقية', image: PROD_IMAGES.sweetsCoffret, category: 'flowers_cakes_sweets' },
    { id: 'kitchen', label: 'أدوات المطبخ', image: PROD_IMAGES.home_appliances, category: 'home_supplies' },
    { id: 'cleaning', label: 'أدوات التنظيف', image: PROD_IMAGES.cleaning, category: 'cleaning_companies' },
  ] },
];

function Rail({ children, className = '', step = 280 }: { children: ReactNode; className?: string; step?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  return <div className={`relative ${className}`}><button type="button" aria-label="السابق" onClick={() => ref.current?.scrollBy({ left: -step, behavior: 'smooth' })} className="absolute start-0 top-1/2 z-10 -translate-y-1/2 rounded-full bg-[#fffdf7] p-1.5 text-[#087443] shadow-md"><ChevronLeft className="h-5 w-5" /></button><div ref={ref} className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-7 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div><button type="button" aria-label="التالي" onClick={() => ref.current?.scrollBy({ left: step, behavior: 'smooth' })} className="absolute end-0 top-1/2 z-10 -translate-y-1/2 rounded-full bg-[#fffdf7] p-1.5 text-[#087443] shadow-md"><ChevronRight className="h-5 w-5" /></button></div>;
}

export function SyrianRedesignedHome({ lang, currency, selectedGovernorate, governorates, deliveryCity, hasSelectedDestination, liveProducts, publicStores, platformCatalog, onSelectGovernorate, onSelectDeliveryCity, onChooseCategory, onChooseStore, onAddToBag }: Props) {
  const configuredSlides = (platformCatalog?.heroSlides || []).filter((item) => item.visible).sort((a, b) => a.order - b.order);
  const slides = configuredSlides.length ? configuredSlides : [{ id: 'reference-hero', image: HERO_IMAGE, title: { ar: 'هدّيتك توصل', en: 'Your gift arrives' }, subtitle: { ar: 'لقلب كل سوري', en: 'For every Syrian heart' }, cta: { ar: 'اختر محافظتك', en: 'Choose your governorate' }, visible: true, order: 0 }];
  const [activeSlide, setActiveSlide] = useState(0);
  const citySectionRef = useRef<HTMLElement | null>(null);
  const [cityListOpen, setCityListOpen] = useState(false);
  const active = slides[activeSlide % slides.length];

  const handleGovernorateClick = (governorateId: string) => {
    onSelectGovernorate(governorateId);
    setCityListOpen(true);
    // Bring the city selector into view immediately after the governorate is chosen.
    window.setTimeout(() => {
      citySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };
  useEffect(() => { if (slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; const timer = window.setInterval(() => setActiveSlide((value) => value + 1), 5000); return () => window.clearInterval(timer); }, [slides.length]);
  const currentOccasions = (platformCatalog?.occasionItems || []).filter((item) => item.visible).sort((a, b) => a.order - b.order).map((item) => item.label[lang]);
  const selectedCity = useMemo(() => selectedGovernorate.cities.find((city) => canonicalDeliveryCity(selectedGovernorate.id, city.ar, selectedGovernorate.cities) === canonicalDeliveryCity(selectedGovernorate.id, deliveryCity, selectedGovernorate.cities)) || null, [deliveryCity, selectedGovernorate]);
  const scopedProducts = useMemo(() => liveProducts.filter((p) => p.governorateId === selectedGovernorate.id && p.active && (!selectedCity || isDeliveryCityMatch(selectedGovernorate.id, selectedCity.ar, p.city, selectedGovernorate.cities))), [liveProducts, selectedCity, selectedGovernorate.id]);
  const stores = useMemo(() => Array.from(new Map(scopedProducts.map((p) => [p.storeId, p])).values()).slice(0, 8), [scopedProducts]);
  const products = useMemo(() => scopedProducts.slice(0, 8), [scopedProducts]);
  const offerCards = products.map((product) => ({ id: product.productId, image: product.imageUrl, title: lang === 'ar' ? product.titleAr : product.titleEn, price: formatMoney(product.priceUSD, currency, lang), product }));
  const featuredStoresForLocation = (platformCatalog?.featuredStores || []).filter((item) => { if (!item.active || !item.storeId) return false; const store = publicStores.find((entry) => entry.storeId === item.storeId); return Boolean(store && store.governorateId === selectedGovernorate.id && (!selectedCity || isDeliveryCityMatch(selectedGovernorate.id, selectedCity.ar, store.city))); });
  return <main className="bg-[#fbf1dc] text-[#173c29]">
    <section className="relative h-[230px] overflow-hidden sm:h-[330px]"><img src={active.image} alt={active.title[lang]} className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-l from-[#075b3b]/45 via-transparent to-transparent" /><div className="absolute inset-y-0 right-[8%] flex max-w-[48%] flex-col items-start justify-center text-right text-white drop-shadow-lg"><h1 className="font-display text-3xl font-bold sm:text-6xl">{active.title[lang]}</h1><p className="mt-2 text-xl font-bold sm:text-3xl">{active.subtitle[lang]}</p></div><button type="button" aria-label="البانر السابق" onClick={() => setActiveSlide((value) => (value - 1 + slides.length) % slides.length)} className="absolute left-3 top-1/2 rounded-full bg-white/95 p-2 text-[#087443] shadow"><ArrowRight className="h-5 w-5" /></button><button type="button" aria-label="البانر التالي" onClick={() => setActiveSlide((value) => (value + 1) % slides.length)} className="absolute right-3 top-1/2 rounded-full bg-white/95 p-2 text-[#087443] shadow"><ArrowLeft className="h-5 w-5" /></button><div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">{slides.map((item, index) => <button key={item.id} type="button" aria-label={`البانر ${index + 1}`} onClick={() => setActiveSlide(index)} className={`h-2 w-2 rounded-full ${index === activeSlide % slides.length ? 'bg-white' : 'bg-white/50'}`} />)}</div></section>
    <section className="occasion-advertising-board overflow-hidden border-y border-[#ead9b8] bg-[#fff8e9] py-2" aria-label="شريط المناسبات المتحرك"><div className="occasion-track flex min-w-max gap-2 px-3 hover:[animation-play-state:paused]">{(currentOccasions.length ? currentOccasions : occasionLabels).concat(currentOccasions.length ? currentOccasions : occasionLabels).map((text, index) => <button key={`${text}-${index}`} type="button" onClick={() => document.getElementById('governorates')?.scrollIntoView({ behavior: 'smooth' })} className="inline-flex min-w-[150px] items-center justify-center gap-1.5 rounded-full border border-[#ead9b8] bg-[#fffdf7] px-4 py-2 text-xs font-bold text-[#1d5137] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#f7efd9] sm:min-w-[190px] sm:text-sm"><span className="text-base">🎁</span>{text}</button>)}</div></section>
    <section className="bg-[#06613b] px-3 py-3 text-white sm:mx-3 sm:rounded-b-3xl"><div className="mx-auto max-w-6xl"><h2 className="mx-auto mb-3 w-fit rounded-full bg-[#087b49] px-8 py-1.5 text-lg font-bold shadow-sm">اختر محافظتك <MapPin className="inline h-5 w-5" /></h2><Rail step={220}><>{governorates.map((gov) => { const isSelected = hasSelectedDestination && gov.id === selectedGovernorate.id; return <button key={gov.id} type="button" aria-pressed={isSelected} onClick={() => handleGovernorateClick(gov.id)} className={`w-[88px] shrink-0 snap-start rounded-xl px-1.5 py-2 text-center transition ${isSelected ? 'bg-white/20 text-[#ffe6a5] ring-2 ring-[#f5d88f] shadow-lg' : 'text-white hover:bg-white/10'}`}><img src={platformCatalog?.governorateImages?.[gov.id] || gov.landmarkImage} alt={gov.name[lang]} className={`mx-auto h-[66px] w-[66px] rounded-2xl object-cover ring-2 ${isSelected ? 'ring-[#f5d88f]' : 'ring-white/60'}`} /><span className="mt-1 block text-[11px] font-bold">{gov.name[lang]}</span>{isSelected && <span className="mt-1 block text-[9px] font-extrabold text-[#ffe6a5]">✓ {lang === 'ar' ? 'محددة' : 'Selected'}</span>}</button>; })}</></Rail><p className="text-center text-[11px] font-semibold text-white/80">شريط أفقي قابل للسحب لعرض المحافظات السورية</p></div></section>
    {hasSelectedDestination && selectedGovernorate.cities.length > 0 && <section ref={citySectionRef} id="governorate-city-selector" className="mx-auto flex max-w-6xl justify-center border-b border-[#ead9b8] bg-[#fff8e9] px-3 py-2">
      <div className="w-[88px] max-w-full rounded-xl border border-[#ead9b8] bg-white p-1.5 shadow-sm">
        <div className="mb-1 text-center text-[10px] font-extrabold text-[#087443]">{selectedGovernorate.name[lang]}</div>
        <button type="button" aria-expanded={cityListOpen} onClick={() => setCityListOpen((open) => !open)} className="flex w-full items-center justify-between gap-1 rounded-lg bg-[#087443] px-2 py-2 text-[10px] font-bold text-white">
          <span className="min-w-0 truncate">{selectedCity?.[lang] || deliveryCity || selectedGovernorate.cities[0]?.[lang]}</span>
          <span className="shrink-0">{cityListOpen ? '▲' : '▼'}</span>
        </button>
        {cityListOpen && <div className="mt-1 flex max-h-48 flex-col gap-1 overflow-y-auto" aria-label="قائمة مدن المحافظة">{selectedGovernorate.cities.map((city, index) => { const active = Boolean(deliveryCity) && (canonicalDeliveryCity(selectedGovernorate.id, deliveryCity, selectedGovernorate.cities) === canonicalDeliveryCity(selectedGovernorate.id, city.ar, selectedGovernorate.cities) || canonicalDeliveryCity(selectedGovernorate.id, deliveryCity, selectedGovernorate.cities) === canonicalDeliveryCity(selectedGovernorate.id, city.en, selectedGovernorate.cities)); return <button key={`${selectedGovernorate.id}-${city.en || city.ar}-${index}`} type="button" aria-pressed={active} onClick={() => { onSelectDeliveryCity(city.ar); setCityListOpen(false); }} className={`w-full rounded-md border px-1.5 py-2 text-center text-[10px] font-bold ${active ? 'border-[#087443] bg-[#087443] text-white' : 'border-[#ead9b8] bg-[#fffdf7] text-[#1d5137]'}`}>{city[lang]}{active ? ' ✓' : ''}</button>; })}</div>}
      </div>
    </section>}
    <section id="catalog-category-rows" className="mx-auto max-w-6xl space-y-4 px-2 py-5 sm:px-4">{(platformCatalog?.categoryRows ?? tileRows.map((row, index) => ({ id: row.id, title: { ar: row.title, en: row.title }, categoryIds: Array.from(new Set(row.tiles.map((tile) => tile.category))), visible: true, order: index }))).filter((row) => row.visible).sort((a, b) => a.order - b.order).map((row) => { const configuredSections = (platformCatalog?.customCategories || []).filter((section) => section.parentCategoryId === row.id || row.categoryIds.includes(section.parentCategoryId || '')); const sections = configuredSections.map((section) => ({ id: section.id, label: section.label, image: platformCatalog?.categoryImages?.[section.id] || section.image })); return <div key={row.id}><button type="button" onClick={() => onChooseCategory(row.id)} className="mb-2 ms-auto block w-fit rounded-full bg-[#087443] px-5 py-1 text-base font-bold text-white shadow">{row.title[lang]}</button>{sections.length ? <Rail step={300}>{sections.filter((section) => !(platformCatalog?.hiddenCategoryIds || []).includes(section.id)).map((section) => <button key={section.id} type="button" onClick={() => onChooseCategory(section.id)} className="w-[112px] shrink-0 snap-start overflow-hidden rounded-xl bg-[#fffaf0] shadow-[0_2px_8px_rgba(74,49,17,.16)] ring-1 ring-[#ebd8b5]"><img src={section.image || PROD_IMAGES.pearl} alt={section.label[lang]} className="h-[82px] w-full object-cover" /><span className="block min-h-[34px] p-1 text-[11px] font-bold leading-4">{section.label[lang]}</span></button>)}</Rail> : <p className="rounded-xl bg-white/70 p-3 text-xs text-[#6f6b5f]">{lang === 'ar' ? 'لا توجد أقسام كاتجوري ضمن هذه المجموعة بعد.' : 'No category sections have been added here yet.'}</p>}</div>; })}
      <section><h2 className="mb-3 ms-auto w-fit rounded-full bg-[#087443] px-5 py-1 text-base font-bold text-white shadow">محلات مميزة ⭐</h2>{hasSelectedDestination ? featuredStoresForLocation.length > 0 ? <Rail step={330}>{featuredStoresForLocation.map((item) => { const store = publicStores.find((entry) => entry.storeId === item.storeId); return <article key={item.id} className="w-[190px] shrink-0 overflow-hidden rounded-xl bg-[#fffaf0] text-center shadow-[0_2px_8px_rgba(74,49,17,.18)]"><img src={item.image || store?.storeImageUrl || ''} alt={item.nameAr || item.nameEn} className="h-24 w-full object-cover" /><div className="p-2"><h3 className="text-sm font-bold">{lang === 'ar' ? item.nameAr || store?.storeName : item.nameEn || store?.storeName}</h3><p className="text-[10px] text-[#6f6b5f]">{store?.city || selectedGovernorate.name[lang]}</p><button type="button" onClick={() => onChooseStore(item.storeId || '', store?.governorateId || selectedGovernorate.id, store?.city || selectedCity?.ar || selectedGovernorate.name.ar)} className="mt-2 rounded-full bg-[#087443] px-4 py-1 text-[10px] font-bold text-white">عرض المتجر</button></div></article>; })}</Rail> : stores.length > 0 ? <Rail step={330}>{stores.map((store) => <article key={store.storeId} className="w-[190px] shrink-0 overflow-hidden rounded-xl bg-[#fffaf0] text-center shadow-[0_2px_8px_rgba(74,49,17,.18)]"><img src={store.imageUrl} alt={store.storeName} className="h-24 w-full object-cover" /><div className="p-2"><h3 className="text-sm font-bold">{store.storeName}</h3><p className="mt-1 text-[10px] text-[#6f6b5f]">{STORE_CATEGORY_LABELS[store.category]?.[lang] || store.category}</p><p className="text-[10px] text-[#6f6b5f]">{store.city || selectedGovernorate.name[lang]}</p><button type="button" onClick={() => onChooseStore(store.storeId, selectedGovernorate.id, store.city || selectedGovernorate.cities[0]?.ar || selectedGovernorate.name.ar)} className="mt-2 rounded-full bg-[#087443] px-4 py-1 text-[10px] font-bold text-white">عرض المتجر</button></div></article>)}</Rail> : <div className="rounded-xl bg-[#fff8e9] p-5 text-center text-sm font-semibold">لا توجد متاجر منشورة في هذه المنطقة.</div> : <div className="rounded-xl bg-[#fff8e9] p-5 text-center text-sm font-semibold">اختر المحافظة أولًا لعرض المتاجر المتاحة فيها.</div>}</section>
      {(platformCatalog?.offerGroups || []).filter((group) => group.active).sort((a, b) => a.order - b.order).map((group) => { const offers = (platformCatalog?.offers || []).filter((offer) => offer.active && (offer.groupId || 'offers-default') === group.id && (!offer.governorateId || offer.governorateId === selectedGovernorate.id) && (!offer.city || !selectedCity || isDeliveryCityMatch(selectedGovernorate.id, selectedCity.ar, offer.city))); if (!offers.length) return null; return <section key={group.id}><h2 className="mb-3 ms-auto w-fit rounded-full bg-[#087443] px-5 py-1 text-base font-bold text-white shadow">{lang === 'ar' ? group.titleAr : group.titleEn}</h2><Rail step={300}>{offers.map((offer) => { const product = liveProducts.find((item) => item.productId === offer.productId && item.storeId === offer.storeId && item.active && !item.storeSuspended); const store = publicStores.find((item) => item.storeId === offer.storeId); return <article key={offer.id} className="w-[190px] shrink-0 overflow-hidden rounded-xl bg-[#fffaf0] text-center shadow-[0_2px_8px_rgba(74,49,17,.18)]"><div className="relative"><img src={offer.image || offer.afterImage || offer.beforeImage || ''} alt={offer.titleAr} className="h-28 w-full object-cover" /></div><div className="p-2"><h3 className="line-clamp-2 min-h-8 text-xs font-bold">{lang === 'ar' ? offer.titleAr : offer.titleEn}</h3><p className="text-[10px] text-[#6f6b5f]">{offer.storeName}</p><strong className="mt-1 block text-sm text-[#087443]">{formatMoney(offer.priceUSD, currency, lang)}</strong>{offer.compareAtUSD && offer.compareAtUSD > offer.priceUSD && <span className="text-[10px] text-gray-500 line-through">{formatMoney(offer.compareAtUSD, currency, lang)}</span>}{product ? <button type="button" onClick={() => onAddToBag({ ...product, priceUSD: offer.priceUSD, titleAr: offer.titleAr || product.titleAr, titleEn: offer.titleEn || product.titleEn })} className="mt-2 flex w-full items-center justify-center gap-1 rounded-full bg-[#087443] py-1 text-[10px] font-bold text-white"><ShoppingBag className="h-3 w-3" />{lang === 'ar' ? 'اطلب العرض' : 'Order offer'}</button> : <button type="button" onClick={() => offer.storeId && onChooseStore(offer.storeId, store?.governorateId || offer.governorateId || selectedGovernorate.id, store?.city || offer.city || selectedCity?.ar || selectedGovernorate.name.ar)} className="mt-2 block w-full rounded-full border border-[#087443] py-1 text-[10px] font-bold text-[#087443]">{lang === 'ar' ? 'افتح المتجر' : 'Open store'}</button>}</div></article>; })}</Rail></section>; })}}
    </section>
    <footer className="relative overflow-hidden bg-[#075b3b] px-4 pb-8 pt-12 text-center text-white"><div className="absolute -top-8 start-1/2 h-16 w-[120%] -translate-x-1/2 rounded-[50%] bg-[#fbf1dc]" /><p className="relative font-display text-lg font-bold">♡ سريانا كدو – هدايا تصل بحب دائم</p><p className="relative mt-2 text-sm font-bold text-[#f5d88f]">سريانا للتجارة – شركة قطرية</p></footer>
  </main>;
}
