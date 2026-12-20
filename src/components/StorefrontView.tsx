import {
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Gift,
  Heart,
  Mail,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Search,
  ShoppingBag,
  Sparkles,
  Store as StoreIcon,
  Tag,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AUDIENCE_LABELS,
  CATEGORY_CARDS,
  CATEGORY_SUBCATEGORIES,
  getFlagshipProductsForGovernorate,
  HERO_IMAGE,
  PROD_IMAGES,
  STORE_CATEGORY_LABELS,
  SYRIAN_GOVERNORATES,
} from '../data/catalog';
import { formatMoney, UI_COPY } from '../data/translations';
import { canonicalDeliveryCity, getDefaultDeliveryCity, isDeliveryCityMatch } from '../utils/deliveryArea';
import { SyrianRedesignedHome } from './SyrianRedesignedHome';
import {
  AudienceFilter,
  Currency,
  GiftCategoryFilter,
  Governorate,
  Language,
  LocalizedText,
  PlatformCatalogConfig,
  PromoBanner,
  PublicStoreDirectoryEntry,
  StoreProduct,
} from '../types';

interface StorefrontViewProps {
  lang: Language;
  currency: Currency;
  selectedGovernorate: Governorate;
  liveGovernorateProducts: StoreProduct[];
  liveAllProducts: StoreProduct[];
  publicStores: PublicStoreDirectoryEntry[];
  deliveryCity: string | null;
  hasSelectedDestination: boolean;
  homeResetKey: number;
  drillShortcut: { type: 'governorates_all' | 'gifts'; nonce: number } | null;
  searchOpen: boolean;
  onCloseSearch: () => void;
  onDrillLevelChange: (isAtRoot: boolean) => void;
  onToggleLang: () => void;
  onSelectGovernorate: (id: string) => void;
  onSelectDeliveryCity: (city: string | null) => void;
  onAddToBag: (product: StoreProduct, selectedSize?: string) => void;
  onOpenStoreChat?: (storeId: string, storeName: string) => void;
  platformCatalog?: PlatformCatalogConfig;
  governorates?: typeof SYRIAN_GOVERNORATES;
}

type DrillLevel = 'governorates' | 'cities' | 'city_stores';

const HOMEPAGE_DIVISION_TILES: Array<{
  id: string;
  category: GiftCategoryFilter;
  label: LocalizedText;
  image: string;
}> = [
  {
    id: 'tile-flowers-sweets',
    category: 'flowers_cakes_sweets',
    label: { ar: 'الزهور والكيك والحلويات', en: 'Flowers, Cakes & Sweets' },
    image: PROD_IMAGES.flowersCakes,
  },
  {
    id: 'tile-perfumes',
    category: 'perfumes',
    label: { ar: 'العطور والبخور', en: 'Perfumes & Oud' },
    image: PROD_IMAGES.perfumes,
  },
  {
    id: 'tile-gifts',
    category: 'gift_stores',
    label: { ar: 'متاجر الهدايا والتحف', en: 'Gift Stores & Antiques' },
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'tile-restaurants',
    category: 'restaurants_cafes',
    label: { ar: 'المطاعم والكافيهات', en: 'Restaurants & Cafes' },
    image: PROD_IMAGES.restaurants,
  },
  {
    id: 'tile-fashion',
    category: 'fashion_shoes_accessories',
    label: { ar: 'الفاشن والأحذية والإكسسوارات', en: 'Fashion & Shoes' },
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'tile-electronics',
    category: 'electronics_telecom',
    label: { ar: 'الإلكترونيات والاتصالات', en: 'Electronics & Telecom' },
    image: PROD_IMAGES.electronicsDevices,
  },
  {
    id: 'tile-airport-taxi',
    category: 'airport_taxi',
    label: { ar: 'تاكسي المطار', en: 'Airport Taxi' },
    image: PROD_IMAGES.airportTaxi,
  },
  {
    id: 'tile-car-rental',
    category: 'car_rental',
    label: { ar: 'تأجير السيارات', en: 'Car Rental' },
    image: PROD_IMAGES.carRental,
  },
  {
    id: 'tile-medical-center',
    category: 'medical_center',
    label: { ar: 'المركز الطبي', en: 'Medical Center' },
    image: PROD_IMAGES.medicalCenter,
  },
  {
    id: 'tile-kids',
    category: 'kids_toys',
    label: { ar: 'ألعاب الأطفال', en: 'Kids Toys' },
    image: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'tile-home',
    category: 'home_supplies',
    label: { ar: 'مستلزمات المنزل', en: 'Home Supplies' },
    image: PROD_IMAGES.home_appliances,
  },
  {
    id: 'tile-supermarket',
    category: 'supermarket',
    label: { ar: 'السوبرماركت والمؤونة', en: 'Supermarket & Pantry' },
    image: PROD_IMAGES.supermarket,
  },
  {
    id: 'tile-clearance',
    category: 'document_clearance',
    label: { ar: 'تخليص المعاملات', en: 'Document Clearance' },
    image: PROD_IMAGES.documentClearance,
  },
  {
    id: 'tile-cleaning',
    category: 'cleaning_companies',
    label: { ar: 'شركات النظافة', en: 'Cleaning Companies' },
    image: PROD_IMAGES.cleaning,
  },
];



