import { AudienceType, Governorate, LocalizedText, StoreCategory, StoreProduct } from '../types';

const LOCAL_ASSET = `${import.meta.env.BASE_URL}src/assets/images/`;

export const HERO_IMAGE = `${LOCAL_ASSET}syriana_hero_giftboxes.jpg`;
export const ATELIER_WRAPPING_IMAGE = `${LOCAL_ASSET}artisan_gift_wrapping.jpg`;

const IMG_DAMASCUS = `${LOCAL_ASSET}damascus_sword_umayyad_square.jpg`;
const IMG_RIF_DIMASHQ = `${LOCAL_ASSET}rif_dimashq_maaloula.jpg`;
const IMG_ALEPPO = `${LOCAL_ASSET}aleppo_citadel_cc.jpg`;
const IMG_HOMS = `${LOCAL_ASSET}homs_clock_tower.jpg`;
const IMG_HAMA = `${LOCAL_ASSET}hama_norias_cc.jpg`;
const IMG_LATAKIA = `${LOCAL_ASSET}latakia_saladin_castle.jpg`;
const IMG_TARTUS = `${LOCAL_ASSET}tartus_arwad_port.jpg`;
const IMG_IDLIB = `${LOCAL_ASSET}idlib_serjilla.jpg`;
const IMG_DARAA = `${LOCAL_ASSET}daraa_bosra_roman_theatre.jpg`;
const IMG_SUWAYDA = `${LOCAL_ASSET}suwayda_shahba_temple.jpg`;
const IMG_QUNEITRA = `${LOCAL_ASSET}quneitra_old_town.jpg`;
const IMG_DEIR_EZZOR = `${LOCAL_ASSET}deir_ezzor_suspension_bridge_historic.jpg`;
const IMG_RAQQA = `${LOCAL_ASSET}raqqa_qasr_al_banat.jpg`;
const IMG_HASAKAH = `${LOCAL_ASSET}hasakah_tell_brak.jpg`;

// Dedicated local assets: never reuse governorate landmarks for service categories.
const IMG_ELECTRONICS_DEVICES = `${LOCAL_ASSET}electronics_devices.svg`;
const IMG_MOBILE_BUNDLES = `${LOCAL_ASSET}mobile_bundles.svg`;
const IMG_AIRPORT_TAXI = `${LOCAL_ASSET}airport_taxi.svg`;
const IMG_CAR_RENTAL = `${LOCAL_ASSET}car_rental.svg`;
const IMG_MEDICAL_CENTER = `${LOCAL_ASSET}medical_center.svg`;

export const PROD_IMAGES = {
  fashion: `${LOCAL_ASSET}div_fashion_atelier_1796692278230.jpg`,
  shoes: `${LOCAL_ASSET}gift_fashion_watches.jpg`,
  accessories: `${LOCAL_ASSET}gift_fashion_watches.jpg`,
  electronics: `${LOCAL_ASSET}div_electronics_hub_1796692279458.jpg`,
  electronicsDevices: IMG_ELECTRONICS_DEVICES,
  mobileBundles: IMG_MOBILE_BUNDLES,
  airportTaxi: IMG_AIRPORT_TAXI,
  carRental: IMG_CAR_RENTAL,
  medicalCenter: IMG_MEDICAL_CENTER,
  restaurants: `${LOCAL_ASSET}div_dining_gourmet_1796692279409.jpg`,
  supermarket: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
  home_appliances: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
  toys: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=800&q=80',
  cleaning: `${LOCAL_ASSET}cleaning_bucket_mop.jpg`,
  perfumes: `${LOCAL_ASSET}category_perfumes_cosmetics.jpg`,
  oud: `${LOCAL_ASSET}gift_perfume_oud.jpg`,
  roses: `${LOCAL_ASSET}cat_floral_damascene_1796689509799.jpg`,
  bouquet: `${LOCAL_ASSET}gift_floral_hamper.jpg`,
  flowersCakes: `${LOCAL_ASSET}category_cake_pops_flowers.jpg`,
  documentClearance: `${LOCAL_ASSET}category_document_clearance.jpg`,
  sweetsCoffret: `${LOCAL_ASSET}artisan_sweet_hamper.jpg`,
  pearl: `${LOCAL_ASSET}div_gifts_luxury_1796692278005.jpg`,
};

