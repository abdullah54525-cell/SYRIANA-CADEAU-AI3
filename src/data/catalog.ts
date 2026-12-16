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
  restaurants: `${LOCAL_ASSET}category_restaurant_meals.jpg`,
  supermarket: `${LOCAL_ASSET}category_grocery_food.jpg`,
  home_appliances: `${LOCAL_ASSET}category_home_appliances_furniture.jpg`,
  toys: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=800&q=80',
  cleaning: `${LOCAL_ASSET}category_cleaning_supplies.jpg`,
  perfumes: `${LOCAL_ASSET}category_perfumes_cosmetics.jpg`,
  oud: `${LOCAL_ASSET}gift_perfume_oud.jpg`,
  roses: `${LOCAL_ASSET}cat_floral_damascene_1796689509799.jpg`,
  bouquet: `${LOCAL_ASSET}gift_floral_hamper.jpg`,
  flowersCakes: `${LOCAL_ASSET}category_flowers_cake.jpg`,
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
    { ar: 'باقات الجوال والشرائح', en: 'Mobile Bundles & SIM' },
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
    region: 'central',
    landmarkImage: IMG_DAMASCUS,
    cities: [],
  },
  {
    id: 'rif-dimashq',
    name: { ar: 'ريف دمشق', en: 'Rif Dimashq' },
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
  },
  {
    id: 'aleppo',
    name: { ar: 'حلب', en: 'Aleppo' },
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
  },
  {
    id: 'homs',
    name: { ar: 'حمص', en: 'Homs' },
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
  },
  {
    id: 'hama',
    name: { ar: 'حماة', en: 'Hama' },
    region: 'central',
    landmarkImage: IMG_HAMA,
    cities: [
      { ar: 'مدينة حماة (المركز)', en: 'Hama City Center' },
      { ar: 'السلمية', en: 'Salamiyah' },
      { ar: 'مصياف', en: 'Masyaf' },
      { ar: 'محردة', en: 'Mhardeh' },
      { ar: 'السقيلبية', en: 'Al-Suqaylabiyah' },
    ],
  },
  {
    id: 'latakia',
    name: { ar: 'اللاذقية', en: 'Latakia' },
    region: 'coast',
    landmarkImage: IMG_LATAKIA,
    cities: [
      { ar: 'مدينة اللاذقية (المركز)', en: 'Latakia City Center' },
      { ar: 'جبلة', en: 'Jableh' },
      { ar: 'القرداحة', en: 'Qardaha' },
      { ar: 'الحفة', en: 'Al-Haffah' },
      { ar: 'كسب', en: 'Kasab' },
    ],
  },
  {
    id: 'tartus',
    name: { ar: 'طرطوس', en: 'Tartus' },
    region: 'coast',
    landmarkImage: IMG_TARTUS,
    cities: [
      { ar: 'مدينة طرطوس (المركز)', en: 'Tartus City Center' },
      { ar: 'بانياس', en: 'Baniyas' },
      { ar: 'صافيتا', en: 'Safita' },
      { ar: 'الدريكيش', en: 'Dreikish' },
      { ar: 'الشيخ بدر', en: 'Al-Shaykh Badr' },
    ],
  },
  {
    id: 'idlib',
    name: { ar: 'إدلب', en: 'Idlib' },
    region: 'north',
    landmarkImage: IMG_IDLIB,
    cities: [
      { ar: 'مدينة إدلب (المركز)', en: 'Idlib City Center' },
      { ar: 'أريحا', en: 'Ariha' },
      { ar: 'جسر الشغور', en: 'Jisr al-Shughur' },
      { ar: 'معرة النعمان', en: 'Maarat al-Numan' },
      { ar: 'سراقب', en: 'Saraqib' },
    ],
  },
  {
    id: 'deir-ez-zor',
    name: { ar: 'دير الزور', en: 'Deir ez-Zor' },
    region: 'east',
    landmarkImage: IMG_DEIR_EZZOR,
    cities: [
      { ar: 'مدينة دير الزور (المركز)', en: 'Deir ez-Zor City Center' },
      { ar: 'الميادين', en: 'Al-Mayadin' },
      { ar: 'البوكمال', en: 'Al-Bukamal' },
    ],
  },
  {
    id: 'raqqa',
    name: { ar: 'الرقة', en: 'Raqqa' },
    region: 'east',
    landmarkImage: IMG_RAQQA,
    cities: [
      { ar: 'مدينة الرقة (المركز)', en: 'Raqqa City Center' },
      { ar: 'الطبقة', en: 'Al-Tabqa' },
      { ar: 'تل أبيض', en: 'Tell Abyad' },
    ],
  },
  {
    id: 'al-hasakah',
    name: { ar: 'الحسكة', en: 'Al-Hasakah' },
    region: 'east',
    landmarkImage: IMG_HASAKAH,
    cities: [
      { ar: 'مدينة الحسكة (المركز)', en: 'Hasakah City Center' },
      { ar: 'القامشلي', en: 'Qamishli' },
      { ar: 'المالكية', en: 'Al-Malikiyah' },
      { ar: 'رأس العين', en: 'Ras al-Ayn' },
    ],
  },
  {
    id: 'daraa',
    name: { ar: 'درعا', en: 'Daraa' },
    region: 'south',
    landmarkImage: IMG_DARAA,
    cities: [
      { ar: 'مدينة درعا (المركز)', en: 'Daraa City Center' },
      { ar: 'إزرع', en: 'Izraa' },
      { ar: 'الصنمين', en: 'Al-Sanamayn' },
      { ar: 'نوى', en: 'Nawa' },
      { ar: 'بصرى الشام', en: 'Bosra' },
    ],
  },
  {
    id: 'as-suwayda',
    name: { ar: 'السويداء', en: 'As-Suwayda' },
    region: 'south',
    landmarkImage: IMG_SUWAYDA,
    cities: [
      { ar: 'مدينة السويداء (المركز)', en: 'As-Suwayda City Center' },
      { ar: 'شهبا', en: 'Shahba' },
      { ar: 'صلخد', en: 'Salkhad' },
    ],
  },
  {
    id: 'quneitra',
    name: { ar: 'القنيطرة', en: 'Quneitra' },
    region: 'south',
    landmarkImage: IMG_QUNEITRA,
    cities: [
      { ar: 'خان أرنبة', en: 'Khan Arnabah' },
      { ar: 'مدينة البعث', en: 'Al-Baath City' },
    ],
  },
];

export function getFlagshipProductsForGovernorate(
  _govId: string,
  _cityFilter?: LocalizedText | null
): StoreProduct[] {
  return [];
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
