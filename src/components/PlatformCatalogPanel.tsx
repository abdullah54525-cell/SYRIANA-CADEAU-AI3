import { ImagePlus, MapPin, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CATEGORY_CARDS, STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { Governorate, Language, LocalizedText, PlatformCatalogConfig, Store } from '../types';
import { uploadImageFromDevice } from '../services/mediaService';

const DEFAULT_CATEGORY_ROWS: NonNullable<PlatformCatalogConfig['categoryRows']> = [
  { id: 'fashion', title: { ar: 'الأزياء والهدايا', en: 'Fashion & Gifts' }, categoryIds: ['flowers_cakes_sweets', 'kids_toys', 'fashion_shoes_accessories'], visible: true, order: 0 },
  { id: 'shopping', title: { ar: 'الإلكترونيات والتسوق', en: 'Electronics & Shopping' }, categoryIds: ['home_supplies', 'electronics_telecom', 'gift_stores'], visible: true, order: 1 },
  { id: 'food', title: { ar: 'المطاعم والمناسبات', en: 'Restaurants & Occasions' }, categoryIds: ['restaurants_cafes', 'flowers_cakes_sweets', 'cleaning_companies'], visible: true, order: 2 },
];


interface Props {
  lang: Language;
  config: PlatformCatalogConfig;
  stores: Store[];
  onReassignStores: (storeIds: string[], categoryId: string) => Promise<void>;
  onAddStoreToCategory?: (categoryId: string) => void;
  onSave: (config: PlatformCatalogConfig) => Promise<void>;
}

const emptyText = (): LocalizedText => ({ ar: '', en: '' });


export function PlatformCatalogPanel({ lang, config, stores, onReassignStores, onAddStoreToCategory, onSave }: Props) {
  const [draft, setDraft] = useState<PlatformCatalogConfig>(config);
  const [selectedGovId, setSelectedGovId] = useState(SYRIAN_GOVERNORATES[0].id);
  const [newCityAr, setNewCityAr] = useState('');
  const [newCityEn, setNewCityEn] = useState('');
  const [newCategoryAr, setNewCategoryAr] = useState('');
  const [newCategoryEn, setNewCategoryEn] = useState('');
  const [newCategoryImage, setNewCategoryImage] = useState('');
  const [newCategoryParentId, setNewCategoryParentId] = useState('');
  const [newHeroImage, setNewHeroImage] = useState('');
  const [newHeroTitle, setNewHeroTitle] = useState('');
  const [newHeroSubtitle, setNewHeroSubtitle] = useState('');
  const [occasionText, setOccasionText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [moveTargets, setMoveTargets] = useState<Record<string, string>>({});

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const selectedGov = useMemo<Governorate>(
    () => SYRIAN_GOVERNORATES.find((item) => item.id === selectedGovId) || SYRIAN_GOVERNORATES[0],
    [selectedGovId]
  );
  const cities = draft.governorateCities[selectedGov.id] || selectedGov.cities;
  const categoryRows = draft.categoryRows?.length ? draft.categoryRows : DEFAULT_CATEGORY_ROWS;
  const availableGroupCategories = [...CATEGORY_CARDS.map((item) => ({ id: item.id, label: draft.categoryLabels[item.id] || item.label })), ...(draft.customCategories || []).filter((item) => !item.parentCategoryId).map((item) => ({ id: item.id, label: item.label }))];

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
      setMessage(error instanceof Error ? error.message : lang === 'ar' ? 'تعذر الحفظ.' : 'Save failed.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = async () => { await persistConfig(draft); };

  const addCity = async () => {
    const cityAr = newCityAr.trim();
    if (!cityAr) { setMessage(lang === 'ar' ? 'أدخل اسم المدينة بالعربية.' : 'Enter the city name.'); return; }
    if (cities.some((city) => city.ar.trim().toLocaleLowerCase() === cityAr.toLocaleLowerCase() || city.en.trim().toLocaleLowerCase() === (newCityEn.trim() || cityAr).toLocaleLowerCase())) {
      setMessage(lang === 'ar' ? 'هذه المدينة موجودة بالفعل.' : 'This city already exists.');
      return;
    }
    const nextCities = [...cities, { ar: cityAr, en: newCityEn.trim() || cityAr }];
    const nextConfig = { ...draft, governorateCities: { ...draft.governorateCities, [selectedGov.id]: nextCities } };
    if (await persistConfig(nextConfig, lang === 'ar' ? 'تمت إضافة المدينة وحفظها مباشرة.' : 'City added and saved.')) {
      setNewCityAr('');
      setNewCityEn('');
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
    onImage: (image: string) => void | Promise<void>
  ) => {
    if (!file) return;
    setBusy(true);
    try {
      const image = await uploadImageFromDevice(file, area, entityId);
      await onImage(image);
      setMessage(lang === 'ar' ? 'تم رفع الصورة وحفظ رابطها في إعدادات المنصة.' : 'Image uploaded and its URL saved to platform settings.');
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
    if (!newCategoryAr.trim()) { setMessage(lang === 'ar' ? 'أدخل اسم القسم.' : 'Enter a category name.'); return; }
    if (!newCategoryImage.trim()) { setMessage(lang === 'ar' ? 'ارفع صورة القسم قبل إضافته.' : 'Upload a category image before adding it.'); return; }
    const normalizedAr = newCategoryAr.trim().toLocaleLowerCase();
    const normalizedEn = (newCategoryEn.trim() || newCategoryAr.trim()).toLocaleLowerCase();
    const duplicate = CATEGORY_CARDS.some((item) => [item.label.ar, item.label.en, draft.categoryLabels?.[item.id]?.ar, draft.categoryLabels?.[item.id]?.en].filter(Boolean).some((name) => name!.trim().toLocaleLowerCase() === normalizedAr || name!.trim().toLocaleLowerCase() === normalizedEn)) || (draft.customCategories || []).some((item) => [item.label.ar, item.label.en].some((name) => name.trim().toLocaleLowerCase() === normalizedAr || name.trim().toLocaleLowerCase() === normalizedEn));
    if (duplicate) { setMessage(lang === 'ar' ? 'يوجد قسم بهذا الاسم بالفعل. أضف المتجر إلى القسم الموجود بدلاً من إنشاء قسم مكرر.' : 'A category with this name already exists. Add the store to the existing category instead.'); return; }
    if (newCategoryImage.trim() && !/^https:\/\//i.test(newCategoryImage.trim())) {
      setMessage(lang === 'ar' ? 'رابط الصورة يجب أن يبدأ بـ https://' : 'Image URL must start with https://');
      return;
    }
    const next = [...(draft.customCategories || []), {
      id,
      label: { ar: newCategoryAr.trim(), en: newCategoryEn.trim() || newCategoryAr.trim() },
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
    if (!newHeroImage.trim() || !newHeroTitle.trim()) { setMessage(lang === 'ar' ? 'ارفع صورة البنر وأدخل عنوانه أولاً.' : 'Upload a banner image and enter its title first.'); return; }
    const slides = draft.heroSlides || [];
    const next = { ...draft, heroSlides: [...slides, { id: `hero-${Date.now()}`, image: newHeroImage.trim(), title: { ar: newHeroTitle.trim(), en: newHeroTitle.trim() }, subtitle: { ar: newHeroSubtitle.trim(), en: newHeroSubtitle.trim() }, cta: { ar: 'اختر محافظتك أولاً', en: 'Choose your governorate' }, visible: true, order: slides.length }] };
    if (await persistConfig(next, lang === 'ar' ? 'تمت إضافة البنر وحفظه.' : 'Banner added and saved.')) { setNewHeroImage(''); setNewHeroTitle(''); setNewHeroSubtitle(''); }
  };

  const setOccasions = (value: string) => {
    setOccasionText(value);
    updateDraft({ occasionItems: value.split('\n').map((label) => label.trim()).filter(Boolean).map((label, index) => ({ id: `occasion-${index}`, label: { ar: label, en: label }, visible: true, order: index })) });
  };

  const removeCustomCategory = async (categoryId: string) => {
    const assignedStores = stores.filter((store) => store.category === categoryId);
    if (assignedStores.length > 0) {
      const targetCategoryId = moveTargets[categoryId];
      if (!targetCategoryId) {
        setMessage(lang === 'ar' ? `هذا القسم مرتبط بـ ${assignedStores.length} متجر. اختر القسم البديل لنقل المتاجر إليه قبل الحذف.` : `This category has ${assignedStores.length} assigned store(s). Choose a destination category before deleting it.`);
        return;
      }
      setBusy(true);
      try {
        await onReassignStores(assignedStores.map((store) => store.storeId), targetCategoryId);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : lang === 'ar' ? 'تعذر نقل المتاجر؛ لم يتم حذف القسم.' : 'Could not reassign stores; category was not deleted.');
        setBusy(false);
        return;
      }
      setBusy(false);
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
            <h2 className="font-display text-2xl font-bold text-[#141517]">{lang === 'ar' ? 'إدارة المحافظات والمدن والأقسام' : 'Catalog Governance'}</h2>
            <p className="text-xs text-[#5B554E] mt-1">{lang === 'ar' ? 'التعديلات تحفظ في Firestore وتظهر للتطبيق بعد المزامنة. يمكن منح هذه الصلاحية للآدمن أو الموظف.' : 'Changes are stored in Firestore and synchronized to the customer app.'}</p>
          </div>
          <button type="button" onClick={() => void save()} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#007A3D] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">
            <Save className="h-4 w-4" />{busy ? (lang === 'ar' ? 'جاري الحفظ...' : 'Saving...') : (lang === 'ar' ? 'حفظ كل التعديلات' : 'Save all changes')}
          </button>
        </div>
        {message && <div className="rounded-lg border border-[#C6DDD1] bg-[#EAF4EE] p-3 text-xs font-semibold text-[#073B21]">{message}</div>}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[#DCD7CB] bg-white p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#16241E]">{lang === 'ar' ? 'شرائح البنر المتحرك' : 'Hero carousel slides'}</h3>
            {(draft.heroSlides || []).sort((a, b) => a.order - b.order).map((slide) => <div key={slide.id} className="flex items-center gap-2 rounded-lg bg-[#F4F2EC] p-2"><img src={slide.image} alt="" className="h-10 w-14 rounded object-cover" /><span className="flex-1 text-xs font-bold">{slide.title[lang]}</span><button type="button" onClick={() => updateDraft({ heroSlides: (draft.heroSlides || []).filter((item) => item.id !== slide.id) })} className="text-xs font-bold text-red-700 cursor-pointer">حذف</button></div>)}
            <div className="flex items-center gap-3"><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#007A3D] px-3 py-2 text-xs font-bold text-white"><Upload className="h-4 w-4" />{lang === 'ar' ? 'اختيار صورة البنر من الجهاز' : 'Choose banner image'}<input type="file" accept="image/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'content', 'hero-banner', setNewHeroImage); }} /></label>{newHeroImage && <img src={newHeroImage} alt="" className="h-12 w-20 rounded object-cover" />}</div>
            <input value={newHeroTitle} onChange={(event) => setNewHeroTitle(event.target.value)} placeholder="عنوان الشريحة" className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" />
            <input value={newHeroSubtitle} onChange={(event) => setNewHeroSubtitle(event.target.value)} placeholder="النص الفرعي" className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" />
            <button type="button" onClick={() => void addHeroSlide()} className="rounded-lg bg-[#007A3D] px-3 py-2 text-xs font-bold text-white cursor-pointer">إضافة شريحة</button>
          </div>
          <div className="rounded-xl border border-[#DCD7CB] bg-white p-4 space-y-3"><h3 className="text-sm font-bold text-[#16241E]">{lang === 'ar' ? 'شريط المناسبات' : 'Occasions ticker'}</h3><p className="text-[11px] text-[#5B554E]">اكتب مناسبة واحدة في كل سطر، دون مطاعم أو خدمات.</p><textarea value={occasionText || (draft.occasionItems || []).sort((a, b) => a.order - b.order).map((item) => item.label[lang]).join('\n')} onChange={(event) => setOccasions(event.target.value)} rows={9} className="w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs leading-6" placeholder="هدايا التخرج\nهدايا أعياد الزواج\nهدايا المواليد" /></div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <div className="space-y-2">
            {SYRIAN_GOVERNORATES.map((gov) => (
              <button key={gov.id} type="button" onClick={() => setSelectedGovId(gov.id)} className={`w-full rounded-xl border px-3 py-2.5 text-right text-xs font-bold cursor-pointer ${selectedGov.id === gov.id ? 'border-[#007A3D] bg-[#EAF4EE] text-[#073B21]' : 'border-[#DCD7CB] bg-white text-[#4B4E52]'}`}>
                <span className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" />{gov.name[lang]}</span>
              </button>
            ))}
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-[#DCD7CB] bg-white p-4 space-y-3">
              <label className="block text-xs font-bold text-[#33463E]">{lang === 'ar' ? 'صورة المحافظة' : 'Governorate image'}</label>
              <div className="flex flex-wrap items-center gap-2">
                <img src={draft.governorateImages[selectedGov.id] || selectedGov.landmarkImage} alt="" className="h-16 w-24 rounded-lg object-cover" />
                <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#007A3D] px-3 py-2 text-[11px] font-bold text-white cursor-pointer"><Upload className="h-3.5 w-3.5" />{lang === 'ar' ? 'رفع من الجهاز' : 'Upload'}<input type="file" accept="image/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'catalog', selectedGov.id, async (image) => { const next = { ...draft, governorateImages: { ...draft.governorateImages, [selectedGov.id]: image } }; await persistConfig(next, lang === 'ar' ? 'تم رفع صورة المحافظة وحفظها.' : 'Governorate image uploaded and saved.'); }); }} /></label>
                <button type="button" onClick={() => { const next = { ...draft, governorateImages: { ...draft.governorateImages } }; delete next.governorateImages[selectedGov.id]; void persistConfig(next, lang === 'ar' ? 'تمت إزالة صورة المحافظة.' : 'Governorate image removed.'); }} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-2 text-[11px] font-bold text-red-700 cursor-pointer"><X className="h-3.5 w-3.5" />{lang === 'ar' ? 'إزالة' : 'Remove'}</button>
                <ImagePlus className="h-4 w-4 shrink-0 text-[#007A3D]" />
              </div>
              <input type="url" dir="ltr" value={draft.governorateImages[selectedGov.id] || ''} onChange={(event) => setGovImage(event.target.value)} placeholder={lang === 'ar' ? 'الصق رابط صورة المحافظة https://' : 'Paste governorate image URL https://'} className="w-full rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs" />
              <button type="button" disabled={busy} onClick={() => void saveGovernorateImage()} className="rounded-lg bg-[#007A3D] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{lang === 'ar' ? 'حفظ صورة المحافظة' : 'Save governorate image'}</button>
              <label className="block text-xs font-bold text-[#33463E]">{lang === 'ar' ? 'مدن المحافظة' : 'Cities'}</label>
              <div className="flex flex-wrap gap-2">{cities.map((city, index) => <span key={`${city.ar}-${index}`} className="inline-flex items-center gap-1 rounded-full border border-[#DCD7CB] bg-[#F8FAF9] px-2.5 py-1 text-[11px]">{city[lang]}<button type="button" onClick={() => void removeCity(index)} className="text-[#CE1126] cursor-pointer"><Trash2 className="h-3 w-3" /></button></span>)}</div>
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><input value={newCityAr} onChange={(event) => setNewCityAr(event.target.value)} placeholder="اسم المدينة بالعربية" className="rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" /><input dir="ltr" value={newCityEn} onChange={(event) => setNewCityEn(event.target.value)} placeholder="City name in English" className="rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs" /><button type="button" disabled={busy} onClick={() => void addCity()} className="inline-flex items-center justify-center rounded-lg bg-[#141517] px-3 py-2 text-white cursor-pointer"><Plus className="h-4 w-4" /></button></div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#DCD7CB] bg-[#FCFBF8] p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="font-display text-xl font-bold text-[#141517]">{lang === 'ar' ? 'مجموعات التصنيفات الرئيسية' : 'Main category groups'}</h3><p className="text-xs text-[#5B554E]">{lang === 'ar' ? 'غيّر أسماء المجموعات بالعربية والإنجليزية، أضف مجموعات، وحدد التصنيفات التي تظهر داخل كل مجموعة.' : 'Rename groups in Arabic and English, add groups, and choose which categories appear in each group.'}</p></div>
          <button type="button" onClick={() => updateDraft({ categoryRows: [...categoryRows, { id: `group-${crypto.randomUUID().slice(0, 8)}`, title: { ar: '', en: '' }, categoryIds: [], visible: true, order: categoryRows.length }] })} className="rounded-lg bg-[#141517] px-3 py-2 text-xs font-bold text-white">{lang === 'ar' ? 'إضافة مجموعة' : 'Add group'}</button>
        </div>
        {categoryRows.map((row) => <div key={row.id} className="grid gap-2 rounded-xl border border-[#DCD7CB] bg-white p-3 md:grid-cols-[1fr_1fr_1.4fr_auto]">
          <input value={row.title.ar} onChange={(event) => updateDraft({ categoryRows: categoryRows.map((item) => item.id === row.id ? { ...item, title: { ...item.title, ar: event.target.value } } : item) })} placeholder="اسم المجموعة بالعربية" aria-label="اسم المجموعة بالعربية" className="rounded-lg border border-[#CBC5B7] px-3 py-2 text-xs" />
          <input dir="ltr" value={row.title.en} onChange={(event) => updateDraft({ categoryRows: categoryRows.map((item) => item.id === row.id ? { ...item, title: { ...item.title, en: event.target.value } } : item) })} placeholder="Group name in English" aria-label="Group name in English" className="rounded-lg border border-[#CBC5B7] px-3 py-2 text-xs" />
          <select multiple value={row.categoryIds} aria-label={lang === 'ar' ? 'التصنيفات داخل المجموعة' : 'Categories in this group'} onChange={(event) => updateDraft({ categoryRows: categoryRows.map((item) => item.id === row.id ? { ...item, categoryIds: Array.from(event.target.selectedOptions).map((option) => option.value) } : item) })} className="min-h-24 rounded-lg border border-[#CBC5B7] px-3 py-2 text-xs">{availableGroupCategories.map((item) => <option key={item.id} value={item.id}>{item.label[lang]}</option>)}</select>
          <div className="flex flex-col gap-1"><button type="button" onClick={() => updateDraft({ categoryRows: categoryRows.map((item) => item.id === row.id ? { ...item, visible: !item.visible } : item) })} className="rounded-lg border border-[#DCD7CB] px-2 py-1 text-[10px] font-bold">{row.visible ? (lang === 'ar' ? 'إخفاء' : 'Hide') : (lang === 'ar' ? 'إظهار' : 'Show')}</button><button type="button" onClick={() => updateDraft({ categoryRows: categoryRows.filter((item) => item.id !== row.id) })} className="rounded-lg border border-red-200 px-2 py-1 text-[10px] font-bold text-red-700">{lang === 'ar' ? 'حذف' : 'Delete'}</button></div>
        </div>)}
        <p className="text-[11px] text-[#6B716C]">{lang === 'ar' ? 'في قائمة التصنيفات المتعددة اضغط Ctrl (أو Command) لاختيار أكثر من تصنيف.' : 'In the multi-select list, hold Ctrl (or Command) to select multiple categories.'}</p>
      </div>

      <div className="rounded-2xl border border-[#DCD7CB] bg-[#FCFBF8] p-5 space-y-3">
        <h3 className="font-display text-xl font-bold text-[#141517]">{lang === 'ar' ? 'صور أقسام المتاجر' : 'Store category images'}</h3>
        <div className="rounded-xl border border-[#C6DDD1] bg-[#EAF4EE] p-3 space-y-2">
          <div className="text-xs font-bold text-[#073B21]">{lang === 'ar' ? 'إضافة قسم جديد أو إخفاء قسم' : 'Add or hide a division'}</div>
          <div className="grid gap-2 sm:grid-cols-4">
            
            <input value={newCategoryAr} onChange={(event) => setNewCategoryAr(event.target.value)} placeholder="اسم القسم بالعربية" className="rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs" />
            <input dir="ltr" value={newCategoryEn} onChange={(event) => setNewCategoryEn(event.target.value)} placeholder="English name" className="rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs" />
            <select value={newCategoryParentId} onChange={(event) => setNewCategoryParentId(event.target.value)} aria-label={lang === 'ar' ? 'التصنيف الرئيسي الاختياري' : 'Optional parent category'} className="rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs"><option value="">{lang === 'ar' ? 'بدون تصنيف رئيسي (اختياري)' : 'No parent category (optional)'}</option>{CATEGORY_CARDS.map((item) => <option key={item.id} value={item.id}>{(draft.categoryLabels[item.id] || item.label)[lang]}</option>)}{(draft.customCategories || []).filter((item) => !item.parentCategoryId).map((item) => <option key={item.id} value={item.id}>{item.label[lang]}</option>)}</select>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs"><Upload className="h-4 w-4" />{lang === 'ar' ? 'رفع صورة' : 'Upload image'}<input type="file" accept="image/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'catalog', 'new-category', setNewCategoryImage); }} /></label>
            <input type="url" dir="ltr" value={newCategoryImage} onChange={(event) => setNewCategoryImage(event.target.value)} placeholder={lang === 'ar' ? 'أو الصق رابط صورة مباشر https://' : 'Or paste a direct image URL https://'} className="sm:col-span-4 rounded-lg border border-[#CBC5B7] bg-white px-3 py-2 text-xs" />
          </div>
          <button type="button" disabled={busy} onClick={() => void addCategory()} className="inline-flex items-center gap-1 rounded-lg bg-[#141517] px-3 py-2 text-xs font-bold text-white cursor-pointer"><Plus className="h-3.5 w-3.5" />{lang === 'ar' ? 'إضافة القسم إلى الكتالوج' : 'Add division'}</button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {CATEGORY_CARDS.map((category) => {
            const label = draft.categoryLabels[category.id] || STORE_CATEGORY_LABELS[category.id] || category.label;
            const hidden = (draft.hiddenCategoryIds || []).includes(category.id);
            return <div key={category.id} className={`rounded-xl border bg-white p-3 space-y-2 ${hidden ? 'border-red-200 opacity-60' : 'border-[#DCD7CB]'}`}><div className="flex items-center justify-between gap-2"><div className="grid grid-cols-2 gap-2">
              <input value={label.ar} onChange={(event) => updateDraft({ categoryLabels: { ...draft.categoryLabels, [category.id]: { ...label, ar: event.target.value } } })} aria-label="اسم القسم بالعربية" className="w-full rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-xs" />
              <input dir="ltr" value={label.en} onChange={(event) => updateDraft({ categoryLabels: { ...draft.categoryLabels, [category.id]: { ...label, en: event.target.value } } })} aria-label="Category name in English" className="w-full rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-xs" />
            </div><button type="button" onClick={() => toggleCategory(category.id)} className="text-[11px] font-semibold text-[#CE1126] cursor-pointer">{hidden ? 'إظهار' : 'إخفاء'}</button><div className="flex items-center gap-1"><button type="button" disabled={busy} onClick={() => void persistConfig({ ...draft, categoryLabels: { ...draft.categoryLabels, [category.id]: label } }, lang === 'ar' ? 'تم حفظ اسم التصنيف.' : 'Category name saved.')} className="rounded bg-[#007A3D] px-2 py-1 text-[10px] font-bold text-white disabled:opacity-50">{lang === 'ar' ? 'حفظ الاسم' : 'Save name'}</button>{onAddStoreToCategory && <button type="button" onClick={() => onAddStoreToCategory(category.id)} className="rounded border border-[#007A3D] px-2 py-1 text-[10px] font-bold text-[#007A3D]">{lang === 'ar' ? 'إضافة متجر هنا' : 'Add store here'}</button>}</div></div><img src={draft.categoryImages[category.id] || category.image} alt="" className="h-20 w-full rounded-lg object-cover" /><div className="flex gap-2"><label className="inline-flex items-center gap-1 rounded-lg bg-[#007A3D] px-2.5 py-1.5 text-[10px] font-bold text-white cursor-pointer"><Upload className="h-3 w-3" />{lang === 'ar' ? 'رفع صورة' : 'Upload'}<input type="file" accept="image/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'catalog', category.id, async (image) => { const next = { ...draft, categoryImages: { ...draft.categoryImages, [category.id]: image } }; await persistConfig(next, lang === 'ar' ? 'تم رفع صورة القسم وحفظها.' : 'Category image uploaded and saved.'); }); }} /></label><button type="button" onClick={() => { const next = { ...draft, categoryImages: { ...draft.categoryImages } }; delete next.categoryImages[category.id]; void persistConfig(next, lang === 'ar' ? 'تمت إزالة صورة القسم.' : 'Category image removed.'); }} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[10px] font-bold text-red-700 cursor-pointer"><X className="h-3 w-3" />{lang === 'ar' ? 'إزالة الصورة' : 'Remove image'}</button></div><input type="url" dir="ltr" value={draft.categoryImages[category.id] || ''} onChange={(event) => setCategoryImage(category.id, event.target.value)} placeholder={lang === 'ar' ? 'رابط صورة القسم https://' : 'Category image URL https://'} className="w-full rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-[10px]" /><button type="button" disabled={busy} onClick={() => void saveCategoryImage(category.id)} className="rounded-lg bg-[#007A3D] px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50">{lang === 'ar' ? 'حفظ الصورة' : 'Save image'}</button></div>;
          })}
          {(draft.customCategories || []).map((category) => <div key={category.id} className="rounded-xl border border-[#007A3D] bg-white p-3 space-y-2"><div className="flex items-center justify-between gap-2"><div className="grid grid-cols-2 gap-2">
            <input value={category.label.ar} onChange={(event) => updateDraft({ customCategories: (draft.customCategories || []).map((item) => item.id === category.id ? { ...item, label: { ...item.label, ar: event.target.value } } : item) })} aria-label="اسم القسم بالعربية" className="w-full rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-xs" />
            <input dir="ltr" value={category.label.en} onChange={(event) => updateDraft({ customCategories: (draft.customCategories || []).map((item) => item.id === category.id ? { ...item, label: { ...item.label, en: event.target.value } } : item) })} aria-label="Category name in English" className="w-full rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-xs" />
          </div><div className="flex items-center gap-2"><span className="text-[10px] text-[#766F64]">{stores.filter((store) => store.category === category.id).length} {lang === 'ar' ? 'متجر مرتبط' : 'assigned stores'}</span>{stores.some((store) => store.category === category.id) && <select value={moveTargets[category.id] || ''} onChange={(event) => setMoveTargets((prev) => ({ ...prev, [category.id]: event.target.value }))} className="max-w-[170px] rounded border border-[#CBC5B7] px-2 py-1 text-[10px]" aria-label={lang === 'ar' ? 'القسم البديل للمتاجر' : 'Destination category for stores'}><option value="">{lang === 'ar' ? 'نقل المتاجر إلى...' : 'Move stores to...'}</option>{CATEGORY_CARDS.filter((item) => item.id !== category.id && !(draft.hiddenCategoryIds || []).includes(item.id)).map((item) => <option key={item.id} value={item.id}>{(draft.categoryLabels[item.id] || item.label)[lang]}</option>)}{(draft.customCategories || []).filter((item) => item.id !== category.id).map((item) => <option key={item.id} value={item.id}>{item.label[lang]}</option>)}</select>}<button type="button" onClick={() => void removeCustomCategory(category.id)} className="text-[11px] font-semibold text-[#CE1126] cursor-pointer">{lang === 'ar' ? 'حذف' : 'Delete'}</button><button type="button" disabled={busy} onClick={() => void persistConfig(draft, lang === 'ar' ? 'تم حفظ اسم التصنيف.' : 'Category name saved.')} className="rounded bg-[#007A3D] px-2 py-1 text-[10px] font-bold text-white disabled:opacity-50">{lang === 'ar' ? 'حفظ الاسم' : 'Save name'}</button>{onAddStoreToCategory && <button type="button" onClick={() => onAddStoreToCategory(category.id)} className="rounded border border-[#007A3D] px-2 py-1 text-[10px] font-bold text-[#007A3D]">{lang === 'ar' ? 'إضافة متجر هنا' : 'Add store here'}</button>}</div></div><img src={draft.categoryImages[category.id] || category.image} alt="" className="h-20 w-full rounded-lg object-cover" /><label className="inline-flex items-center gap-1 rounded-lg bg-[#007A3D] px-2.5 py-1.5 text-[10px] font-bold text-white cursor-pointer"><Upload className="h-3 w-3" />{lang === 'ar' ? 'رفع صورة' : 'Upload'}<input type="file" accept="image/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ''; void handleImageUpload(file, 'catalog', category.id, async (image) => { const next = { ...draft, categoryImages: { ...draft.categoryImages, [category.id]: image } }; await persistConfig(next, lang === 'ar' ? 'تم رفع صورة القسم وحفظها.' : 'Category image uploaded and saved.'); }); }} /></label><input type="url" dir="ltr" value={draft.categoryImages[category.id] || category.image || ''} onChange={(event) => setCategoryImage(category.id, event.target.value)} placeholder={lang === 'ar' ? 'رابط صورة القسم https://' : 'Category image URL https://'} className="w-full rounded-lg border border-[#CBC5B7] bg-white px-2 py-1.5 text-[10px]" /><button type="button" disabled={busy} onClick={() => void saveCategoryImage(category.id)} className="rounded-lg bg-[#007A3D] px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50">{lang === 'ar' ? 'حفظ الصورة' : 'Save image'}</button></div>)}
        </div>
      </div>
    </div>
  );
}