export const CURATED_GIFT_GALLERY: Array<{
  id: string;
  category: StoreCategory;
  image: string;
  collectionTag: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  startingPriceUSD: number;
}> = [
  {
    id: 'gallery-floral-hamper',
    category: 'flowers_cakes_sweets',
    image: PROD_IMAGES.roses,
    collectionTag: { ar: 'باقات الورود والهدايا', en: 'Floral & Chocolate Box' },
    title: {
      ar: 'صندوق الورد الجوري والشوكولا الذهبية',
      en: 'Velvet Damask Rose & Gold Truffle Box',
    },
    description: {
      ar: 'صندوق مخملي أخضر مربوط بشريطة ذهبية يجمع ورد دمشق الفواح وأفخر حبات الشوكولا.',
      en: 'Velvet emerald keepsake chest overflowing with fresh Damask roses, jasmine, and gold-foiled truffles.',
    },
    startingPriceUSD: 68,
  },
  {
    id: 'gallery-oud-coffret',
    category: 'gift_stores',
    image: PROD_IMAGES.perfumes,
    collectionTag: { ar: 'العطور والعود الملكي', en: 'Haute Parfumerie & Oud' },
    title: {
      ar: 'طقم العطر الكريستالي ومبخرة العود',
      en: 'Royal Crystal Perfume & Brass Bakhoor Coffret',
    },
    description: {
      ar: 'زجاجة عطر كريستالية مع دهن عود معتق ومبخرة نحاسية داخل صندوق هدايا مبطن بالمخمل.',
      en: 'Hand-cut crystal parfum, aged oud attar, and engraved brass bakhoor censer in velvet presentation.',
    },
    startingPriceUSD: 115,
  },
  {
    id: 'gallery-sweets-coffret',
    category: 'flowers_cakes_sweets',
    image: PROD_IMAGES.sweetsCoffret,
    collectionTag: { ar: 'ضيافة وحلويات فاخرة', en: 'Artisan Sweets Coffret' },
    title: {
      ar: 'علبة البقلاوة الحلبية والكمأة الذهبية',
      en: 'Two-Tier Aleppo Baklava & Praline Coffret',
    },
    description: {
      ar: 'طابقان من أفخر البقلاوة بالفستق والشوكولا المزينة بالذهب بختم شمعي وشريطة سريانا كدو.',
      en: 'Two-tier presentation box of pistachio baklava and gold-dusted truffles sealed with satin ribbon.',
    },
    startingPriceUSD: 54,
  },
  {
    id: 'gallery-fresh-bouquet',
    category: 'flowers_cakes_sweets',
    image: PROD_IMAGES.bouquet,
    collectionTag: { ar: 'زهور طبيعية يومية', en: 'Fresh Daily Floristry' },
    title: {
      ar: 'باقة الياسمين والورد الدمشقي الفاخرة',
      en: 'Hand-Tied Damask Rose & Jasmine Bouquet',
    },
    description: {
      ar: 'تنسيق ورد طبيعي مقطوف صباحاً يُسلّم يداً بيد مع بطاقة إهداء مكتوبة باسمكم.',
      en: 'Morning-picked bouquet wrapped in silk paper and delivered with your custom calligraphy card.',
    },
    startingPriceUSD: 49,
  },
  {
    id: 'gallery-watches-luxury',
    category: 'electronics_telecom',
    image: PROD_IMAGES.accessories,
    collectionTag: { ar: 'ساعات وإكسسوارات', en: 'Timepieces & Accessories' },
    title: {
      ar: 'ساعات يد فاخرة وإكسسوارات هدايا',
      en: 'Signature Dress Watches & Gift Accessories',
    },
    description: {
      ar: 'تشكيلة ساعات كلاسيكية وأطقم إكسسوارات رجالية ونسائية مغلفة في علب هدايا أنيقة.',
      en: 'Classic men’s and women’s timepieces presented in luxury hinged boxes for milestone occasions.',
    },
    startingPriceUSD: 135,
  },
  {
    id: 'gallery-damascene-pearl',
    category: 'gift_stores',
    image: PROD_IMAGES.pearl,
    collectionTag: { ar: 'تحف وصدف دمشقي', en: 'Damascene Heritage Art' },
    title: {
      ar: 'صندوق الصدف الدمشقي المصنوع يدوياً',
      en: 'Inlaid Mother-of-Pearl Keepsake Chest',
    },
    description: {
      ar: 'تحفة فنية سورية أصيلة مطعمة بعرق اللؤلؤ والخشب الجوزي تبقى ذكرى خالدة في البيت.',
      en: 'Heirloom Syrian walnut chest hand-inlaid with natural mother-of-pearl mosaic.',
    },
    startingPriceUSD: 145,
  },
];

export const STORE_CATEGORY_LABELS: Record<string, LocalizedText> = {
  flowers_cakes_sweets: { ar: 'الزهور والكيك والحلويات', en: 'Flowers, Cakes & Sweets' },
  gift_stores: { ar: 'متاجر الهدايا', en: 'Gift Stores' },
  electronics_telecom: { ar: 'متاجر الإلكترونيات والاتصالات', en: 'Electronics & Telecom' },
  mobile_bundles: { ar: 'باقات الجوال والشرائح', en: 'Mobile Bundles & SIM' },
  airport_taxi: { ar: 'تاكسي المطار', en: 'Airport Taxi' },
  car_rental: { ar: 'تأجير السيارات', en: 'Car Rental' },
  medical_center: { ar: 'المركز الطبي', en: 'Medical Center' },
  kids_toys: { ar: 'متاجر ألعاب الأطفال', en: 'Kids\' Toys' },
  fashion_shoes_accessories: { ar: 'متاجر الفاشن والأحذية والحقائب والإكسسوارات', en: 'Fashion, Shoes, Bags & Accessories' },
  home_supplies: { ar: 'متاجر مستلزمات المنزل', en: 'Home Supplies' },
  restaurants_cafes: { ar: 'المطاعم والكافيهات', en: 'Restaurants & Cafes' },
  document_clearance: { ar: 'شركات تخليص المعاملات', en: 'Document Clearance' },
  cleaning_companies: { ar: 'شركات النظافة', en: 'Cleaning Companies' },
  perfumes: { ar: 'العطور والبخور', en: 'Perfumes & Incense' },
  gifts_antiques: { ar: 'الهدايا والتحف الشرقية', en: 'Gifts & Antiques' },
  restaurants: { ar: 'المطاعم والضيافة', en: 'Restaurants & Dining' },
  fashion: { ar: 'الأزياء والفاشن', en: 'Fashion & Apparel' },
  shoes: { ar: 'الأحذية الفاخرة', en: 'Footwear' },
  accessories: { ar: 'الساعات والإكسسوارات', en: 'Watches & Accessories' },
  electronics: { ar: 'الإلكترونيات والموبايلات', en: 'Electronics & Mobiles' },
  supermarket: { ar: 'السوبرماركت والمؤونة', en: 'Supermarket & Pantry' },
  home_appliances: { ar: 'الأدوات المنزلية والقهوة', en: 'Home Appliances & Coffee' },
};

