export type Language = 'ar' | 'en';
export type Currency =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'QAR'
  | 'SAR'
  | 'AED'
  | 'KWD'
  | 'BHD'
  | 'OMR'
  | 'TRY'
  | 'SYP'
  | 'JOD'
  | 'EGP'
  | 'CAD'
  | 'AUD'
  | 'CHF';

export type UserRole = 'customer' | 'merchant' | 'staff' | 'owner';

export type StoreCategory =
  | 'flowers_cakes_sweets'
  | 'gift_stores'
  | 'electronics_telecom'
  | 'kids_toys'
  | 'fashion_shoes_accessories'
  | 'home_supplies'
  | 'restaurants_cafes'
  | 'document_clearance'
  | 'cleaning_companies'
  | 'perfumes'
  | 'supermarket';

export type GiftCategoryFilter = 'all' | string;
export type AudienceType = 'men' | 'women' | 'kids' | 'unisex';
export type AudienceFilter = 'all' | 'men' | 'women' | 'kids';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface Governorate {
  id: string;
  name: LocalizedText;
  hubCity?: LocalizedText;
  etaMinutes?: string;
  region: 'central' | 'north' | 'coast' | 'east' | 'south';
  landmarkImage: string;
  cities: LocalizedText[];
  dispatchWindow?: LocalizedText;
  courierCount?: number;
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  phoneNumber?: string | null;
  emailVerified?: boolean;
  isAnonymous?: boolean;
}

