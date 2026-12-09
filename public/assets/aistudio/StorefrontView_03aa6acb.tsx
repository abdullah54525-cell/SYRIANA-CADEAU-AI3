import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gift,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store as StoreIcon,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AUDIENCE_LABELS,
  CATEGORY_CARDS,
  EDITORIAL_CELEBRATION_IMAGE,
  EDITORIAL_HAMPER_IMAGE,
  EDITORIAL_WRAPPING_IMAGE,
  getFlagshipProductsForGovernorate,
  HERO_IMAGE,
  PROD_IMAGES,
  STORE_CATEGORY_LABELS,
  SYRIAN_GOVERNORATES,
} from '../data/catalog';
import { formatMoney, UI_COPY } from '../data/translations';
import {
  AudienceFilter,
  Currency,
  GiftCategoryFilter,
  Governorate,
  Language,
  LocalizedText,
  StoreProduct,
  StorePublicConfig,
} from '../types';
import {
  buildWhatsAppHref,
  getEffectiveStorePublicConfig,
  getStoreOpenStatus,
} from '../utils/storeStatus';

interface StorefrontViewProps {
  lang: Language;
  currency: Currency;
  selectedGovernorate: Governorate;
  liveGovernorateProducts: StoreProduct[];
  liveAllProducts: StoreProduct[];
  storePublicMap?: Record<string, StorePublicConfig>;
  homeResetKey: number;
  drillShortcut: { type: 'governorates_all' | 'gifts'; nonce: number } | null;
  searchOpen: boolean;
  onCloseSearch: () => void;
  onDrillLevelChange: (isAtRoot: boolean) => void;
  onToggleLang: () => void;
  onSelectGovernorate: (id: string) => void;
  onAddToBag: (product: StoreProduct, selectedSize?: string) => void;
}

type DrillLevel = 'governorates' | 'cities' | 'city_stores';
type SortOrder = 'recommended' | 'price_asc' | 'price_desc';

const HOMEPAGE_DIVISION_TILES: Array<{
  id: string;
  category: GiftCategoryFilter;
  label: LocalizedText;
  image: string;
}> = [
  {
    id: 'tile-perfumes',
    category: 'perfumes',
    label: { ar: 'عطور', en: 'Perfumes' },
    image: PROD_IMAGES.perfumes,
  },
  {
    id: 'tile-giftboxes',
    category: 'gifts_antiques',
    label: { ar: 'هدايا', en: 'Gift boxes' },
    image: HERO_IMAGE,
  },
  {
    id: 'tile-sweets',
    category: 'restaurants',
    label: { ar: 'حلويات', en: 'Sweets' },
    image: PROD_IMAGES.sweetsCoffret,
  },
  {
    id: 'tile-flowers',
    category: 'gifts_antiques',
    label: { ar: 'ورد', en: 'Flowers' },
    image: PROD_IMAGES.bouquet,
  },
  {
    id: 'tile-fashion',
    category: 'fashion',
    label: { ar: 'فاشن وأزياء', en: 'Fashion' },
    image: PROD_IMAGES.fashion,
  },
  {
    id: 'tile-shoes',
    category: 'shoes',
    label: { ar: 'أحذية', en: 'Shoes' },
    image: PROD_IMAGES.shoes,
  },
  {
    id: 'tile-accessories',
    category: 'accessories',
    label: { ar: 'ساعات وإكسسوارات', en: 'Watches & Gifts' },
    image: PROD_IMAGES.accessories,
  },
  {
    id: 'tile-electronics',
    category: 'electronics',
    label: { ar: 'موبايلات ولابتوبات', en: 'Tech & Mobiles' },
    image: PROD_IMAGES.electronics,
  },
  {
    id: 'tile-supermarket',
    category: 'supermarket',
    label: { ar: 'سوبرماركت', en: 'Supermarket' },
    image: PROD_IMAGES.supermarket,
  },
  {
    id: 'tile-home',
    category: 'home_appliances',
    label: { ar: 'أدوات منزلية', en: 'Homeware' },
    image: PROD_IMAGES.home_appliances,
  },
];

function handleImgFallback(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = '1';
  img.src = HERO_IMAGE;
}