export const CATEGORY_SUBCATEGORIES: Record<string, LocalizedText[]> = {
  flowers_cakes_sweets: [
    { ar: 'متاجر الزهور وباقات الورود', en: 'Flower Stores & Rose Bouquets' },
    { ar: 'متاجر الكيك وقوالب المناسبات', en: 'Cakes & Occasion Gâteaux Stores' },
    { ar: 'متاجر الحلويات الشرقية والغربية والشوكولاتة', en: 'Eastern & Western Sweets & Chocolate Stores' },
  ],
  gift_stores: [
    { ar: 'متاجر التحف والقطع الفنية', en: 'Antiques & Art Pieces Stores' },
    { ar: 'متاجر الهدايا الراقية والفاخرة', en: 'Luxury & Fine Gift Stores' },
  ],
  electronics_telecom: [
    { ar: 'متاجر الساعات', en: 'Watches Stores' },
    { ar: 'متاجر الإكسسوارات', en: 'Accessories Stores' },
    { ar: 'هدايا المناسبات والهدايا الشخصية', en: 'Occasion & Personal Gifts' },
    { ar: 'متاجر الموبايلات', en: 'Mobile Stores' },
    { ar: 'خدمات تعبئة رصيد الاتصالات', en: 'Telecom Recharge Services' },
    { ar: 'متاجر الكمبيوترات', en: 'Computer Stores' },
    { ar: 'متاجر الأجهزة اللوحية', en: 'Tablet Devices Stores' },
    { ar: 'ملحقات الأجهزة والإلكترونيات', en: 'Device Accessories & Electronics' },
  ],
  kids_toys: [
    { ar: 'الألعاب التعليمية', en: 'Educational Toys' },
    { ar: 'الألعاب الترفيهية', en: 'Recreational Toys' },
    { ar: 'الدمى', en: 'Dolls' },
    { ar: 'ألعاب التركيب والبناء', en: 'Building & Construction Toys' },
    { ar: 'الألعاب الخارجية', en: 'Outdoor Toys' },
  ],
  fashion_shoes_accessories: [
    { ar: 'ملابس الأطفال', en: 'Kids\' Clothing' },
    { ar: 'ملابس الرجال', en: 'Men\'s Clothing' },
    { ar: 'ملابس النساء', en: 'Women\'s Clothing' },
    { ar: 'الأحذية', en: 'Shoes' },
    { ar: 'الحقائب النسائية', en: 'Women\'s Handbags' },
    { ar: 'الإكسسوارات', en: 'Accessories' },
  ],
  home_supplies: [
    { ar: 'الأجهزة الكهربائية', en: 'Electrical Appliances' },
    { ar: 'الحرامات والبطانيات ومستلزماتها', en: 'Blankets & Bedding' },
    { ar: 'المفروشات', en: 'Furnishings' },
    { ar: 'مستلزمات المنزل', en: 'Home Essentials' },
  ],
  restaurants_cafes: [
    { ar: 'المطاعم', en: 'Restaurants' },
    { ar: 'الوجبات السريعة', en: 'Fast Food' },
    { ar: 'المأكولات الشرقية والغربية', en: 'Eastern & Western Meals' },
    { ar: 'الكافيهات', en: 'Cafés' },
    { ar: 'المشروبات والحلويات', en: 'Beverages & Sweets' },
  ],
  document_clearance: [
    { ar: 'تخليص المعاملات', en: 'Document Clearance' },
    { ar: 'متابعة الوثائق', en: 'Document Tracking' },
    { ar: 'الخدمات الإدارية', en: 'Administrative Services' },
    { ar: 'خدمات الأفراد والشركات', en: 'Individual & Corporate Services' },
  ],
  cleaning_companies: [
    { ar: 'تنظيف المنازل', en: 'House Cleaning' },
    { ar: 'تنظيف المكاتب', en: 'Office Cleaning' },
    { ar: 'تنظيف المنشآت', en: 'Facility Cleaning' },
    { ar: 'خدمات التنظيف المتخصصة', en: 'Specialized Cleaning Services' },
  ],
};