export interface UserProfile {
  uid: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  residenceLocation: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TeamMemberRole = 'employee' | 'admin' | 'manager' | 'accountant';

export interface StaffPermission {
  uid: string;
  email: string;
  fullName: string;
  roleType?: TeamMemberRole;
  active: boolean;
  canAddStores: boolean;
  canRemoveStores: boolean;
  canApproveStores: boolean;
  canMonitorOrders: boolean;
  canResolveIssues: boolean;
  canTrackDeliveries: boolean;
  canManageAccounting?: boolean;
  canExecutePayouts?: boolean;
  canManageTeam?: boolean;
  canAccessHighMgmtChat?: boolean;
  canManageCatalog?: boolean;
  canViewPayoutAccounts?: boolean;
  assignedBy: string;
  updatedAt?: unknown;
}

export interface PlatformCatalogConfig {
  governorateImages: Record<string, string>;
  governorateNames?: Record<string, LocalizedText>;
  governorateCities: Record<string, LocalizedText[]>;
  categoryImages: Record<string, string>;
  categoryLabels: Record<string, LocalizedText>;
  heroSlides?: Array<{
    id: string;
    image: string;
    title: LocalizedText;
    subtitle: LocalizedText;
    cta: LocalizedText;
    link?: string;
    visible: boolean;
    order: number;
  }>;
  occasionItems?: Array<{
    id: string;
    label: LocalizedText;
    link?: string;
    visible: boolean;
    order: number;
  }>;
  categoryRows?: Array<{
    id: string;
    title: LocalizedText;
    categoryIds: string[];
    visible: boolean;
    order: number;
  }>;
  featuredStoreIds?: string[];
  featuredProductIds?: string[];
  hiddenCategoryIds?: string[];
  customCategories?: Array<{
    id: string;
    label: LocalizedText;
    subLabel: LocalizedText;
    image: string;
    parentCategoryId?: string;
  }>;
  // Owner / admin / staff managed storefront content (kept in the same catalog document)
  banners?: PromoBanner[];
  featuredStores?: FeaturedStoreCard[];
  offers?: StoreOffer[];
  offerGroups?: OfferGroup[];
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface Store {
  storeId: string;
  ownerUid: string;
  storeName: string;
  ownerName: string;
  commercialRegistry?: string;
  nationalId?: string;
  email: string;
  phone: string;
  payoutMethod?: 'iban' | 'sham_cash';
  payoutAccount?: string;
  governorateId: string;
  city: string;
  category: StoreCategory | string;
  categorySectionId?: string;
  storeImageUrl?: string;
  status: 'pending' | 'approved' | 'suspended';
  canPublishProducts: boolean;
  expressVerified: boolean;
  totalSalesUSD: number;
  totalPaidOutUSD: number;
  orderCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicStoreDirectoryEntry {
  storeId: string;
  ownerUid: string;
  storeName: string;
  governorateId: string;
  city: string;
  category: StoreCategory | string;
  categorySectionId?: string;
  storeImageUrl?: string;
  isVisible: boolean;
  updatedAt?: unknown;
}

export interface StoreProduct {
  productId: string;
  storeId: string;
  storeName: string;
  ownerUid: string;
  governorateId: string;
  city?: string;
  category: StoreCategory | string;
  audience?: AudienceType;
  subType?: string;
  sizes?: string[];
  titleAr: string;
  titleEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  priceUSD: number;
  imageUrl: string;
  active: boolean;
  storeSuspended?: boolean;
  isFlagshipSeed?: boolean;
  createdAt?: unknown;
}

export interface CartItem {
  cartItemId: string;
  product: StoreProduct;
  selectedSize?: string;
  quantity: number;
  cardMessage?: string;
}

export type OrderStatus =
  | 'pending_merchant'
  | 'accepted'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'rejected';

export interface GiftOrder {
  orderId: string;
  customerUid: string;
  customerName: string;
  customerResidence: string;
  customerPhone: string;
  storeId: string;
  storeName: string;
  merchantUid: string;
  governorateId: string;
  recipientName: string;
  recipientAddress: string;
  recipientPhone: string;
  orderNotes?: string;
  cardMessage?: string;
  // Payment gateway is intentionally disabled until a provider is integrated.
  paymentMethod: 'not_configured';
  paymentStatus: 'pending_payment_setup';
  status: OrderStatus;
  rejectionReason?: string;
  subtotalUSD: number;
  platformFeeUSD: number;
  merchantNetUSD: number;
  itemSummary: string;
  courierName?: string;
  etaMinutes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AccountingExpense {
  entryId: string;
  category: 'salary' | 'rent' | 'electricity' | 'internet' | 'marketing' | 'operations' | 'other';
  description: string;
  amountUSD: number;
  reference?: string;
  createdByUid: string;
  createdByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StorePrivateFinance {
  storeId: string;
  ownerUid: string;
  payoutMethod: 'iban' | 'sham_cash';
  payoutAccount: string;
  updatedAt?: unknown;
}

export interface PayoutTransfer {
  payoutId: string;
  storeId: string;
  storeName: string;
  merchantUid: string;
  amountUSD: number;
  payoutMethod: 'iban' | 'sham_cash';
  referenceNumber: string;
  notes?: string;
  executedByEmail: string;
  createdAt?: unknown;
}

export interface SupportIssue {
  issueId: string;
  orderId: string;
  storeId: string;
  governorateId: string;
  reportedByUid: string;
  reporterName: string;
  subject: string;
  details: string;
  status: 'open' | 'investigating' | 'resolved';
  resolutionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomQuote {
  quoteId: string;
  storeId: string;
  storeName: string;
  customerId: string;
  ownerUid?: string;
  governorateId?: string;
  city?: string;
  category?: StoreCategory;
  title: string;
  details?: string;
  amountUSD: number;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

export type ChatSenderRole = 'customer' | 'merchant' | 'admin' | 'owner' | 'staff';

export interface ChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  timestamp: number;
  customQuote?: CustomQuote;
  isAnnouncement?: boolean;
  priority?: 'normal' | 'urgent' | 'alert';
  storeId?: string;
  customerUid?: string;
  merchantUid?: string;
}

export type ChatRestrictionMode = 'open' | 'admin_only' | 'assigned_staff_only';

export interface ChatPermissionSettings {
  highManagementAccessUids: string[];
  storeManagementAccessUids: string[];
  assignedAdmins: string[];
  chatRestrictionMode: ChatRestrictionMode;
  assignedStaffPerStore: Record<string, string>;
  lastUpdatedBy?: string;
  lastUpdatedAt?: number;
}

// --- Owner/Staff managed platform content (banners, featured stores, offers) ---

export interface PromoBanner {
  id: string;
  image: string;
  titleAr: string;
  titleEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  active: boolean;
}

export interface FeaturedStoreCard {
  id: string;
  storeId?: string;
  nameAr: string;
  nameEn: string;
  image: string;
  noteAr?: string;
  noteEn?: string;
  active: boolean;
}

export interface OfferGroup { id: string; titleAr: string; titleEn: string; active: boolean; order: number; }

export interface StoreOffer {
  id: string;
  storeId: string;
  storeName: string;
  productId?: string;
  groupId?: string;
  governorateId?: string;
  city?: string;
  titleAr: string;
  titleEn: string;
  priceUSD: number;
  compareAtUSD?: number;
  image?: string;
  beforeImage?: string;
  afterImage?: string;
  active: boolean;
  createdByEmail: string;
  createdAt?: number;
}

export interface PlatformContentConfig {
  banners: PromoBanner[];
  featuredStores: FeaturedStoreCard[];
  offers: StoreOffer[];
  offerGroups?: OfferGroup[];
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface StaffActivationRequest {
  email: string;
  fullName: string;
  phone?: string;
  uid: string;
  requestedRole?: TeamMemberRole;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt?: unknown;
  reviewedBy?: string;
  reviewedAt?: unknown;
}
