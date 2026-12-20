import { getRedirectResult, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { Gift, Home, MapPin, ShieldCheck, Store, User as UserIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CustomerPortal } from './components/CustomerPortal';
import { BrandEmblem } from './components/BrandLogo';
import { CustomerMerchantChatModal } from './components/CustomerMerchantChatModal';
import { CustomerTab, Header, PartnerTab } from './components/Header';
import { MerchantPortal } from './components/MerchantPortal';
import { OwnerAdminPortal } from './components/OwnerAdminPortal';
import { StaffPortal } from './components/StaffPortal';
import { StorefrontView } from './components/StorefrontView';
import { SYRIAN_GOVERNORATES } from './data/catalog';
import { UI_COPY } from './data/translations';
import { auth, isOwnerEmail } from './firebase';
import {
  fetchStaffPermission,
  fetchUserProfile,
  subscribeAllActiveProducts,
  subscribePublicStores,
  savePlatformCatalog,
  subscribePlatformCatalog,
} from './services/firestoreService';
import {
  canonicalDeliveryCity,
  deliveryCityLabel,
  getDefaultDeliveryCity,
  isDeliveryCityMatch,
} from './utils/deliveryArea';
import {
  AppUser,
  CartItem,
  Currency,
  Language,
  StaffPermission,
  StoreProduct,
  PublicStoreDirectoryEntry,
  UserProfile,
  PlatformCatalogConfig,
} from './types';

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getInitialPortalState(): { mode: 'customer' | 'partners'; partnerTab: PartnerTab } {
  try {
    const params = new URLSearchParams(window.location.search);
    const portal = params.get('portal')?.toLowerCase();
    if (portal === 'owner') return { mode: 'partners', partnerTab: 'owner' };
    if (portal === 'staff') return { mode: 'partners', partnerTab: 'staff' };
    if (portal === 'operations') return { mode: 'partners', partnerTab: 'operations' };
    if (portal === 'merchant') return { mode: 'partners', partnerTab: 'merchant' };
    if (portal === 'partners' || portal === 'admin') {
      return { mode: 'partners', partnerTab: 'owner' };
    }
  } catch {
    // Ignore SSR/URL parsing edge cases
  }
  return { mode: 'customer', partnerTab: 'merchant' };
}

export default function App() {
  const initialPortal = getInitialPortalState();
  const [lang, setLang] = useState<Language>(() => readStored<Language>('sc_lang', 'ar'));
  const [currency, setCurrency] = useState<Currency>(() =>
    readStored<Currency>('sc_currency', 'USD')
  );
  const [selectedGovId, setSelectedGovId] = useState<string>(() =>
    readStored<string>('sc_gov', 'damascus')
  );
  const [selectedDeliveryCity, setSelectedDeliveryCity] = useState<string | null>(() => {
    const governorateId = readStored<string>('sc_gov', 'damascus');
    return readStored<string | null>('sc_delivery_city', null) || getDefaultDeliveryCity(governorateId);
  });
  const [hasSelectedDestination, setHasSelectedDestination] = useState<boolean>(() =>
    readStored<boolean>('sc_destination_confirmed', false)
  );

  const [portalMode, setPortalMode] = useState<'customer' | 'partners'>(initialPortal.mode);
  const [activePartnerTab, setActivePartnerTab] = useState<PartnerTab>(initialPortal.partnerTab);
  const [activeCustomerTab, setActiveCustomerTab] = useState<CustomerTab>('home');
  const [homeResetKey, setHomeResetKey] = useState(0);
  const [isStorefrontRoot, setIsStorefrontRoot] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drillShortcut, setDrillShortcut] = useState<{
    type: 'governorates_all' | 'gifts';
    nonce: number;
  } | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<AppUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [staffPerm, setStaffPerm] = useState<StaffPermission | null>(null);

  const [liveAllProducts, setLiveAllProducts] = useState<StoreProduct[]>([]);
  const [publicStores, setPublicStores] = useState<PublicStoreDirectoryEntry[]>([]);
  const [platformCatalog, setPlatformCatalog] = useState<PlatformCatalogConfig>({
    governorateImages: {},
    governorateCities: {},
    categoryImages: {},
    categoryLabels: {},
  });
  const [cart, setCart] = useState<CartItem[]>(() => readStored<CartItem[]>('sc_cart', []));
  const [bagOpen, setBagOpen] = useState(false);
  const [storeConflictModal, setStoreConflictModal] = useState<{
    pendingProduct: StoreProduct;
    selectedSize?: string;
    reason: 'governorate' | 'city' | 'missing_city';
    currentGovernorateName: string;
    newGovernorateName: string;
    currentDeliveryCityName: string | null;
    newDeliveryCityName: string | null;
  } | null>(null);
  const [activeChatModal, setActiveChatModal] = useState<{
    isOpen: boolean;
    storeId: string;
    storeName: string;
  } | null>(null);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    localStorage.setItem('sc_lang', JSON.stringify(lang));
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('sc_currency', JSON.stringify(currency));
  }, [currency]);

  useEffect(() => {
    localStorage.setItem('sc_gov', JSON.stringify(selectedGovId));
  }, [selectedGovId]);

  useEffect(() => {
    localStorage.setItem('sc_delivery_city', JSON.stringify(selectedDeliveryCity));
  }, [selectedDeliveryCity]);

  useEffect(() => {
    localStorage.setItem('sc_destination_confirmed', JSON.stringify(hasSelectedDestination));
  }, [hasSelectedDestination]);

  useEffect(() => {
    localStorage.setItem('sc_cart', JSON.stringify(cart));
  }, [cart]);

  // Sync URL cleanly for separate external-style Partner/Admin Console link
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (portalMode === 'partners') {
        url.searchParams.set('portal', activePartnerTab);
      } else {
        url.searchParams.delete('portal');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Safe fallback
    }
  }, [portalMode, activePartnerTab]);

  // Complete Google redirect sign-in before relying on the auth-state listener.
  // This avoids leaving the user on Firebase's blank popup handler page.
  useEffect(() => {
    void getRedirectResult(auth).catch((error) => {
      console.error('Firebase Google redirect sign-in failed.', error);
    });
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUser(user);
        let ownerPortalRequested = false;
        try {
          ownerPortalRequested = new URLSearchParams(window.location.search).get('portal') === 'owner'
            || sessionStorage.getItem('sc_owner_login_intent') === '1'
            || localStorage.getItem('sc_owner_login_intent') === '1';
          if (ownerPortalRequested) {
            sessionStorage.removeItem('sc_owner_login_intent');
            localStorage.removeItem('sc_owner_login_intent');
          }
        } catch {
          ownerPortalRequested = false;
        }
        // Firebase may return from the Google popup on the customer route.
        // The authenticated owner must always be returned to the owner console.
        if (ownerPortalRequested || isOwnerEmail(user.email)) {
          setPortalMode('partners');
          setActivePartnerTab('owner');
          setActiveCustomerTab('home');
          try {
            const url = new URL(window.location.href);
            url.searchParams.set('portal', 'owner');
            window.history.replaceState({}, '', url.toString());
          } catch {
            // Ignore URL access failures; React state still keeps the console open.
          }
        }
        try {
          const [prof, sPerm] = await Promise.all([
            fetchUserProfile(user.uid),
            fetchStaffPermission(user.uid),
          ]);
          // Owner identity is determined by the authenticated Firebase email,
          // not by a stale legacy users document.
          setProfile(
            isOwnerEmail(user.email) && prof
              ? { ...prof, role: 'owner', email: user.email?.toLowerCase() || prof.email }
              : prof
          );
          setStaffPerm(sPerm);
        } catch {
          setProfile(null);
          setStaffPerm(null);
        }
      } else {
        setFirebaseUser(null);
        setProfile(null);
        setStaffPerm(null);
      }
    });


    return () => {
      unsub();
    };
  }, []);

  // All-Syria live Firestore products listener (scoped per governorate for browse & global for search)
  useEffect(() => {
    const unsub = subscribeAllActiveProducts(setLiveAllProducts);
    return () => unsub();
  }, []);

  useEffect(() => subscribePublicStores(setPublicStores), []);

  useEffect(() => subscribePlatformCatalog(setPlatformCatalog), []);

  const liveGovProducts = useMemo(
    () => liveAllProducts.filter((p) => p.governorateId === selectedGovId),
    [liveAllProducts, selectedGovId]
  );

  const configuredGovernorates = useMemo(
    () => SYRIAN_GOVERNORATES.map((governorate) => ({
      ...governorate,
      name: platformCatalog.governorateNames?.[governorate.id] || governorate.name,
      landmarkImage: platformCatalog.governorateImages[governorate.id] || governorate.landmarkImage,
      cities: platformCatalog.governorateCities[governorate.id] || governorate.cities,
    })),
    [platformCatalog]
  );

  const selectedGovernorate =
    configuredGovernorates.find((g) => g.id === selectedGovId) || configuredGovernorates[0];

  // Keep the selected city aligned with the live, owner-managed city list.
  // This also repairs stale localStorage selections after an administrator edits a governorate.
  useEffect(() => {
    const availableCities = selectedGovernorate?.cities || [];
    if (availableCities.length === 0) {
      if (selectedDeliveryCity !== null) setSelectedDeliveryCity(null);
      return;
    }
    const currentCity = canonicalDeliveryCity(selectedGovernorate.id, selectedDeliveryCity, selectedGovernorate.cities);
    const isStillAvailable = availableCities.some((city) =>
      currentCity === canonicalDeliveryCity(selectedGovernorate.id, city.ar, selectedGovernorate.cities) ||
      currentCity === canonicalDeliveryCity(selectedGovernorate.id, city.en, selectedGovernorate.cities)
    );
    if (!isStillAvailable) setSelectedDeliveryCity(availableCities[0].ar);
  }, [selectedGovernorate, selectedDeliveryCity]);

  const handleSelectGovernorate = (newGovId: string) => {
    if (newGovId !== selectedGovId && cart.length > 0) {
      setCart([]);
    }
    const nextGovernorate = configuredGovernorates.find((g) => g.id === newGovId) || configuredGovernorates[0];
    setSelectedGovId(nextGovernorate.id);
    setSelectedDeliveryCity(nextGovernorate.cities[0]?.ar || null);
    setHasSelectedDestination(true);
  };

  const handleSelectDeliveryCity = (city: string | null) => {
    setSelectedDeliveryCity(city);
    setHasSelectedDestination(true);
  };

  const handleAddToBag = (product: StoreProduct, selectedSize?: string) => {
    const sizeKey = selectedSize || '';
    const currentGovId = cart[0]?.product.governorateId || selectedGovId;
    const currentGovernorate = SYRIAN_GOVERNORATES.find((governorate) => governorate.id === currentGovId);
    const newGovernorate = SYRIAN_GOVERNORATES.find((governorate) => governorate.id === product.governorateId);
    const hasGovernorateMismatch = product.governorateId !== selectedGovId ||
      cart.some((item) => item.product.governorateId !== product.governorateId);
    const hasStoreCity = Boolean(canonicalDeliveryCity(product.governorateId, product.city));
    const hasCityMismatch = Boolean(selectedDeliveryCity) && (
      !isDeliveryCityMatch(product.governorateId, selectedDeliveryCity, product.city) ||
      cart.some((item) => !isDeliveryCityMatch(item.product.governorateId, selectedDeliveryCity, item.product.city))
    );

    if (hasGovernorateMismatch || (selectedDeliveryCity && !hasStoreCity) || hasCityMismatch) {
      setStoreConflictModal({
        pendingProduct: product,
        selectedSize,
        reason: hasGovernorateMismatch ? 'governorate' : !hasStoreCity ? 'missing_city' : 'city',
        currentGovernorateName: currentGovernorate?.name[lang] || currentGovId,
        newGovernorateName: newGovernorate?.name[lang] || product.governorateId,
        currentDeliveryCityName: deliveryCityLabel(currentGovId, selectedDeliveryCity, lang, configuredGovernorates.find((g) => g.id === currentGovId)?.cities),
        newDeliveryCityName: deliveryCityLabel(product.governorateId, product.city, lang, configuredGovernorates.find((g) => g.id === product.governorateId)?.cities),
      });
      return;
    }

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.product.productId === product.productId && (i.selectedSize || '') === sizeKey
      );
      if (existingIdx > -1) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], quantity: next[existingIdx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          cartItemId: `${product.productId}-${sizeKey || 'std'}-${Date.now()}`,
          product,
          ...(selectedSize ? { selectedSize } : {}),
          quantity: 1,
        },
      ];
    });
    setBagOpen(true);
  };

  const handleConfirmGovernorateSwitch = () => {
    if (!storeConflictModal) return;
    const { pendingProduct, selectedSize } = storeConflictModal;
    if (storeConflictModal.reason === 'missing_city') return;
    const sizeKey = selectedSize || '';
    setSelectedGovId(pendingProduct.governorateId);
    setHasSelectedDestination(true);
    setSelectedDeliveryCity(
      deliveryCityLabel(pendingProduct.governorateId, pendingProduct.city, 'ar', configuredGovernorates.find((g) => g.id === pendingProduct.governorateId)?.cities) ||
        getDefaultDeliveryCity(pendingProduct.governorateId)
    );
    setCart([
      {
        cartItemId: `${pendingProduct.productId}-${sizeKey || 'std'}-${Date.now()}`,
        product: pendingProduct,
        ...(selectedSize ? { selectedSize } : {}),
        quantity: 1,
      },
    ]);
    setStoreConflictModal(null);
    setBagOpen(true);
  };

  const handleAddCustomQuoteToCart = (product: StoreProduct) => {
    handleAddToBag(product);
  };

  const handleUpdateQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.cartItemId === cartItemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((i) => i.cartItemId !== cartItemId));
  };

  const handleGoHome = () => {
    setPortalMode('customer');
    setActiveCustomerTab('home');
    setSearchOpen(false);
    setHomeResetKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCustomerTabSelect = (tab: CustomerTab) => {
    setPortalMode('customer');
    setActiveCustomerTab(tab);
    if (tab === 'home') {
      setSearchOpen(false);
      setHomeResetKey((k) => k + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tab === 'governorates') {
      setDrillShortcut({ type: 'governorates_all', nonce: Date.now() });
    } else if (tab === 'gifts') {
      setDrillShortcut({ type: 'gifts', nonce: Date.now() });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenPartnerPortal = (tab: PartnerTab = 'merchant') => {
    setPortalMode('partners');
    setActivePartnerTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const bagCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const isOwnerAccount = isOwnerEmail(firebaseUser?.email);
  const isStaffAccount = Boolean(staffPerm?.active);
  const showConsoleShortcut =
    portalMode === 'customer' && (isOwnerAccount || isStaffAccount);
  const t = UI_COPY[lang];
  const showTopHomeBtn =
    portalMode === 'customer' && (activeCustomerTab === 'account' || !isStorefrontRoot);

  const bottomTabs: Array<{ key: CustomerTab; label: string; icon: typeof Home }> = [
    { key: 'home', label: t.nav.gifts, icon: Home },
    { key: 'governorates', label: t.nav.governorates, icon: MapPin },
    { key: 'gifts', label: t.nav.divisions, icon: Gift },
    { key: 'account', label: t.nav.account, icon: UserIcon },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6F4] text-[#16241E]">
      <Header
        lang={lang}
        currency={currency}
        portalMode={portalMode}
        activePartnerTab={activePartnerTab}
        showTopHomeBtn={showTopHomeBtn}
        bagCount={bagCount}
        searchOpen={searchOpen}
        onChangeCurrency={setCurrency}
        onToggleSearch={() => {
          if (portalMode !== 'customer' || activeCustomerTab === 'account') {
            setPortalMode('customer');
            setActiveCustomerTab('home');
            setSearchOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setSearchOpen((prev) => {
              const next = !prev;
              if (next) window.scrollTo({ top: 0, behavior: 'smooth' });
              return next;
            });
          }
        }}
        onToggleLang={() => setLang((p) => (p === 'ar' ? 'en' : 'ar'))}
        onGoHome={handleGoHome}
        onOpenBag={() => setBagOpen(true)}
        onSelectPartnerTab={setActivePartnerTab}
        onExitPartnerConsole={handleGoHome}
        onOpenCustomerAccount={() => {
          setPortalMode('customer');
          setActiveCustomerTab('account');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="flex-1">
        {portalMode === 'customer' ? (
          activeCustomerTab === 'account' ? (
            <div className="pb-24">
              <CustomerPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
                profile={profile}
                onProfileUpdated={setProfile}
              />
            </div>
          ) : (
            <StorefrontView
              lang={lang}
              currency={currency}
              selectedGovernorate={selectedGovernorate}
              liveGovernorateProducts={liveGovProducts}
              liveAllProducts={liveAllProducts}
              publicStores={publicStores}
              deliveryCity={selectedDeliveryCity}
              hasSelectedDestination={hasSelectedDestination}
              homeResetKey={homeResetKey}
              drillShortcut={drillShortcut}
              searchOpen={searchOpen}
              onCloseSearch={() => setSearchOpen(false)}
              onDrillLevelChange={setIsStorefrontRoot}
              onToggleLang={() => setLang((p) => (p === 'ar' ? 'en' : 'ar'))}
              onSelectGovernorate={handleSelectGovernorate}
              onSelectDeliveryCity={handleSelectDeliveryCity}
              onAddToBag={handleAddToBag}
              onOpenStoreChat={(storeId, storeName) =>
                setActiveChatModal({ isOpen: true, storeId, storeName })
              }
              governorates={configuredGovernorates}
              platformCatalog={platformCatalog}
            />
          )
        ) : (
          <div className="pb-12">
            {activePartnerTab === 'merchant' && (
              <MerchantPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
                profile={profile}
                onProfileUpdated={setProfile}
                platformCatalog={platformCatalog}
              />
            )}

            {(activePartnerTab === 'staff' || activePartnerTab === 'operations') && (
              <StaffPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
                staffPerm={staffPerm}
                onGoCustomerAuth={() => {
                  setPortalMode('customer');
                  setActiveCustomerTab('account');
                }}
                platformCatalog={platformCatalog}
                products={liveAllProducts}
                onSavePlatformCatalog={async (next) => {
                  // Persist first; do not make unsaved catalog changes appear successful in the UI.
                  await savePlatformCatalog(next);
                  setPlatformCatalog(next);
                }}
              />
            )}

            {activePartnerTab === 'owner' && (
              <OwnerAdminPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
                staffPerm={staffPerm}
                platformCatalog={platformCatalog}
                products={liveAllProducts}
                onSavePlatformCatalog={async (next) => {
                  // Persist first; do not make unsaved catalog changes appear successful in the UI.
                  await savePlatformCatalog(next);
                  setPlatformCatalog(next);
                }}
                onGoCustomerAuth={() => {
                  setPortalMode('customer');
                  setActiveCustomerTab('account');
                }}
              />
            )}
          </div>
        )}
      </main>

      {/* Clean Minimal Footer with Dedicated External-Style Partner & Control Portal Entry */}
      <footer
        className={`bg-white border-t border-[#E2EAE5] text-[#42544C] py-8 ${
          portalMode === 'customer' ? 'pb-28' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2.5">
              <BrandEmblem className="w-8 h-8 shrink-0 drop-shadow-[0_2px_8px_rgba(166,119,30,0.3)]" />
              <div className="flex flex-col leading-none">
                <span className="font-display text-lg sm:text-xl font-bold tracking-tight bg-gradient-to-l from-[#7F5810] via-[#C4922A] to-[#7A530E] bg-clip-text text-transparent">
                  {t.brand}
                </span>
                <span className="text-[9px] tracking-[0.22em] font-semibold text-[#0D5D43] mt-0.5">
                  SYRIANA CADEAU
                </span>
              </div>
            </div>
            <p className="text-[#5A6B63]">{t.footer.company}</p>
          </div>

          {portalMode === 'customer' ? (
            <div className="flex flex-col items-end gap-2 text-end">
              <p className="font-semibold text-[#0D5D43]">
                {lang === 'ar' ? 'سريانا كدو - من شركة سريانا للتجارة القطرية' : 'SYRIANA CADEAU - By Syriana Qatari Trading Company'}
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleOpenPartnerPortal('merchant')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F6F4] hover:bg-[#E4EFE9] text-[#0D5D43] font-bold border border-[#DCE5DF] cursor-pointer transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {lang === 'ar'
                    ? 'بوابة أصحاب المتاجر والموظفين ولوحة التحكم المستقلة'
                    : 'Merchants, Staff & Owner Control Console'}
                </span>
              </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoHome}
              className="px-4 py-2 rounded-xl bg-[#0D5D43] text-white font-bold cursor-pointer"
            >
              {lang === 'ar' ? 'العودة لتطبيق العملاء' : 'Back to Customer App'}
            </button>
          )}
        </div>
      </footer>

      {/* Customer Bottom Tab Navigation Bar (Matching Screenshots 1:1) */}
      {portalMode === 'customer' && (
        <nav
          aria-label={lang === 'ar' ? 'التنقل السريع للعملاء' : 'Customer Navigation'}
          className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DCE5DF] shadow-[0_-6px_24px_rgba(13,93,67,0.08)]"
        >
          <div className="max-w-2xl mx-auto px-3 py-2 grid grid-cols-4 gap-1.5">
            {bottomTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeCustomerTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleCustomerTabSelect(tab.key)}
                  className={`flex flex-col items-center justify-center gap-1 py-1.5 px-2 rounded-2xl transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E3EFE9] text-[#0D5D43] font-bold'
                      : 'text-[#5A6B63] hover:text-[#0D5D43]'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] leading-none whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <CartDrawer
        isOpen={bagOpen}
        lang={lang}
        currency={currency}
        items={cart}
        selectedGovernorate={selectedGovernorate}
        deliveryCity={selectedDeliveryCity}
        firebaseUser={firebaseUser}
        profile={profile}
        onChangeCurrency={setCurrency}
        onClose={() => setBagOpen(false)}
        onUpdateQuantity={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setCart([])}
        onRequireAuth={() => {
          setBagOpen(false);
          setPortalMode('customer');
          setActiveCustomerTab('account');
        }}
        onTrackOrders={() => {
          setBagOpen(false);
          setPortalMode('customer');
          setActiveCustomerTab('account');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenStoreChat={(storeId, storeName) => {
          if (!firebaseUser) {
            setPortalMode('customer');
            setActiveCustomerTab('account');
            return;
          }
          setActiveChatModal({ isOpen: true, storeId, storeName });
        }}
      />

      {/* Keep each bag within the selected delivery province/city. */}
      {storeConflictModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-lg rounded-3xl p-6 sm:p-7 shadow-2xl border border-[#DCE5DF] space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Store className="w-6 h-6 text-[#A6771E]" />
              </div>
              <div>
                <h3 className="font-bold text-base sm:text-lg text-[#16241E]">
                  {storeConflictModal.reason === 'missing_city'
                    ? lang === 'ar' ? 'موقع المتجر غير مكتمل' : 'Store location is incomplete'
                    : storeConflictModal.reason === 'city'
                      ? lang === 'ar' ? 'المتجر خارج مدينة التسليم' : 'Store is outside the delivery city'
                      : lang === 'ar' ? 'المتجر خارج محافظة التسليم' : 'Store is outside the delivery governorate'}
                </h3>
                <p className="text-xs text-[#5A6B63]">
                  {storeConflictModal.reason === 'missing_city'
                    ? lang === 'ar' ? 'لا يمكن إضافة هذا المتجر إلى وجهة مدينة قبل تسجيل موقعه الصحيح.' : 'This store cannot be added to a city-specific destination until its location is registered.'
                    : storeConflictModal.reason === 'city'
                      ? lang === 'ar' ? 'يجب أن تطابق مدينة التسليم مدينة المتجر.' : 'The delivery city must match the store city.'
                      : lang === 'ar' ? 'اختر وجهة التوصيل أولاً؛ لا يمكن جمع محافظتين في السلة.' : 'Choose a delivery destination first; one cart cannot span governorates.'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8FAF9] border border-[#E2EAE5] text-xs text-[#33463E] leading-relaxed space-y-2">
              <p className="font-semibold text-[#0D5D43]">
                  {storeConflictModal.reason === 'missing_city'
                    ? lang === 'ar' ? `المتجر: ${storeConflictModal.pendingProduct.storeName}. سجّل المحافظة والمدينة في ملف المتجر قبل عرض منتجاته للتوصيل إلى مدينة محددة.` : `Store: ${storeConflictModal.pendingProduct.storeName}. Register its governorate and city before offering it for city-specific delivery.`
                    : storeConflictModal.reason === 'city'
                      ? lang === 'ar' ? `وجهتك الحالية: ${storeConflictModal.currentGovernorateName}${storeConflictModal.currentDeliveryCityName ? ` · ${storeConflictModal.currentDeliveryCityName}` : ''}. مدينة المتجر: ${storeConflictModal.newDeliveryCityName || 'غير محددة'}.` : `Current destination: ${storeConflictModal.currentGovernorateName}${storeConflictModal.currentDeliveryCityName ? ` · ${storeConflictModal.currentDeliveryCityName}` : ''}. Store city: ${storeConflictModal.newDeliveryCityName || 'not set'}.`
                      : lang === 'ar' ? `وجهتك الحالية: ${storeConflictModal.currentGovernorateName}. محافظة المتجر: ${storeConflictModal.newGovernorateName}.` : `Current destination: ${storeConflictModal.currentGovernorateName}. Store governorate: ${storeConflictModal.newGovernorateName}.`}
              </p>
              <p>
                  {storeConflictModal.reason === 'missing_city'
                    ? lang === 'ar' ? 'تم منع الإضافة حتى لا يُقبل عنوان في مدينة خاطئة.' : 'Adding is blocked to prevent delivery to the wrong city.'
                    : lang === 'ar' ? 'التبديل المقصود سيُفرغ السلة ويضيف هذا المنتج بعد تعيين وجهة المتجر.' : 'An intentional switch clears the current cart and adds this product after setting the store destination.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStoreConflictModal(null)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[#DCE5DF] bg-white text-[#5A6B63] hover:bg-[#F3F6F4] font-bold text-xs cursor-pointer transition-colors"
              >
                {lang === 'ar' ? (cart.length > 0 ? 'الاحتفاظ بالسلة الحالية' : 'إلغاء') : (cart.length > 0 ? 'Keep Current Cart' : 'Cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmGovernorateSwitch}
                disabled={storeConflictModal.reason === 'missing_city'}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0D5D43] text-white hover:bg-[#0A4733] font-bold text-xs cursor-pointer transition-colors shadow-sm"
              >
                {storeConflictModal.reason === 'missing_city'
                  ? lang === 'ar' ? 'لا يمكن الإضافة حتى تسجيل الموقع' : 'Cannot add until location is registered'
                  : storeConflictModal.reason === 'city'
                    ? lang === 'ar' ? `التبديل إلى ${storeConflictModal.newDeliveryCityName || 'مدينة المتجر'} وإضافة المنتج` : `Switch to ${storeConflictModal.newDeliveryCityName || 'store city'} & add item`
                    : lang === 'ar' ? `التبديل إلى ${storeConflictModal.newGovernorateName} وإضافة المنتج` : `Switch to ${storeConflictModal.newGovernorateName} & add item`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Masked Customer-Merchant WhatsApp Chat Dialog */}
      {activeChatModal && (
        <CustomerMerchantChatModal
          isOpen={activeChatModal.isOpen}
          storeId={activeChatModal.storeId}
          storeName={activeChatModal.storeName}
          currentUser={firebaseUser}
          profile={profile}
          currentRole={portalMode === 'partners' && activePartnerTab === 'merchant' ? 'merchant' : 'customer'}
          onClose={() => setActiveChatModal(null)}
          onAddQuoteToCart={handleAddCustomQuoteToCart}
        />
      )}

      {/* Left Floating Chat Center */}
      {showConsoleShortcut && (
        <button
          type="button"
          onClick={() => handleOpenPartnerPortal(isOwnerAccount ? 'owner' : 'staff')}
          className="fixed bottom-24 end-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#0D5D43] px-4 py-3 text-xs font-bold text-white shadow-[0_10px_28px_rgba(13,93,67,0.35)] hover:bg-[#094733] cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
          <span>
            {isOwnerAccount
              ? lang === 'ar'
                ? 'لوحة تحكم المالك'
                : 'Owner console'
              : lang === 'ar'
                ? 'لوحة الموظف'
                : 'Staff console'}
          </span>
        </button>
      )}
    </div>
  );
}