export const CATEGORY_CARDS: Array<{
  id: StoreCategory | string;
  label: LocalizedText;
  subLabel: LocalizedText;
  image: string;
}> = [
  {
    id: 'flowers_cakes_sweets',
    label: { ar: 'الزهور والكيك والحلويات', en: 'Flowers, Cakes & Sweets' },
    subLabel: { ar: 'باقة زهور منسقة مع قالب كيك وحلويات', en: 'Bouquet & Occasion Gâteaux' },
    image: PROD_IMAGES.flowersCakes,
  },
  {
    id: 'perfumes',
    label: { ar: 'عطور ومستحضرات تجميل', en: 'Perfumes & Cosmetics' },
    subLabel: { ar: 'عطور فاخرة وعود ومستحضرات تجميل', en: 'Haute Parfumerie & Cosmetics' },
    image: PROD_IMAGES.perfumes,
  },
  {
    id: 'gift_stores',
    label: { ar: 'متاجر الهدايا والتحف', en: 'Gift Stores & Antiques' },
    subLabel: { ar: 'بوكس هدايا بشريطة وصندوق صدف شامي', en: 'Gift Box & Mother-of-Pearl Chest' },
    image: PROD_IMAGES.pearl,
  },
  {
    id: 'restaurants_cafes',
    label: { ar: 'المطاعم والكافيهات', en: 'Restaurants & Cafes' },
    subLabel: { ar: 'أشهى المأكولات والمطاعم والضيافة', en: 'Fine Dining & Cafes' },
    image: PROD_IMAGES.restaurants,
  },
  {
    id: 'fashion_shoes_accessories',
    label: { ar: 'الفاشن والأحذية والإكسسوارات', en: 'Fashion & Shoes' },
    subLabel: { ar: 'ملابس وأحذية وحقائب وإكسسوارات', en: 'Fashion · Shoes · Bags' },
    image: PROD_IMAGES.fashion,
  },
  {
    id: 'electronics_telecom',
    label: { ar: 'الإلكترونيات والاتصالات', en: 'Electronics & Telecom' },
    subLabel: { ar: 'موبايل ولابتوب وأجهزة ذكية', en: 'Mobile & Laptop Bundles' },
    image: PROD_IMAGES.electronicsDevices,
  },
  {
    id: 'mobile_bundles',
    label: { ar: 'باقات الجوال والشرائح', en: 'Mobile Bundles & SIM' },
    subLabel: { ar: 'هواتف وشرائح وباقات اتصالات', en: 'Phones, SIM cards & telecom bundles' },
    image: PROD_IMAGES.mobileBundles,
  },
  {
    id: 'airport_taxi',
    label: { ar: 'تاكسي المطار', en: 'Airport Taxi' },
    subLabel: { ar: 'نقل مريح من وإلى المطار', en: 'Comfortable airport transfers' },
    image: PROD_IMAGES.airportTaxi,
  },
  {
    id: 'car_rental',
    label: { ar: 'تأجير السيارات', en: 'Car Rental' },
    subLabel: { ar: 'سيارات للإيجار حسب المدة', en: 'Cars for flexible rental periods' },
    image: PROD_IMAGES.carRental,
  },
  {
    id: 'medical_center',
    label: { ar: 'المركز الطبي', en: 'Medical Center' },
    subLabel: { ar: 'خدمات ومواعيد طبية موثوقة', en: 'Trusted medical services and appointments' },
    image: PROD_IMAGES.medicalCenter,
  },
  {
    id: 'kids_toys',
    label: { ar: 'ألعاب الأطفال', en: 'Kids Toys' },
    subLabel: { ar: 'ألعاب تعليمية وترفيهية وبناء', en: 'Educational & Fun Toys' },
    image: PROD_IMAGES.toys,
  },
  {
    id: 'home_supplies',
    label: { ar: 'مستلزمات المنزل', en: 'Home Supplies' },
    subLabel: { ar: 'أدوات كهربائية ومستلزمات منزلية', en: 'Electrical Appliances' },
    image: PROD_IMAGES.home_appliances,
  },
  {
    id: 'supermarket',
    label: { ar: 'السوبرماركت والمؤونة', en: 'Supermarket & Pantry' },
    subLabel: { ar: 'أرفف بضائع سوبرماركت ومؤونة عائلية', en: 'Supermarket Goods & Pantry' },
    image: PROD_IMAGES.supermarket,
  },
  {
    id: 'document_clearance',
    label: { ar: 'تخليص المعاملات', en: 'Document Clearance' },
    subLabel: { ar: 'أوراق ومعاملات رسمية ومعاملات حكومية', en: 'Official Paperwork & Clearances' },
    image: PROD_IMAGES.documentClearance,
  },
  {
    id: 'cleaning_companies',
    label: { ar: 'شركات النظافة', en: 'Cleaning Companies' },
    subLabel: { ar: 'عدة تنظيف ومعدات منزلية ومهنية', en: 'Cleaning Equipment & Supplies' },
    image: PROD_IMAGES.cleaning,
  },
];

export const AUDIENCE_LABELS: Record<'all' | 'men' | 'women' | 'kids', LocalizedText> = {
  all: { ar: 'الكل', en: 'All' },
  men: { ar: 'رجالي', en: 'Men' },
  women: { ar: 'نسائي', en: 'Women' },
  kids: { ar: 'أطفال', en: 'Kids' },
};

