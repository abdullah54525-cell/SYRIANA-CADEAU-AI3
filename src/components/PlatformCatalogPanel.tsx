import { ImagePlus, MapPin, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CATEGORY_CARDS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { Governorate, Language, LocalizedText, PlatformCatalogConfig, Store } from '../types';
import { uploadImageFromDevice } from '../services/mediaService';

const DEFAULT_CATEGORY_ROWS: NonNullable<PlatformCatalogConfig['categoryRows']> = [
  { id: 'fashion', title: { ar: 'الأزياء والهدايا', en: 'Fashion & Gifts' }, categoryIds: ['flowers_cakes_sweets', 'kids_toys', 'fashion_shoes_accessories'], visible: true, order: 0 },
  { id: 'shopping', title: { ar: 'الإلكترونيات والتسوق', en: 'Electronics & Shopping' }, categoryIds: ['home_supplies', 'electronics_telecom', 'gift_stores'], visible: true, order: 1 },
  { id: 'food', title: { ar: 'المطاعم والمناسبات', en: 'Restaurants & Occasions' }, categoryIds: ['restaurants_cafes', 'flowers_cakes_sweets', 'cleaning_companies'], visible: true, order: 2 },
];


interface Props {
  lang: Language;
  mode?: 'governorates' | 'display' | 'design';
  config: PlatformCatalogConfig;
  stores: Store[];
  onReassignStores: (storeIds: string[], categoryId: string) => Promise<void>;
  onAddStoreToCategory?: (categoryId: string) => void;
  onSave: (config: PlatformCatalogConfig) => Promise<void>;
  onRenameCity?: (governorateId: string, oldCityNames: string[], newCityName: string) => Promise<void>;
}

const emptyText = (): LocalizedText => ({ ar: '', en: '' });


export function PlatformCatalogPanel({ lang, mode = 'governorates', config, stores, onReassignStores, onAddStoreToCategory, onSave, onRenameCity }: Props) {
  const [draft, setDraft] = useState<PlatformCatalogConfig>(config);
  const [selectedGovId, setSelectedGovId] = useState(SYRIAN_GOVERNORATES[0].id);
  const [newCityAr, setNewCityAr] = useState('');
  const [newCityEn, setNewCityEn] = useState('');
  const [newCategoryAr, setNewCategoryAr] = useState('');
  const [newCategoryEn, setNewCategoryEn] = useState('');
  const [newCategoryImage, setNewCategoryImage] = useState('');
  const [newCategoryParentId, setNewCategoryParentId] = useState('');
  const [newGroupAr, setNewGroupAr] = useState('');
  const [newGroupEn, setNewGroupEn] = useState('');
  const [newHeroImage, setNewHeroImage] = useState('');
  const [newHeroTitle, setNewHeroTitle] = useState('');
  const [newHeroTitleEn, setNewHeroTitleEn] = useState('');
  const [newHeroSubtitle, setNewHeroSubtitle] = useState('');
  const [newHeroSubtitleEn, setNewHeroSubtitleEn] = useState('');
  const [occasionText, setOccasionText] = useState<string | null>(null);
  const [occasionTextEn, setOccasionTextEn] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  // Preserve the persisted city names before the first edit so linked store/product
  // records can be renamed from the true old value, not the already-edited draft.
  const [cityOriginalNames, setCityOriginalNames] = useState<Record<string, { ar: string; en: string }>>({});

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const selectedGov = useMemo<Governorate>(
    () => { const base = SYRIAN_GOVERNORATES.find((item) => item.id === selectedGovId) || SYRIAN_GOVERNORATES[0]; return { ...base, name: draft.governorateNames?.[base.id] || base.name }; },
    [selectedGovId, draft.governorateNames]
  );
  const cities = draft.governorateCities[selectedGov.id] || selectedGov.cities;
  const categoryRows = draft.categoryRows ?? DEFAULT_CATEGORY_ROWS;

  const updateDraft = (next: Partial<PlatformCatalogConfig>) => setDraft((prev) => ({ ...prev, ...next }));
  const persistConfig = async (nextConfig: PlatformCatalogConfig, successMessage?: string) => {
    setBusy(true);
    setMessage('');
    const imageUrls = [
      ...Object.values(nextConfig.governorateImages || {}),
      ...Object.values(nextConfig.categoryImages || {}),
      ...(nextConfig.customCategories || []).map((item) => item.image || ''),
      ...(nextConfig.heroSlides || []).map((item) => item.image || ''),
    ].filter(Boolean);
    if (imageUrls.some((url) => !/^https:\/\//i.test(url))) {
      setBusy(false);
      setMessage(lang === 'ar' ? 'روابط الصور يجب أن تبدأ بـ https://.' : 'Image URLs must start with https://.');
      return false;
    }
    try {
      await onSave(nextConfig);
      setDraft(nextConfig);
      setMessage(successMessage || (lang === 'ar' ? 'تم حفظ إعدادات المحافظات والمدن والأقسام.' : 'Catalog settings saved.'));
      return true;
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error);
      let detail = raw;
      try {
        const parsed = JSON.parse(raw) as { error?: string };
        const code = String(parsed.error || '');
        if (code === 'Missing or insufficient permissions.' || code === 'permission-denied') {
          detail = lang === 'ar' ? 'رفضت Firestore العملية: تحقق من توثيق بريد حساب المالك ونشر قواعد الصلاحيات.' : 'Firestore denied this operation. Verify the owner email and deployed security rules.';
        } else if (code) {
          detail = code;
        }
      } catch {
        // Keep the original human-readable error.
      }
      setMessage(detail || (lang === 'ar' ? 'تعذر الحفظ.' : 'Save failed.'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = async () => { await persistConfig(draft); };

  const addCity = async () => {
    const cityAr = newCityAr.trim();
    if (!cityAr || !newCityEn.trim()) { setMessage(lang === 'ar' ? 'أدخل اسم المدينة بالعربية والإنجليزية.' : 'Enter the city name in Arabic and English.'); return; }
    if (cities.some((city) => city.ar.trim().toLocaleLowerCase() === cityAr.toLocaleLowerCase() || city.en.trim().toLocaleLowerCase() === (newCityEn.trim() || cityAr).toLocaleLowerCase())) {
      setMessage(lang === 'ar' ? 'هذه المدينة موجودة بالفعل.' : 'This city already exists.');
      return;
    }
    const nextCities = [...cities, { ar: cityAr, en: newCityEn.trim() }];
    const nextConfig = { ...draft, governorateCities: { ...draft.governorateCities, [selectedGov.id]: nextCities } };
    if (await persistConfig(nextConfig, lang === 'ar' ? 'تمت إضافة المدينة وحفظها مباشرة.' : 'City added and saved.')) {
      setNewCityAr('');
      setNewCityEn('');
    }
  };

  const saveCity = async (index: number) => {
    const current = cities[index];
    if (!current) return;
    const editKey = `${selectedGov.id}:${index}`;
    const original = cityOriginalNames[editKey] || { ar: current.ar, en: current.en };
    const nextCity = { ar: current.ar.trim(), en: current.en.trim() };
    if (!nextCity.ar || !nextCity.en) { setMessage(lang === 'ar' ? 'أدخل اسم المدينة بالعربية والإنجليزية.' : 'Enter the city name in Arabic and English.'); return; }
    if (cities.some((item, cityIndex) => cityIndex !== index && (item.ar.trim().toLowerCase() === nextCity.ar.toLowerCase() || item.en.trim().toLowerCase() === nextCity.en.toLowerCase()))) { setMessage(lang === 'ar' ? 'يوجد اسم مدينة مكرر في المحافظة.' : 'A city with that name already exists.'); return; }
    const nextCities = cities.map((item, cityIndex) => cityIndex === index ? nextCity : item);
    const nextConfig = { ...draft, governorateCities: { ...draft.governorateCities, [selectedGov.id]: nextCities } };
    const renamed = Boolean(onRenameCity && (original.ar !== nextCity.ar || original.en !== nextCity.en));
    try {
      if (renamed) await onRenameCity?.(selectedGov.id, [original.ar, original.en], nextCity.ar);
      const saved = await persistConfig(nextConfig, lang === 'ar' ? 'تم تحديث المدينة وربط المتاجر والمنتجات باسمها الجديد.' : 'City renamed and linked stores/products updated.');
      if (!saved) {
        // Best-effort rollback keeps store/product city values aligned with the
        // unchanged catalog document when its write is rejected.
        if (renamed) await onRenameCity?.(selectedGov.id, [nextCity.ar], original.ar);
        return;
      }
      setCityOriginalNames((prev) => { const next = { ...prev }; delete next[editKey]; return next; });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : lang === 'ar' ? 'تعذر تحديث المدينة.' : 'Could not rename city.');
    }
  };

  const removeCity = async (index: number) => {
    const city = cities[index];
    if (!city) return;
    const normalizedNames = [city.ar, city.en]
      .map((name) => name.trim().toLocaleLowerCase())
      .filter(Boolean);
    const assignedStores = stores.filter((store) =>
      store.governorateId === selectedGov.id &&
      normalizedNames.includes(store.city.trim().toLocaleLowerCase())
    );
    if (assignedStores.length > 0) {
      setMessage(lang === 'ar'
        ? `لا يمكن حذف هذه المدينة لأنها مرتبطة بـ ${assignedStores.length} متجر. انقل المتاجر إلى مدينة أخرى أولاً.`
        : `This city is assigned to ${assignedStores.length} store(s). Reassign those stores before removing the city.`);
      return;
    }
    const nextCities = cities.filter((_, cityIndex) => cityIndex !== index);
    const nextConfig = { ...draft, governorateCities: { ...draft.governorateCities, [selectedGov.id]: nextCities } };
    await persistConfig(nextConfig, lang === 'ar' ? 'تم حذف المدينة وحفظ التعديل.' : 'City removed and saved.');
  };

  const setGovImage = (image: string) => {
    updateDraft({ governorateImages: { ...draft.governorateImages, [selectedGov.id]: image.trim() } });
  };

  const saveGovernorateName = async () => {
    if (!selectedGov.name.ar.trim() || !selectedGov.name.en.trim()) { setMessage(lang === 'ar' ? 'أدخل اسم المحافظة بالعربية والإنجليزية.' : 'Enter the governorate name in Arabic and English.'); return; }
    const next = { ...draft, governorateNames: { ...(draft.governorateNames || {}), [selectedGov.id]: selectedGov.name } };
    await persistConfig(next, lang === 'ar' ? 'تم حفظ اسمي المحافظة بالعربية والإنجليزية.' : 'Governorate names saved.');
  };

  const saveGovernorateImage = async () => {
    const next = { ...draft, governorateImages: { ...draft.governorateImages, [selectedGov.id]: (draft.governorateImages[selectedGov.id] || '').trim() } };
    await persistConfig(next, lang === 'ar' ? 'تم حفظ صورة المحافظة.' : 'Governorate image saved.');
  };

  const setCategoryImage = (categoryId: string, image: string) => {
    updateDraft({ categoryImages: { ...draft.categoryImages, [categoryId]: image.trim() } });
  };

  const saveCategoryImage = async (categoryId: string) => {
    const next = { ...draft, categoryImages: { ...draft.categoryImages, [categoryId]: (draft.categoryImages[categoryId] || '').trim() } };
    await persistConfig(next, lang === 'ar' ? 'تم حفظ صورة القسم.' : 'Category image saved.');
  };

  const handleImageUpload = async (
    file: File | undefined,
    area: 'catalog' | 'content',
    entityId: string,
    onImage: (image: string) => void | boolean | Promise<void | boolean>
  ) => {
    if (!file) return;
    setBusy(true);
    setMessage(lang === 'ar' ? 'جارٍ تجهيز الصورة ورفعها، يرجى الانتظار...' : 'Preparing and uploading image, please wait...');
    try {
      const image = await uploadImageFromDevice(file, area, entityId);
      const saved = await onImage(image);
      if (saved === false) return;
      setMessage(saved === true
        ? (lang === 'ar' ? 'تم رفع الصورة وحفظ رابطها في إعدادات المنصة.' : 'Image uploaded and its URL saved to platform settings.')
        : (lang === 'ar' ? 'تم رفع الصورة بنجاح. أصبحت جاهزة للإضافة؛ اضغط حفظ القسم لإتمام الحفظ.' : 'Image uploaded. It is ready to attach; save the section to persist it.'));
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      const detail = code === 'storage/bucket-not-found'
        ? (lang === 'ar' ? 'حاوية Firebase Storage غير مفعّلة أو غير موجودة. يجب تفعيل Storage وربط الفوترة بالمشروع أولاً.' : 'Firebase Storage bucket is unavailable. Enable Storage and billing for this project first.')
        : code === 'storage/unauthorized'
          ? (lang === 'ar' ? 'رفض Firebase Storage الرفع. تحقق من توثيق بريد المالك ونشر قواعد Storage.' : 'Firebase Storage denied the upload. Verify the owner email and deployed Storage rules.')
          : error instanceof Error ? error.message : lang === 'ar' ? 'تعذر رفع الصورة.' : 'Image upload failed.';
      setMessage(detail);
    } finally {
      setBusy(false);
    }
  };

  const toggleCategory = async (categoryId: string) => {
    const hidden = draft.hiddenCategoryIds || [];
    const nextConfig = { ...draft, hiddenCategoryIds: hidden.includes(categoryId) ? hidden.filter((id) => id !== categoryId) : [...hidden, categoryId] };
    await persistConfig(nextConfig, lang === 'ar' ? 'تم تحديث ظهور القسم.' : 'Category visibility updated.');
  };

  const addCategory = async () => {
    const id = `custom-${crypto.randomUUID().slice(0, 8)}`;
    if (!newCategoryAr.trim() || !newCategoryEn.trim()) { setMessage(lang === 'ar' ? 'أدخل اسم القسم بالعربية والإنجليزية.' : 'Enter the section name in Arabic and English.'); return; }
    if (!newCategoryImage.trim()) { setMessage(lang === 'ar' ? 'ارفع صورة القسم قبل إضافته.' : 'Upload a category image before adding it.'); return; }
    if (!newCategoryParentId || !categoryRows.some((row) => row.id === newCategoryParentId)) { setMessage(lang === 'ar' ? 'اختر الكاتجوري الرئيسي الذي يتبعه هذا القسم.' : 'Choose the parent category for this section.'); return; }
    const normalizedAr = newCategoryAr.trim().toLocaleLowerCase();
    const normalizedEn = (newCategoryEn.trim() || newCategoryAr.trim()).toLocaleLowerCase();
    const duplicate = (draft.customCategories || []).some((item) => [item.label.ar, item.label.en].some((name) => name.trim().toLocaleLowerCase() === normalizedAr || name.trim().toLocaleLowerCase() === normalizedEn));
    if (duplicate) { setMessage(lang === 'ar' ? 'يوجد قسم بهذا الاسم بالفعل. أضف المتجر إلى القسم الموجود بدلاً من إنشاء قسم مكرر.' : 'A category with this name already exists. Add the store to the existing category instead.'); return; }
    if (newCategoryImage.trim() && !/^https:\/\//i.test(newCategoryImage.trim())) {
      setMessage(lang === 'ar' ? 'رابط الصورة يجب أن يبدأ بـ https://' : 'Image URL must start with https://');
      return;
    }
    const next = [...(draft.customCategories || []), {
      id,
      label: { ar: newCategoryAr.trim(), en: newCategoryEn.trim() },
      subLabel: { ar: 'قسم جديد', en: 'New division' },
      image: newCategoryImage.trim(),
      ...(newCategoryParentId ? { parentCategoryId: newCategoryParentId } : {}),
    }];
    const nextConfig = { ...draft, customCategories: next };
    if (await persistConfig(nextConfig, lang === 'ar' ? 'تمت إضافة القسم وحفظه مباشرة.' : 'Category added and saved.')) {
      setNewCategoryAr('');
      setNewCategoryEn('');
      setNewCategoryImage('');
      setNewCategoryParentId('');
    }
  };

  const addHeroSlide = async () => {
    if (!newHeroImage.trim() || !newHeroTitle.trim() || !newHeroTitleEn.trim()) { setMessage(lang === 'ar' ? 'ارفع صورة البنر وأدخل عنوانه أولاً.' : 'Upload a banner image and enter its title first.'); return; }
    const slides = draft.heroSlides || [];
    const next = { ...draft, heroSlides: [...slides, { id: `hero-${Date.now()}`, image: newHeroImage.trim(), title: { ar: newHeroTitle.trim(), en: newHeroTitleEn.trim() }, subtitle: { ar: newHeroSubtitle.trim(), en: newHeroSubtitleEn.trim() }, cta: { ar: 'اختر محافظتك أولاً', en: 'Choose your governorate' }, visible: true, order: slides.length }] };
    if (await persistConfig(next, lang === 'ar' ? 'تمت إضافة البنر وحفظه.' : 'Banner added and saved.')) { setNewHeroImage(''); setNewHeroTitle(''); setNewHeroTitleEn(''); setNewHeroSubtitle(''); setNewHeroSubtitleEn(''); }
  };

  const setOccasions = (value: string, locale: 'ar' | 'en') => {
    if (locale === 'ar') setOccasionText(value); else setOccasionTextEn(value);
    const lines = value.split('\n').map((label) => label.trim());
    const current = (draft.occasionItems || []).slice().sort((a, b) => a.order - b.order);
    const arLines = locale === 'ar' ? lines : current.map((item) => item.label.ar);
    const enLines = locale === 'en' ? lines : current.map((item) => item.label.en);
    const count = Math.max(arLines.length, enLines.length);
    const items = Array.from({ length: count }, (_, index) => ({ id: current[index]?.id || `occasion-${index}`, label: { ar: arLines[index] || enLines[index] || '', en: enLines[index] || arLines[index] || '' }, visible: true, order: index })).filter((item) => item.label.ar || item.label.en);
    updateDraft({ occasionItems: items });
  };

  const removeCustomCategory = async (categoryId: string) => {
    const assignedStores = stores.filter((store) => store.categorySectionId === categoryId || store.category === categoryId);
    if (assignedStores.length > 0) {
      setMessage(lang === 'ar' ? `لا يمكن حذف هذا القسم لأنه مرتبط بـ ${assignedStores.length} متجر. انقل المتاجر إلى قسم آخر أولاً.` : `Cannot delete this section while ${assignedStores.length} store(s) are assigned to it. Move them first.`);
      return;
    }
    const nextConfig = {
      ...draft,
      customCategories: (draft.customCategories || []).filter((category) => category.id !== categoryId),
      categoryImages: Object.fromEntries(
        Object.entries(draft.categoryImages || {}).filter(([id]) => id !== categoryId)
      ),
    };
    await persistConfig(
      nextConfig,
      lang === 'ar' ? 'تم حذف القسم وحفظ التعديل مباشرة.' : 'Category removed and saved immediately.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#DCD7CB] bg-[#FCFBF8] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#141517]">{mode === 'governorates' ? (lang === 'ar' ? 'إدارة المحافظات والمدن' : 'Governorates & Cities') : mode === 'display' ? (lang === 'ar' ? 'مجموعات عرض التطبيق وأقسام المتاجر' : 'App Display Groups & Store Sections') : (lang === 'ar' ? 'تصاميم التطبيق والبنرات والشريط المتحرك' : 'App Designs, Banners & Ticker')}</h2>
            <p className="text-xs text-[#5B554E] mt-1">{mode === 'governorates' ? (lang === 'ar' ? 'إدارة مستقلة لأسماء المحافظات والمدن وصور المحافظات.' : 'Independent management of governorate names, city names and landmark images.') : mode === 'display' ? (lang === 'ar' ? 'إدارة المجموعات الرئيسية وأقسام المتاجر والصور والظهور.' : 'Manage main groups, store sections, images and visibility.') : (lang === 'ar' ? 'إدارة البنرات والعناوين والعروض النصية المتحركة.' : 'Manage banners, titles and rotating promotional text.')}</p>
          </div>
          <button type="button" onClick={() => void save()} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#007A3D] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">
            <Save className="h-4 w-4" />{busy ? (lang === 'ar' ? 'جاري الحفظ...' : 'Saving...') : (lang === 'ar' ? 'حفظ كل التعديلات' : 'Save all changes')}
          </button>
        </div>
        {message && <div className="rounded-lg border border-[#C6DDD1] bg-[#EAF4EE] p-3 text-xs font-semibold text-[#073B21]">{message}</div>}

        {mode === 'design' && <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[#DCD7CB] bg-white p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#16241E]">{lang === 'ar' ? 'شرائح البنر المتحرك' : 'Hero carousel slides'}</h3>
            {(draft.heroSlides || []).slice().sort((a, b) => a.order - b.order).map((slide) => <div key={slide.id} className="grid gap-2 rounded-lg border border-[#E4E0D5] bg-[#F4F2EC] p-3 sm:grid-cols-[100px_1fr_auto]"><img src={slide.image} alt="" className="h-16 w-24 rounded object-cover" /><div className="grid gap-2 sm:grid-cols-2"><input value={slide.title.ar} onChange={(event) => updateDraft({ heroSlides: (draft.heroSlides || []).map((item) => item.id === slide.id ? { ...item, title: { ...item.title, ar: event.target.value } } : item) })} placeholder="عنوان البنر بالعربية" className="rounded border px-2 py-1 text-xs" /><input dir="ltr" value={slide.title.en} onChange={(event) => updateDraft({ heroSlides: (draft.heroSlides || []).map((item) => item.id === slide.id ? { ...item, title: { ...item.title, en: event.target.value } } : item) })} placeholder="Banner title in English" className="rounded border px-2 py-1 text-xs" /><input value={slide.subtitle.ar} onChange={(event) => updateDraft({ heroSlides: (draft.heroSlides || []).map((item) => item.id === slide.id ? { ...item, subtitle: { ...item.subtitle, ar: event.target.value } } : item) })} placeholder="النص الفرعي بالعربية" className="rounded border px-2 py-1 text-xs" /><input dir="ltr" value={slide.subtitle.en} onChange={(event) => updateDraft({ heroSlides: (draft.heroSlides || []).map((item) => item.id === slide.id ? { ...item, subtitle: { ...item.subtitle, en: event.target.value } } : item) })} placeholder="Subtitle in English" className="rounded border px-2 py-1 text-xs" /></div><div className="flex flex-col gap-2"><label className="cursor-pointer rounded bg-[#007A3D] px-2 py-1 text-center text-[10px] font-bold text-white">تغيير الصورة<input type="file" accept="image/*" className="block max-w-full text-[10px] file:mr-2 file:rounded file:border-0 file:bg-[#007A3D] file:px-2 file:py-1 file:text-white" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'content', slide.id, async (image) => { const next = { ...draft, heroSlides: (draft.heroSlides || []).map((item) => item.id === slide.id ? { ...item, image } : item) }; await persistConfig(next, lang === 'ar' ? 'تم تحديث صورة البنر.' : 'Banner image updated.'); }); }} /></label><label className="flex items-center gap-1 text-[10px]"><input type="checkbox" checked={slide.visible} onChange={(event) => updateDraft({ heroSlides: (draft.heroSlides || []).map((item) => item.id === slide.id ? { ...item, visible: event.target.checked } : item) })} />{lang === 'ar' ? 'ظاهر' : 'Visible'}</label><button type="button" onClick={() => { const next = { ...draft, heroSlides: (draft.heroSlides || []).filter((item) => item.id !== slide.id) }; void persistConfig(next, lang === 'ar' ? 'تم حذف البنر وحفظ الحذف.' : 'Banner deleted and saved.'); }} className="text-xs font-bold text-red-700">حذف</button></div></div>)}
            <div className="flex items-center gap-3"><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#007A3D] px-3 py-2 text-xs font-bold text-white"><Upload className="h-4 w-4" />{lang === 'ar' ? 'اختيار صورة البنر من الجهاز' : 'Choose banner image'}<input type="file" accept="image/*" className="block max-w-full text-[10px] file:mr-2 file:rounded file:border-0 file:bg-[#007A3D] file:px-2 file:py-1 file:text-white" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'content', 'hero-banner', setNewHeroImage); }} /></label>{newHeroImage && <img src={newHeroImage} alt="" className="h-12 w-20 rounded object-cover" />}</div>
            <div className="grid gap-2 sm:grid-cols-2"><input value={newHeroTitle} onChange={(event) => setNewHeroTitle(event.target.value)} placeholder="عنوان البنر بالعربية" className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" /><input dir="ltr" value={newHeroTitleEn} onChange={(event) => setNewHeroTitleEn(event.target.value)} placeholder="Banner title in English" className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" /><input value={newHeroSubtitle} onChange={(event) => setNewHeroSubtitle(event.target.value)} placeholder="النص الفرعي بالعربية" className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" /><input dir="ltr" value={newHeroSubtitleEn} onChange={(event) => setNewHeroSubtitleEn(event.target.value)} placeholder="Subtitle in English" className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" /></div>
            
            <button type="button" onClick={() => void addHeroSlide()} className="rounded-lg bg-[#007A3D] px-3 py-2 text-xs font-bold text-white cursor-pointer">إضافة شريحة</button>
          </div>
          <div className="rounded-xl border border-[#DCD7CB] bg-white p-4 space-y-3"><h3 className="text-sm font-bold text-[#16241E]">{lang === 'ar' ? 'الشريط المتحرك' : 'Rotating ticker'}</h3><p className="text-[11px] text-[#5B554E]">{lang === 'ar' ? 'أضف أو احذف أو عدّل عبارة في كل سطر، مع ترجمتها الإنجليزية.' : 'Add, remove or edit one phrase per line in both languages.'}</p><label className="block text-xs font-bold">العبارات بالعربية<textarea value={occasionText ?? (draft.occasionItems || []).slice().sort((a, b) => a.order - b.order).map((item) => item.label.ar).join('\n')} onChange={(event) => setOccasions(event.target.value, 'ar')} rows={6} className="mt-1 w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs leading-6" placeholder="هدايا التخرج\nهدايا أعياد الزواج\nهدايا المواليد" /></label><label className="block text-xs font-bold">Ticker phrases in English<textarea dir="ltr" value={occasionTextEn ?? (draft.occasionItems || []).slice().sort((a, b) => a.order - b.order).map((item) => item.label.en).join('\n')} onChange={(event) => setOccasions(event.target.value, 'en')} rows={6} className="mt-1 w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs leading-6" placeholder="Graduation gifts\nAnniversary gifts\nNew baby gifts" /></label></div>
        </div>}

        {mode === 'governorates' && <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <div className="space-y-2">
            {SYRIAN_GOVERNORATES.map((baseGov) => { const gov = { ...baseGov, name: draft.governorateNames?.[baseGov.id] || baseGov.name }; return (
              <button key={gov.id} type="button" onClick={() => setSelectedGovId(gov.id)} className={`w-full rounded-xl border px-3 py-2.5 text-right text-xs font-bold cursor-pointer ${selectedGov.id === gov.id ? 'border-[#007A3D] bg-[#EAF4EE] text-[#073B21]' : 'border-[#DCD7CB] bg-white text-[#4B4E52]'}`}>
                <span className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" />{gov.name[lang]}</span>
              </button>
            ); })}
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-[#DCD7CB] bg-white p-4 space-y-3">
              <div className="grid gap-2 sm:grid-cols-2"><label className="text-xs font-bold">اسم المحافظة بالعربية<input value={selectedGov.name.ar} onChange={(event) => updateDraft({ governorateNames: { ...(draft.governorateNames || {}), [selectedGov.id]: { ...selectedGov.name, ar: event.target.value } } })} className="mt-1 w-full rounded-lg border border-[#CBC5B7] px-3 py-2 font-normal" /></label><label className="text-xs font-bold">Governorate name in English<input dir="ltr" value={selectedGov.name.en} onChange={(event) => updateDraft({ governorateNames: { ...(draft.governorateNames || {}), [selectedGov.id]: { ...selectedGov.name, en: event.target.value } } })} className="mt-1 w-full rounded-lg border border-[#CBC5B7] px-3 py-2 font-normal" /></label></div><button type="button" disabled={busy} onClick={() => void saveGovernorateName()} className="w-fit rounded-lg bg-[#007A3D] px-3 py-2 text-xs font-bold text-white">{lang === 'ar' ? 'حفظ اسم المحافظة' : 'Save governorate name'}</button>
              <label className="block text-xs font-bold text-[#33463E]">{lang === 'ar' ? 'صورة المحافظة' : 'Governorate image'}</label>
              <div className="flex flex-wrap items-center gap-2">
                <img src={draft.governorateImages[selectedGov.id] || selectedGov.landmarkImage} alt="" className="h-16 w-24 rounded-lg object-cover" />
                <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#007A3D] px-3 py-2 text-[11px] font-bold text-white cursor-pointer"><Upload className="h-3.5 w-3.5" />{lang === 'ar' ? 'رفع من الجهاز' : 'Upload'}<input type="file" accept="image/*" className="block max-w-full text-[10px] file:mr-2 file:rounded file:border-0 file:bg-[#007A3D] file:px-2 file:py-1 file:text-white" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'catalog', selectedGov.id, async (image) => { const next = { ...draft, governorateImages: { ...draft.governorateImages, [selectedGov.id]: image } }; return await persistConfig(next, lang === 'ar' ? 'تم رفع صورة المحافظة وحفظها.' : 'Governorate image uploaded and saved.'); }); }} /></label>
                <button type="button" onClick={() => { const next = { ...draft, governorateImages: { ...draft.governorateImages } }; delete next.governorateImages[selectedGov.id]; void persistConfig(next, lang === 'ar' ? 'تمت إزالة صورة المحافظة.' : 'Governorate image removed.'); }} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-2 text-[11px] font-bold text-red-700 cursor-pointer"><X className="h-3.5 w-3.5" />{lang === 'ar' ? 'إزالة' : 'Remove'}</button>
                <ImagePlus className="h-4 w-4 shrink-0 text-[#007A3D]" />
              </div>
              <input type="url" dir="ltr" value={draft.governorateImages[selectedGov.id] || ''} onChange={(event) => setGovImage(event.target.value)} placeholder={lang === 'ar' ? 'الصق رابط صورة المحافظة https://' : 'Paste governorate image URL https://'} className="w-full rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs" />
              <button type="button" disabled={busy} onClick={() => void saveGovernorateImage()} className="rounded-lg bg-[#007A3D] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{lang === 'ar' ? 'حفظ صورة المحافظة' : 'Save governorate image'}</button>
              <label className="block text-xs font-bold text-[#33463E]">{lang === 'ar' ? 'مدن المحافظة' : 'Cities'}</label>
              <div className="space-y-2">{cities.map((city, index) => <div key={`${selectedGov.id}-${index}`} className="grid gap-2 rounded-lg border border-[#E4E0D5] p-2 sm:grid-cols-[1fr_1fr_auto_auto]"><input value={city.ar} aria-label="اسم المدينة بالعربية" onChange={(event) => { const editKey = `${selectedGov.id}:${index}`; setCityOriginalNames((prev) => prev[editKey] ? prev : { ...prev, [editKey]: { ar: city.ar, en: city.en } }); const nextCities = cities.map((item, i) => i === index ? { ...item, ar: event.target.value } : item); updateDraft({ governorateCities: { ...draft.governorateCities, [selectedGov.id]: nextCities } }); }} className="rounded border border-[#CBC5B7] px-2 py-1.5 text-xs" /><input dir="ltr" value={city.en} aria-label="City name in English" onChange={(event) => { const editKey = `${selectedGov.id}:${index}`; setCityOriginalNames((prev) => prev[editKey] ? prev : { ...prev, [editKey]: { ar: city.ar, en: city.en } }); const nextCities = cities.map((item, i) => i === index ? { ...item, en: event.target.value } : item); updateDraft({ governorateCities: { ...draft.governorateCities, [selectedGov.id]: nextCities } }); }} className="rounded border border-[#CBC5B7] px-2 py-1.5 text-xs" /><button type="button" disabled={busy} onClick={() => void saveCity(index)} className="rounded bg-[#007A3D] px-2 py-1 text-[10px] font-bold text-white">{lang === 'ar' ? 'حفظ' : 'Save'}</button><button type="button" onClick={() => void removeCity(index)} className="rounded border border-red-200 px-2 py-1 text-[10px] font-bold text-red-700"><Trash2 className="inline h-3 w-3" /> {lang === 'ar' ? 'حذف' : 'Delete'}</button></div>)}</div>
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><input value={newCityAr} onChange={(event) => setNewCityAr(event.target.value)} placeholder="اسم المدينة بالعربية" className="rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" /><input dir="ltr" value={newCityEn} onChange={(event) => setNewCityEn(event.target.value)} placeholder="City name in English" className="rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" /><button type="button" disabled={busy} onClick={() => void addCity()} className="inline-flex items-center justify-center rounded-lg bg-[#141517] px-3 py-2 text-white cursor-pointer"><Plus className="h-4 w-4" /></button></div>
            </div>
          </div>
        </div>}
      </div>

      {mode === 'display' && <><div className="rounded-2xl border border-[#DCD7CB] bg-[#FCFBF8] p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="font-display text-xl font-bold text-[#141517]">{lang === 'ar' ? 'CATEGORY — الكاتجوري الرئيسية' : 'CATEGORY — Main categories'}</h3><p className="text-xs text-[#5B554E]">{lang === 'ar' ? 'هذه عناوين الخطوط الأفقية. أضف أو عدّل الاسم بالعربية والإنجليزية، ثم اربط أقسام الكاتجوري بها.' : 'These are the horizontal category headings. Add or rename them, then attach category sections.'}</p></div>
        </div>
        <div className="grid gap-2 rounded-xl border border-[#C6DDD1] bg-[#EAF4EE] p-3 sm:grid-cols-[1fr_1fr_auto]">
          <input value={newGroupAr} onChange={(event) => setNewGroupAr(event.target.value)} placeholder="اسم الكاتجوري بالعربية" className="rounded-lg border border-[#CBC5B7] px-3 py-2 text-xs" />
          <input dir="ltr" value={newGroupEn} onChange={(event) => setNewGroupEn(event.target.value)} placeholder="Category name in English" className="rounded-lg border border-[#CBC5B7] px-3 py-2 text-xs" />
          <button type="button" disabled={busy || !newGroupAr.trim() || !newGroupEn.trim()} onClick={async () => { const next = [...categoryRows, { id: `category-${crypto.randomUUID().slice(0, 8)}`, title: { ar: newGroupAr.trim(), en: newGroupEn.trim() }, categoryIds: [], visible: true, order: categoryRows.length }]; if (await persistConfig({ ...draft, categoryRows: next }, lang === 'ar' ? 'تمت إضافة الكاتجوري وحفظه.' : 'Category added and saved.')) { setNewGroupAr(''); setNewGroupEn(''); } }} className="rounded-lg bg-[#141517] px-3 py-2 text-xs font-bold text-white">{lang === 'ar' ? 'إضافة كاتجوري' : 'Add category'}</button>
        </div>
        {categoryRows.map((row) => {
          const childCount = (draft.customCategories || []).filter((item) => item.parentCategoryId === row.id).length;
          const assignedCount = stores.filter((store) => store.category === row.id || row.categoryIds.includes(store.category)).length;
          return <div key={row.id} className="grid gap-2 rounded-xl border border-[#DCD7CB] bg-white p-3 md:grid-cols-[1fr_1fr_auto_auto]">
            <input value={row.title.ar} onChange={(event) => updateDraft({ categoryRows: categoryRows.map((item) => item.id === row.id ? { ...item, title: { ...item.title, ar: event.target.value } } : item) })} placeholder="اسم الكاتجوري بالعربية" aria-label="اسم الكاتجوري بالعربية" className="rounded-lg border border-[#CBC5B7] px-3 py-2 text-xs" />
            <input dir="ltr" value={row.title.en} onChange={(event) => updateDraft({ categoryRows: categoryRows.map((item) => item.id === row.id ? { ...item, title: { ...item.title, en: event.target.value } } : item) })} placeholder="Category name in English" aria-label="Category name in English" className="rounded-lg border border-[#CBC5B7] px-3 py-2 text-xs" />
            <button type="button" onClick={() => updateDraft({ categoryRows: categoryRows.map((item) => item.id === row.id ? { ...item, visible: !item.visible } : item) })} className="rounded-lg border border-[#DCD7CB] px-2 py-1 text-[10px] font-bold">{row.visible ? (lang === 'ar' ? 'إخفاء' : 'Hide') : (lang === 'ar' ? 'إظهار' : 'Show')}</button>
            <button type="button" disabled={busy} onClick={() => void persistConfig({ ...draft, categoryRows }, lang === 'ar' ? 'تم حفظ تعديلات المجموعة.' : 'Group changes saved.')} className="rounded-lg bg-[#007A3D] px-2 py-1 text-[10px] font-bold text-white">{lang === 'ar' ? 'حفظ الاسم' : 'Save name'}</button>
            <button type="button" onClick={() => { if (childCount || assignedCount) { setMessage(lang === 'ar' ? 'لا يمكن حذف كاتجوري يحتوي أقساماً أو متاجر. انقلها أولاً.' : 'Cannot delete a category that still has sections or stores. Move them first.'); return; } const next = { ...draft, categoryRows: categoryRows.filter((item) => item.id !== row.id) }; void persistConfig(next, lang === 'ar' ? 'تم حذف المجموعة وحفظها نهائياً.' : 'Group deleted and saved.'); }} className="rounded-lg border border-red-200 px-2 py-1 text-[10px] font-bold text-red-700">{lang === 'ar' ? 'حذف' : 'Delete'}</button>
            <span className="text-[10px] text-[#6B716C] md:col-span-4">{childCount} {lang === 'ar' ? 'قسم كاتجوري' : 'category sections'} · {assignedCount} {lang === 'ar' ? 'متجر' : 'stores'}</span>
          </div>;
        })}
      </div>

      <div className="rounded-2xl border border-[#DCD7CB] bg-[#FCFBF8] p-5 space-y-3">
        <h3 className="font-display text-xl font-bold text-[#141517]">{lang === 'ar' ? 'صور أقسام المتاجر' : 'Store category images'}</h3>
        <div className="rounded-xl border border-[#C6DDD1] bg-[#EAF4EE] p-3 space-y-2">
          <div className="text-xs font-bold text-[#073B21]">{lang === 'ar' ? 'إضافة قسم كاتجوري جديد' : 'Add a category section'}</div>
          <div className="grid gap-2 sm:grid-cols-4">
            
            <input value={newCategoryAr} onChange={(event) => setNewCategoryAr(event.target.value)} placeholder="اسم قسم الكاتجوري بالعربية" className="rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs" />
            <input dir="ltr" value={newCategoryEn} onChange={(event) => setNewCategoryEn(event.target.value)} placeholder="Category section name in English" className="rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs" />
            <select value={newCategoryParentId} onChange={(event) => setNewCategoryParentId(event.target.value)} aria-label={lang === 'ar' ? 'الكاتجوري الرئيسي' : 'Parent category'} required className="rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs"><option value="">{lang === 'ar' ? 'اختر الكاتجوري الرئيسي' : 'Select parent category'}</option>{categoryRows.filter((row) => row.visible).map((row) => <option key={row.id} value={row.id}>{row.title[lang]}</option>)}</select>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs"><Upload className="h-4 w-4" />{lang === 'ar' ? 'رفع صورة' : 'Upload image'}<input type="file" accept="image/*" className="block max-w-full text-[10px] file:mr-2 file:rounded file:border-0 file:bg-[#007A3D] file:px-2 file:py-1 file:text-white" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'catalog', 'new-category', setNewCategoryImage); }} /></label>
            <input type="url" dir="ltr" value={newCategoryImage} onChange={(event) => setNewCategoryImage(event.target.value)} placeholder={lang === 'ar' ? 'أو الصق رابط صورة مباشر https://' : 'Or paste a direct image URL https://'} className="sm:col-span-4 rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs" />
          </div>
          <button type="button" disabled={busy} onClick={() => void addCategory()} className="inline-flex items-center gap-1 rounded-lg bg-[#141517] px-3 py-2 text-xs font-bold text-white cursor-pointer"><Plus className="h-3.5 w-3.5" />{lang === 'ar' ? 'إضافة قسم الكاتجوري' : 'Add category section'}</button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          { /* Legacy fixed category cards remain readable for old stores; new sections are managed below. */ }
          {CATEGORY_CARDS.filter((category) => categoryRows.some((row) => row.categoryIds.includes(category.id))).map((category) => <div key={category.id} className="rounded-xl border border-[#DCD7CB] bg-white p-3 space-y-2">
            <div className="grid grid-cols-2 gap-2"><input value={(draft.categoryLabels[category.id] || category.label).ar} onChange={(event) => updateDraft({ categoryLabels: { ...draft.categoryLabels, [category.id]: { ...(draft.categoryLabels[category.id] || category.label), ar: event.target.value } } })} className="rounded border px-2 py-1.5 text-xs" aria-label="اسم القسم بالعربية" /><input dir="ltr" value={(draft.categoryLabels[category.id] || category.label).en} onChange={(event) => updateDraft({ categoryLabels: { ...draft.categoryLabels, [category.id]: { ...(draft.categoryLabels[category.id] || category.label), en: event.target.value } } })} className="rounded border px-2 py-1.5 text-xs" aria-label="Category name in English" /></div>
            <img src={draft.categoryImages[category.id] || category.image} alt="" className="h-20 w-full rounded-lg object-cover" />
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#007A3D] px-2.5 py-1.5 text-[10px] font-bold text-white"><Upload className="h-3 w-3" />{lang === 'ar' ? 'تغيير الصورة' : 'Change image'}<input type="file" accept="image/*" className="block max-w-full text-[10px] file:mr-2 file:rounded file:border-0 file:bg-[#007A3D] file:px-2 file:py-1 file:text-white" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'catalog', category.id, async (image) => { const next = { ...draft, categoryImages: { ...draft.categoryImages, [category.id]: image } }; return await persistConfig(next, lang === 'ar' ? 'تم تحديث صورة القسم.' : 'Category image updated.'); }); }} /></label>
            <input type="url" dir="ltr" value={draft.categoryImages[category.id] || ''} onChange={(event) => setCategoryImage(category.id, event.target.value)} placeholder="https://..." className="w-full rounded border px-2 py-1.5 text-[10px]" />
            <button type="button" disabled={busy} onClick={() => void persistConfig(draft, lang === 'ar' ? 'تم حفظ اسم وصورة القسم.' : 'Category name and image saved.')} className="rounded bg-[#007A3D] px-3 py-2 text-[10px] font-bold text-white">{lang === 'ar' ? 'حفظ الاسم والصورة' : 'Save name & image'}</button>
            <button type="button" onClick={() => void toggleCategory(category.id)} className="rounded border px-2 py-1 text-[10px]">{(draft.hiddenCategoryIds || []).includes(category.id) ? 'إظهار' : 'إخفاء'}</button>
          </div>)}
          {(draft.customCategories || []).map((category) => <div key={category.id} className="rounded-xl border border-[#007A3D] bg-white p-3 space-y-2"><div className="flex items-center justify-between gap-2"><div className="grid grid-cols-2 gap-2">
            <input value={category.label.ar} onChange={(event) => updateDraft({ customCategories: (draft.customCategories || []).map((item) => item.id === category.id ? { ...item, label: { ...item.label, ar: event.target.value } } : item) })} aria-label="اسم القسم بالعربية" className="w-full rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-xs" />
            <input dir="ltr" value={category.label.en} onChange={(event) => updateDraft({ customCategories: (draft.customCategories || []).map((item) => item.id === category.id ? { ...item, label: { ...item.label, en: event.target.value } } : item) })} aria-label="Category name in English" className="w-full rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-xs" />
            <select value={category.parentCategoryId || ''} onChange={(event) => updateDraft({ customCategories: (draft.customCategories || []).map((item) => item.id === category.id ? { ...item, parentCategoryId: event.target.value } : item) })} aria-label={lang === 'ar' ? 'المجموعة الرئيسية للقسم' : 'Parent group'} className="col-span-2 rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-xs"><option value="">{lang === 'ar' ? 'اختر المجموعة الرئيسية' : 'Select parent group'}</option>{categoryRows.map((row) => <option key={row.id} value={row.id}>{row.title[lang]}</option>)}</select>
          </div><div className="flex items-center gap-2"><span className="text-[10px] text-[#766F64]">{stores.filter((store) => store.categorySectionId === category.id || store.category === category.id).length} {lang === 'ar' ? 'متجر مرتبط' : 'assigned stores'}</span><button type="button" onClick={() => void toggleCategory(category.id)} className="rounded border border-[#DCD7CB] px-2 py-1 text-[10px] font-bold">{(draft.hiddenCategoryIds || []).includes(category.id) ? (lang === 'ar' ? 'إظهار' : 'Show') : (lang === 'ar' ? 'إخفاء' : 'Hide')}</button><button type="button" onClick={() => void removeCustomCategory(category.id)} className="text-[11px] font-semibold text-[#CE1126] cursor-pointer">{lang === 'ar' ? 'حذف' : 'Delete'}</button><button type="button" disabled={busy} onClick={() => void persistConfig(draft, lang === 'ar' ? 'تم حفظ اسم التصنيف.' : 'Category name saved.')} className="rounded bg-[#007A3D] px-2 py-1 text-[10px] font-bold text-white disabled:opacity-50">{lang === 'ar' ? 'حفظ الاسم' : 'Save name'}</button>{onAddStoreToCategory && <button type="button" onClick={() => onAddStoreToCategory(category.id)} className="rounded border border-[#007A3D] px-2 py-1 text-[10px] font-bold text-[#007A3D]">{lang === 'ar' ? 'إضافة متجر هنا' : 'Add store here'}</button>}</div></div><img src={draft.categoryImages[category.id] || category.image} alt="" className="h-20 w-full rounded-lg object-cover" /><label className="inline-flex items-center gap-1 rounded-lg bg-[#007A3D] px-2.5 py-1.5 text-[10px] font-bold text-white cursor-pointer"><Upload className="h-3 w-3" />{lang === 'ar' ? 'رفع صورة' : 'Upload'}<input type="file" accept="image/*" className="block max-w-full text-[10px] file:mr-2 file:rounded file:border-0 file:bg-[#007A3D] file:px-2 file:py-1 file:text-white" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'catalog', category.id, async (image) => { const next = { ...draft, categoryImages: { ...draft.categoryImages, [category.id]: image } }; return await persistConfig(next, lang === 'ar' ? 'تم رفع صورة القسم وحفظها.' : 'Category image uploaded and saved.'); }); }} /></label><input type="url" dir="ltr" value={draft.categoryImages[category.id] || category.image || ''} onChange={(event) => setCategoryImage(category.id, event.target.value)} placeholder={lang === 'ar' ? 'رابط صورة القسم https://' : 'Category image URL https://'} className="w-full rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-[10px]" /><button type="button" disabled={busy} onClick={() => void saveCategoryImage(category.id)} className="rounded-lg bg-[#007A3D] px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50">{lang === 'ar' ? 'حفظ الصورة' : 'Save image'}</button></div>)}
        </div>
      </div></>}
    </div>
  );
}
