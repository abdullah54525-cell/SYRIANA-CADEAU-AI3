import { BadgePercent, ImagePlus, LayoutTemplate, Plus, Save, Store as StoreIcon, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  FeaturedStoreCard,
  Language,
  PlatformContentConfig,
  PromoBanner,
  Store,
  StoreOffer,
  StoreProduct,
} from '../types';
import { deleteUploadedImage, uploadImageFromDevice } from '../services/mediaService';

interface Props {
  lang: Language;
  content: PlatformContentConfig;
  stores: Store[];
  products: StoreProduct[];
  onSave: (content: PlatformContentConfig) => Promise<void>;
}

const MAX_BANNERS = 500;
const MAX_FEATURED = 500;
const MAX_OFFERS = 1000;


const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const inputClass =
  'w-full rounded-lg border border-[#CBC5B7] bg-[#F4F2EC] px-3 py-2 text-xs text-[#16241E] focus:outline-none focus:border-[#007A3D]';
const labelClass = 'block text-[11px] font-bold text-[#33463E] mb-1';

export function PlatformContentPanel({ lang, content, stores, products, onSave }: Props) {
  const ar = lang === 'ar';
  const [draft, setDraft] = useState<PlatformContentConfig>(content);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setDraft({
      banners: content.banners || [],
      featuredStores: content.featuredStores || [],
      offers: content.offers || [],
      offerGroups: content.offerGroups || [],
    });
  }, [content]);

  const approvedStores = useMemo(
    () => stores.filter((store) => store.status === 'approved'),
    [stores]
  );

  const save = async () => {
    const invalidOffer = draft.offers.find((offer) => offer.active && (!offer.storeId || !offer.productId || !products.some((product) => product.productId === offer.productId && product.storeId === offer.storeId) || (!offer.image && !offer.beforeImage && !offer.afterImage) || !offer.titleAr.trim() || !offer.titleEn.trim()));
    if (invalidOffer) {
      setMessage(ar ? 'كل عرض منشور يحتاج متجراً معتمداً ومنتجاً تابعاً له وعنواناً عربياً وإنجليزياً وصورة واحدة على الأقل.' : 'Every active offer needs an approved store, one of its products, bilingual title and at least one image.');
      return;
    }
    const invalidGroup = (draft.offerGroups || []).find((group) => group.active && (!group.titleAr.trim() || !group.titleEn.trim()));
    if (invalidGroup) {
      setMessage(ar ? 'أدخل اسم كل مجموعة عروض مفعّلة بالعربية والإنجليزية.' : 'Enter Arabic and English names for every active offer group.');
      return;
    }
    setBusy(true);
    setMessage('');
    const imageUrls = [
      ...draft.banners.map((item) => item.image),
      ...draft.featuredStores.map((item) => item.image),
      ...draft.offers.flatMap((item) => [item.image || '', item.beforeImage || '', item.afterImage || '']),
    ].filter(Boolean);
    if (imageUrls.some((url) => !/^https:\/\//i.test(url))) {
      setBusy(false);
      setMessage(ar ? 'روابط الصور يجب أن تبدأ بـ https://.' : 'Image URLs must start with https://.');
      return;
    }
    const approxBytes = new Blob([JSON.stringify(draft)]).size;
    if (approxBytes > 850000) {
      setBusy(false);
      setMessage(
        ar
          ? 'حجم الصور كبير على قاعدة البيانات. استخدم صوراً أصغر أو عدداً أقل، ثم احفظ.'
          : 'The images are too large for the database. Use smaller or fewer images, then save.'
      );
      return;
    }
    try {
      await onSave(draft);
      setMessage(ar ? 'تم حفظ البنرات والمتاجر المميزة والعروض.' : 'Banners, featured stores and offers saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : ar ? 'تعذر الحفظ.' : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const persistChange = async (next: PlatformContentConfig, successMessage: string) => {
    setBusy(true);
    setMessage('');
    try {
      await onSave(next);
      setDraft(next);
      setMessage(successMessage);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : ar ? 'تعذر الحفظ.' : 'Save failed.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File | undefined, entityId: string, apply: (image: string) => void) => {
    if (!file) return;
    setBusy(true);
    try {
      apply(await uploadImageFromDevice(file, 'content', entityId));
      setMessage(ar ? 'تم رفع الصورة إلى التخزين السحابي. احفظ لتثبيتها.' : 'Image uploaded to cloud storage. Press Save to apply.');
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      const detail = code === 'storage/bucket-not-found'
        ? (ar ? 'حاوية Firebase Storage غير مفعّلة أو غير موجودة. يجب تفعيل Storage وربط الفوترة بالمشروع أولاً.' : 'Firebase Storage bucket is unavailable. Enable Storage and billing for this project first.')
        : code === 'storage/unauthorized'
          ? (ar ? 'رفض Firebase Storage الرفع. تحقق من توثيق بريد المالك ونشر قواعد Storage.' : 'Firebase Storage denied the upload. Verify the owner email and deployed Storage rules.')
          : error instanceof Error ? error.message : ar ? 'تعذر رفع الصورة.' : 'Upload failed.';
      setMessage(detail);
    } finally {
      setBusy(false);
    }
  };

  const updateBanner = (id: string, patch: Partial<PromoBanner>) =>
    setDraft((prev) => ({
      ...prev,
      banners: prev.banners.map((banner) => (banner.id === id ? { ...banner, ...patch } : banner)),
    }));

  const updateFeatured = (id: string, patch: Partial<FeaturedStoreCard>) =>
    setDraft((prev) => ({
      ...prev,
      featuredStores: prev.featuredStores.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));

  const updateOffer = (id: string, patch: Partial<StoreOffer>) =>
    setDraft((prev) => ({
      ...prev,
      offers: prev.offers.map((offer) => (offer.id === id ? { ...offer, ...patch } : offer)),
    }));

  const imageField = (
    label: string,
    value: string,
    onChange: (image: string) => void,
    entityId: string
  ) => (
    <div>
      <span className={labelClass}>{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#DCD7CB] bg-[#EFEDE6]">
          {value ? (
            <img src={value} alt={label} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#A39C8C]">
              <ImagePlus className="h-4 w-4" />
            </div>
          )}
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#007A3D] px-3 py-2 text-[11px] font-bold text-white">
          <Upload className="h-3.5 w-3.5" />
          {ar ? 'رفع من الجهاز' : 'Upload'}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => void upload(event.target.files?.[0], entityId, onChange)}
          />
        </label>
        <button
          type="button"
          onClick={() => { void deleteUploadedImage(value).catch((error) => setMessage(error instanceof Error ? error.message : 'Image delete failed')); onChange(''); }}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-2.5 py-2 text-[11px] font-bold text-red-700"
        >
          <X className="h-3.5 w-3.5" />
          {ar ? 'إزالة' : 'Remove'}
        </button>
      </div>
      <input
        type="url"
        dir="ltr"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={ar ? 'أو الصق رابط الصورة المباشر https://' : 'Or paste a direct image URL (https://)'}
        className={inputClass + ' mt-2'}
      />
      <p className="mt-1 text-[10px] text-[#766F64]">{ar ? 'يمكنك استخدام رابط HTTPS بدلاً من رفع ملف من الجهاز.' : 'Use an HTTPS image URL when device uploads are unavailable.'}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCD7CB] bg-[#FCFBF8] p-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#141517]">
            {ar ? 'البنرات والمتاجر المميزة والعروض' : 'Banners, Featured Stores & Offers'}
          </h2>
          <p className="mt-1 text-xs text-[#5B554E]">
            {ar
              ? 'كل ما تحفظه هنا يظهر فوراً في الشاشة الرئيسية للتطبيق، ويمكن للمالك والآدمن والموظف المخوّل تعديله.'
              : 'Everything saved here appears on the app home screen immediately. Owner, admins and permitted staff can edit it.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#007A3D] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {busy ? (ar ? 'جاري الحفظ...' : 'Saving...') : ar ? 'حفظ التعديلات' : 'Save changes'}
        </button>
      </div>

      {message && (
        <div className="rounded-lg border border-[#C6DDD1] bg-[#EAF4EE] p-3 text-xs font-semibold text-[#073B21]">
          {message}
        </div>
      )}

      {/* Banners */}
      <section className="space-y-3 rounded-2xl border border-[#DCD7CB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#141517]">
            <LayoutTemplate className="h-4 w-4 text-[#007A3D]" />
            {ar ? `بنرات أعلى الشاشة (${draft.banners.length}/${MAX_BANNERS})` : `Top banners (${draft.banners.length}/${MAX_BANNERS})`}
          </h3>
          <button
            type="button"
            disabled={draft.banners.length >= MAX_BANNERS}
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                banners: [
                  ...prev.banners,
                  { id: newId('banner'), image: '', titleAr: '', titleEn: '', subtitleAr: '', subtitleEn: '', active: true },
                ],
              }))
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#007A3D] px-3 py-2 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            {ar ? 'إضافة بنر' : 'Add banner'}
          </button>
        </div>
        <p className="text-[11px] text-[#5B554E]">
          {ar
            ? 'يمكنك إضافة العدد الذي تحتاجه من البنرات وتفعيلها أو إخفاؤها. أول بنر مفعّل يظهر أولاً.'
            : 'Up to 3 banners rotate with arrows under the logo. The first active banner shows first.'}
        </p>
        {draft.banners.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#DCD7CB] bg-[#F8FAF9] p-4 text-center text-xs text-[#5B554E]">
            {ar ? 'لا يوجد بنرات بعد — البنر الافتراضي يظهر حالياً.' : 'No banners yet — the default banner is shown.'}
          </div>
        )}
        {draft.banners.map((banner, index) => (
          <div key={banner.id} className="space-y-3 rounded-xl border border-[#E4E0D5] bg-[#FCFBF8] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#007A3D]">
                {ar ? `بنر ${index + 1}` : `Banner ${index + 1}`}
              </span>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-[#33463E]">
                  <input
                    type="checkbox"
                    checked={banner.active}
                    onChange={(event) => updateBanner(banner.id, { active: event.target.checked })}
                  />
                  {ar ? 'مفعّل' : 'Active'}
                </label>
                <button type="button" disabled={busy} onClick={() => void save()} className="rounded-lg bg-[#007A3D] px-2 py-1 text-[10px] font-bold text-white">{ar ? 'حفظ' : 'Save'}</button>
                <button
                  type="button"
                  onClick={() =>
                    void persistChange({ ...draft, banners: draft.banners.filter((item) => item.id !== banner.id) }, ar ? 'تم حذف البنر وحفظ الحذف.' : 'Banner deleted and saved.')
                  }
                  className="cursor-pointer text-[#CE1126]"
                  aria-label={ar ? 'حذف البنر' : 'Delete banner'}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            {imageField(ar ? 'صورة البنر' : 'Banner image', banner.image, (image) => updateBanner(banner.id, { image }), banner.id)}
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <span className={labelClass}>{ar ? 'العنوان (عربي)' : 'Title (Arabic)'}</span>
                <input className={inputClass} value={banner.titleAr} onChange={(event) => updateBanner(banner.id, { titleAr: event.target.value })} />
              </div>
              <div>
                <span className={labelClass}>{ar ? 'العنوان (إنجليزي)' : 'Title (English)'}</span>
                <input dir="ltr" className={inputClass} value={banner.titleEn} onChange={(event) => updateBanner(banner.id, { titleEn: event.target.value })} />
              </div>
              <div>
                <span className={labelClass}>{ar ? 'وصف قصير (عربي)' : 'Subtitle (Arabic)'}</span>
                <input className={inputClass} value={banner.subtitleAr || ''} onChange={(event) => updateBanner(banner.id, { subtitleAr: event.target.value })} />
              </div>
              <div>
                <span className={labelClass}>{ar ? 'وصف قصير (إنجليزي)' : 'Subtitle (English)'}</span>
                <input dir="ltr" className={inputClass} value={banner.subtitleEn || ''} onChange={(event) => updateBanner(banner.id, { subtitleEn: event.target.value })} />
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Featured stores */}
      <section className="space-y-3 rounded-2xl border border-[#DCD7CB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#141517]">
            <StoreIcon className="h-4 w-4 text-[#007A3D]" />
            {ar ? `المتاجر المميزة (${draft.featuredStores.length})` : `Featured stores (${draft.featuredStores.length})`}
          </h3>
          <button
            type="button"
            disabled={draft.featuredStores.length >= MAX_FEATURED}
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                featuredStores: [
                  ...prev.featuredStores,
                  { id: newId('featured'), storeId: '', nameAr: '', nameEn: '', image: '', noteAr: '', noteEn: '', active: true },
                ],
              }))
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#007A3D] px-3 py-2 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            {ar ? 'إضافة متجر مميز' : 'Add featured store'}
          </button>
        </div>
        <p className="text-[11px] text-[#5B554E]">
          {ar
            ? 'تظهر المتاجر المميزة في شريط أفقي قابل للسحب. اربط كل بطاقة بمتجر معتمد ليصل العميل إلى منتجاته.'
            : 'Four stores show on the home screen with their images and names. Link one to a registered store so customers reach its products.'}
        </p>
        {draft.featuredStores.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#DCD7CB] bg-[#F8FAF9] p-4 text-center text-xs text-[#5B554E]">
            {ar ? 'لم تضف متاجر مميزة بعد.' : 'No featured stores yet.'}
          </div>
        )}
        <div className="grid gap-3 lg:grid-cols-2">
          {draft.featuredStores.map((item, index) => (
            <div key={item.id} className="space-y-3 rounded-xl border border-[#E4E0D5] bg-[#FCFBF8] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#007A3D]">
                  {ar ? `متجر ${index + 1}` : `Store ${index + 1}`}
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-[#33463E]">
                    <input
                      type="checkbox"
                      checked={item.active}
                      onChange={(event) => updateFeatured(item.id, { active: event.target.checked })}
                    />
                    {ar ? 'مفعّل' : 'Active'}
                  </label>
                  <button type="button" disabled={busy} onClick={() => void save()} className="rounded-lg bg-[#007A3D] px-2 py-1 text-[10px] font-bold text-white">{ar ? 'حفظ' : 'Save'}</button>
                  <button
                    type="button"
                    onClick={() =>
                      void persistChange({ ...draft, featuredStores: draft.featuredStores.filter((entry) => entry.id !== item.id) }, ar ? 'تم حذف المتجر المميز وحفظ الحذف.' : 'Featured store deleted and saved.')
                    }
                    className="cursor-pointer text-[#CE1126]"
                    aria-label={ar ? 'حذف المتجر' : 'Delete store'}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {imageField(ar ? 'صورة المتجر أو البضاعة' : 'Store or goods image', item.image, (image) => updateFeatured(item.id, { image }), item.id)}
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <span className={labelClass}>{ar ? 'اسم المتجر (عربي)' : 'Store name (Arabic)'}</span>
                  <input className={inputClass} value={item.nameAr} onChange={(event) => updateFeatured(item.id, { nameAr: event.target.value })} />
                </div>
                <div>
                  <span className={labelClass}>{ar ? 'اسم المتجر (إنجليزي)' : 'Store name (English)'}</span>
                  <input dir="ltr" className={inputClass} value={item.nameEn} onChange={(event) => updateFeatured(item.id, { nameEn: event.target.value })} />
                </div>
              </div>
              <div>
                <span className={labelClass}>{ar ? 'ربط بمتجر مسجّل' : 'Link to registered store'}</span>
                <select
                  className={inputClass}
                  value={item.storeId || ''}
                  onChange={(event) => {
                    const storeId = event.target.value;
                    const linked = approvedStores.find((store) => store.storeId === storeId);
                    updateFeatured(item.id, {
                      storeId,
                      ...(linked
                        ? {
                            nameAr: item.nameAr || linked.storeName,
                            nameEn: item.nameEn || linked.storeName,
                          }
                        : {}),
                    });
                  }}
                >
                  <option value="">{ar ? 'بدون ربط (بطاقة عرض فقط)' : 'Not linked (display card only)'}</option>
                  {approvedStores.map((store) => (
                    <option key={store.storeId} value={store.storeId}>
                      {store.storeName} — {store.city}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-[#DCD7CB] bg-white p-5">
        <div className="flex items-center justify-between gap-2"><h3 className="font-display text-lg font-bold">{ar ? 'مجموعات العروض الأفقية' : 'Horizontal offer groups'}</h3><button type="button" onClick={() => setDraft((prev) => ({ ...prev, offerGroups: [...(prev.offerGroups || []), { id: newId('offer-group'), titleAr: '', titleEn: '', active: true, order: (prev.offerGroups || []).length }] }))} className="rounded-lg bg-[#007A3D] px-3 py-2 text-xs font-bold text-white">{ar ? 'إضافة مجموعة عروض' : 'Add offer group'}</button></div>
        {(draft.offerGroups || []).map((group) => <div key={group.id} className="grid gap-2 rounded-lg border border-[#E4E0D5] p-3 sm:grid-cols-[1fr_1fr_auto_auto]"><input className={inputClass} value={group.titleAr} placeholder="اسم المجموعة بالعربية" onChange={(event) => setDraft((prev) => ({ ...prev, offerGroups: (prev.offerGroups || []).map((item) => item.id === group.id ? { ...item, titleAr: event.target.value } : item) }))} /><input dir="ltr" className={inputClass} value={group.titleEn} placeholder="Group name in English" onChange={(event) => setDraft((prev) => ({ ...prev, offerGroups: (prev.offerGroups || []).map((item) => item.id === group.id ? { ...item, titleEn: event.target.value } : item) }))} /><label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={group.active} onChange={(event) => setDraft((prev) => ({ ...prev, offerGroups: (prev.offerGroups || []).map((item) => item.id === group.id ? { ...item, active: event.target.checked } : item) }))} />{ar ? 'مفعلة' : 'Active'}</label><button type="button" disabled={busy} onClick={() => void save()} className="rounded-lg bg-[#007A3D] px-2 py-1 text-[10px] font-bold text-white">{ar ? 'حفظ المجموعة' : 'Save group'}</button><button type="button" disabled={busy} onClick={() => { if (draft.offers.some((offer) => offer.groupId === group.id)) { setMessage(ar ? 'انقل العروض التابعة لهذه المجموعة أولاً.' : 'Move the offers in this group before deleting it.'); return; } const next = { ...draft, offerGroups: (draft.offerGroups || []).filter((item) => item.id !== group.id) }; setBusy(true); setMessage(''); void onSave(next).then(() => { setDraft(next); setMessage(ar ? 'تم حذف مجموعة العروض وحفظ الحذف في قاعدة البيانات.' : 'Offer group deleted and saved to the database.'); }).catch((error) => setMessage(error instanceof Error ? error.message : ar ? 'تعذر حذف المجموعة.' : 'Could not delete group.')).finally(() => setBusy(false)); }} className="text-xs font-bold text-red-700">{ar ? 'حذف المجموعة' : 'Delete group'}</button></div>)}
      </section>

      {/* Offers */}
      <section className="space-y-3 rounded-2xl border border-[#DCD7CB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#141517]">
            <BadgePercent className="h-4 w-4 text-[#007A3D]" />
            {ar ? `العروض (${draft.offers.length})` : `Offers (${draft.offers.length})`}
          </h3>
          <button
            type="button"
            disabled={draft.offers.length >= MAX_OFFERS}
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                offers: [
                  ...prev.offers,
                  {
                    id: newId('offer'),
                    storeId: '',
                    storeName: '',
                    productId: '',
                    groupId: (prev.offerGroups || [])[0]?.id || 'offers-default',
                    titleAr: '',
                    titleEn: '',
                    priceUSD: 0,
                    compareAtUSD: 0,
                    image: '',
                    beforeImage: '',
                    afterImage: '',
                    active: true,
                    createdByEmail: '',
                    createdAt: Date.now(),
                  },
                ],
              }))
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#007A3D] px-3 py-2 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            {ar ? 'إضافة عرض' : 'Add offer'}
          </button>
        </div>
        <p className="text-[11px] text-[#5B554E]">
          {ar
            ? 'العروض ينزّلها المالك أو الآدمن أو الموظف فقط، ويختار المتجر صاحب العرض مع صورة قبل وبعد والسعر.'
            : 'Only the owner, admins and staff publish offers, choosing the store, before/after images and price.'}
        </p>
        {draft.offers.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#DCD7CB] bg-[#F8FAF9] p-4 text-center text-xs text-[#5B554E]">
            {ar ? 'أضف العروض واربط كل عرض بمتجر ومنتج تابع له حتى يتمكن العميل من طلبه مباشرة.' : 'No offers yet. Add at least 4 to show them on the home screen.'}
          </div>
        )}
        <div className="grid gap-3 lg:grid-cols-2">
          {draft.offers.map((offer, index) => (
            <div key={offer.id} className="space-y-3 rounded-xl border border-[#E4E0D5] bg-[#FCFBF8] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#007A3D]">
                  {ar ? `عرض ${index + 1}` : `Offer ${index + 1}`}
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-[#33463E]">
                    <input
                      type="checkbox"
                      checked={offer.active}
                      onChange={(event) => updateOffer(offer.id, { active: event.target.checked })}
                    />
                    {ar ? 'مفعّل' : 'Active'}
                  </label>
                  <button type="button" disabled={busy} onClick={() => void save()} className="rounded-lg bg-[#007A3D] px-2 py-1 text-[10px] font-bold text-white">{ar ? 'حفظ' : 'Save'}</button>
                  <button
                    type="button"
                    onClick={() =>
                      void persistChange({ ...draft, offers: draft.offers.filter((entry) => entry.id !== offer.id) }, ar ? 'تم حذف العرض وحفظ الحذف.' : 'Offer deleted and saved.')
                    }
                    className="cursor-pointer text-[#CE1126]"
                    aria-label={ar ? 'حذف العرض' : 'Delete offer'}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div>
                <span className={labelClass}>{ar ? 'المتجر صاحب العرض' : 'Offering store'}</span>
                <select
                  className={inputClass}
                  value={offer.storeId}
                  onChange={(event) => {
                    const storeId = event.target.value;
                    const linked = approvedStores.find((store) => store.storeId === storeId);
                    updateOffer(offer.id, {
                      storeId,
                      productId: '',
                      storeName: linked?.storeName || '',
                      governorateId: linked?.governorateId,
                      city: linked?.city,
                    });
                  }}
                >
                  <option value="">{ar ? 'اختر المتجر...' : 'Choose a store...'}</option>
                  {approvedStores.map((store) => (
                    <option key={store.storeId} value={store.storeId}>
                      {store.storeName} — {store.city}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <label><span className={labelClass}>{ar ? 'مجموعة العرض' : 'Offer group'}</span><select className={inputClass} value={offer.groupId || (draft.offerGroups || [])[0]?.id || ''} onChange={(event) => updateOffer(offer.id, { groupId: event.target.value })}><option value="">{ar ? 'اختر مجموعة' : 'Choose group'}</option>{(draft.offerGroups || []).map((group) => <option key={group.id} value={group.id}>{ar ? group.titleAr : group.titleEn}</option>)}</select></label>
                <label><span className={labelClass}>{ar ? 'منتج المتجر المرتبط بالعرض' : 'Store product linked to offer'}</span><select className={inputClass} value={offer.productId || ''} onChange={(event) => { const linkedProduct = products.find((product) => product.productId === event.target.value && product.storeId === offer.storeId); updateOffer(offer.id, { productId: event.target.value, ...(linkedProduct ? { priceUSD: linkedProduct.priceUSD } : {}) }); }} disabled={!offer.storeId}><option value="">{ar ? 'اختر منتجاً حتى يمكن طلب العرض' : 'Choose a product to make this offer orderable'}</option>{products.filter((product) => product.storeId === offer.storeId && product.active && !product.storeSuspended).map((product) => <option key={product.productId} value={product.productId}>{ar ? product.titleAr : product.titleEn} — ${product.priceUSD}</option>)}</select></label>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <span className={labelClass}>{ar ? 'عنوان العرض (عربي)' : 'Offer title (Arabic)'}</span>
                  <input className={inputClass} value={offer.titleAr} onChange={(event) => updateOffer(offer.id, { titleAr: event.target.value })} />
                </div>
                <div>
                  <span className={labelClass}>{ar ? 'عنوان العرض (إنجليزي)' : 'Offer title (English)'}</span>
                  <input dir="ltr" className={inputClass} value={offer.titleEn} onChange={(event) => updateOffer(offer.id, { titleEn: event.target.value })} />
                </div>
                <div>
                  <span className={labelClass}>{ar ? 'السعر بعد العرض (USD)' : 'Offer price (USD)'}</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    dir="ltr"
                    className={inputClass}
                    value={Number.isFinite(offer.priceUSD) ? offer.priceUSD : 0}
                    onChange={(event) => updateOffer(offer.id, { priceUSD: Number(event.target.value) })}
                  />
                </div>
                <div>
                  <span className={labelClass}>{ar ? 'السعر قبل العرض (USD)' : 'Price before (USD)'}</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    dir="ltr"
                    className={inputClass}
                    value={Number.isFinite(offer.compareAtUSD || 0) ? offer.compareAtUSD || 0 : 0}
                    onChange={(event) => updateOffer(offer.id, { compareAtUSD: Number(event.target.value) })}
                  />
                </div>
              </div>
              {imageField(ar ? 'صورة العرض' : 'Offer image', offer.image || offer.afterImage || offer.beforeImage || '', (image) => updateOffer(offer.id, { image, beforeImage: '', afterImage: '' }), `${offer.id}-image`)}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