export const SYRIAN_GOVERNORATES: Governorate[] = [
  {
    id: 'damascus',
    name: { ar: 'دمشق', en: 'Damascus' },
    hubCity: { ar: 'العاصمة دمشق', en: 'Damascus Capital Hub' },
    etaMinutes: '45–75',
    region: 'central',
    landmarkImage: IMG_DAMASCUS,
    cities: [],
    dispatchWindow: { ar: '08:00 – 23:30 يومياً', en: '08:00 – 23:30 Daily' },
    courierCount: 28,
  },
  {
    id: 'rif-dimashq',
    name: { ar: 'ريف دمشق', en: 'Rif Dimashq' },
    hubCity: { ar: 'مدن ومناطق ريف دمشق الكبرى', en: 'Major Rif Dimashq Cities' },
    etaMinutes: '60–100',
    region: 'central',
    landmarkImage: IMG_RIF_DIMASHQ,
    cities: [
      { ar: 'جرمانا', en: 'Jaramana' },
      { ar: 'دوما', en: 'Douma' },
      { ar: 'الزبداني وبلودان', en: 'Zabadani & Bloudan' },
      { ar: 'التل', en: 'Al-Tall' },
      { ar: 'يبرود والنبك', en: 'Yabroud & Al-Nabk' },
      { ar: 'قطنا', en: 'Qatana' },
    ],
    dispatchWindow: { ar: '08:30 – 22:30 يومياً', en: '08:30 – 22:30 Daily' },
    courierCount: 16,
  },
  {
    id: 'aleppo',
    name: { ar: 'حلب', en: 'Aleppo' },
    hubCity: { ar: 'مدينة حلب ومدن الريف الكبرى', en: 'Aleppo City & Outer Major Cities' },
    etaMinutes: '55–90',
    region: 'north',
    landmarkImage: IMG_ALEPPO,
    cities: [
      { ar: 'مدينة حلب (المركز)', en: 'Aleppo City Center' },
      { ar: 'الباب', en: 'Al-Bab' },
      { ar: 'منبج', en: 'Manbij' },
      { ar: 'أعزاز', en: 'Azaz' },
      { ar: 'عفرين', en: 'Afrin' },
      { ar: 'السفيرة', en: 'Al-Safira' },
    ],
    dispatchWindow: { ar: '08:00 – 23:00 يومياً', en: '08:00 – 23:00 Daily' },
    courierCount: 22,
  },
  {
    id: 'homs',
    name: { ar: 'حمص', en: 'Homs' },
    hubCity: { ar: 'مدينة حمص والمدن الكبرى بالريف', en: 'Homs City & Outer Major Cities' },
    etaMinutes: '60–95',
    region: 'central',
    landmarkImage: IMG_HOMS,
    cities: [
      { ar: 'مدينة حمص (المركز)', en: 'Homs City Center' },
      { ar: 'الرستن', en: 'Al-Rastan' },
      { ar: 'تلبيسة', en: 'Talbiseh' },
      { ar: 'تدمر', en: 'Palmyra (Tadmur)' },
      { ar: 'السخنة', en: 'Al-Sukhnah' },
      { ar: 'القصير', en: 'Al-Qusayr' },
      { ar: 'تلكلخ', en: 'Talkalakh' },
    ],
    dispatchWindow: { ar: '08:30 – 22:30 يومياً', en: '08:30 – 22:30 Daily' },
    courierCount: 14,
  },
  {
    id: 'hama',
    name: { ar: 'حماة', en: 'Hama' },
    hubCity: { ar: 'مدينة حماة والمدن الكبرى بالريف', en: 'Hama City & Outer Major Cities' },
    etaMinutes: '65–105',
    region: 'central',
    landmarkImage: IMG_HAMA,
    cities: [
      { ar: 'مدينة حماة (المركز)', en: 'Hama City Center' },
      { ar: 'السلمية', en: 'Salamiyah' },
      { ar: 'مصياف', en: 'Masyaf' },
      { ar: 'محردة', en: 'Mhardeh' },
      { ar: 'السقيلبية', en: 'Al-Suqaylabiyah' },
    ],
    dispatchWindow: { ar: '09:00 – 22:00 يومياً', en: '09:00 – 22:00 Daily' },
    courierCount: 11,
  },
  {
    id: 'latakia',
    name: { ar: 'اللاذقية', en: 'Latakia' },
    hubCity: { ar: 'مدينة اللاذقية ومدن الساحل', en: 'Latakia City & Coastal Cities' },
    etaMinutes: '55–90',
    region: 'coast',
    landmarkImage: IMG_LATAKIA,
    cities: [
      { ar: 'مدينة اللاذقية (المركز)', en: 'Latakia City Center' },
      { ar: 'جبلة', en: 'Jableh' },
      { ar: 'القرداحة', en: 'Qardaha' },
      { ar: 'الحفة', en: 'Al-Haffah' },
      { ar: 'كسب', en: 'Kasab' },
    ],
    dispatchWindow: { ar: '08:30 – 23:00 يومياً', en: '08:30 – 23:00 Daily' },
    courierCount: 17,
  },
  {
    id: 'tartus',
    name: { ar: 'طرطوس', en: 'Tartus' },
    hubCity: { ar: 'مدينة طرطوس ومدن الريف الكبرى', en: 'Tartus City & Outer Major Cities' },
    etaMinutes: '60–100',
    region: 'coast',
    landmarkImage: IMG_TARTUS,
    cities: [
      { ar: 'مدينة طرطوس (المركز)', en: 'Tartus City Center' },
      { ar: 'بانياس', en: 'Baniyas' },
      { ar: 'صافيتا', en: 'Safita' },
      { ar: 'الدريكيش', en: 'Dreikish' },
      { ar: 'الشيخ بدر', en: 'Al-Shaykh Badr' },
    ],
    dispatchWindow: { ar: '08:30 – 22:30 يومياً', en: '08:30 – 22:30 Daily' },
    courierCount: 12,
  },
  {
    id: 'idlib',
    name: { ar: 'إدلب', en: 'Idlib' },
    hubCity: { ar: 'مدينة إدلب والمدن الكبرى بالريف', en: 'Idlib City & Outer Major Cities' },
    etaMinutes: '75–115',
    region: 'north',
    landmarkImage: IMG_IDLIB,
    cities: [
      { ar: 'مدينة إدلب (المركز)', en: 'Idlib City Center' },
      { ar: 'أريحا', en: 'Ariha' },
      { ar: 'جسر الشغور', en: 'Jisr al-Shughur' },
      { ar: 'معرة النعمان', en: 'Maarat al-Numan' },
      { ar: 'سراقب', en: 'Saraqib' },
    ],
    dispatchWindow: { ar: '09:00 – 21:30 يومياً', en: '09:00 – 21:30 Daily' },
    courierCount: 9,
  },
  {
    id: 'deir-ez-zor',
    name: { ar: 'دير الزور', en: 'Deir ez-Zor' },
    hubCity: { ar: 'دير الزور والمدن الكبرى بالريف', en: 'Deir ez-Zor City & Outer Cities' },
    etaMinutes: '80–120',
    region: 'east',
    landmarkImage: IMG_DEIR_EZZOR,
    cities: [
      { ar: 'مدينة دير الزور (المركز)', en: 'Deir ez-Zor City Center' },
      { ar: 'الميادين', en: 'Al-Mayadin' },
      { ar: 'البوكمال', en: 'Al-Bukamal' },
    ],
    dispatchWindow: { ar: '09:00 – 21:00 يومياً', en: '09:00 – 21:00 Daily' },
    courierCount: 9,
  },
  {
    id: 'raqqa',
    name: { ar: 'الرقة', en: 'Raqqa' },
    hubCity: { ar: 'مدينة الرقة والمدن الكبرى بالريف', en: 'Raqqa City & Outer Major Cities' },
    etaMinutes: '75–115',
    region: 'east',
    landmarkImage: IMG_RAQQA,
    cities: [
      { ar: 'مدينة الرقة (المركز)', en: 'Raqqa City Center' },
      { ar: 'الطبقة', en: 'Al-Tabqa' },
      { ar: 'تل أبيض', en: 'Tell Abyad' },
    ],
    dispatchWindow: { ar: '09:00 – 21:00 يومياً', en: '09:00 – 21:00 Daily' },
    courierCount: 8,
  },
  {
    id: 'al-hasakah',
    name: { ar: 'الحسكة', en: 'Al-Hasakah' },
    hubCity: { ar: 'الحسكة والمدن الكبرى بالريف', en: 'Hasakah City & Outer Major Cities' },
    etaMinutes: '80–120',
    region: 'east',
    landmarkImage: IMG_HASAKAH,
    cities: [
      { ar: 'مدينة الحسكة (المركز)', en: 'Hasakah City Center' },
      { ar: 'القامشلي', en: 'Qamishli' },
      { ar: 'المالكية', en: 'Al-Malikiyah' },
      { ar: 'رأس العين', en: 'Ras al-Ayn' },
    ],
    dispatchWindow: { ar: '09:00 – 21:30 يومياً', en: '09:00 – 21:30 Daily' },
    courierCount: 10,
  },
  {
    id: 'daraa',
    name: { ar: 'درعا', en: 'Daraa' },
    hubCity: { ar: 'مدينة درعا والمدن الكبرى بالريف', en: 'Daraa City & Outer Major Cities' },
    etaMinutes: '70–110',
    region: 'south',
    landmarkImage: IMG_DARAA,
    cities: [
      { ar: 'مدينة درعا (المركز)', en: 'Daraa City Center' },
      { ar: 'إزرع', en: 'Izraa' },
      { ar: 'الصنمين', en: 'Al-Sanamayn' },
      { ar: 'نوى', en: 'Nawa' },
      { ar: 'بصرى الشام', en: 'Bosra' },
    ],
    dispatchWindow: { ar: '09:00 – 22:00 يومياً', en: '09:00 – 22:00 Daily' },
    courierCount: 9,
  },
  {
    id: 'as-suwayda',
    name: { ar: 'السويداء', en: 'As-Suwayda' },
    hubCity: { ar: 'مدينة السويداء ومدن الريف الكبرى', en: 'Suwayda City & Outer Major Cities' },
    etaMinutes: '70–110',
    region: 'south',
    landmarkImage: IMG_SUWAYDA,
    cities: [
      { ar: 'مدينة السويداء (المركز)', en: 'As-Suwayda City Center' },
      { ar: 'شهبا', en: 'Shahba' },
      { ar: 'صلخد', en: 'Salkhad' },
    ],
    dispatchWindow: { ar: '09:00 – 22:00 يومياً', en: '09:00 – 22:00 Daily' },
    courierCount: 8,
  },
  {
    id: 'quneitra',
    name: { ar: 'القنيطرة', en: 'Quneitra' },
    hubCity: { ar: 'القنيطرة وخان أرنبة', en: 'Quneitra & Khan Arnabah' },
    etaMinutes: '75–115',
    region: 'south',
    landmarkImage: IMG_QUNEITRA,
    cities: [
      { ar: 'خان أرنبة', en: 'Khan Arnabah' },
      { ar: 'مدينة البعث', en: 'Al-Baath City' },
    ],
    dispatchWindow: { ar: '09:00 – 21:00 يومياً', en: '09:00 – 21:00 Daily' },
    courierCount: 6,
  },
];

