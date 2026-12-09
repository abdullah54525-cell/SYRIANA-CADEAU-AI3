import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { Gift, Home, MapPin, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CustomerPortal } from './components/CustomerPortal';
import { BrandEmblem } from './components/BrandLogo';
import { CustomerTab, Header, PartnerTab } from './components/Header';
import { MerchantPortal } from './components/MerchantPortal';
import { OwnerAdminPortal } from './components/OwnerAdminPortal';
import { StaffPortal } from './components/StaffPortal';
import { StorefrontView } from './components/StorefrontView';
import { SYRIAN_GOVERNORATES } from './data/catalog';
import { UI_COPY } from './data/translations';
import { auth } from './firebase';
import {
  fetchStaffPermission,
  fetchUserProfile,
  getLocalFallbackSession,
  subscribeAllActiveProducts,
} from './services/firestoreService';
import {
  AppUser,
  CartItem,
  Currency,
  Language,
  StaffPermission,
  StoreProduct,
  UserProfile,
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

  const initialFallback = getLocalFallbackSession();
  const [firebaseUser, setFirebaseUser] = useState<AppUser | null>(() => initialFallback?.user || null);
  const [profile, setProfile] = useState<UserProfile | null>(() => initialFallback?.profile || null);
  const [staffPerm, setStaffPerm] = useState<StaffPermission | null>(() => initialFallback?.staffPerm || null);

  const [liveAllProducts, setLiveAllProducts] = useState<StoreProduct[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => readStored<CartItem[]>('sc_cart', []));
  const [bagOpen, setBagOpen] = useState(false);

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

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUser(user);
        try {
          const [prof, sPerm] = await Promise.all([
            fetchUserProfile(user.uid),
            fetchStaffPermission(user.uid),
          ]);
          setProfile(prof);
          setStaffPerm(sPerm);
        } catch {
          setProfile(null);
          setStaffPerm(null);
        }
      } else {
        const fallback = getLocalFallbackSession();
        if (fallback) {
          setFirebaseUser(fallback.user);
          setProfile(fallback.profile);
          setStaffPerm(fallback.staffPerm);
        } else {
          setFirebaseUser(null);
          setProfile(null);
          setStaffPerm(null);
        }
      }
    });

    const handleLocalChange = () => {
      const fallback = getLocalFallbackSession();
      if (fallback) {
        setFirebaseUser(fallback.user);
        setProfile(fallback.profile);
        setStaffPerm(fallback.staffPerm);
      } else if (!auth.currentUser) {
        setFirebaseUser(null);
        setProfile(null);
        setStaffPerm(null);
      }
    };

    window.addEventListener('sc_auth_change', handleLocalChange);

    return () => {
      unsub();
      window.removeEventListener('sc_auth_change', handleLocalChange);
    };
  }, []);

  // All-Syria live Firestore products listener (scoped per governorate for browse & global for search)
  useEffect(() => {
    const unsub = subscribeAllActiveProducts(setLiveAllProducts);
    return () => unsub();
  }, []);

  const liveGovProducts = useMemo(
    () => liveAllProducts.filter((p) => p.governorateId === selectedGovId),
    [liveAllProducts, selectedGovId]
  );

  const selectedGovernorate =
    SYRIAN_GOVERNORATES.find((g) => g.id === selectedGovId) || SYRIAN_GOVERNORATES[0];

  const handleSelectGovernorate = (newGovId: string) => {
    if (newGovId !== selectedGovId && cart.length > 0) {
      setCart([]);
    }
    setSelectedGovId(newGovId);
  };

  const handleAddToBag = (product: StoreProduct, selectedSize?: string) => {
    const sizeKey = selectedSize || '';
    setCart((prev) => {
      const sameGov = prev.every((i) => i.product.governorateId === product.governorateId);
      const base = sameGov ? prev : [];
      const existingIdx = base.findIndex(
        (i) => i.product.productId === product.productId && (i.selectedSize || '') === sizeKey
      );
      if (existingIdx > -1) {
        const next = [...base];
        next[existingIdx] = { ...next[existingIdx], quantity: next[existingIdx].quantity + 1 };
        return next;
      }
      return [
        ...base,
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
              homeResetKey={homeResetKey}
              drillShortcut={drillShortcut}
              searchOpen={searchOpen}
              onCloseSearch={() => setSearchOpen(false)}
              onDrillLevelChange={setIsStorefrontRoot}
              onToggleLang={() => setLang((p) => (p === 'ar' ? 'en' : 'ar'))}
              onSelectGovernorate={handleSelectGovernorate}
              onAddToBag={handleAddToBag}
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
              />
            )}

            {activePartnerTab === 'staff' && (
              <StaffPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
                staffPerm={staffPerm}
                onGoCustomerAuth={() => {
                  setPortalMode('customer');
                  setActiveCustomerTab('account');
                }}
              />
            )}

            {activePartnerTab === 'owner' && (
              <OwnerAdminPortal
                lang={lang}
                currency={currency}
                firebaseUser={firebaseUser}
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
            <div className="flex flex-wrap items-center gap-2">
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
      />
    </div>
  );
}