export function StorefrontView({
  lang,
  currency,
  selectedGovernorate,
  liveGovernorateProducts,
  liveAllProducts,
  storePublicMap = {},
  homeResetKey,
  drillShortcut,
  searchOpen,
  onCloseSearch,
  onDrillLevelChange,
  onToggleLang,
  onSelectGovernorate,
  onAddToBag,
}: StorefrontViewProps) {
  const [drillLevel, setDrillLevel] = useState<DrillLevel>('governorates');
  const [showAll14Grid, setShowAll14Grid] = useState(false);
  const [selectedCityObj, setSelectedCityObj] = useState<LocalizedText | null>(null);
  const [selectedStoreFilter, setSelectedStoreFilter] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<GiftCategoryFilter>('all');
  const [selectedAudience, setAudience] = useState<AudienceFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('recommended');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [searchGovFilter, setSearchGovFilter] = useState<string>('all');
  const stripRef = useRef<HTMLDivElement | null>(null);
  const govSectionRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const t = UI_COPY[lang];

  const [rcTab, setRcTab] = useState<'all' | 'restaurant' | 'cafe' | 'sweets' | 'syrian_meals'>('all');

  const FEATURED_RESTAURANTS_CAFES = [
    {
      id: 'rc-1',
      name: { ar: 'مطعم الشرفة الدمشقية العريق', en: 'Damascene Balcony Restaurant' },
      category: 'restaurant',
      governorateId: 'damascus',
      governorateName: { ar: 'دمشق', en: 'Damascus' },
      isOpen: true,
      hours: { ar: '١١:٠٠ ص - ١١:٠٠ م', en: '11:00 AM - 11:00 PM' },
      rating: 4.9,
      image: PROD_IMAGES.restaurants,
      description: {
        ar: 'أشهر الأطباق الدمشقية الأصيلة والمشاوي على الفحم بتغليف هدايا فاخر.',
        en: 'Authentic Damascene dishes and charcoal grills with luxury gift packaging.',
      },
      badge: { ar: 'توصيل مباشر · طازج', en: 'Direct Delivery · Fresh' },
    },
    {
      id: 'rc-2',
      name: { ar: 'سلطان البستاشيو للحلويات الدمشقية', en: 'Sultan Pistachio Sweets' },
      category: 'sweets',
      governorateId: 'damascus',
      governorateName: { ar: 'دمشق', en: 'Damascus' },
      isOpen: true,
      hours: { ar: '٩:٠٠ ص - ١٢:٠٠ ص', en: '9:00 AM - 12:00 AM' },
      rating: 5.0,
      image: PROD_IMAGES.sweetsCoffret,
      description: {
        ar: 'ممر الفستق الحلبي، المبرومة، والبلورية الفاخرة في صواني هدايا ملكية.',
        en: 'Premium pistachio baklava, mabrouma, and balourieh in royal gift boxes.',
      },
      badge: { ar: 'علبة هدايا ملكية', en: 'Royal Gift Box' },
    },
    {
      id: 'rc-3',
      name: { ar: 'مقهى وكافيه الياسمين الأزرق', en: 'Blue Jasmine Café' },
      category: 'cafe',
      governorateId: 'aleppo',
      governorateName: { ar: 'حلب', en: 'Aleppo' },
      isOpen: true,
      hours: { ar: '٨:٠٠ ص - ١١:٣٠ م', en: '8:00 AM - 11:30 PM' },
      rating: 4.8,
      image: PROD_IMAGES.perfumes,
      description: {
        ar: 'أجود أنواع القهوة المختصة، المشروبات الباردة، والحلويات الغربية الطازجة.',
        en: 'Finest specialty coffee, iced beverages, and fresh artisan pastries.',
      },
      badge: { ar: 'قهوة مختصة', en: 'Specialty Coffee' },
    },
    {
      id: 'rc-4',
      name: { ar: 'مطعم قلعة حلب للمشاوي والوجبات', en: 'Aleppo Citadel Grill House' },
      category: 'syrian_meals',
      governorateId: 'aleppo',
      governorateName: { ar: 'حلب', en: 'Aleppo' },
      isOpen: true,
      hours: { ar: '١٢:٠٠ م - ١٢:٠٠ ص', en: '12:00 PM - 12:00 AM' },
      rating: 4.9,
      image: PROD_IMAGES.restaurants,
      description: {
        ar: 'الكباب الحلبي الأصلي، الكبة بالصينية، والوجبات الشرقية الساخنة.',
        en: 'Authentic Aleppo kebab, kibbeh bil-saniyeh, and hot oriental meals.',
      },
      badge: { ar: 'وجبات ساخنة', en: 'Hot Meals' },
    },
    {
      id: 'rc-5',
      name: { ar: 'حلويات نابلوسي الملكية', en: 'Royal Nabulsi Sweets' },
      category: 'sweets',
      governorateId: 'homs',
      governorateName: { ar: 'حمص', en: 'Homs' },
      isOpen: true,
      hours: { ar: '١٠:٠٠ ص - ١١:٠٠ م', en: '10:00 AM - 11:00 PM' },
      rating: 4.8,
      image: PROD_IMAGES.sweetsCoffret,
      description: {
        ar: 'الكنافة النابلسية الساخنة بالجبنة الأصلية والفستق الحلبي.',
        en: 'Hot Nabulsi knafeh with authentic cheese and crushed pistachios.',
      },
      badge: { ar: 'ساخنة وطازجة', en: 'Hot & Fresh' },
    },
    {
      id: 'rc-6',
      name: { ar: 'كافيه وبيت الساحل اللاذقاني', en: 'Latakia Coastal Café' },
      category: 'cafe',
      governorateId: 'latakia',
      governorateName: { ar: 'اللاذقية', en: 'Latakia' },
      isOpen: true,
      hours: { ar: '٧:٠٠ ص - ١:٠٠ أ٫ص', en: '7:00 AM - 1:00 AM' },
      rating: 4.7,
      image: PROD_IMAGES.accessories,
      description: {
        ar: 'إطلالة بحرية ساحرة مع أشهى الحلويات والكوكتيلات الطبيعية.',
        en: 'Stunning seaside view with delicious desserts and natural cocktails.',
      },
      badge: { ar: 'إطلالة بحرية', en: 'Seaside View' },
    },
  ];

  const [isCarouselDragging, setIsCarouselDragging] = useState(false);
  const [carouselStartX, setCarouselStartX] = useState(0);
  const [carouselScrollLeft, setCarouselScrollLeft] = useState(0);

  const handleCarouselMouseDown = (e: React.MouseEvent) => {
    if (!stripRef.current || showAll14Grid) return;
    setIsCarouselDragging(true);
    setCarouselStartX(e.pageX - stripRef.current.offsetLeft);
    setCarouselScrollLeft(stripRef.current.scrollLeft);
  };

  const handleCarouselMouseMove = (e: React.MouseEvent) => {
    if (!isCarouselDragging || !stripRef.current || showAll14Grid) return;
    e.preventDefault();
    const x = e.pageX - stripRef.current.offsetLeft;
    const walk = (x - carouselStartX) * 1.8;
    stripRef.current.scrollLeft = carouselScrollLeft - walk;
  };

  const handleCarouselMouseUp = () => {
    setIsCarouselDragging(false);
  };

  const [scrollProgress, setScrollProgress] = useState(0);

  const handleStripScroll = () => {
    if (!stripRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = stripRef.current;
    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll <= 0) {
      setScrollProgress(0);
      return;
    }
    const absScroll = Math.abs(scrollLeft);
    const progress = Math.min(100, Math.max(0, (absScroll / maxScroll) * 100));
    setScrollProgress(progress);
  };

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
    }
  }, [searchOpen]);

  useEffect(() => {
    onDrillLevelChange(drillLevel === 'governorates');
  }, [drillLevel, onDrillLevelChange]);

  useEffect(() => {
    if (homeResetKey > 0) {
      setDrillLevel('governorates');
      setShowAll14Grid(false);
      setSelectedCityObj(null);
      setSelectedStoreFilter('all');
      setSelectedCategory('all');
      setAudience('all');
      setSortOrder('recommended');
      setSearchTerm('');
    }
  }, [homeResetKey]);

  useEffect(() => {
    if (!drillShortcut) return;
    if (drillShortcut.type === 'governorates_all') {
      setDrillLevel('governorates');
      setShowAll14Grid(true);
      setTimeout(() => {
        govSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (drillShortcut.type === 'gifts') {
      setSelectedCityObj(null);
      setSelectedStoreFilter('all');
      setSelectedCategory('all');
      setAudience('all');
      setDrillLevel('city_stores');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [drillShortcut]);

  const allProductsInSelection = useMemo(() => {
    const flagship = getFlagshipProductsForGovernorate(selectedGovernorate.id, selectedCityObj);
    const matchingLive = liveGovernorateProducts.filter((item) => {
      if (storePublicMap[item.storeId]?.isBanned) return false;
      if (!selectedCityObj || !item.city) return true;
      return (
        item.city.trim().toLowerCase() === selectedCityObj.ar.trim().toLowerCase() ||
        item.city.trim().toLowerCase() === selectedCityObj.en.trim().toLowerCase()
      );
    });
    return [...matchingLive, ...flagship].filter((item) => !storePublicMap[item.storeId]?.isBanned);
  }, [liveGovernorateProducts, selectedGovernorate.id, selectedCityObj, storePublicMap]);

  const storesInCurrentCity = useMemo(() => {
    const map = new Map<string, { storeName: string; city: string; category: StoreProduct['category'] }>();
    allProductsInSelection.forEach((p) => {
      if (!map.has(p.storeId)) {
        map.set(p.storeId, {
          storeName: p.storeName,
          city: p.city || selectedGovernorate.name[lang],
          category: p.category,
        });
      }
    });
    return Array.from(map.entries()).map(([storeId, meta]) => {
      const pubCfg = getEffectiveStorePublicConfig(storeId, meta.storeName, storePublicMap);
      const openStatus = getStoreOpenStatus(pubCfg);
      return {
        storeId,
        storeName: meta.storeName,
        city: meta.city,
        category: meta.category,
        pubCfg,
        openStatus,
      };
    });
  }, [allProductsInSelection, selectedGovernorate.name, lang, storePublicMap]);

  const selectedStoreDetail = useMemo(() => {
    if (selectedStoreFilter === 'all') return null;
    return storesInCurrentCity.find((s) => s.storeId === selectedStoreFilter) || null;
  }, [selectedStoreFilter, storesInCurrentCity]);

  const showAudienceTabs = selectedCategory === 'fashion' || selectedCategory === 'shoes';

  const allSyriaSearchableProducts = useMemo(() => {
    const seen = new Set<string>();
    const combined: StoreProduct[] = [];
    for (const item of liveAllProducts) {
      if (storePublicMap[item.storeId]?.isBanned) continue;
      if (!seen.has(item.productId)) {
        seen.add(item.productId);
        combined.push(item);
      }
    }
    for (const gov of SYRIAN_GOVERNORATES) {
      for (const item of getFlagshipProductsForGovernorate(gov.id, null)) {
        if (storePublicMap[item.storeId]?.isBanned) continue;
        if (!seen.has(item.productId)) {
          seen.add(item.productId);
          combined.push(item);
        }
      }
    }
    return combined;
  }, [liveAllProducts, storePublicMap]);

  const universalSearchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return { matchingGovs: [] as Governorate[], matchingProducts: [] as StoreProduct[] };

    const matchingGovs = SYRIAN_GOVERNORATES.filter(
      (g) =>
        g.name.ar.toLowerCase().includes(q) ||
        g.name.en.toLowerCase().includes(q) ||
        g.hubCity.ar.toLowerCase().includes(q) ||
        g.hubCity.en.toLowerCase().includes(q) ||
        g.cities.some((c) => c.ar.toLowerCase().includes(q) || c.en.toLowerCase().includes(q))
    );

    const matchingProducts = allSyriaSearchableProducts
      .filter((item) => {
        if (searchGovFilter !== 'all' && item.governorateId !== searchGovFilter) return false;
        const gov = SYRIAN_GOVERNORATES.find((g) => g.id === item.governorateId);
        const catAr = STORE_CATEGORY_LABELS[item.category].ar.toLowerCase();
        const catEn = STORE_CATEGORY_LABELS[item.category].en.toLowerCase();
        const hay = [
          item.titleAr,
          item.titleEn,
          item.descriptionAr || '',
          item.descriptionEn || '',
          item.storeName,
          item.city || '',
          item.subType || '',
          catAr,
          catEn,
          gov?.name.ar || '',
          gov?.name.en || '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        const aSelected = a.governorateId === selectedGovernorate.id ? 0 : 1;
        const bSelected = b.governorateId === selectedGovernorate.id ? 0 : 1;
        if (aSelected !== bSelected) return aSelected - bSelected;
        const aLive = a.isFlagshipSeed ? 1 : 0;
        const bLive = b.isFlagshipSeed ? 1 : 0;
        return aLive - bLive;
      });

    return { matchingGovs, matchingProducts };
  }, [allSyriaSearchableProducts, searchTerm, searchGovFilter, selectedGovernorate.id]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = allProductsInSelection.filter((item) => {
      if (selectedStoreFilter !== 'all' && item.storeId !== selectedStoreFilter) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (showAudienceTabs && selectedAudience !== 'all') {
        if (item.audience && item.audience !== 'unisex' && item.audience !== selectedAudience) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.titleAr.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.storeName.toLowerCase().includes(q) ||
        (item.descriptionAr || '').toLowerCase().includes(q) ||
        (item.descriptionEn || '').toLowerCase().includes(q) ||
        STORE_CATEGORY_LABELS[item.category].ar.toLowerCase().includes(q) ||
        STORE_CATEGORY_LABELS[item.category].en.toLowerCase().includes(q)
      );
    });

    if (sortOrder === 'price_asc') {
      return [...list].sort((a, b) => a.priceUSD - b.priceUSD);
    }
    if (sortOrder === 'price_desc') {
      return [...list].sort((a, b) => b.priceUSD - a.priceUSD);
    }
    return list;
  }, [
    allProductsInSelection,
    selectedStoreFilter,
    selectedCategory,
    showAudienceTabs,
    selectedAudience,
    searchTerm,
    sortOrder,
  ]);

  const handleEnterGovernorate = (id: string) => {
    const gov = SYRIAN_GOVERNORATES.find((g) => g.id === id);
    onSelectGovernorate(id);
    setSelectedCityObj(null);
    setSelectedStoreFilter('all');
    setSelectedCategory('all');
    setAudience('all');
    setDrillLevel(gov && gov.cities.length === 0 ? 'city_stores' : 'cities');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterCity = (cityObj: LocalizedText | null) => {
    setSelectedCityObj(cityObj);
    setSelectedStoreFilter('all');
    setSelectedCategory('all');
    setAudience('all');
    setDrillLevel('city_stores');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChooseCategory = (cat: GiftCategoryFilter) => {
    setSelectedCategory(cat);
    setAudience('all');
  };

  const handleQuickOpenDivision = (cat: GiftCategoryFilter) => {
    setSelectedCityObj(null);
    setSelectedStoreFilter('all');
    setSelectedCategory(cat);
    setAudience('all');
    setDrillLevel('city_stores');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollGovernorateStrip = (direction: 'prev' | 'next') => {
    if (!stripRef.current) return;
    const distance = 260;
    const delta =
      lang === 'ar'
        ? direction === 'next'
          ? -distance
          : distance
        : direction === 'next'
          ? distance
          : -distance;
    stripRef.current.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const ForwardArrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;
  const CardChevron = lang === 'ar' ? ChevronLeft : ChevronRight;

  return (
    <div className="bg-[#F3F6F4] pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-2 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#16241E]">
            <MapPin className="w-4 h-4 text-[#0D5D43] shrink-0" aria-hidden="true" />
            <span className="text-[#42544C] font-medium">{t.hero.locationPrompt}</span>
            <div className="relative inline-flex items-center">
              <select
                aria-label={t.hero.chooseGov}
                value={selectedGovernorate.id}
                onChange={(e) => handleEnterGovernorate(e.target.value)}
                className="appearance-none bg-transparent font-bold text-[#0D5D43] pe-5 ps-1 py-0.5 cursor-pointer focus:outline-none"
              >
                {SYRIAN_GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name[lang]}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#0D5D43] absolute end-0 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="inline-flex items-center bg-[#E4ECE7] p-1 rounded-full border border-[#D4E0D8] shrink-0">
            <button
              type="button"
              onClick={() => {
                if (lang !== 'ar') onToggleLang();
              }}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                lang === 'ar' ? 'bg-[#0D5D43] text-white shadow-xs' : 'text-[#42544C] hover:text-[#16241E]'
              }`}
            >
              العربية
            </button>
            <button
              type="button"
              onClick={() => {
                if (lang !== 'en') onToggleLang();
              }}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                lang === 'en' ? 'bg-white text-[#16241E] shadow-xs' : 'text-[#42544C] hover:text-[#16241E]'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="space-y-3 pt-1">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!searchTerm.trim()) {
                  setDrillLevel('city_stores');
                }
              }}
              className="flex items-center gap-2 bg-white border-2 border-[#0D5D43]/40 focus-within:border-[#0D5D43] rounded-2xl px-4 py-2.5 shadow-sm"
            >
              <Search className="w-4 h-4 text-[#0D5D43] shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'ابحث في جميع المحافظات: ورد، عطور، حلويات، ساعات، ملابس، أو اسم المحافظة أو المتجر...'
                    : 'Search across Syria: flowers, perfumes, sweets, watches, stores, or governorate...'
                }
                className="flex-1 text-sm text-[#16241E] bg-transparent focus:outline-none"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSearchGovFilter('all');
                    searchInputRef.current?.focus();
                  }}
                  aria-label={lang === 'ar' ? 'مسح البحث' : 'Clear search'}
                  className="p-1 text-[#5A6B63] hover:text-[#16241E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSearchGovFilter('all');
                  onCloseSearch();
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-[#F3F6F4] text-[#42544C] hover:text-[#16241E] rounded-xl cursor-pointer whitespace-nowrap"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#5A6B63] me-1">
                {lang === 'ar' ? 'بحث سريع:' : 'Quick search:'}
              </span>
              {(lang === 'ar'
                ? ['ورد', 'عطور', 'بقلاوة', 'ساعات', 'ملابس', 'دمشق', 'حلب']
                : ['Flowers', 'Perfumes', 'Baklava', 'Watches', 'Fashion', 'Damascus', 'Aleppo']
              ).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSearchTerm(chip)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    searchTerm.trim().toLowerCase() === chip.toLowerCase()
                      ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                      : 'bg-white text-[#0D5D43] border-[#DCE5DF] hover:border-[#0D5D43]'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            {searchTerm.trim().length > 0 && (
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E6ECE8]">
                  <div className="text-xs sm:text-sm font-bold text-[#16241E]">
                    {lang === 'ar'
                      ? `نتائج البحث عن "${searchTerm.trim()}" (${universalSearchResults.matchingProducts.length} هدية)`
                      : `Search results for "${searchTerm.trim()}" (${universalSearchResults.matchingProducts.length} gifts)`}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSearchGovFilter('all')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        searchGovFilter === 'all'
                          ? 'bg-[#0D5D43] text-white'
                          : 'bg-[#F3F6F4] text-[#42544C]'
                      }`}
                    >
                      {lang === 'ar' ? 'كل المحافظات' : 'All Syria'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchGovFilter(selectedGovernorate.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        searchGovFilter === selectedGovernorate.id
                          ? 'bg-[#0D5D43] text-white'
                          : 'bg-[#F3F6F4] text-[#42544C]'
                      }`}
                    >
                      {selectedGovernorate.name[lang]}
                    </button>
                  </div>
                </div>

                {universalSearchResults.matchingGovs.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-[#5A6B63]">
                      {lang === 'ar' ? 'المحافظات المطابقة:' : 'Matching governorates:'}
                    </span>
                    {universalSearchResults.matchingGovs.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          handleEnterGovernorate(g.id);
                          onCloseSearch();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EAF4EE] text-[#0D5D43] text-xs font-bold hover:bg-[#D5E6DD] cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        <span>{g.name[lang]}</span>
                      </button>
                    ))}
                  </div>
                )}

                {universalSearchResults.matchingProducts.length === 0 ? (
                  <div className="py-8 text-center text-xs sm:text-sm text-[#5A6B63]">
                    {lang === 'ar'
                      ? 'لم يتم العثور على نتائج مطابقة. جرّب كلمة أخرى مثل: ورد، عطور، بقلاوة، ساعات، ملابس.'
                      : 'No matching gifts found. Try another keyword like flowers, perfumes, baklava, watches.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[520px] overflow-y-auto pe-1">
                    {universalSearchResults.matchingProducts.slice(0, 24).map((product) => {
                      const prodGov =
                        SYRIAN_GOVERNORATES.find((g) => g.id === product.governorateId) ||
                        selectedGovernorate;
                      const prodStoreCfg = getEffectiveStorePublicConfig(
                        product.storeId,
                        product.storeName,
                        storePublicMap
                      );
                      const prodOpenStatus = getStoreOpenStatus(prodStoreCfg);
                      const prodWhatsApp = buildWhatsAppHref(
                        prodStoreCfg.whatsappNumber,
                        lang === 'ar'
                          ? `مرحباً ${product.storeName}، أستفسر عن "${product.titleAr}" عبر سريانا كادو`
                          : `Hello ${product.storeName}, inquiring about "${product.titleEn}" via Syriana Cadeau`
                      );
                      const hasSizes = Boolean(product.sizes && product.sizes.length > 0);
                      const chosenSize = hasSizes
                        ? selectedSizes[product.productId] || product.sizes![0]
                        : undefined;
                      const isOutOfStock = Boolean(
                        product.outOfStock ||
                          (typeof product.stockQty === 'number' && product.stockQty === 0)
                      );
                      const hasOffer = Boolean(
                        product.originalPriceUSD && product.originalPriceUSD > product.priceUSD
                      );
                      const discountPct = hasOffer
                        ? Math.round(
                            ((product.originalPriceUSD! - product.priceUSD) /
                              product.originalPriceUSD!) *
                              100
                          )
                        : 0;

                      return (
                        <article
                          key={`search-${product.productId}`}
                          className="bg-[#FAFCFB] border border-[#DCE5DF] rounded-xl overflow-hidden flex flex-col justify-between"
                        >
                          <div className="flex gap-3 p-3">
                            <div className="relative w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[#E3EDE7]">
                              <img
                                src={product.imageUrl || HERO_IMAGE}
                                alt={lang === 'ar' ? product.titleAr : product.titleEn}
                                referrerPolicy="no-referrer"
                                onError={handleImgFallback}
                                className={`w-full h-full object-cover ${
                                  isOutOfStock ? 'opacity-60 grayscale-[35%]' : ''
                                }`}
                              />
                              {isOutOfStock ? (
                                <span className="absolute inset-x-0 bottom-0 bg-[#9F1239]/90 text-white text-[9px] font-bold text-center py-0.5">
                                  {lang === 'ar' ? 'نفذت الكمية' : 'Out of Stock'}
                                </span>
                              ) : hasOffer ? (
                                <span className="absolute top-1 start-1 px-1.5 py-0.5 rounded bg-[#C4922A] text-white text-[9px] font-bold tabular-nums">
                                  -{discountPct}%
                                </span>
                              ) : null}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1 text-[10px] font-bold text-[#0D5D43]">
                                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">
                                  {prodGov.name[lang]} · {product.city || prodGov.name[lang]}
                                </span>
                              </div>
                              <h3 className="text-xs sm:text-sm font-bold text-[#16241E] line-clamp-2">
                                {lang === 'ar' ? product.titleAr : product.titleEn}
                              </h3>
                              <p className="text-[11px] text-[#5A6B63] truncate">
                                {product.storeName} ·{' '}
                                <span
                                  className={
                                    prodOpenStatus.isOpen
                                      ? 'text-[#0D5D43] font-semibold'
                                      : 'text-[#B45309] font-semibold'
                                  }
                                >
                                  {lang === 'ar'
                                    ? prodOpenStatus.isOpen
                                      ? 'مفتوح'
                                      : 'مغلق'
                                    : prodOpenStatus.isOpen
                                      ? 'Open'
                                      : 'Closed'}
                                </span>
                              </p>
                              {hasSizes && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {product.sizes!.slice(0, 5).map((sz) => {
                                    const activeSz = chosenSize === sz;
                                    return (
                                      <button
                                        key={sz}
                                        type="button"
                                        disabled={isOutOfStock}
                                        onClick={() =>
                                          setSelectedSizes((prev) => ({
                                            ...prev,
                                            [product.productId]: sz,
                                          }))
                                        }
                                        className={`px-1.5 py-0.5 text-[10px] font-bold rounded border cursor-pointer tabular-nums disabled:opacity-50 ${
                                          activeSz
                                            ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                                            : 'bg-white text-[#16241E] border-[#DCE5DF]'
                                        }`}
                                      >
                                        {sz}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="px-3 pb-3 pt-2 border-t border-[#E6ECE8] flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
                              <span className="text-sm font-bold text-[#0D5D43]">
                                {formatMoney(product.priceUSD, currency, lang)}
                              </span>
                              {hasOffer && (
                                <span className="text-[11px] text-[#84958D] line-through">
                                  {formatMoney(product.originalPriceUSD!, currency, lang)}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <a
                                href={prodWhatsApp}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={
                                  lang === 'ar' ? 'تواصل واتساب مع المتجر' : 'WhatsApp Store'
                                }
                                className="p-1.5 rounded-lg border border-[#DCE5DF] text-[#0D5D43] hover:bg-[#EAF4EE] transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              </a>
                              <button
                                type="button"
                                disabled={isOutOfStock}
                                onClick={() => {
                                  if (product.governorateId !== selectedGovernorate.id) {
                                    onSelectGovernorate(product.governorateId);
                                  }
                                  onAddToBag(product, chosenSize);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg hover:bg-[#094733] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                              >
                                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  {isOutOfStock
                                    ? lang === 'ar'
                                      ? 'نفذت الكمية'
                                      : 'Out of Stock'
                                    : t.steps.buyNow}
                                </span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {drillLevel === 'governorates' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8 pt-2">
          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#177A59] via-[#0D5D43] to-[#083E2C] text-white shadow-[0_14px_38px_rgba(13,93,67,0.20)]">
            <div
              className="absolute inset-0 pointer-events-none opacity-45"
              style={{
                background:
                  'radial-gradient(circle at 22% 55%, rgba(167, 232, 200, 0.24), transparent 55%)',
              }}
            />
            <div className="relative p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
              <div className="lg:col-span-7 space-y-3.5">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold">
                  <Heart
                    className="w-4 h-4 fill-[#E2B448] text-[#E2B448] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="bg-gradient-to-l from-[#F9E7A2] via-[#DCAC3F] to-[#8FD8B5] bg-clip-text text-transparent">
                    {t.hero.kicker}
                  </span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.18] bg-gradient-to-l from-[#FBF0BA] via-[#E1AD3A] to-[#8CD4B0] bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(6,44,31,0.55)] text-balance">
                  {t.hero.title}
                </h1>

                <p className="text-sm sm:text-base text-[#E2F2EA] font-medium">
                  {t.hero.subtitle}
                </p>

                <p className="text-xs text-[#C6E2D4] max-w-xl leading-relaxed">
                  {t.hero.closing}
                </p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleQuickOpenDivision('all')}
                    className={`inline-flex items-center gap-2.5 px-6 py-3 text-sm font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                      lang === 'en'
                        ? 'bg-white text-[#0D5D43] hover:bg-[#EDF4F0] shadow-md'
                        : 'border border-white/85 bg-[#0D5D43]/40 text-white hover:bg-white hover:text-[#0D5D43]'
                    }`}
                  >
                    <span>{t.hero.primaryCta}</span>
                    <ForwardArrow className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative rounded-2xl overflow-hidden bg-[#0A4A35] border border-white/15 shadow-2xl aspect-[4/3] lg:aspect-[16/11]">
                  <img
                    src={HERO_IMAGE}
                    alt={t.brand}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#083E2C]/45 via-transparent to-transparent pointer-events-none" />
                </div>
              </div>
            </div>
          </section>

          <section ref={govSectionRef} id="governorates-step" className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16241E]">
                {t.steps.step1}
              </h2>

              <div className="flex items-center gap-2">
                {!showAll14Grid && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollGovernorateStrip('prev')}
                      aria-label={lang === 'ar' ? 'السابق' : 'Scroll back'}
                      className="w-8 h-8 rounded-full bg-white border border-[#DCE5DF] text-[#0D5D43] hover:border-[#0D5D43] flex items-center justify-center cursor-pointer shadow-sm transition-all"
                    >
                      <BackArrow className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollGovernorateStrip('next')}
                      aria-label={lang === 'ar' ? 'التالي' : 'Scroll forward'}
                      className="w-8 h-8 rounded-full bg-white border border-[#DCE5DF] text-[#0D5D43] hover:border-[#0D5D43] flex items-center justify-center cursor-pointer shadow-sm transition-all"
                    >
                      <ForwardArrow className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowAll14Grid((prev) => !prev)}
                  className="text-xs sm:text-sm font-semibold text-[#42544C] hover:text-[#0D5D43] cursor-pointer whitespace-nowrap"
                >
                  {showAll14Grid ? t.steps.showStrip : t.steps.showAll14}
                </button>
              </div>
            </div>

            <div className="relative group/carousel">
              {!showAll14Grid && (
                <>
                  <button
                    type="button"
                    onClick={() => scrollGovernorateStrip(lang === 'ar' ? 'next' : 'prev')}
                    aria-label={lang === 'ar' ? 'المحافظات السابقة' : 'Previous governorates'}
                    className="absolute -start-3.5 sm:-start-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 border border-[#0D5D43]/20 shadow-xl text-[#0D5D43] hover:bg-[#0D5D43] hover:text-white flex items-center justify-center cursor-pointer transition-all opacity-80 group-hover/carousel:opacity-100 hidden sm:flex"
                  >
                    <BackArrow className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollGovernorateStrip(lang === 'ar' ? 'prev' : 'next')}
                    aria-label={lang === 'ar' ? 'المحافظات التالية' : 'Next governorates'}
                    className="absolute -end-3.5 sm:-end-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 border border-[#0D5D43]/20 shadow-xl text-[#0D5D43] hover:bg-[#0D5D43] hover:text-white flex items-center justify-center cursor-pointer transition-all opacity-80 group-hover/carousel:opacity-100 hidden sm:flex"
                  >
                    <ForwardArrow className="w-5 h-5" />
                  </button>
                </>
              )}

              <div
                ref={stripRef}
                tabIndex={0}
                role="region"
                aria-label={lang === 'ar' ? 'شريط المحافظات الأربع عشرة' : '14 Governorates Carousel'}
                onScroll={handleStripScroll}
                onMouseDown={handleCarouselMouseDown}
                onMouseMove={handleCarouselMouseMove}
                onMouseUp={handleCarouselMouseUp}
                onMouseLeave={handleCarouselMouseUp}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    scrollGovernorateStrip(lang === 'ar' ? 'prev' : 'next');
                  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    scrollGovernorateStrip(lang === 'ar' ? 'next' : 'prev');
                  }
                }}
                className={
                  showAll14Grid
                    ? 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5 outline-none'
                    : 'flex gap-3.5 overflow-x-auto no-scrollbar scroll-smooth pb-3 pt-1 snap-x touch-pan-x select-none cursor-grab active:cursor-grabbing outline-none focus:ring-2 focus:ring-[#0D5D43]/40 rounded-2xl'
                }
              >
                {SYRIAN_GOVERNORATES.map((gov, idx) => {
                  const isSelected = gov.id === selectedGovernorate.id;
                  return (
                    <button
                      key={gov.id}
                      type="button"
                      onClick={() => handleEnterGovernorate(gov.id)}
                      className={`group relative bg-white rounded-2xl overflow-hidden border text-start transition-all duration-300 hover:-translate-y-1 cursor-pointer shrink-0 ${
                        showAll14Grid ? 'w-full' : 'w-[162px] sm:w-[196px] snap-start'
                      } ${
                        isSelected
                          ? 'border-2 border-[#0D5D43] ring-4 ring-[#C5A059]/30 shadow-[0_10px_30px_rgba(13,93,67,0.18)] bg-gradient-to-b from-[#F1F7F4] to-white scale-[1.02]'
                          : 'border-[#E2EAE5] hover:border-[#0D5D43]/60 shadow-[0_4px_14px_rgba(13,93,67,0.05)]'
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-2.5 start-2.5 z-10 bg-[#0D5D43] text-[#F9F6F0] text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full shadow-md flex items-center gap-1 border border-[#C5A059]/40">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C5A059] animate-pulse" />
                          <span>{lang === 'ar' ? 'المحافظة الحالية' : 'Active'}</span>
                        </div>
                      )}
                      <div className="aspect-[16/10] bg-gradient-to-br from-[#E3EDE7] to-[#D0E2D9] overflow-hidden pointer-events-none relative">
                        <div className="absolute inset-0 bg-[#0D5D43]/5 animate-pulse" />
                        <img
                          src={gov.landmarkImage}
                          alt={gov.name[lang]}
                          loading={idx < 3 ? 'eager' : 'lazy'}
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={handleImgFallback}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 relative z-10"
                        />
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white pointer-events-none">
                        <span className="text-sm sm:text-base font-bold text-[#16241E] group-hover:text-[#0D5D43] truncate">
                          {gov.name[lang]}
                        </span>
                        <CardChevron
                          className="w-4 h-4 text-[#5A6B63] group-hover:text-[#0D5D43] shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {!showAll14Grid && (
                <div className="flex items-center justify-between px-1 pt-1">
                  <div className="text-xs font-medium text-[#5A6B63] flex items-center gap-1.5">
                    <span>{lang === 'ar' ? 'اسحب استعراضاً للمحافظات الأربع عشرة' : 'Swipe or drag to explore 14 governorates'}</span>
                  </div>
                  <div className="w-32 sm:w-48 h-1.5 bg-[#DCE5DF] rounded-full overflow-hidden relative shadow-inner">
                    <div
                      className="absolute top-0 bottom-0 bg-gradient-to-r from-[#0D5D43] to-[#C5A059] rounded-full transition-all duration-150"
                      style={{
                        width: '35%',
                        [lang === 'ar' ? 'right' : 'left']: `${(scrollProgress / 100) * 65}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16241E]">
                {t.steps.giftsHeading}
              </h2>
              <button
                type="button"
                onClick={() => handleQuickOpenDivision('all')}
                className="text-xs sm:text-sm font-semibold text-[#0D5D43] hover:underline cursor-pointer whitespace-nowrap"
              >
                {lang === 'ar'
                  ? `عرض المتاجر في ${selectedGovernorate.name.ar}`
                  : `Browse stores in ${selectedGovernorate.name.en}`}
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-10 gap-3 sm:gap-4">
              {HOMEPAGE_DIVISION_TILES.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleQuickOpenDivision(tile.category)}
                  className="group text-center space-y-2 cursor-pointer"
                >
                  <div className="aspect-square rounded-2xl overflow-hidden bg-[#E3EDE7] border border-[#DCE6DF] group-hover:border-[#0D5D43] transition-all duration-200 group-hover:-translate-y-0.5 shadow-[0_3px_12px_rgba(13,93,67,0.04)]">
                    <img
                      src={tile.image}
                      alt={tile.label[lang]}
                      referrerPolicy="no-referrer"
                      onError={handleImgFallback}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-[#16241E] group-hover:text-[#0D5D43] leading-snug">
                    {tile.label[lang]}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Independent Restaurants & Cafés Section */}
          <section className="space-y-6 pt-2 border-t border-[#DCE5DF]/80">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0D5D43]/10 text-[#0D5D43] text-xs font-bold mb-2">
                  <span>🍽️</span>
                  <span>{lang === 'ar' ? 'أطايب وضيافة سوريا' : 'Syrian Dining & Hospitality'}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#16241E]">
                  {lang === 'ar' ? 'المطاعم والكافيهات وحلويات الضيافة' : 'Restaurants & Cafés'}
                </h2>
                <p className="text-sm text-[#5A6B63] mt-1">
                  {lang === 'ar'
                    ? 'أشهر المطاعم، المقاهي التراثية، ومتاجر الحلويات الراقية للتوصيل المباشر'
                    : 'Curated restaurants, heritage cafés, and gourmet sweets stores for direct delivery'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleQuickOpenDivision('restaurants')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D5D43] text-white hover:bg-[#084531] text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <span>{lang === 'ar' ? 'استكشف المطاعم والكافيهات' : 'Explore restaurants & cafés'}</span>
                <ForwardArrow className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 touch-pan-x">
              {[
                { id: 'all', label: { ar: 'الكل', en: 'All' } },
                { id: 'restaurant', label: { ar: 'مطاعم', en: 'Restaurants' } },
                { id: 'cafe', label: { ar: 'كافيهات', en: 'Cafés' } },
                { id: 'sweets', label: { ar: 'حلويات', en: 'Sweets' } },
                { id: 'syrian_meals', label: { ar: 'وجبات سورية', en: 'Syrian Meals' } },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRcTab(tab.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    rcTab === tab.id
                      ? 'bg-[#0D5D43] text-white shadow-sm ring-1 ring-[#0D5D43]/30'
                      : 'bg-white border border-[#DCE5DF] text-[#42544C] hover:bg-[#EDF4F0]'
                  }`}
                >
                  {tab.label[lang]}
                </button>
              ))}
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURED_RESTAURANTS_CAFES.filter((item) => rcTab === 'all' || item.category === rcTab).map((rc) => (
                <div
                  key={rc.id}
                  className="group bg-white rounded-2xl overflow-hidden border border-[#DCE5DF] hover:border-[#0D5D43] shadow-[0_4px_16px_rgba(13,93,67,0.05)] transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/10] bg-[#E3EDE7] overflow-hidden relative">
                      <div className="absolute top-3 start-3 z-10 bg-white/95 backdrop-blur px-2.5 py-1 rounded-full text-[11px] font-bold text-[#0D5D43] shadow-sm flex items-center gap-1.5 border border-[#0D5D43]/20">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>{rc.isOpen ? (lang === 'ar' ? 'مفتوح الآن' : 'Open Now') : (lang === 'ar' ? 'مغلق' : 'Closed')}</span>
                      </div>
                      <div className="absolute top-3 end-3 z-10 bg-[#16241E]/85 backdrop-blur text-[#F9F6F0] text-[11px] font-semibold px-2 py-1 rounded-lg">
                        ⭐ {rc.rating}
                      </div>
                      <img
                        src={rc.image}
                        alt={rc.name[lang]}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={handleImgFallback}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    <div className="p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-[#5A6B63]">
                        <span className="font-semibold text-[#0D5D43] bg-[#E3EDE7] px-2 py-0.5 rounded-md">
                          {rc.governorateName[lang]}
                        </span>
                        <span>⏰ {rc.hours[lang]}</span>
                      </div>

                      <h3 className="font-display text-base sm:text-lg font-bold text-[#16241E] group-hover:text-[#0D5D43] transition-colors">
                        {rc.name[lang]}
                      </h3>

                      <p className="text-xs sm:text-sm text-[#5A6B63] leading-relaxed line-clamp-2">
                        {rc.description[lang]}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 pt-0 flex items-center justify-between gap-3 border-t border-[#F0F4F2] mt-2">
                    <span className="text-[11px] font-semibold text-[#C4922A] bg-[#FDF8F0] px-2.5 py-1 rounded-lg border border-[#C5A059]/30">
                      {rc.badge[lang]}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuickOpenDivision('restaurants')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EDF4F0] text-[#0D5D43] hover:bg-[#0D5D43] hover:text-white text-xs font-bold transition-all cursor-pointer"
                    >
                      <span>{lang === 'ar' ? 'عرض المطعم' : 'View restaurant'}</span>
                      <ForwardArrow className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Explanatory Notice */}
            <div className="bg-[#EDF4F0] border border-[#0D5D43]/20 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-[#0D5D43] text-white flex items-center justify-center shrink-0 font-bold text-sm shadow">
                ℹ️
              </div>
              <div className="space-y-1 text-xs sm:text-sm text-[#16241E] leading-relaxed">
                <p className="font-bold text-[#0D5D43]">
                  {lang === 'ar' ? 'سياسة التوصيل المباشر من المتاجر والمطاعم' : 'Direct Store & Restaurant Delivery Policy'}
                </p>
                <p className="text-[#42544C]">
                  {lang === 'ar'
                    ? 'نحن وسيط تجاري بين البائع والعميل؛ حيث يقوم صاحب كل مطعم أو متجر بتوصيل طلباتك وطعامك الطازج مباشرة وبأعلى معايير العناية. يحق للعميل طلب منتجات أو وجبات من متجر واحد فقط لكل عملية دفع لضمان أسرع وقت توصيل.'
                    : 'We are a marketplace intermediary: each restaurant or store owner directly delivers fresh orders with utmost care. Customers may order from one single store per checkout to ensure lightning-fast delivery.'}
                </p>
              </div>
            </div>
          </section>

          {/* Below-the-fold Editorial Storytelling & Marketplace Showcase */}
          <section className="pt-4 space-y-6 border-t border-[#DCE5DF]/80">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#C4922A] tracking-wide">
                  {lang === 'ar' ? 'تجربة الإهداء المتكاملة' : 'Curated Gifting Experience'}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#16241E] mt-1">
                  {lang === 'ar'
                    ? 'تفاصيل تصنع الفرق في كل مناسبة'
                    : 'Every Detail Crafted for Memorable Moments'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleQuickOpenDivision('all')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0D5D43] hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                <span>
                  {lang === 'ar'
                    ? `استكشف هدايا ${selectedGovernorate.name.ar}`
                    : `Explore ${selectedGovernorate.name.en} Gifts`}
                </span>
                <ForwardArrow className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <article className="group bg-white rounded-2xl overflow-hidden border border-[#DCE5DF] shadow-[0_6px_22px_rgba(13,93,67,0.06)] flex flex-col justify-between">
                <div>
                  <div className="aspect-[16/10] bg-[#E3EDE7] overflow-hidden relative">
                    <img
                      src={EDITORIAL_CELEBRATION_IMAGE}
                      alt={lang === 'ar' ? 'توصيل في الموعد المحدد' : 'Scheduled family celebrations'}
                      referrerPolicy="no-referrer"
                      onError={handleImgFallback}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#083E2C]/65 via-transparent to-transparent" />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0D5D43]">
                      <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'ar' ? 'حجز الموعد حتى ٧ أيام قادمة' : 'Schedule Up to 7 Days Ahead'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#16241E]">
                      {lang === 'ar'
                        ? 'توصيل فوري أو حجز مسبق لمناسباتكم'
                        : 'Same-Day Express or Future Occasion Dates'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5A6B63] leading-relaxed">
                      {lang === 'ar'
                        ? 'اختر التوصيل خلال ساعات اليوم أو حدد تاريخاً وساعة مناسبة بعد يوم إلى أسبوع ليحضر المتجر هديتك بإتقان.'
                        : 'Deliver within hours today or reserve a specific date and time slot 1 to 7 days ahead for milestone celebrations.'}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => handleQuickOpenDivision('all')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5D43] hover:text-[#083E2C] cursor-pointer"
                  >
                    <span>{lang === 'ar' ? 'ابدأ اختيار الهدية' : 'Browse Gifts Now'}</span>
                    <ForwardArrow className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>

              <article className="group bg-white rounded-2xl overflow-hidden border border-[#DCE5DF] shadow-[0_6px_22px_rgba(13,93,67,0.06)] flex flex-col justify-between">
                <div>
                  <div className="aspect-[16/10] bg-[#E3EDE7] overflow-hidden relative">
                    <img
                      src={EDITORIAL_WRAPPING_IMAGE}
                      alt={lang === 'ar' ? 'تغليف فاخر وإضافات خاصة' : 'Artisan gift wrapping'}
                      referrerPolicy="no-referrer"
                      onError={handleImgFallback}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#083E2C]/65 via-transparent to-transparent" />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#C4922A]">
                      <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'ar' ? 'تغليف خاص · زوائد وإضافات' : 'Gift Wrap · Custom Additionals'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#16241E]">
                      {lang === 'ar'
                        ? 'تغليف متاجر مخصص وتواصل مباشر عبر واتساب'
                        : 'Boutique Wrapping & Direct WhatsApp Coordination'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5A6B63] leading-relaxed">
                      {lang === 'ar'
                        ? 'أضف التغليف المجاني أو الفاخر وزوائد المتجر المختارة، أو راسل المتجر مباشرة عبر واتساب لتنسيق التفاصيل قبل إتمام الطلب.'
                        : 'Select store gift wrapping and curated add-ons before checkout, or message the boutique directly on WhatsApp for custom touches.'}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => handleQuickOpenDivision('gifts_antiques')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5D43] hover:text-[#083E2C] cursor-pointer"
                  >
                    <span>{lang === 'ar' ? 'تصفح الهدايا والزهور' : 'View Florals & Gifts'}</span>
                    <ForwardArrow className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>

              <article className="group bg-white rounded-2xl overflow-hidden border border-[#DCE5DF] shadow-[0_6px_22px_rgba(13,93,67,0.06)] flex flex-col justify-between">
                <div>
                  <div className="aspect-[16/10] bg-[#E3EDE7] overflow-hidden relative">
                    <img
                      src={EDITORIAL_HAMPER_IMAGE}
                      alt={lang === 'ar' ? 'ضيافة دمشقية وسلال فاخرة' : 'Syrian sweets & hampers'}
                      referrerPolicy="no-referrer"
                      onError={handleImgFallback}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#083E2C]/65 via-transparent to-transparent" />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0D5D43]">
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'ar' ? 'وساطة موثوقة وتوصيل من المتجر' : 'Trusted Intermediary Marketplace'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#16241E]">
                      {lang === 'ar'
                        ? 'حلويات حلبية وأطباق ضيافة مباشرة من المتجر'
                        : 'Authentic Sweets & Hampers Direct From Store'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5A6B63] leading-relaxed">
                      {lang === 'ar'
                        ? 'سريانا كادو وسيط موثوق بينك وبين المتاجر المحلية: تطلب من متجر واحد في كل طلب ليجهزه المتجر ويوصله مباشرة لأحبتك.'
                        : 'Syriana Cadeau connects you directly with verified local shops: each checkout serves one store so the merchant prepares and delivers personally.'}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => handleQuickOpenDivision('restaurants')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5D43] hover:text-[#083E2C] cursor-pointer"
                  >
                    <span>{lang === 'ar' ? 'تصفح الحلويات والضيافة' : 'Explore Sweets & Feasts'}</span>
                    <ForwardArrow className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            </div>
          </section>

          {/* Trusted Intermediary Model & Direct Store Fulfillment */}
          <section className="rounded-[24px] bg-[#0B4B36] text-white p-6 sm:p-8 shadow-[0_12px_30px_rgba(13,93,67,0.16)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-2">
                <div className="text-xs font-bold text-[#E2B448]">
                  {lang === 'ar' ? 'آلية الطلب والتوصيل المعتمدة' : 'How Our Marketplace Works'}
                </div>
                <h2 className="font-display text-2xl font-bold leading-snug">
                  {lang === 'ar'
                    ? 'وسيط بين البائع والمشتري · كل متجر يوصّل طلباته مباشرة'
                    : 'Trusted Bridge Between Buyer & Verified Local Boutiques'}
                </h2>
                <p className="text-xs sm:text-sm text-[#D6EDE2] leading-relaxed">
                  {lang === 'ar'
                    ? 'نحن لسنا شركة توصيل مجمّعة؛ طلبك يذهب مباشرة للمتجر المختار لضمان الجودة والسرعة، ويمكنك الطلب من متجر آخر في عملية مستقلة.'
                    : 'Each order goes straight to a single chosen boutique so that merchant handles fresh preparation and direct doorstep delivery.'}
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#F9E7A2]">
                    {lang === 'ar' ? '٠١. متجر واحد لكل طلب' : '01. Single-Store Cart'}
                  </div>
                  <p className="text-xs text-[#E2F2EA] leading-relaxed">
                    {lang === 'ar'
                      ? 'اجمع هداياك وإضافاتك من متجر واحد وأكمل الطلب، ثم اطلب من متجر ثانٍ بكل سهولة.'
                      : 'Complete checkout with one store at a time, then freely place another order elsewhere.'}
                  </p>
                </div>
                <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#F9E7A2]">
                    {lang === 'ar' ? '٠٢. ساعات عمل حية' : '02. Live Store Hours'}
                  </div>
                  <p className="text-xs text-[#E2F2EA] leading-relaxed">
                    {lang === 'ar'
                      ? 'تظهر حالة المتجر (مفتوح أو مغلق) بتوقيت دمشق لتحديد وقت توصيل مناسب لليوم أو للأيام القادمة.'
                      : 'Live Damascus open/closed indicators ensure you pick the ideal same-day or scheduled slot.'}
                  </p>
                </div>
                <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#F9E7A2]">
                    {lang === 'ar' ? '٠٣. إثبات تسليم موثق' : '03. Verified Handover'}
                  </div>
                  <p className="text-xs text-[#E2F2EA] leading-relaxed">
                    {lang === 'ar'
                      ? 'يتابع الموظفون والمنصة تنفيذ المتجر للطلب حتى يظهر تأكيد التسليم في حسابك.'
                      : 'Our team tracks every order until the merchant marks your gift delivered to family.'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Featured Verified Boutiques in Selected Governorate */}
          {storesInCurrentCity.length > 0 && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16241E]">
                    {lang === 'ar'
                      ? `متاجر معتمدة في ${selectedGovernorate.name.ar}`
                      : `Verified Boutiques in ${selectedGovernorate.name.en}`}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5A6B63]">
                    {lang === 'ar'
                      ? 'تحقق من أوقات الدوام الحالية بتوقيت دمشق أو تواصل عبر واتساب قبل إرسال هديتك'
                      : 'Check live Damascus opening hours or chat on WhatsApp before placing your gift order'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickOpenDivision('all')}
                  className="text-xs sm:text-sm font-bold text-[#0D5D43] hover:underline cursor-pointer whitespace-nowrap"
                >
                  {lang === 'ar' ? 'عرض جميع المتاجر' : 'View All Stores'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {storesInCurrentCity.slice(0, 6).map((st) => {
                  const waHref = buildWhatsAppHref(
                    st.pubCfg.whatsappNumber,
                    lang === 'ar'
                      ? `مرحباً ${st.storeName}، أرغب بالتنسيق لطلب هدية عبر سريانا كادو`
                      : `Hello ${st.storeName}, I would like to coordinate a gift order via Syriana Cadeau`
                  );
                  return (
                    <div
                      key={`home-store-${st.storeId}`}
                      className="bg-white border border-[#DCE5DF] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-[0_3px_14px_rgba(13,93,67,0.04)]"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#5A6B63]">
                          <span className="font-bold text-[#0D5D43]">
                            {STORE_CATEGORY_LABELS[st.category][lang]}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 font-bold ${
                              st.openStatus.isOpen ? 'text-[#0D5D43]' : 'text-[#B45309]'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                st.openStatus.isOpen ? 'bg-[#0D5D43]' : 'bg-[#D97706]'
                              }`}
                            />
                            <span>
                              {lang === 'ar'
                                ? st.openStatus.statusLabelAr
                                : st.openStatus.statusLabelEn}
                            </span>
                          </span>
                        </div>

                        <h3 className="font-display text-lg font-bold text-[#16241E] leading-snug">
                          {st.storeName}
                        </h3>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6B63]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#0D5D43]" aria-hidden="true" />
                            <span>{st.city}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {st.pubCfg.giftWrapEnabled
                              ? st.pubCfg.giftWrapType === 'free'
                                ? lang === 'ar'
                                  ? 'تغليف مجاني'
                                  : 'Free Gift Wrap'
                                : lang === 'ar'
                                  ? `تغليف فاخر (${formatMoney(st.pubCfg.giftWrapPriceUSD || 0, currency, lang)})`
                                  : `Gift Wrap (${formatMoney(st.pubCfg.giftWrapPriceUSD || 0, currency, lang)})`
                              : lang === 'ar'
                                ? 'تجهيز قياسي'
                                : 'Standard Packaging'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E6ECE8]">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCityObj(null);
                            setSelectedCategory('all');
                            setAudience('all');
                            setSelectedStoreFilter(st.storeId);
                            setDrillLevel('city_stores');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] cursor-pointer whitespace-nowrap"
                        >
                          <StoreIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lang === 'ar' ? 'دخول المتجر' : 'Browse Store'}</span>
                        </button>

                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#EAF4EE] text-[#0D5D43] rounded-xl hover:bg-[#D5E6DD] whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="pt-2 flex items-center justify-center gap-2 text-xs sm:text-sm text-[#42544C] font-medium">
            <Mail className="w-4 h-4 text-[#0D5D43]" aria-hidden="true" />
            <span>{t.steps.cardNote}</span>
          </div>
        </div>
      )}

      {drillLevel === 'cities' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
          <div className="rounded-[24px] bg-gradient-to-br from-[#177A59] via-[#0D5D43] to-[#083E2C] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center gap-4">
              <img
                src={selectedGovernorate.landmarkImage}
                alt={selectedGovernorate.name[lang]}
                referrerPolicy="no-referrer"
                onError={handleImgFallback}
                className="w-16 h-16 rounded-2xl object-cover border border-white/25 shrink-0"
              />
              <div>
                <button
                  type="button"
                  onClick={() => setDrillLevel('governorates')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D6EDE2] hover:text-white mb-1 cursor-pointer"
                >
                  <BackArrow className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'العودة للرئيسية' : 'Back to Home'}</span>
                </button>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">
                  {lang === 'ar'
                    ? `مدن ومناطق محافظة ${selectedGovernorate.name.ar}`
                    : `Cities & Districts of ${selectedGovernorate.name.en}`}
                </h1>
                <p className="text-xs text-[#D6EDE2] mt-0.5">
                  {selectedGovernorate.hubCity[lang]} ·{' '}
                  <span className="tabular-nums">
                    {selectedGovernorate.etaMinutes} {lang === 'ar' ? 'دقيقة' : 'min'}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleEnterCity(null)}
              className="px-5 py-2.5 text-xs font-bold bg-white text-[#0D5D43] rounded-xl hover:bg-[#EDF4F0] cursor-pointer shrink-0"
            >
              {lang === 'ar'
                ? `عرض كل متاجر ${selectedGovernorate.name.ar}`
                : `All Stores in ${selectedGovernorate.name.en}`}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {selectedGovernorate.cities.map((cityObj) => (
              <button
                key={cityObj.en}
                type="button"
                onClick={() => handleEnterCity(cityObj)}
                className="group bg-white border border-[#DCE5DF] hover:border-[#0D5D43] rounded-2xl p-5 text-start transition-all duration-200 hover:-translate-y-0.5 shadow-xs flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-[#0D5D43]">
                    {selectedGovernorate.name[lang]}
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#16241E] group-hover:text-[#0D5D43]">
                    {cityObj[lang]}
                  </h2>
                  <p className="text-xs text-[#5A6B63]">
                    {lang === 'ar'
                      ? 'متاجر معتمدة · جميع أقسام الهدايا'
                      : 'Verified Stores · All Gift Divisions'}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#E4EFE9] group-hover:bg-[#0D5D43] group-hover:text-white text-[#0D5D43] flex items-center justify-center transition-colors shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {drillLevel === 'city_stores' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => setDrillLevel('governorates')}
                className="font-semibold text-[#5A6B63] hover:text-[#0D5D43] cursor-pointer"
              >
                {t.nav.gifts}
              </button>
              <span className="text-[#A8B8B0]">/</span>
              {selectedGovernorate.cities.length > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setDrillLevel('cities')}
                    className="font-semibold text-[#0D5D43] hover:underline cursor-pointer"
                  >
                    {selectedGovernorate.name[lang]}
                  </button>
                  <span className="text-[#A8B8B0]">/</span>
                  <strong className="text-[#16241E] font-bold">
                    {selectedCityObj ? selectedCityObj[lang] : t.steps.allCities}
                  </strong>
                </>
              ) : (
                <strong className="text-[#0D5D43] font-bold">
                  {selectedGovernorate.name[lang]}
                </strong>
              )}
            </div>

            {selectedGovernorate.cities.length > 0 ? (
              <button
                type="button"
                onClick={() => setDrillLevel('cities')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#E4EFE9] text-[#0D5D43] rounded-xl hover:bg-[#D5E6DD] cursor-pointer"
              >
                <BackArrow className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? `مدن ${selectedGovernorate.name.ar}`
                    : `${selectedGovernorate.name.en} Cities`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDrillLevel('governorates')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#E4EFE9] text-[#0D5D43] rounded-xl hover:bg-[#D5E6DD] cursor-pointer"
              >
                <BackArrow className="w-3.5 h-3.5" />
                <span>{t.nav.gifts}</span>
              </button>
            )}
          </div>

          {selectedGovernorate.cities.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleEnterCity(null)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  selectedCityObj === null
                    ? 'bg-[#0D5D43] text-white'
                    : 'bg-white border border-[#DCE5DF] text-[#42544C]'
                }`}
              >
                {t.steps.allCities}
              </button>
              {selectedGovernorate.cities.map((c) => {
                const active = selectedCityObj?.en === c.en;
                return (
                  <button
                    key={c.en}
                    type="button"
                    onClick={() => handleEnterCity(c)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-[#0D5D43] text-white'
                        : 'bg-white border border-[#DCE5DF] text-[#42544C] hover:border-[#0D5D43]'
                    }`}
                  >
                    {c[lang]}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#16241E]">
                {t.steps.step3}{' '}
                {selectedCityObj ? selectedCityObj[lang] : selectedGovernorate.name[lang]}
              </h2>
              <p className="text-xs sm:text-sm text-[#5A6B63] mt-1">
                {t.steps.onlyInGovNote} <strong>{selectedGovernorate.name[lang]}</strong> ·{' '}
                {selectedGovernorate.dispatchWindow[lang]}
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                aria-label={lang === 'ar' ? 'ترتيب الهدايا' : 'Sort gifts'}
                className="px-3 py-2.5 text-xs font-semibold bg-white border border-[#DCE5DF] rounded-xl text-[#16241E] focus:outline-none focus:border-[#0D5D43] cursor-pointer"
              >
                <option value="recommended">{lang === 'ar' ? 'المختارة لك' : 'Curated'}</option>
                <option value="price_asc">{lang === 'ar' ? 'السعر: الأقل أولاً' : 'Price: Low to High'}</option>
                <option value="price_desc">{lang === 'ar' ? 'السعر: الأعلى أولاً' : 'Price: High to Low'}</option>
              </select>

              <div className="relative flex-1 lg:w-72">
                <Search
                  className="w-4 h-4 text-[#0D5D43] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={lang === 'ar' ? 'ابحث عن هدية أو متجر...' : 'Search gifts or store...'}
                  className="w-full ps-10 pe-4 py-2.5 text-sm bg-white border border-[#DCE5DF] rounded-xl text-[#16241E] focus:outline-none focus:border-[#0D5D43]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
            <button
              type="button"
              onClick={() => handleChooseCategory('all')}
              className={`rounded-2xl p-3 flex flex-col justify-between text-start border transition-all cursor-pointer min-h-[100px] ${
                selectedCategory === 'all'
                  ? 'bg-[#0D5D43] text-white border-[#0D5D43] shadow-md'
                  : 'bg-white text-[#16241E] border-[#DCE5DF] hover:border-[#0D5D43]'
              }`}
            >
              <Gift
                className={`w-5 h-5 ${selectedCategory === 'all' ? 'text-white' : 'text-[#0D5D43]'}`}
              />
              <div>
                <div className="text-xs sm:text-sm font-bold leading-snug">
                  {t.steps.allCategories}
                </div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    selectedCategory === 'all' ? 'text-[#D6EDE2]' : 'text-[#5A6B63]'
                  }`}
                >
                  {lang === 'ar' ? '٩ أقسام' : '9 Divisions'}
                </div>
              </div>
            </button>

            {CATEGORY_CARDS.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleChooseCategory(cat.id)}
                  className={`group relative rounded-2xl overflow-hidden text-start min-h-[100px] flex flex-col justify-end border transition-all cursor-pointer ${
                    active
                      ? 'ring-2 ring-[#0D5D43] border-[#0D5D43] shadow-md'
                      : 'border-[#DCE5DF] hover:border-[#0D5D43]'
                  }`}
                >
                  <img
                    src={cat.image}
                    alt={cat.label[lang]}
                    referrerPolicy="no-referrer"
                    onError={handleImgFallback}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    className={`absolute inset-0 ${
                      active
                        ? 'bg-gradient-to-t from-[#083E2C]/95 via-[#0D5D43]/70 to-transparent'
                        : 'bg-gradient-to-t from-[#083E2C]/90 via-[#0D5D43]/40 to-transparent'
                    }`}
                  />
                  <div className="relative p-2.5 text-white">
                    <div className="text-xs font-bold leading-tight">{cat.label[lang]}</div>
                    <div className="text-[10px] text-[#D6EDE2] line-clamp-1 mt-0.5">
                      {cat.subLabel[lang]}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#0D5D43] flex items-center gap-1.5">
                <StoreIcon className="w-4 h-4" />
                <span>
                  {lang === 'ar'
                    ? `المتاجر المعتمدة في ${
                        selectedCityObj ? selectedCityObj.ar : selectedGovernorate.name.ar
                      } (${storesInCurrentCity.length})`
                    : `Verified Stores in ${
                        selectedCityObj ? selectedCityObj.en : selectedGovernorate.name.en
                      } (${storesInCurrentCity.length})`}
                </span>
              </div>
              <span className="text-[11px] text-[#5A6B63]">
                {lang === 'ar'
                  ? 'يظهر اسم المدينة بجانب كل متجر لمعرفة قربه من منطقتك'
                  : 'Store city shown beside each boutique for proximity clarity'}
              </span>
            </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedStoreFilter('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    selectedStoreFilter === 'all'
                      ? 'bg-[#0D5D43] text-white'
                      : 'bg-[#F3F6F4] text-[#42544C]'
                  }`}
                >
                  {lang === 'ar' ? 'جميع المتاجر' : 'All Stores'}
                </button>
                {storesInCurrentCity.map((st) => (
                  <button
                    key={st.storeId}
                    type="button"
                    onClick={() => setSelectedStoreFilter(st.storeId)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                      selectedStoreFilter === st.storeId
                        ? 'bg-[#0D5D43] text-white'
                        : 'bg-[#F3F6F4] text-[#42544C] hover:bg-[#E4EFE9]'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        st.openStatus.isOpen ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    <span>{st.storeName}</span>
                    <span
                      className={`text-[10px] ${
                        selectedStoreFilter === st.storeId ? 'text-[#D6EDE2]' : 'text-[#0D5D43]'
                      }`}
                    >
                      · {st.city}
                    </span>
                  </button>
                ))}
              </div>

              {selectedStoreDetail && (
                <div className="mt-3 pt-3 border-t border-[#E6ECE8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAFBF9] rounded-xl p-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className="text-[#16241E]">{selectedStoreDetail.storeName}</span>
                      <span aria-hidden="true" className="text-[#A8B8B0]">·</span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          selectedStoreDetail.openStatus.isOpen ? 'text-[#0D5D43]' : 'text-[#B45309]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {lang === 'ar'
                            ? selectedStoreDetail.openStatus.statusLabelAr
                            : selectedStoreDetail.openStatus.statusLabelEn}
                        </span>
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5A6B63]">
                      {lang === 'ar'
                        ? `التوصيل يتم مباشرة من هذا المتجر · ${
                            selectedStoreDetail.pubCfg.giftWrapEnabled
                              ? selectedStoreDetail.pubCfg.giftWrapType === 'free'
                                ? 'تغليف هدايا مجاني'
                                : `تغليف فاخر (${formatMoney(selectedStoreDetail.pubCfg.giftWrapPriceUSD || 0, currency, lang)})`
                              : 'تغليف حسب الطلب'
                          } · متوفر إضافات (Additionals) قبل الدفع`
                        : `Direct fulfillment by this store · ${
                            selectedStoreDetail.pubCfg.giftWrapEnabled
                              ? selectedStoreDetail.pubCfg.giftWrapType === 'free'
                                ? 'Free Gift Wrap'
                                : `Luxury Gift Wrap (${formatMoney(selectedStoreDetail.pubCfg.giftWrapPriceUSD || 0, currency, lang)})`
                              : 'Standard Packaging'
                          } · Custom Additionals available at checkout`}
                    </p>
                  </div>

                  <a
                    href={buildWhatsAppHref(
                      selectedStoreDetail.pubCfg.whatsappNumber,
                      lang === 'ar'
                        ? `مرحباً ${selectedStoreDetail.storeName}، أود تنسيق تفاصيل إضافية لطلبي عبر سريانا كادو`
                        : `Hello ${selectedStoreDetail.storeName}, I would like to arrange custom details for my order via Syriana Cadeau`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] shrink-0 whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {lang === 'ar'
                        ? 'تواصل واتساب للتفاصيل والزوائد'
                        : 'WhatsApp Store for Details'}
                    </span>
                  </a>
                </div>
              )}
            </div>

          {showAudienceTabs && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs sm:text-sm font-bold text-[#16241E]">
                {selectedCategory === 'fashion'
                  ? lang === 'ar'
                    ? 'تصنيف الأزياء والقياسات:'
                    : 'Fashion Collection & Sizes:'
                  : lang === 'ar'
                    ? 'تصنيف الأحذية والقياسات:'
                    : 'Footwear Collection & Sizes:'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'men', 'women', 'kids'] as AudienceFilter[]).map((aud) => (
                  <button
                    key={aud}
                    type="button"
                    onClick={() => setAudience(aud)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      selectedAudience === aud
                        ? 'bg-[#0D5D43] text-white'
                        : 'bg-[#F3F6F4] text-[#42544C] hover:bg-[#E4EFE9]'
                    }`}
                  >
                    {AUDIENCE_LABELS[aud][lang]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-12 text-center space-y-3">
              <p className="text-sm text-[#5A6B63]">
                {lang === 'ar'
                  ? 'لا توجد هدايا مطابقة في هذا القسم حالياً.'
                  : 'No gifts match this selection yet.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedStoreFilter('all');
                  setSelectedCategory('all');
                  setAudience('all');
                  setSearchTerm('');
                }}
                className="px-4 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
              >
                {t.steps.allCategories}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const pubCfg = getEffectiveStorePublicConfig(
                  product.storeId,
                  product.storeName,
                  storePublicMap
                );
                const openStatus = getStoreOpenStatus(pubCfg);
                const waProductHref = buildWhatsAppHref(
                  pubCfg.whatsappNumber,
                  lang === 'ar'
                    ? `مرحباً ${product.storeName}، أستفسر عن منتج "${product.titleAr}" وإمكانية إضافة تفاصيل قبل الدفع`
                    : `Hello ${product.storeName}, inquiring about "${product.titleEn}" and custom details before checkout`
                );
                const hasSizes = Boolean(product.sizes && product.sizes.length > 0);
                const chosenSize = hasSizes
                  ? selectedSizes[product.productId] || product.sizes![0]
                  : undefined;
                const isLowStock =
                  !product.outOfStock &&
                  typeof product.stockQty === 'number' &&
                  product.stockQty > 0 &&
                  product.stockQty <= 5;
                const isOutOfStock = Boolean(
                  product.outOfStock ||
                    (typeof product.stockQty === 'number' && product.stockQty === 0)
                );
                const hasOffer = Boolean(
                  product.originalPriceUSD && product.originalPriceUSD > product.priceUSD
                );
                const discountPct = hasOffer
                  ? Math.round(
                      ((product.originalPriceUSD! - product.priceUSD) /
                        product.originalPriceUSD!) *
                        100
                    )
                  : 0;

                return (
                  <article
                    key={product.productId}
                    className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0D5D43]/60 shadow-[0_4px_16px_rgba(13,93,67,0.05)]"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-[#E3EDE7] overflow-hidden relative">
                        <img
                          src={product.imageUrl || HERO_IMAGE}
                          alt={lang === 'ar' ? product.titleAr : product.titleEn}
                          referrerPolicy="no-referrer"
                          onError={handleImgFallback}
                          className={`w-full h-full object-cover ${
                            isOutOfStock ? 'opacity-65 grayscale-[35%]' : ''
                          }`}
                        />
                        {isOutOfStock ? (
                          <span className="absolute top-3 start-3 px-2.5 py-1 rounded-lg bg-[#9F1239] text-white text-[11px] font-bold shadow-sm">
                            {lang === 'ar' ? 'نفذت الكمية' : 'Out of Stock'}
                          </span>
                        ) : hasOffer ? (
                          <span className="absolute top-3 start-3 px-2.5 py-1 rounded-lg bg-[#C4922A] text-white text-[11px] font-bold shadow-sm tabular-nums">
                            -{discountPct}% {lang === 'ar' ? 'عرض خاص' : 'Offer'}
                          </span>
                        ) : null}
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#083E2C]/90 to-transparent flex items-end justify-between gap-2 p-3.5">
                          <span className="text-xs font-semibold text-white truncate">
                            {product.storeName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D6EDE2] shrink-0">
                            <MapPin className="w-3 h-3" aria-hidden="true" />
                            {product.city || selectedGovernorate.name[lang]}
                          </span>
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6B63] mb-1.5">
                          <span className="text-[#0D5D43] font-bold">
                            {STORE_CATEGORY_LABELS[product.category][lang]}
                          </span>
                          {product.audience && product.audience !== 'unisex' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#16241E]">
                                {AUDIENCE_LABELS[product.audience][lang]}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#42544C]">
                            {product.city || selectedGovernorate.name[lang]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-bold ${
                              openStatus.isOpen ? 'text-[#0D5D43]' : 'text-[#B45309]'
                            }`}
                          >
                            {lang === 'ar'
                              ? openStatus.isOpen
                                ? 'مفتوح الآن'
                                : `مغلق (يفتح ${openStatus.openTime})`
                              : openStatus.isOpen
                                ? 'Open Now'
                                : `Closed (Opens ${openStatus.openTime})`}
                          </span>
                          {isLowStock && (
                            <span className="text-[11px] font-bold text-[#C4922A]">
                              · {lang === 'ar' ? `متبقي ${product.stockQty}` : `Only ${product.stockQty} left`}
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-lg font-bold text-[#16241E] leading-snug mb-1.5">
                          {lang === 'ar' ? product.titleAr : product.titleEn}
                        </h3>

                        <p className="text-xs sm:text-sm text-[#5A6B63] line-clamp-2 leading-relaxed">
                          {lang === 'ar'
                            ? product.descriptionAr || product.descriptionEn
                            : product.descriptionEn || product.descriptionAr}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[#5A6B63]">
                          <span>
                            {pubCfg.giftWrapEnabled
                              ? pubCfg.giftWrapType === 'free'
                                ? lang === 'ar'
                                  ? 'تغليف مجاني متوفر'
                                  : 'Free wrap available'
                                : lang === 'ar'
                                  ? `تغليف فاخر (${formatMoney(pubCfg.giftWrapPriceUSD || 0, currency, lang)})`
                                  : `Gift wrap (${formatMoney(pubCfg.giftWrapPriceUSD || 0, currency, lang)})`
                              : lang === 'ar'
                                ? 'توصيل مباشر من المتجر'
                                : 'Direct store delivery'}
                          </span>
                          {pubCfg.additionals && pubCfg.additionals.some((a) => a.active) && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#0D5D43] font-semibold">
                                {lang === 'ar' ? 'إضافات (Additionals) متوفرة' : 'Additionals available'}
                              </span>
                            </>
                          )}
                        </div>

                        {hasSizes && (
                          <div className="mt-4 pt-3 border-t border-[#E6ECE8] space-y-2">
                            <div className="text-[11px] font-bold text-[#16241E]">
                              {lang === 'ar' ? 'اختر القياس:' : 'Select Size:'}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {product.sizes!.map((sz) => {
                                const activeSz = chosenSize === sz;
                                return (
                                  <button
                                    key={sz}
                                    type="button"
                                    disabled={isOutOfStock}
                                    onClick={() =>
                                      setSelectedSizes((prev) => ({
                                        ...prev,
                                        [product.productId]: sz,
                                      }))
                                    }
                                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border cursor-pointer tabular-nums transition-colors disabled:opacity-50 ${
                                      activeSz
                                        ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                                        : 'bg-[#F3F6F4] text-[#16241E] border-[#DCE5DF] hover:border-[#0D5D43]'
                                    }`}
                                  >
                                    {sz}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-4 pt-3.5 border-t border-[#E6ECE8] bg-[#FAFBF9] flex items-center justify-between gap-2.5">
                      <div>
                        <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
                          <span className="text-lg font-bold text-[#0D5D43]">
                            {formatMoney(product.priceUSD, currency, lang)}
                          </span>
                          {hasOffer && (
                            <span className="text-xs font-semibold text-[#84958D] line-through">
                              {formatMoney(product.originalPriceUSD!, currency, lang)}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#5A6B63] font-medium tabular-nums">
                          {selectedGovernorate.etaMinutes} {lang === 'ar' ? 'دقيقة' : 'min'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={waProductHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={
                            lang === 'ar'
                              ? `تواصل واتساب مع ${product.storeName}`
                              : `WhatsApp ${product.storeName}`
                          }
                          title={
                            lang === 'ar'
                              ? 'تواصل واتساب لتفاصيل إضافية قبل الدفع'
                              : 'Chat on WhatsApp before checkout'
                          }
                          className="p-2.5 rounded-xl border border-[#DCE5DF] bg-white text-[#0D5D43] hover:bg-[#EAF4EE] transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        </a>

                        <button
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => onAddToBag(product, chosenSize)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {isOutOfStock
                              ? lang === 'ar'
                                ? 'نفذت الكمية'
                                : 'Out of Stock'
                              : t.steps.buyNow}
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