export function StorefrontView({
  lang,
  currency,
  selectedGovernorate,
  liveGovernorateProducts,
  liveAllProducts,
  publicStores,
  deliveryCity,
  hasSelectedDestination,
  homeResetKey,
  drillShortcut,
  searchOpen,
  onCloseSearch,
  onDrillLevelChange,
  onToggleLang,
  onSelectGovernorate,
  onSelectDeliveryCity,
  onAddToBag,
  onOpenStoreChat,
  platformCatalog,
  governorates = SYRIAN_GOVERNORATES,
}: StorefrontViewProps) {
  const [drillLevel, setDrillLevel] = useState<DrillLevel>('governorates');
  const [showAll14Grid, setShowAll14Grid] = useState(false);
  const [selectedCityObj, setSelectedCityObj] = useState<LocalizedText | null>(null);
  const [selectedStoreFilter, setSelectedStoreFilter] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<GiftCategoryFilter>('all');
  const [pendingHomepageCategory, setPendingHomepageCategory] = useState<GiftCategoryFilter | null>(null);
  const [selectedAudience, setAudience] = useState<AudienceFilter>('all');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [bannerIndex, setBannerIndex] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [showInlineStorefront, setShowInlineStorefront] = useState(false);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const govSectionRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const t = UI_COPY[lang];

  useEffect(() => {
    const deliveryCityKey = canonicalDeliveryCity(selectedGovernorate.id, deliveryCity);
    const city = selectedGovernorate.cities.find(
      (entry) => canonicalDeliveryCity(selectedGovernorate.id, entry.ar) === deliveryCityKey
    );
    setSelectedCityObj(city || null);
  }, [deliveryCity, selectedGovernorate]);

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
      setSelectedStoreFilter('all');
      setSelectedCategory('all');
      setAudience('all');
      setSearchTerm('');
      setShowInlineStorefront(false);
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
      if (!hasSelectedDestination) {
        onSelectDeliveryCity(getDefaultDeliveryCity(selectedGovernorate.id));
      }
      setSelectedStoreFilter('all');
      setSelectedCategory('all');
      setAudience('all');
      setShowInlineStorefront(true);
      setDrillLevel('governorates');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [drillShortcut, hasSelectedDestination, onSelectDeliveryCity, selectedGovernorate.id]);

  const allProductsInSelection = useMemo(() => {
    const flagship = getFlagshipProductsForGovernorate(selectedGovernorate.id, selectedCityObj);
    const matchingLive = liveGovernorateProducts.filter((item) => {
      if (!selectedCityObj) return true;
      return isDeliveryCityMatch(selectedGovernorate.id, selectedCityObj.ar, item.city);
    });
    return [...matchingLive, ...flagship];
  }, [liveGovernorateProducts, selectedGovernorate.id, selectedCityObj]);

  // The homepage carousel must obey exactly the same governorate/city scope as
  // the divisions below. It must never expose a product from another city.
  const liveProductsInSelection = useMemo(
    () => allProductsInSelection.filter((item) => !item.isFlagshipSeed),
    [allProductsInSelection]
  );

  const storesInCurrentCity = useMemo(() => {
    const publicStoreById = new Map(publicStores.map((store) => [store.storeId, store]));
    const selectedTopCategory = platformCatalog?.categoryRows?.find((row) => row.id === selectedCategory);
    const productsByStore = new Map<string, StoreProduct[]>();
    for (const product of liveAllProducts) {
      if (product.governorateId !== selectedGovernorate.id) continue;
      if (selectedCityObj && !isDeliveryCityMatch(selectedGovernorate.id, selectedCityObj.ar, product.city)) continue;
      const productStore = publicStoreById.get(product.storeId);
      if (selectedCategory !== 'all' && product.category !== selectedCategory && productStore?.category !== selectedCategory && productStore?.categorySectionId !== selectedCategory && (!(selectedTopCategory?.categoryIds || []).includes(productStore?.category || '') && !(platformCatalog?.customCategories || []).some((section) => (section.id === productStore?.category || section.id === productStore?.categorySectionId) && (section.parentCategoryId === selectedTopCategory?.id || (selectedTopCategory?.categoryIds || []).includes(section.parentCategoryId || ''))))) continue;
      const current = productsByStore.get(product.storeId) || [];
      current.push(product);
      productsByStore.set(product.storeId, current);
    }
    return publicStores
      .filter((store) => store.isVisible && store.governorateId === selectedGovernorate.id)
      .filter((store) => !selectedCityObj || isDeliveryCityMatch(selectedGovernorate.id, selectedCityObj.ar, store.city))
      .filter((store) => selectedCategory === 'all' || store.category === selectedCategory || store.categorySectionId === selectedCategory || (selectedTopCategory?.categoryIds || []).includes(store.category) || (platformCatalog?.customCategories || []).some((section) => section.id === store.categorySectionId && (section.parentCategoryId === selectedTopCategory?.id || (selectedTopCategory?.categoryIds || []).includes(section.parentCategoryId || ''))))
      .map((store) => {
        const products = productsByStore.get(store.storeId) || [];
        return {
          storeId: store.storeId,
          storeName: store.storeName,
          storeImageUrl: store.storeImageUrl || '',
          city: store.city || selectedGovernorate.name[lang],
          productCount: products.length,
          categoryCount: products.length ? new Set(products.map((product) => product.category)).size : 1,
          category: store.category,
          categorySectionId: store.categorySectionId || '',
        };
      });
  }, [publicStores, liveAllProducts, selectedGovernorate.id, selectedGovernorate.name, selectedCityObj, selectedCategory, platformCatalog?.categoryRows, platformCatalog?.customCategories, lang]);

  const showAudienceTabs = selectedCategory === 'fashion' || selectedCategory === 'fashion_shoes_accessories';

  // Owner / admin / staff managed storefront content
  const activeBanners = useMemo<PromoBanner[]>(
    () => (platformCatalog?.banners || []).filter((banner) => banner.active && Boolean(banner.image)),
    [platformCatalog?.banners]
  );
  const activeOffers = useMemo(
    () => (platformCatalog?.offers || []).filter((offer) => offer.active),
    [platformCatalog?.offers]
  );
  const activeFeaturedStores = useMemo(
    () => (platformCatalog?.featuredStores || []).filter((item) => item.active),
    [platformCatalog?.featuredStores]
  );
  const currentBanner = activeBanners.length > 0 ? activeBanners[bannerIndex % activeBanners.length] : null;

  useEffect(() => {
    if (activeBanners.length < 2) return;
    const timer = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [activeBanners.length]);

  // How many products each division actually has in the chosen governorate / city
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const product of allProductsInSelection) {
      counts[product.category] = (counts[product.category] || 0) + 1;
    }
    return counts;
  }, [allProductsInSelection]);

  // Universal all-Syria searchable index (live Firestore products + all 14 governorates flagship)
  const allSyriaSearchableProducts = useMemo(() => {
    const seen = new Set<string>();
    const combined: StoreProduct[] = [];
    for (const item of liveAllProducts) {
      if (!seen.has(item.productId)) {
        seen.add(item.productId);
        combined.push(item);
      }
    }
    for (const gov of governorates) {
      for (const item of getFlagshipProductsForGovernorate(gov.id, null)) {
        if (!seen.has(item.productId)) {
          seen.add(item.productId);
          combined.push(item);
        }
      }
    }
    return combined;
  }, [liveAllProducts]);

  const universalSearchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || !hasSelectedDestination) return { matchingProducts: [] as StoreProduct[] };

    const matchingProducts = allSyriaSearchableProducts
      .filter((item) => {
        if (item.governorateId !== selectedGovernorate.id) return false;
        if (selectedCityObj && !isDeliveryCityMatch(selectedGovernorate.id, selectedCityObj.ar, item.city)) return false;
        const gov = governorates.find((g) => g.id === item.governorateId);
        const categoryText = platformCatalog?.customCategories?.find((category) => category.id === item.category)?.label || platformCatalog?.categoryLabels?.[item.category] || STORE_CATEGORY_LABELS[item.category] || { ar: item.category, en: item.category };
        const catAr = categoryText.ar.toLowerCase();
        const catEn = categoryText.en.toLowerCase();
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
        // Prioritize live merchant items over curated fallback items.
        const aLive = a.isFlagshipSeed ? 1 : 0;
        const bLive = b.isFlagshipSeed ? 1 : 0;
        return aLive - bLive;
      });

    return { matchingProducts };
  }, [allSyriaSearchableProducts, searchTerm, selectedGovernorate.id, selectedCityObj, hasSelectedDestination, platformCatalog]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return liveProductsInSelection.filter((item) => {
      if (selectedStoreFilter !== 'all' && item.storeId !== selectedStoreFilter) return false;
      if (selectedCategory !== 'all') { const itemStore = publicStores.find((store) => store.storeId === item.storeId); const selectedTopCategory = platformCatalog?.categoryRows?.find((row) => row.id === selectedCategory); if (item.category !== selectedCategory && itemStore?.category !== selectedCategory && itemStore?.categorySectionId !== selectedCategory && (!(selectedTopCategory?.categoryIds || []).includes(itemStore?.category || '') && !(platformCatalog?.customCategories || []).some((section) => (section.id === itemStore?.category || section.id === itemStore?.categorySectionId) && (section.parentCategoryId === selectedTopCategory?.id || (selectedTopCategory?.categoryIds || []).includes(section.parentCategoryId || ''))))) return false; }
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
        (platformCatalog?.customCategories?.find((category) => category.id === item.category)?.label || platformCatalog?.categoryLabels?.[item.category] || STORE_CATEGORY_LABELS[item.category] || { ar: item.category, en: item.category }).ar.toLowerCase().includes(q) ||
        (platformCatalog?.customCategories?.find((category) => category.id === item.category)?.label || platformCatalog?.categoryLabels?.[item.category] || STORE_CATEGORY_LABELS[item.category] || { ar: item.category, en: item.category }).en.toLowerCase().includes(q)
      );
    });
  }, [
    liveProductsInSelection,
    selectedStoreFilter,
    selectedCategory,
    showAudienceTabs,
    selectedAudience,
    searchTerm,
    platformCatalog,
    publicStores,
  ]);

  const handleEnterGovernorate = (id: string) => {
    const nextGovernorate = governorates.find((entry) => entry.id === id) || selectedGovernorate;
    onSelectGovernorate(id);
    // Stay on the homepage and highlight the first listed city (the center).
    const centerCity = nextGovernorate.cities[0];
    onSelectDeliveryCity(centerCity?.ar || getDefaultDeliveryCity(id));
    setSelectedCityObj(centerCity || null);
    setShowInlineStorefront(true);
    setSelectedStoreFilter('all');
    setSelectedCategory(pendingHomepageCategory || 'all');
    setPendingHomepageCategory(null);
    setAudience('all');
    setDrillLevel('governorates');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterCity = (cityObj: LocalizedText | null) => {
    setSelectedCityObj(cityObj);
    onSelectDeliveryCity(cityObj?.ar || getDefaultDeliveryCity(selectedGovernorate.id));
    setShowInlineStorefront(true);
    setSelectedStoreFilter('all');
    setSelectedCategory('all');
    setAudience('all');
    setDrillLevel('governorates');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChooseCategory = (cat: GiftCategoryFilter) => {
    setSelectedCategory(cat);
    setAudience('all');
  };

  const handleOpenStoreArea = (storeId: string, governorateId?: string, city?: string) => {
    if (governorateId && governorateId !== selectedGovernorate.id) {
      onSelectGovernorate(governorateId);
    }
    if (city) {
      onSelectDeliveryCity(city);
    } else if (!hasSelectedDestination) {
      onSelectDeliveryCity(getDefaultDeliveryCity(governorateId || selectedGovernorate.id));
    }
    const chosenStore = publicStores.find((store) => store.storeId === storeId);
    setSelectedCategory(chosenStore?.categorySectionId || chosenStore?.category || 'all');
    setAudience('all');
    setSelectedStoreFilter(storeId || 'all');
    setShowInlineStorefront(true);
    setDrillLevel('city_stores');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickOpenDivision = (cat: GiftCategoryFilter) => {
    // Divisions must always open. When no destination is confirmed yet we lock the
    // current governorate's default city instead of doing nothing.
    if (!hasSelectedDestination) {
      setPendingHomepageCategory(cat === 'all' ? null : cat);
      setDrillLevel('governorates');
      govSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setSelectedStoreFilter('all');
    setSelectedCategory(cat);
    setAudience('all');
    setShowInlineStorefront(true);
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
  const inlineHomeActive = showInlineStorefront || hasSelectedDestination;

  if (drillLevel === 'governorates' && !searchOpen) {
    return (
      <SyrianRedesignedHome
        lang={lang}
        currency={currency}
        selectedGovernorate={selectedGovernorate}
        governorates={governorates}
        deliveryCity={deliveryCity}
        onSelectDeliveryCity={onSelectDeliveryCity}
        hasSelectedDestination={hasSelectedDestination}
        liveProducts={liveAllProducts}
        platformCatalog={platformCatalog}
        onSelectGovernorate={handleEnterGovernorate}
        onChooseCategory={handleQuickOpenDivision}
        onChooseStore={handleOpenStoreArea}
        onAddToBag={onAddToBag}
      />
    );
  }

  return (
    <div className="bg-gradient-to-b from-[#edf8f1] via-[#f7fbf8] to-[#e2f0e7] pb-24">
      {/* Sub-Row: Location Dropdown + [ العربية | EN ] Segmented Toggle (exact match to design) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-2 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Where shall we send your love? + Choose governorate */}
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
                {governorates.map((g) => (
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

          {/* Clean [ العربية | EN ] Pill Switcher */}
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

        {/* Search stays within the customer's selected delivery destination. */}
        {searchOpen && (
          <div className="space-y-3 pt-1">
            <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!searchTerm.trim()) {
                  setDrillLevel('governorates');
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
                    ? 'ابحث ضمن وجهة التوصيل المختارة: ورد، عطور، حلويات، ساعات، ملابس أو اسم متجر...'
                    : 'Search within the selected delivery area: flowers, perfumes, sweets, watches, fashion, or store name...'
                }
                className="flex-1 text-sm text-[#16241E] bg-transparent focus:outline-none"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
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
                  onCloseSearch();
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-[#F3F6F4] text-[#42544C] hover:text-[#16241E] rounded-xl cursor-pointer whitespace-nowrap"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </form>

            {/* Quick 1-Tap Search Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#5A6B63] me-1">
                {lang === 'ar' ? 'بحث سريع:' : 'Quick search:'}
              </span>
              {(lang === 'ar'
                ? ['ورد', 'عطور', 'بقلاوة', 'شوكولا', 'ساعات', 'ملابس']
                : ['Flowers', 'Perfumes', 'Baklava', 'Chocolate', 'Watches', 'Fashion']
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

            {/* Instant Universal Search Results Panel */}
            {searchTerm.trim().length > 0 && (
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E6ECE8]">
                  <div className="text-xs sm:text-sm font-bold text-[#16241E]">
                    {!hasSelectedDestination
                      ? lang === 'ar' ? 'اختر المحافظة أو المدينة أولاً لتظهر المتاجر القريبة منها.' : 'Choose a governorate or city first to see nearby stores.'
                      : lang === 'ar'
                      ? `نتائج البحث عن "${searchTerm.trim()}" (${universalSearchResults.matchingProducts.length} هدية)`
                      : `Search results for "${searchTerm.trim()}" (${universalSearchResults.matchingProducts.length} gifts)`}
                  </div>
                  {hasSelectedDestination && <div className="text-[11px] font-bold text-[#0D5D43] bg-[#EAF4EE] rounded-full px-3 py-1">
                    {lang === 'ar'
                      ? `نطاق البحث والتوصيل: ${selectedGovernorate.name.ar}${selectedCityObj ? ` · ${selectedCityObj.ar}` : ' · كل مدن المحافظة'}`
                      : `Search & delivery area: ${selectedGovernorate.name.en}${selectedCityObj ? ` · ${selectedCityObj.en}` : ' · All cities in the governorate'}`}
                  </div>}
                </div>

                {universalSearchResults.matchingProducts.length === 0 ? (
                  <div className="py-8 text-center text-xs sm:text-sm text-[#5A6B63]">
                    {!hasSelectedDestination
                      ? lang === 'ar' ? 'ابدأ باختيار المحافظة، ثم اختر المدينة أو نطاق المحافظة.' : 'Start by choosing a governorate, then select a city or the full governorate.'
                      : lang === 'ar'
                      ? 'لم يتم العثور على نتائج مطابقة. جرّب كلمة أخرى مثل: ورد، عطور، حلويات، ساعات، ملابس.'
                      : 'No matching gifts found. Try another keyword like flowers, perfumes, sweets, watches.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[520px] overflow-y-auto pe-1">
                    {universalSearchResults.matchingProducts.slice(0, 24).map((product) => {
                      const prodGov =
                        governorates.find((g) => g.id === product.governorateId) ||
                        selectedGovernorate;
                      const hasSizes = Boolean(product.sizes && product.sizes.length > 0);
                      const chosenSize = hasSizes
                        ? selectedSizes[product.productId] || product.sizes![0]
                        : undefined;

                      return (
                        <article
                          key={`search-${product.productId}`}
                          className="bg-[#FAFCFB] border border-[#DCE5DF] rounded-xl overflow-hidden flex flex-col justify-between"
                        >
                          <div className="flex gap-3 p-3">
                            <img
                              src={product.imageUrl || HERO_IMAGE}
                              alt={lang === 'ar' ? product.titleAr : product.titleEn}
                              referrerPolicy="no-referrer"
                              className="w-20 h-20 rounded-lg object-cover shrink-0 bg-[#E3EDE7]"
                            />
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
                                {product.storeName}
                              </p>
                              {hasSizes && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {product.sizes!.slice(0, 5).map((sz) => {
                                    const activeSz = chosenSize === sz;
                                    return (
                                      <button
                                        key={sz}
                                        type="button"
                                        onClick={() =>
                                          setSelectedSizes((prev) => ({
                                            ...prev,
                                            [product.productId]: sz,
                                          }))
                                        }
                                        className={`px-1.5 py-0.5 text-[10px] font-bold rounded border cursor-pointer tabular-nums ${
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
                            <span className="text-sm font-bold text-[#0D5D43] tabular-nums">
                              {formatMoney(product.priceUSD, currency, lang)}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {onOpenStoreChat && (
                                <button
                                  type="button"
                                  title={lang === 'ar' ? 'تحدث مع صاحب المتجر (محادثة داخل المنصة مع إخفاء الأنماط الشائعة للأرقام)' : 'In-platform store chat'}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenStoreChat(product.storeId, product.storeName);
                                  }}
                                  className="p-1.5 rounded-lg border border-[#DCE5DF] bg-white hover:bg-[#EAF3EE] text-[#0D5D43] cursor-pointer transition-colors"
                                >
                                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onAddToBag(product, chosenSize)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg hover:bg-[#094733] cursor-pointer"
                              >
                                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.steps.buyNow}</span>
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

      {/* LEVEL 1: EXACT DESIGN HOMEPAGE — Emerald Gift Box Hero + Horizontal 14 Governorates Strip + Clean Gift Divisions */}
      {drillLevel === 'governorates' && (
        <div className="relative max-w-7xl mx-auto px-3 sm:px-6 py-3 sm:py-5 space-y-8 overflow-hidden rounded-[32px] bg-[radial-gradient(circle_at_8%_12%,rgba(229,190,80,0.26),transparent_25%),radial-gradient(circle_at_92%_56%,rgba(46,142,102,0.30),transparent_34%),linear-gradient(145deg,#123f31_0%,#0d5d43_40%,#d9e9dc_40.5%,#f5f0dc_100%)]">
          <div className="absolute -top-24 -end-24 w-72 h-72 rounded-full border-[24px] border-[#f5d77a]/25 pointer-events-none" />
          <div className="absolute top-[38%] -start-28 w-64 h-64 rounded-full border-[18px] border-[#b9dfc8]/30 pointer-events-none" />
          <div className="absolute top-[28%] end-[18%] w-3 h-3 rounded-full bg-[#e2b448]/80 shadow-[0_0_0_8px_rgba(226,180,72,0.12)] pointer-events-none" />
          <div className="relative z-10">
          {/* Studio Emerald Hero Banner Card */}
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
                    src={currentBanner ? currentBanner.image : HERO_IMAGE}
                    alt={t.brand}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-opacity duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#083E2C]/70 via-[#083E2C]/10 to-transparent pointer-events-none" />
                  {currentBanner && (currentBanner.titleAr || currentBanner.titleEn) && (
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <div className="text-sm sm:text-base font-bold drop-shadow">
                        {lang === 'ar'
                          ? currentBanner.titleAr || currentBanner.titleEn
                          : currentBanner.titleEn || currentBanner.titleAr}
                      </div>
                      {(currentBanner.subtitleAr || currentBanner.subtitleEn) && (
                        <div className="mt-1 text-[11px] sm:text-xs text-[#DCEDE4] line-clamp-2">
                          {lang === 'ar'
                            ? currentBanner.subtitleAr || currentBanner.subtitleEn
                            : currentBanner.subtitleEn || currentBanner.subtitleAr}
                        </div>
                      )}
                    </div>
                  )}
                  {activeBanners.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label={lang === 'ar' ? 'البنر السابق' : 'Previous banner'}
                        onClick={() =>
                          setBannerIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length)
                        }
                        className="absolute start-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/55 cursor-pointer"
                      >
                        <BackArrow className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={lang === 'ar' ? 'البنر التالي' : 'Next banner'}
                        onClick={() => setBannerIndex((prev) => (prev + 1) % activeBanners.length)}
                        className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/55 cursor-pointer"
                      >
                        <ForwardArrow className="w-4 h-4" />
                      </button>
                      <div className="absolute bottom-2 end-3 flex items-center gap-1.5">
                        {activeBanners.map((banner, index) => (
                          <button
                            key={banner.id}
                            type="button"
                            aria-label={`${lang === 'ar' ? 'بنر' : 'Banner'} ${index + 1}`}
                            onClick={() => setBannerIndex(index)}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              index === bannerIndex % activeBanners.length ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Offers published by the owner / admin / staff from the dashboard */}
          {activeOffers.length > 0 && (
            <section className="rounded-[28px] border border-[#e4c66b]/50 bg-[linear-gradient(135deg,rgba(255,250,235,0.98),rgba(214,235,222,0.96))] p-4 sm:p-6 space-y-4 shadow-[0_16px_38px_rgba(13,93,67,0.16)]">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#0D5D43] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                    <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'ar' ? 'عروض الأسبوع' : 'Weekly offers'}</span>
                  </div>
                  <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#16241E]">
                    {lang === 'ar' ? 'قبل وبعد — عروض مختارة من متاجرنا' : 'Before & after — picked offers from our stores'}
                  </h2>
                  <p className="mt-1 text-xs text-[#5A6B63]">
                    {lang === 'ar'
                      ? 'العروض ينزّلها المالك والآدمن والموظفون فقط، وكل عرض مرتبط بالمتجر الذي قدّمه.'
                      : 'Published by the owner, admins and staff only, each offer tied to the store that made it.'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {activeOffers.slice(0, 4).map((offer) => {
                  const discount =
                    offer.compareAtUSD && offer.compareAtUSD > offer.priceUSD
                      ? Math.round(((offer.compareAtUSD - offer.priceUSD) / offer.compareAtUSD) * 100)
                      : 0;
                  return (
                    <article
                      key={offer.id}
                      className="overflow-hidden rounded-2xl border border-[#e4d9b6] bg-white shadow-sm flex flex-col"
                    >
                      <div className="grid grid-cols-2 gap-0.5 bg-[#EFEAD8]">
                        <div className="relative aspect-square bg-[#E3EDE7]">
                          {offer.beforeImage ? (
                            <img src={offer.beforeImage} alt={`${offer.titleAr} قبل`} className="w-full h-full object-cover" />
                          ) : null}
                          <span className="absolute top-1.5 start-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white">
                            {lang === 'ar' ? 'قبل' : 'Before'}
                          </span>
                        </div>
                        <div className="relative aspect-square bg-[#E3EDE7]">
                          {offer.afterImage ? (
                            <img src={offer.afterImage} alt={`${offer.titleAr} بعد`} className="w-full h-full object-cover" />
                          ) : null}
                          <span className="absolute top-1.5 start-1.5 rounded-full bg-[#0D5D43] px-2 py-0.5 text-[10px] font-bold text-white">
                            {lang === 'ar' ? 'بعد' : 'After'}
                          </span>
                          {discount > 0 && (
                            <span className="absolute top-1.5 end-1.5 rounded-full bg-[#CE1126] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                              -{discount}%
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-3.5">
                        <h3 className="text-sm font-bold text-[#16241E] line-clamp-2">
                          {lang === 'ar' ? offer.titleAr || offer.titleEn : offer.titleEn || offer.titleAr}
                        </h3>
                        <p className="text-[11px] text-[#5A6B63] line-clamp-1">{offer.storeName}</p>
                        <div className="mt-auto flex items-end justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <strong className="text-lg font-bold text-[#0D5D43] tabular-nums">
                              {formatMoney(offer.priceUSD, currency, lang)}
                            </strong>
                            {offer.compareAtUSD && offer.compareAtUSD > offer.priceUSD ? (
                              <span className="text-xs text-[#9AA6A0] line-through tabular-nums">
                                {formatMoney(offer.compareAtUSD, currency, lang)}
                              </span>
                            ) : null}
                          </div>
                          {offer.storeId && (
                            <button
                              type="button"
                              onClick={() => handleOpenStoreArea(offer.storeId, offer.governorateId, offer.city)}
                              className="rounded-full bg-[#0D5D43] px-3 py-1.5 text-[10px] font-bold text-white cursor-pointer"
                            >
                              {lang === 'ar' ? 'شوف العرض' : 'View offer'}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Featured stores chosen by the owner / admin / staff */}
          {activeFeaturedStores.length > 0 && (
            <section className="rounded-[28px] border border-[#DCE5DF] bg-white p-4 sm:p-6 space-y-4 shadow-[0_16px_38px_rgba(13,93,67,0.10)]">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#EAF4EE] px-3 py-1 text-[11px] font-bold text-[#0D5D43]">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'ar' ? 'متاجر مميزة' : 'Featured stores'}</span>
                  </div>
                  <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#16241E]">
                    {lang === 'ar' ? 'محلات مختارة بعناية' : 'Hand-picked shops'}
                  </h2>
                </div>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {activeFeaturedStores.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => item.storeId && handleOpenStoreArea(item.storeId)}
                    className="group overflow-hidden rounded-2xl border border-[#DCE5DF] bg-[#F8FBF9] text-start transition-all cursor-pointer hover:border-[#0D5D43] hover:-translate-y-0.5"
                  >
                    <div className="aspect-[4/3] bg-[#E3EDE7] overflow-hidden">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={lang === 'ar' ? item.nameAr : item.nameEn}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#0D5D43]">
                          <StoreIcon className="w-7 h-7" />
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <div className="text-sm font-bold text-[#16241E] line-clamp-1">
                        {lang === 'ar' ? item.nameAr || item.nameEn : item.nameEn || item.nameAr}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#5A6B63] line-clamp-1">
                        {lang === 'ar' ? item.noteAr || item.noteEn || '' : item.noteEn || item.noteAr || ''}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Horizontal Scrollable Governorates Strip (Left-to-Right / Right-to-Left + All 14 Toggle) */}
          <section ref={govSectionRef} id="governorates-step" className="space-y-4 rounded-[28px] border border-[#e4c66b]/45 bg-[linear-gradient(135deg,rgba(249,244,222,0.98),rgba(199,226,208,0.96))] p-4 sm:p-5 shadow-[0_18px_42px_rgba(13,93,67,0.18)]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-[#0D5D43] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'ar' ? 'الخطوة الأولى' : 'Step 1'}</span>
                </div>
                <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#16241E]">
                  {t.steps.step1}
                </h2>
                <p className="mt-1 text-xs text-[#5A6B63]">{lang === 'ar' ? 'اختر مكان التسليم لتظهر لك المتاجر المتاحة بدقة.' : 'Choose a delivery destination to see the right stores.'}</p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-[#0D5D43]/20 bg-[#E5F0E8] px-3 py-2 text-xs font-bold text-[#0D5D43] shadow-sm">
                <Clock3 className="w-4 h-4" aria-hidden="true" />
                <span>{lang === 'ar' ? 'التوصيل خلال ساعة' : 'Delivery within 1 hour'}</span>
              </div>

              <div className="flex items-center gap-2">
                {!showAll14Grid && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollGovernorateStrip('prev')}
                      aria-label={lang === 'ar' ? 'السابق' : 'Scroll back'}
                      className="w-8 h-8 rounded-full bg-white border border-[#DCE5DF] text-[#0D5D43] hover:border-[#0D5D43] flex items-center justify-center cursor-pointer"
                    >
                      <BackArrow className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollGovernorateStrip('next')}
                      aria-label={lang === 'ar' ? 'التالي' : 'Scroll forward'}
                      className="w-8 h-8 rounded-full bg-white border border-[#DCE5DF] text-[#0D5D43] hover:border-[#0D5D43] flex items-center justify-center cursor-pointer"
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

            {/* Horizontal Scrolling Strip OR Expanded All-14 Grid */}
            <div
              ref={stripRef}
              className={
                showAll14Grid
                  ? 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5'
                  : 'flex gap-3.5 overflow-x-auto no-scrollbar scroll-smooth pb-2 snap-x'
              }
            >
              {governorates.map((gov) => {
                const isSelected = gov.id === selectedGovernorate.id;
                return (
                  <button
                    key={gov.id}
                    type="button"
                    onClick={() => handleEnterGovernorate(gov.id)}
                    className={`group bg-white rounded-3xl border p-2 text-center transition-all duration-200 hover:-translate-y-0.5 cursor-pointer shadow-[0_4px_14px_rgba(13,93,67,0.08)] ${
                      showAll14Grid ? 'w-full' : 'shrink-0 w-[138px] sm:w-[168px] snap-start'
                    } ${
                      isSelected
                        ? 'border-[#0D5D43] ring-1 ring-[#0D5D43]/40'
                        : 'border-[#E2EAE5] hover:border-[#0D5D43]/60'
                    }`}
                  >
                    <div className="aspect-square rounded-full bg-[#E3EDE7] overflow-hidden border-4 border-[#f4dda0] shadow-[0_7px_18px_rgba(83,62,14,0.16)]">
                      <img
                        src={gov.landmarkImage}
                        alt={gov.name[lang]}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="px-1.5 py-2 flex items-center justify-center gap-1.5 bg-white min-h-[48px]">
                      <span className="text-xs sm:text-sm font-bold text-[#16241E] group-hover:text-[#0D5D43] leading-tight line-clamp-2">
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
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 -mt-4">
            <div className="flex items-center gap-2 rounded-2xl bg-white/80 border border-white px-3 py-2.5 shadow-sm">
              <ShieldCheck className="w-4 h-4 text-[#0D5D43]" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#42544C]">{lang === 'ar' ? 'متاجر موثوقة ومراجعة' : 'Verified stores'}</span>
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-white/80 border border-white px-3 py-2.5 shadow-sm">
              <Sparkles className="w-4 h-4 text-[#C59628]" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#42544C]">{lang === 'ar' ? 'اختيارات هدايا مميزة' : 'Curated gift picks'}</span>
            </div>
          </div>

          {/* Gift divisions appear only after a delivery destination has been selected. */}
          <section className="rounded-[28px] bg-[linear-gradient(135deg,rgba(244,239,214,0.98),rgba(205,231,214,0.98))] border border-[#e4c66b]/45 p-4 sm:p-6 space-y-4 shadow-[0_16px_38px_rgba(13,93,67,0.16)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-[#E4F2E9] px-3 py-1 text-[11px] font-bold text-[#0D5D43]">
                  <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'ar' ? 'الخطوة الثانية' : 'Step 2'}</span>
                </div>
                <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#16241E]">
                  {t.steps.giftsHeading}
                </h2>
              </div>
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

            {/* Clean Minimalist Square Gift & Division Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3 sm:gap-4">
              {HOMEPAGE_DIVISION_TILES.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleQuickOpenDivision(tile.category)}
                  className="group text-center space-y-2 cursor-pointer"
                >
                  <div className="mx-auto aspect-square w-full max-w-[124px] rounded-full overflow-hidden bg-[#E3EDE7] border-4 border-[#f4dda0] group-hover:border-[#0D5D43] transition-all duration-200 group-hover:-translate-y-0.5 shadow-[0_7px_18px_rgba(83,62,14,0.15)]">
                    <img
                      src={tile.image}
                      alt={tile.label[lang]}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="mx-auto mt-2 min-h-[38px] max-w-[150px] rounded-2xl bg-white/90 px-2 py-1.5 text-[11px] sm:text-xs font-semibold text-[#16241E] group-hover:text-[#0D5D43] leading-snug flex items-center justify-center shadow-sm">
                    {tile.label[lang]}
                  </div>
                </button>
              ))}
            </div>
          </section>

              {liveProductsInSelection.length > 0 && (
            <section className="rounded-[28px] bg-gradient-to-br from-[#0d5d43] via-[#177a59] to-[#0a4733] p-4 sm:p-6 space-y-5 shadow-[0_16px_40px_rgba(13,93,67,0.2)]">
              <div className="flex items-center justify-between gap-3 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-[#e4b64b] text-[#16352a] flex items-center justify-center shadow-sm">
                    <Tag className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold">{lang === 'ar' ? 'منتجات من المتاجر المعتمدة' : 'Products from approved stores'}</h2>
                    <p className="text-xs text-[#d6ede2]">{lang === 'ar' ? 'تظهر المنتجات المسجلة فعليًا فقط' : 'Only actual listed products are shown'}</p>
                  </div>
                </div>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {liveProductsInSelection.slice(0, 8).map((product) => (
                  <article key={product.productId} className="relative min-w-[218px] sm:min-w-[240px] snap-start overflow-hidden rounded-2xl bg-white border border-white/30 shadow-lg">
                    <div className="relative aspect-[4/3] bg-[#e3ede7]">
                      <img src={product.imageUrl} alt={lang === 'ar' ? product.titleAr : product.titleEn} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-3 space-y-2">
                      <h3 className="text-sm font-bold text-[#16241e] line-clamp-2">{lang === 'ar' ? product.titleAr : product.titleEn}</h3>
                      <p className="text-[11px] text-[#5a6b63] truncate">{product.storeName}</p>
                      <div className="flex items-end justify-between gap-2">
                        <strong className="text-lg text-[#0d5d43] tabular-nums">{formatMoney(product.priceUSD, currency, lang)}</strong>
                        <button type="button" onClick={() => onAddToBag(product)} className="text-[10px] font-bold text-white bg-[#0d5d43] rounded-full px-3 py-1.5">{lang === 'ar' ? 'أضف للسلة' : 'Add to bag'}</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Signature Message Line matching Screenshot */}
          <div className="pt-2 flex items-center justify-center gap-2 text-xs sm:text-sm text-[#42544C] font-medium">
            <Mail className="w-4 h-4 text-[#0D5D43]" aria-hidden="true" />
            <span>{t.steps.cardNote}</span>
          </div>
          </div>
        </div>
      )}

      {/* LEVEL 2: INSIDE CHOSEN GOVERNORATE — Major Cities & Rural Hubs (Hidden for Damascus center-only) */}
      {drillLevel === 'cities' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
          <div className="rounded-[24px] bg-gradient-to-br from-[#177A59] via-[#0D5D43] to-[#083E2C] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center gap-4">
              <img
                src={selectedGovernorate.landmarkImage}
                alt={selectedGovernorate.name[lang]}
                referrerPolicy="no-referrer"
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

      {/* LEVEL 3: INSIDE GOVERNORATE + CITY — Stores, Proximity Badges & All 9 Divisions */}
      {(drillLevel === 'city_stores' || (drillLevel === 'governorates' && inlineHomeActive)) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
          {/* Clean Breadcrumb */}
          {drillLevel === 'city_stores' && (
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
          )}

          {/* City Switcher Strip (hidden for Damascus center-only) */}
          {selectedGovernorate.cities.length > 0 && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-3.5 space-y-2.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#0D5D43]">
                  {lang === 'ar' ? 'اختر مدينة التوصيل' : 'Choose your delivery city'}
                </div>
                <div className="text-[11px] text-[#5A6B63]">
                  {selectedCityObj
                    ? lang === 'ar'
                      ? `المدينة المحددة: ${selectedCityObj.ar}`
                      : `Selected city: ${selectedCityObj.en}`
                    : lang === 'ar'
                      ? 'جميع مدن المحافظة'
                      : 'All cities in the governorate'}
                </div>
              </div>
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
              {selectedGovernorate.cities.map((c, index) => {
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
                    <span>{c[lang]}</span>
                    {(selectedGovernorate.hubCity?.en === c.en || (!selectedGovernorate.hubCity && index === 0)) && (
                      <span className={`ms-1 text-[9px] ${active ? 'text-[#D6EDE2]' : 'text-[#0D5D43]'}`}>
                        {lang === 'ar' ? 'المركز' : 'Center'}
                      </span>
                    )}
                  </button>
                );
              })}
              </div>
            </div>
          )}

          {/* Heading + Inline Filter Search */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#16241E]">
                {t.steps.step3}{' '}
                {selectedCityObj ? selectedCityObj[lang] : selectedGovernorate.name[lang]}
              </h2>
              <p className="text-xs sm:text-sm text-[#5A6B63] mt-1">
                {t.steps.onlyInGovNote} <strong>{selectedGovernorate.name[lang]}</strong>
              </p>
            </div>

            <div className="relative w-full lg:w-80">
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

          {/* All 9 Gift Divisions */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            <button
              type="button"
              onClick={() => handleChooseCategory('all')}
              className={`rounded-3xl p-3 flex flex-col items-center justify-center text-center border transition-all cursor-pointer min-h-[170px] ${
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
                  {(() => {
                    const totalDivisions = [...CATEGORY_CARDS, ...(platformCatalog?.customCategories || [])]
                      .filter((cat) => !(platformCatalog?.hiddenCategoryIds || []).includes(cat.id)).length;
                    return lang === 'ar' ? `${totalDivisions} أقسام` : `${totalDivisions} divisions`;
                  })()}
                </div>
              </div>
            </button>

            {[...CATEGORY_CARDS, ...(platformCatalog?.customCategories || [])]
              .filter((cat) => !(platformCatalog?.hiddenCategoryIds || []).includes(cat.id))
              .map((cat) => {
              const active = selectedCategory === cat.id;
              const categoryLabel = platformCatalog?.categoryLabels?.[cat.id] || cat.label;
              const count = categoryCounts[cat.id] || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleChooseCategory(cat.id)}
                  aria-label={`${categoryLabel[lang]} (${count})`}
                className={`group relative rounded-3xl bg-white p-2.5 text-center min-h-[170px] flex flex-col justify-between border transition-all cursor-pointer ${
                    active
                      ? 'ring-2 ring-[#0D5D43] border-[#0D5D43] shadow-md'
                      : 'border-[#DCE5DF] hover:border-[#0D5D43]'
                  }`}
                >
                  <span
                    className={`absolute top-2 end-2 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      count > 0 ? 'bg-[#EAF4EE] text-[#0D5D43]' : 'bg-[#F1F0EC] text-[#9AA6A0]'
                    }`}
                  >
                    {count > 0 ? count : lang === 'ar' ? 'غير متاح حاليًا' : 'Currently unavailable'}
                  </span>
                  <div className={`mx-auto w-full aspect-square rounded-full overflow-hidden border-4 ${active ? 'border-[#0D5D43]' : 'border-[#EAF3ED]'} bg-[#E3EDE7]`}>
                    <img
                      src={platformCatalog?.categoryImages[cat.id] || cat.image}
                      alt={categoryLabel[lang]}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${count === 0 ? 'opacity-70' : ''}`}
                    />
                  </div>
                  <div className="px-1 pb-1">
                    <div className={`text-xs font-bold leading-tight line-clamp-2 ${active ? 'text-[#0D5D43]' : 'text-[#16241E]'}`}>{categoryLabel[lang]}</div>
                    <div className="text-[10px] text-[#5A6B63] line-clamp-1 mt-0.5">
                      {count > 0
                        ? cat.subLabel[lang]
                        : lang === 'ar'
                          ? `لا يوجد متجر في ${selectedCityObj?.ar || selectedGovernorate.name.ar}`
                          : `No store in ${selectedCityObj?.en || selectedGovernorate.name.en}`}
                    </div>
                  </div>
                </button>
              );
              })}
          </div>

          {/* Subcategories Bar if a category is selected */}
          {selectedCategory !== 'all' && ((CATEGORY_SUBCATEGORIES[selectedCategory as keyof typeof CATEGORY_SUBCATEGORIES] || []).length > 0 || (platformCatalog?.customCategories || []).some((item) => item.parentCategoryId === selectedCategory)) && (
            <div className="bg-[#F3F6F4] border border-[#DCE5DF] rounded-2xl p-4 space-y-2 animate-fadeIn">
              <div className="text-xs font-bold text-[#0D5D43]">
                {lang === 'ar' ? 'الأقسام الفرعية التابعة للقسم الرئيسي:' : 'Subcategories in this Division:'}
              </div>
              <div className="flex flex-wrap gap-2">
                {(CATEGORY_SUBCATEGORIES[selectedCategory as keyof typeof CATEGORY_SUBCATEGORIES] || []).map((sub, idx) => (
                  <span key={idx} className="px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-xl text-xs font-semibold text-[#33463E] shadow-xs">{sub[lang]}</span>
                ))}
                {(platformCatalog?.customCategories || []).filter((item) => item.parentCategoryId === selectedCategory).map((sub) => (
                  <button key={sub.id} type="button" onClick={() => handleChooseCategory(sub.id)} className={`px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-xs cursor-pointer ${selectedCategory === sub.id ? 'bg-[#0D5D43] text-white border-[#0D5D43]' : 'bg-white border-[#DCE5DF] text-[#33463E] hover:border-[#0D5D43]'}`}>{sub.label[lang]}</button>
                ))}
              </div>
            </div>
          )}

          {/* Stores Strip with City Location Clarity */}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setSelectedStoreFilter('all')}
                className={`rounded-2xl border p-4 text-start transition-all cursor-pointer ${
                  selectedStoreFilter === 'all'
                    ? 'bg-[#0D5D43] text-white border-[#0D5D43] shadow-md'
                    : 'bg-[#F8FBF9] text-[#16241E] border-[#DCE5DF] hover:border-[#0D5D43]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${selectedStoreFilter === 'all' ? 'bg-white/15' : 'bg-[#E4F2E9]'}`}>
                    <StoreIcon className={`w-5 h-5 ${selectedStoreFilter === 'all' ? 'text-white' : 'text-[#0D5D43]'}`} />
                  </span>
                  <span className={`text-[10px] font-bold rounded-full px-2 py-1 ${selectedStoreFilter === 'all' ? 'bg-white/15 text-[#D6EDE2]' : 'bg-white text-[#0D5D43]'}`}>
                    {storesInCurrentCity.length} {lang === 'ar' ? 'متجر' : 'stores'}
                  </span>
                </div>
                <div className="mt-3 text-sm font-bold">{lang === 'ar' ? 'جميع المتاجر' : 'All Stores'}</div>
                <div className={`mt-1 text-[11px] ${selectedStoreFilter === 'all' ? 'text-[#D6EDE2]' : 'text-[#5A6B63]'}`}>
                  {lang === 'ar' ? 'تصفح كل الأقسام في وجهتك' : 'Browse every division in your area'}
                </div>
              </button>
              {storesInCurrentCity.map((st) => (
                <button
                  key={st.storeId}
                  type="button"
                  onClick={() => { setSelectedStoreFilter(st.storeId); window.setTimeout(() => document.getElementById('store-products-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }}
                  className={`rounded-2xl border p-4 text-start transition-all cursor-pointer ${
                    selectedStoreFilter === st.storeId
                      ? 'bg-[#0D5D43] text-white border-[#0D5D43] shadow-md'
                      : 'bg-white text-[#16241E] border-[#DCE5DF] hover:border-[#0D5D43] hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className={`w-12 h-12 overflow-hidden rounded-xl flex items-center justify-center ${selectedStoreFilter === st.storeId ? 'bg-white/15' : 'bg-[#E4F2E9]'}`}>
                      {st.storeImageUrl ? <img src={st.storeImageUrl} alt={st.storeName} className="h-full w-full object-cover" /> : <StoreIcon className={`w-5 h-5 ${selectedStoreFilter === st.storeId ? 'text-white' : 'text-[#0D5D43]'}`} />}
                    </span>
                    <span className={`text-[10px] font-bold rounded-full px-2 py-1 ${selectedStoreFilter === st.storeId ? 'bg-white/15 text-[#D6EDE2]' : 'bg-[#EAF4EE] text-[#0D5D43]'}`}>
                      {st.productCount} {lang === 'ar' ? 'منتج' : 'items'}
                    </span>
                  </div>
                  <div className="mt-3 text-sm font-bold line-clamp-1">{st.storeName}</div>
                  <div className={`mt-1 flex items-center gap-1 text-[11px] ${selectedStoreFilter === st.storeId ? 'text-[#D6EDE2]' : 'text-[#5A6B63]'}`}>
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    <span className="truncate">{st.city}</span>
                    <span className="ms-auto shrink-0">· {st.categoryCount} {lang === 'ar' ? 'أقسام' : 'divisions'}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Men / Women / Kids Tabs for Fashion & Shoes */}
          {showAudienceTabs && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs sm:text-sm font-bold text-[#16241E]">
                {lang === 'ar'
                  ? 'تصنيف الفاشن والأحذية والإكسسوارات والقياسات:'
                  : 'Fashion, Shoes & Accessories Collection & Sizes:'}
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

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div id="store-products-grid" className="bg-white border border-[#DCE5DF] rounded-2xl p-12 text-center space-y-3">
              <StoreIcon className="w-9 h-9 text-[#C6D6CD] mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-[#16241E]">
                {lang === 'ar'
                  ? (selectedStoreFilter !== 'all' && storesInCurrentCity.some((store) => store.storeId === selectedStoreFilter) ? 'هذا المتجر لم ينشر منتجات بعد.' : 'المحلات غير متاحة الآن في هذه المنطقة.')
                  : (selectedStoreFilter !== 'all' && storesInCurrentCity.some((store) => store.storeId === selectedStoreFilter) ? 'This store has not published products yet.' : 'Stores are not available in this area right now.')}
              </p>
              <p className="text-xs text-[#5A6B63]">
                {lang === 'ar'
                  ? `${selectedCategory !== 'all' ? (CATEGORY_CARDS.find((c) => c.id === selectedCategory)?.label.ar || 'هذا القسم') : 'هذا القسم'} في ${selectedCityObj ? selectedCityObj.ar : selectedGovernorate.name.ar} فارغ حالياً، وسيظهر تلقائياً عند انضمام متجر من نفس المحافظة أو المدينة.`
                  : `This division is empty in ${selectedCityObj ? selectedCityObj.en : selectedGovernorate.name.en} right now. It appears automatically once a store from the same governorate or city joins.`}
              </p>
              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleChooseCategory('all')}
                  className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#0D5D43] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {lang === 'ar' ? 'عرض كل أقسام هذه المحافظة' : 'Show every division here'}
                </button>
              )}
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
            <div id="store-products-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const hasSizes = Boolean(product.sizes && product.sizes.length > 0);
                const chosenSize = hasSizes
                  ? selectedSizes[product.productId] || product.sizes![0]
                  : undefined;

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
                          className="w-full h-full object-cover"
                        />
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
                            {platformCatalog?.customCategories?.find((category) => category.id === product.category)?.label?.[lang] || platformCatalog?.categoryLabels?.[product.category]?.[lang] || STORE_CATEGORY_LABELS[product.category]?.[lang] || product.category}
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
                            {selectedGovernorate.name[lang]} ·{' '}
                            {product.city || selectedGovernorate.name[lang]}
                          </span>
                        </div>

                        <h3 className="font-display text-lg font-bold text-[#16241E] leading-snug mb-1.5">
                          {lang === 'ar' ? product.titleAr : product.titleEn}
                        </h3>

                        <p className="text-xs sm:text-sm text-[#5A6B63] line-clamp-2 leading-relaxed">
                          {lang === 'ar'
                            ? product.descriptionAr || product.descriptionEn
                            : product.descriptionEn || product.descriptionAr}
                        </p>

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
                                    onClick={() =>
                                      setSelectedSizes((prev) => ({
                                        ...prev,
                                        [product.productId]: sz,
                                      }))
                                    }
                                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border cursor-pointer tabular-nums transition-colors ${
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

                    <div className="px-5 pb-4 pt-3.5 border-t border-[#E6ECE8] bg-[#FAFBF9] flex items-center justify-between gap-4">
                      <div>
                        <div className="text-lg font-bold text-[#0D5D43] tabular-nums">
                          {formatMoney(product.priceUSD, currency, lang)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {onOpenStoreChat && (
                          <button
                            type="button"
                            title={lang === 'ar' ? 'تحدث مع صاحب المتجر (محادثة داخل المنصة مع إخفاء الأنماط الشائعة للأرقام)' : 'In-platform store chat'}
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenStoreChat(product.storeId, product.storeName);
                            }}
                            className="p-2.5 rounded-xl border border-[#DCE5DF] bg-white hover:bg-[#EAF3EE] text-[#0D5D43] cursor-pointer transition-colors"
                          >
                            <MessageSquare className="w-4 h-4 text-emerald-600" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onAddToBag(product, chosenSize)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                          <span>{t.steps.buyNow}</span>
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