interface CuratedSeedTemplate {
  slug: string;
  category: StoreCategory | string;
  audience?: AudienceType;
  subType?: string;
  sizes?: string[];
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceUSD: number;
  imageUrl: string;
  storeNameSuffixAr: string;
}

const BASE_CURATED_TEMPLATES: CuratedSeedTemplate[] = [
  // Fashion: Men, Women, Kids with sizes
  {
    slug: 'fashion-men-cashmere',
    category: 'fashion',
    audience: 'men',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    titleAr: 'طقم كشمير وقميص كتان رجالي فاخر',
    titleEn: 'Men’s Cashmere & Linen Gift Set',
    descriptionAr: 'كنزة كشمير فاخرة مع قميص كتان وربطة حرير في صندوق إهداء أنيق.',
    descriptionEn: 'Tailored cashmere knit, linen shirt & silk pocket square in a ribboned gift box.',
    priceUSD: 140,
    imageUrl: PROD_IMAGES.fashion,
    storeNameSuffixAr: 'دار الأناقة للأزياء',
  },
  {
    slug: 'fashion-women-silk',
    category: 'fashion',
    audience: 'women',
    sizes: ['S', 'M', 'L', 'XL'],
    titleAr: 'إطلالة حرير وشال كشمير نسائي',
    titleEn: 'Women’s Silk & Cashmere Ensemble',
    descriptionAr: 'طقم نسائي راقٍ من الحرير الطبيعي مع شال شتوي مطرّز وتغليف فاخر.',
    descriptionEn: 'Fine silk blouse paired with an embroidered cashmere shawl in a presentation box.',
    priceUSD: 155,
    imageUrl: PROD_IMAGES.fashion,
    storeNameSuffixAr: 'بوتيك روزا للفاشن',
  },
  {
    slug: 'fashion-kids-eid',
    category: 'fashion',
    audience: 'kids',
    sizes: ['4Y', '6Y', '8Y', '10Y', '12Y'],
    titleAr: 'طقم ملابس أطفال أنيق للمناسبات',
    titleEn: 'Kids’ Celebration Outfit Box',
    descriptionAr: 'ملابس أطفال قطنية فاخرة بتفاصيل راقية وتغليف هدايا جاهز.',
    descriptionEn: 'Soft organic cotton occasion outfit neatly boxed for young family members.',
    priceUSD: 78,
    imageUrl: PROD_IMAGES.fashion,
    storeNameSuffixAr: 'عالم أزياء الصغار',
  },

  // Shoes: Men, Women, Kids with numeric shoe sizes
  {
    slug: 'shoes-men-loafer',
    category: 'shoes',
    audience: 'men',
    sizes: ['40', '41', '42', '43', '44', '45'],
    titleAr: 'حذاء جلد وشمواه إيطالي رجالي',
    titleEn: 'Men’s Suede & Leather Dress Shoes',
    descriptionAr: 'حذاء رجالي فاخر من الجلد الطبيعي والشمواه مع علبة هدايا مبطنة.',
    descriptionEn: 'Handcrafted suede loafers & classic leather dress shoes in an embossed gift box.',
    priceUSD: 125,
    imageUrl: PROD_IMAGES.shoes,
    storeNameSuffixAr: 'دار الأحذية الملكية',
  },
  {
    slug: 'shoes-women-classic',
    category: 'shoes',
    audience: 'women',
    sizes: ['36', '37', '38', '39', '40', '41'],
    titleAr: 'حذاء سهرة جلد طبيعي نسائي',
    titleEn: 'Women’s Classic Leather Heels & Flats',
    descriptionAr: 'تصميم نسائي مريح وفاخر من الجلد الطبيعي مع شريط تغليف حريري.',
    descriptionEn: 'Refined women’s leather footwear curated in a luxury gift box.',
    priceUSD: 118,
    imageUrl: PROD_IMAGES.shoes,
    storeNameSuffixAr: 'أتيليه الأحذية النسائية',
  },
  {
    slug: 'shoes-kids-comfort',
    category: 'shoes',
    audience: 'kids',
    sizes: ['26', '28', '30', '32', '34', '35'],
    titleAr: 'حذاء أطفال جلد مريح للعيد',
    titleEn: 'Kids’ Comfort Leather Footwear',
    descriptionAr: 'حذاء أطفال طبي خفيف ومريح بعلبة هدايا فاخرة.',
    descriptionEn: 'Lightweight cushioned leather shoes for kids, packaged for gifting.',
    priceUSD: 62,
    imageUrl: PROD_IMAGES.shoes,
    storeNameSuffixAr: 'خطوة الصغار للأحذية',
  },

  // Accessories & Watches (Watches inside Accessories)
  {
    slug: 'acc-royal-watch',
    category: 'accessories',
    subType: 'watches',
    titleAr: 'ساعة ميكانيكية ذهبية مع أزرار أكمام ونظارة',
    titleEn: 'Rose-Gold Watch & Valet Accessories Set',
    descriptionAr: 'ساعة ميكانيكية فاخرة بسوار جلد طبيعي مع أزرار أكمام ونظارة شمسية داخل علبة مخملية.',
    descriptionEn: 'Mechanical rose-gold wristwatch, cufflinks & sunglasses in a velvet valet chest.',
    priceUSD: 260,
    imageUrl: PROD_IMAGES.accessories,
    storeNameSuffixAr: 'غاليري الساعات والإكسسوارات',
  },

  // Mobiles, Phone Accessories & Laptops
  {
    slug: 'elec-smartphone-bundle',
    category: 'electronics',
    subType: 'mobiles',
    titleAr: 'هاتف ذكي حديث مع سماعات لاسلكية مغلف كهدية',
    titleEn: 'Flagship Smartphone & Wireless Earbuds Gift',
    descriptionAr: 'أحدث هاتف ذكي مع سماعات أصلية وغطاء حماية فاخر وتغليف هدايا جاهز.',
    descriptionEn: 'Latest flagship smartphone paired with wireless earbuds in a ribboned gift box.',
    priceUSD: 690,
    imageUrl: PROD_IMAGES.electronics,
    storeNameSuffixAr: 'تيك غاليري للموبايلات واللابتوب',
  },
  {
    slug: 'elec-ultrabook-laptop',
    category: 'electronics',
    subType: 'laptops',
    titleAr: 'لابتوب نحيف ألترا بوك للعمل والدراسة',
    titleEn: 'Slim Aluminum Ultrabook Laptop',
    descriptionAr: 'جهاز لابتوب خفيف وعالي الأداء مع حقيبة حماية وتوصيل فوري للمستلم.',
    descriptionEn: 'Sleek anodized aluminum ultrabook laptop with protective sleeve & express delivery.',
    priceUSD: 890,
    imageUrl: PROD_IMAGES.electronics,
    storeNameSuffixAr: 'تيك غاليري للموبايلات واللابتوب',
  },

  // Restaurants & Cafes
  {
    slug: 'rest-family-feast',
    category: 'restaurants',
    subType: 'restaurants',
    titleAr: 'وليمة مشاوي شامية فاخرة للعائلة + قهوة ضيافة',
    titleEn: 'Grand Levant Family Feast & Café Tray',
    descriptionAr: 'طبق مشاوي مشكلة بالزعفران والمكسرات مع مقبلات شامية طازجة وضيافة قهوة ساخنة.',
    descriptionEn: 'Festive grilled meats, saffron rice, fresh salads & specialty coffee for the family.',
    priceUSD: 88,
    imageUrl: PROD_IMAGES.restaurants,
    storeNameSuffixAr: 'مطعم ومقهى الديوان الشامي',
  },

  // Supermarket
  {
    slug: 'super-gourmet-hamper',
    category: 'supermarket',
    titleAr: 'سلة المؤونة والضيافة الفاخرة للعائلة',
    titleEn: 'Grand Family Gourmet Pantry Basket',
    descriptionAr: 'تشكيلة مختارة من زيت الزيتون البكر، الأجبان، المكسرات الحلبية، التمور والقهوة المختصة.',
    descriptionEn: 'Curated basket of olive oil, artisanal cheeses, pistachios, gold dates & coffee.',
    priceUSD: 95,
    imageUrl: PROD_IMAGES.supermarket,
    storeNameSuffixAr: 'سوبرماركت الخير المركزي',
  },

  // Home Appliances
  {
    slug: 'home-espresso-dinnerware',
    category: 'home_appliances',
    titleAr: 'ماكينة إسبريسو نحاسية مع طقم ضيافة سيراميك',
    titleEn: 'Brass Espresso Maker & Ceramic Dinnerware Set',
    descriptionAr: 'محضّرة قهوة إسبريسو بتصميم نحاسي فاخر مع أطباق وفناجين سيراميك وكؤوس كريستال.',
    descriptionEn: 'Brushed brass espresso machine with matte ceramic dinnerware & crystal tea glasses.',
    priceUSD: 235,
    imageUrl: PROD_IMAGES.home_appliances,
    storeNameSuffixAr: 'البيت الحديث للأدوات المنزلية',
  },

  // Perfumes & Incense (Unified)
  {
    slug: 'perfume-rose-amber',
    category: 'perfumes',
    subType: 'perfume',
    titleAr: 'عطر ورد قاسيون والعنبر الملكي ١٠٠ مل',
    titleEn: 'Qasioun Rose & Amber Extrait 100ml',
    descriptionAr: 'خلاصة ورد المراح الدمشقي والعنبر الأبيض في زجاجة مضلّعة فاخرة.',
    descriptionEn: 'Steam-distilled Damask rose & white ambergris in fluted crystal flacon.',
    priceUSD: 190,
    imageUrl: PROD_IMAGES.perfumes,
    storeNameSuffixAr: 'دار عطور وبخور الشام',
  },
  {
    slug: 'perfume-royal-oud',
    category: 'perfumes',
    subType: 'incense',
    titleAr: 'مبخرة النحاس المطروق والعود المعتّق',
    titleEn: 'Engraved Brass Mabkhara & Aged Oud',
    descriptionAr: 'مبخرة نحاس منقوشة مع ٣٠ غرام عود معتّق فاخر في علبة كتان فاخرة.',
    descriptionEn: 'Hand-hammered antique brass mabkhara with 30g aged agarwood chips.',
    priceUSD: 210,
    imageUrl: PROD_IMAGES.oud,
    storeNameSuffixAr: 'دار عطور وبخور الشام',
  },

  // Gifts & Antiques (Unified: Florals + Mother-of-Pearl Antiques)
  {
    slug: 'gifts-sadaf-chest',
    category: 'gifts_antiques',
    subType: 'antiques',
    titleAr: 'صندوق الصدف الدمشقي المطعّم يدوياً',
    titleEn: 'Mother-of-Pearl Inlaid Keepsake Chest',
    descriptionAr: 'تحفة دمشقية من خشب الجوز المطعّم بالصدف الطبيعي وبطانة الحرير.',
    descriptionEn: 'Hand-inlaid walnut & iridescent mother-of-pearl keepsake chest.',
    priceUSD: 240,
    imageUrl: PROD_IMAGES.pearl,
    storeNameSuffixAr: 'دار الهدايا والتحف الدمشقية',
  },
  {
    slug: 'gifts-ward-hatbox',
    category: 'gifts_antiques',
    subType: 'flowers',
    titleAr: 'صندوق ورد الشام والياسمين الحريري',
    titleEn: 'Ward Al-Sham Silk Rose Hatbox',
    descriptionAr: '٣٦ وردة جوري دمشقي مع أغصان الفل وشريط حريري وبطاقة إهداء.',
    descriptionEn: '36 fresh Damask roses & Arabian jasmine in a charcoal linen hatbox.',
    priceUSD: 115,
    imageUrl: PROD_IMAGES.roses,
    storeNameSuffixAr: 'دار الهدايا والتحف الدمشقية',
  },
];

