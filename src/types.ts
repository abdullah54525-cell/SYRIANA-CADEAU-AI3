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
  | 'fashion'
  | 'shoes'
  | 'accessories'
  | 'electronics'
  | 'restaurants'
  | 'supermarket'
  | 'home_appliances'
  | 'perfumes'
  | 'gifts_antiques';

export type GiftCategoryFilter = 'all' | StoreCategory;
export type AudienceType = 'men' | 'women' | 'kids' | 'unisex';
export type AudienceFilter = 'all' | 'men' | 'women' | 'kids';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface Governorate {
  id: string;
  name: LocalizedText;
  hubCity: LocalizedText;
  etaMinutes: string;
  region: 'central' | 'north' | 'coast' | 'east' | 'south';
  landmarkImage: string;
  cities: LocalizedText[];
  dispatchWindow: LocalizedText;
  courierCount: number;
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

export interface StaffPermission {
  uid: string;
  email: string;
  fullName: string;
  active: boolean;
  canAddStores: boolean;
  canRemoveStores: boolean;
  canApproveStores: boolean;
  canMonitorOrders: boolean;
  canResolveIssues: boolean;
  canTrackDeliveries: boolean;
  assignedBy: string;
  updatedAt?: unknown;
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
  payoutMethod: 'iban' | 'sham_cash';
  payoutAccount: string;
  governorateId: string;
  city: string;
  category: StoreCategory;
  status: 'pending' | 'approved' | 'suspended';
  canPublishProducts: boolean;
  expressVerified: boolean;
  totalSalesUSD: number;
  totalPaidOutUSD: number;
  orderCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreProduct {
  productId: string;
  storeId: string;
  storeName: string;
  ownerUid: string;
  governorateId: string;
  city?: string;
  category: StoreCategory;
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
  paymentMethod:
    | 'credit_visa'
    | 'debit_visa'
    | 'credit_mastercard'
    | 'debit_mastercard'
    | 'apple_pay'
    | 'qpay'
    | 'visa_mastercard';
  paymentStatus: 'paid_online';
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

export interface PayoutTransfer {
  payoutId: string;
  storeId: string;
  storeName: string;
  merchantUid: string;
  amountUSD: number;
  payoutMethod: 'iban' | 'sham_cash';
  payoutAccount: string;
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