export function getFlagshipProductsForGovernorate(
  govId: string,
  cityFilter?: LocalizedText | null
): StoreProduct[] {
  const govs = getSyrianGovernorates();
  const gov = govs.find((g) => g.id === govId) || govs[0];
  return BASE_CURATED_TEMPLATES.map((tpl, idx) => {
    const assignedCity =
      cityFilter ||
      (gov.cities.length > 0 ? gov.cities[idx % gov.cities.length] : gov.name);
    const citySlug = assignedCity.en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {
      productId: `flagship-${gov.id}-${citySlug}-${tpl.slug}`,
      storeId: `flagship-store-${gov.id}-${tpl.category}`,
      storeName: `${tpl.storeNameSuffixAr} — ${assignedCity.ar}`,
      ownerUid: 'syriana-flagship-hub',
      governorateId: gov.id,
      city: assignedCity.ar,
      category: tpl.category,
      audience: tpl.audience,
      subType: tpl.subType,
      sizes: tpl.sizes,
      titleAr: tpl.titleAr,
      titleEn: tpl.titleEn,
      descriptionAr: tpl.descriptionAr,
      descriptionEn: tpl.descriptionEn,
      priceUSD: tpl.priceUSD,
      imageUrl: tpl.imageUrl,
      active: true,
      isFlagshipSeed: true,
    };
  });
}

export function getSyrianGovernorates(): Governorate[] {
  try {
    const raw = localStorage.getItem('sc_custom_governorates');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return SYRIAN_GOVERNORATES;
}

export function getCategoryCards() {
  try {
    const raw = localStorage.getItem('sc_custom_categories');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return CATEGORY_CARDS;
}
