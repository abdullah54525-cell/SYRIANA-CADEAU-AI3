import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  BarChart3,
  BookOpen,
  Calculator,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Coins,
  Crown,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Globe2,
  HeadphonesIcon,
  Landmark,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Package,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Store as StoreIcon,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { HERO_IMAGE, STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { isOwnerEmail, OWNER_DISPLAY_EMAIL } from '../firebase';
import {
  banOrUnbanMerchantStore,
  cancelOrderByAdminOrStaff,
  createOrUpdateCoupon,
  createReversalLedgerEntry,
  createStaffAccountByOwner,
  deleteCouponByOwner,
  deleteOperatingExpense,
  deleteStoreProduct,
  editOrderByAdminOrStaff,
  executeOwnerPayoutTransfer,
  fetchAllStaffPermissions,
  fetchAllUsersForOwner,
  fetchScaleCounts,
  formatAuthError,
  formatTimestampDateTime,
  getTimestampYMD,
  loginUserWithEmail,
  loginWithGoogle,
  logoutUser,
  parseFirestoreErrorFriendly,
  recordOperatingExpense,
  registerMerchantStore,
  removeProductOfferByAdminOrStaff,
  removeStaffPermission,
  removeStoreByStaffOrOwner,
  resolveIssueTicket,
  reviewSettlementRequest,
  saveSystemConfig,
  staffUpdateDeliveryTracking,
  subscribeAllOrders,
  subscribeAllPayouts,
  subscribeAllProductsForOwner,
  subscribeAllSettlementRequests,
  subscribeAllStores,
  subscribeAuditLogs,
  subscribeCoupons,
  subscribeIssuesForStaffOrOwner,
  subscribeLedgerEntries,
  subscribeOperatingExpenses,
  transferOrderToStore,
  updateStoreCurrencyPolicy,
  updateStoreGovernance,
  updateStoreProduct,
  upsertStaffPermission,
} from '../services/firestoreService';
import {
  AuditLog,
  CommissionTier,
  Coupon,
  Currency,
  ExpenseCategory,
  GiftOrder,
  Language,
  LedgerEntry,
  OperatingExpense,
  OrderStatus,
  PayoutTransfer,
  SettlementRequest,
  StaffPermission,
  StaffRoleTitle,
  Store,
  StoreCategory,
  StoreCurrencyMode,
  StoreProduct,
  SupportIssue,
  SystemConfig,
  UserProfile,
} from '../types';
import { calculateTieredCommission, formatStoreMoney } from '../utils/commission';

interface OwnerAdminPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: FirebaseUser | null;
  staffPerm: StaffPermission | null;
  systemConfig: SystemConfig;
  onGoCustomerAuth: () => void;
}

type ControlSection =
  | 'overview'
  | 'expenses'
  | 'orders'
  | 'stores'
  | 'products'
  | 'commissions'
  | 'ledger'
  | 'settlements'
  | 'geography'
  | 'coupons'
  | 'customers'
  | 'staff'
  | 'support'
  | 'settings'
  | 'audit';

type PeriodMode = 'all' | 'daily' | 'monthly';

const EXPENSE_CATEGORIES: Array<{
  id: ExpenseCategory;
  ar: string;
  en: string;
}> = [
  { id: 'salaries', ar: 'رواتب الموظفين', en: 'Staff Salaries' },
  { id: 'office_rent', ar: 'إيجار المكاتب', en: 'Office Rent' },
  { id: 'marketing', ar: 'تسويق وإعلانات', en: 'Marketing & Ads' },
  { id: 'logistics', ar: 'لوجستيات وتشغيل', en: 'Logistics & Ops' },
  { id: 'utilities', ar: 'كهرباء وإنترنت ومستلزمات', en: 'Utilities & Supplies' },
  { id: 'other', ar: 'مصاريف أخرى', en: 'Other Expenses' },
];

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\n'
  );
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function OwnerAdminPortal({
  lang,
  currency,
  firebaseUser,
  staffPerm,
  systemConfig,
}: OwnerAdminPortalProps) {
  const isSoleOwner = isOwnerEmail(firebaseUser?.email);
  const isCoAdmin = !isSoleOwner && Boolean(staffPerm?.active && staffPerm?.roleTitle === 'admin');
  const hasDashboardAccess = isSoleOwner || isCoAdmin;

  const canViewFinancials = isSoleOwner || Boolean(staffPerm?.canViewFinancials);
  const canManageExpenses = isSoleOwner || Boolean(staffPerm?.canManageExpenses);
  const canExecutePayouts = isSoleOwner || Boolean(staffPerm?.canExecutePayouts);
  const canManageCommissions = isSoleOwner || Boolean(staffPerm?.canManageCommissions);
  const canManageStaff = isSoleOwner || Boolean(staffPerm?.canManageStaff);
  const canAddStores = isSoleOwner || Boolean(staffPerm?.canAddStores);
  const canApproveStores = isSoleOwner || Boolean(staffPerm?.canApproveStores);
  const canRemoveStores = isSoleOwner || Boolean(staffPerm?.canRemoveStores);
  const canMonitorOrders = isSoleOwner || Boolean(staffPerm?.canMonitorOrders);
  const canTrackDeliveries = isSoleOwner || Boolean(staffPerm?.canTrackDeliveries);
  const canResolveIssues = isSoleOwner || Boolean(staffPerm?.canResolveIssues);

  const [section, setSection] = useState<ControlSection>('overview');
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [globalSearch, setGlobalSearch] = useState('');
  const [govFilter, setGovFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Automated Period Accounting Filter (Daily / Monthly / All-Time)
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [periodMode, setPeriodMode] = useState<PeriodMode>('all');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(todayStr.slice(0, 7));

  // Auth State
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Live Collections
  const [scaleCounts, setScaleCounts] = useState({
    totalUsers: 0,
    totalStores: 0,
    totalOrders: 0,
  });
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [staffList, setStaffList] = useState<StaffPermission[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [payouts, setPayouts] = useState<PayoutTransfer[]>([]);
  const [operatingExpenses, setOperatingExpenses] = useState<OperatingExpense[]>([]);
  const [settlementRequests, setSettlementRequests] = useState<SettlementRequest[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [issues, setIssues] = useState<SupportIssue[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [bannerMsg, setBannerMsg] = useState('');
  const [storeToDelete, setStoreToDelete] = useState<{ storeId: string; storeName: string } | null>(null);

  // Expense Form State
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('salaries');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(todayStr);
  const [expNotes, setExpNotes] = useState('');
  const [expBusy, setExpBusy] = useState(false);

  // Add Store Form State
  const [showAddStoreForm, setShowAddStoreForm] = useState(false);
  const [newStoreOwnerUid, setNewStoreOwnerUid] = useState('');
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreOwnerName, setNewStoreOwnerName] = useState('');
  const [newStoreEmail, setNewStoreEmail] = useState('');
  const [newStorePhone, setNewStorePhone] = useState('+963 9');
  const [newStoreRegistry, setNewStoreRegistry] = useState('');
  const [newStorePayoutMethod, setNewStorePayoutMethod] = useState<'iban' | 'sham_cash'>('sham_cash');
  const [newStorePayoutAccount, setNewStorePayoutAccount] = useState('');
  const [newStoreGovId, setNewStoreGovId] = useState(SYRIAN_GOVERNORATES[0].id);
  const [newStoreCity, setNewStoreCity] = useState(
    SYRIAN_GOVERNORATES[0].cities[0]?.ar || SYRIAN_GOVERNORATES[0].name.ar
  );
  const [newStoreCategory, setNewStoreCategory] = useState<StoreCategory>('gifts_antiques');

  // Commission & System Config Draft
  const [draftTiers, setDraftTiers] = useState<CommissionTier[]>(systemConfig.tiers);
  const [draftBasis, setDraftBasis] = useState<'products_subtotal' | 'after_discount'>(
    systemConfig.qualifyingBasis
  );
  const [draftSandbox, setDraftSandbox] = useState<boolean>(systemConfig.sandboxPaymentMode);
  const [draftStoreCurrencyMode, setDraftStoreCurrencyMode] = useState<StoreCurrencyMode>(
    systemConfig.storeCurrencyMode || 'both_usd_syp'
  );
  const [draftSypRate, setDraftSypRate] = useState<string>(
    String(systemConfig.sypExchangeRate ?? 13500)
  );
  const [savingCurrencyPolicy, setSavingCurrencyPolicy] = useState(false);
  const [draftMinSettlement, setDraftMinSettlement] = useState<string>(
    String(systemConfig.minSettlementUSD)
  );
  const [draftWeeklyDay, setDraftWeeklyDay] = useState<string>(
    systemConfig.weeklySettlementDay || 'Thursday'
  );
  const [draftMonthlyDate, setDraftMonthlyDate] = useState<string>(
    String(systemConfig.monthlySettlementDate ?? 1)
  );
  const [draftDefaultEta, setDraftDefaultEta] = useState<string>(
    systemConfig.defaultEtaText || '60–120 min'
  );
  const [previewOrderUSD, setPreviewOrderUSD] = useState<string>('750');
  const [configSaving, setConfigSaving] = useState(false);

  // Payout Execution Form (Strictly USD / SYP)
  const [payoutStoreId, setPayoutStoreId] = useState('');
  const [payoutUnit, setPayoutUnit] = useState<'USD' | 'SYP'>(
    systemConfig.storeCurrencyMode === 'syp_only' ? 'SYP' : 'USD'
  );
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutRef, setPayoutRef] = useState('');
  const [payoutNotes, setPayoutNotes] = useState('');

  // Store Catalog Inspection & Ban Modals
  const [inspectStore, setInspectStore] = useState<Store | null>(null);
  const [banTargetStore, setBanTargetStore] = useState<Store | null>(null);
  const [banReason, setBanReason] = useState('');
  const [banBusy, setBanBusy] = useState(false);

  // Order Governance Modals (Edit / Transfer / Cancel)
  const [editingOrder, setEditingOrder] = useState<GiftOrder | null>(null);
  const [editRecipientName, setEditRecipientName] = useState('');
  const [editRecipientPhone, setEditRecipientPhone] = useState('');
  const [editRecipientAddress, setEditRecipientAddress] = useState('');
  const [editDeliveryDate, setEditDeliveryDate] = useState('');
  const [editDeliveryTimeSlot, setEditDeliveryTimeSlot] = useState('');
  const [editCourier, setEditCourier] = useState('');
  const [editEta, setEditEta] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<OrderStatus>('pending_merchant');

  const [transferOrder, setTransferOrder] = useState<GiftOrder | null>(null);
  const [transferTargetStoreId, setTransferTargetStoreId] = useState('');
  const [transferReason, setTransferReason] = useState('');

  const [cancelOrderTarget, setCancelOrderTarget] = useState<GiftOrder | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [orderActionBusy, setOrderActionBusy] = useState(false);

  // Ledger Reversal Modal
  const [reversalTarget, setReversalTarget] = useState<LedgerEntry | null>(null);
  const [reversalReason, setReversalReason] = useState('');

  // Coupons Form
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState('10');
  const [couponMinOrder, setCouponMinOrder] = useState('50');

  // Staff & Co-Admin RBAC Provisioning
  const [staffMode, setStaffMode] = useState<'create_new' | 'promote_existing'>('create_new');
  const [selectedUserUid, setSelectedUserUid] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('+963 9');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRoleTitle, setStaffRoleTitle] = useState<StaffRoleTitle>('operations');
  const [staffBusy, setStaffBusy] = useState(false);
  const [staffErr, setStaffErr] = useState('');
  const [permFlags, setPermFlags] = useState({
    canAddStores: true,
    canRemoveStores: false,
    canApproveStores: true,
    canMonitorOrders: true,
    canResolveIssues: true,
    canTrackDeliveries: true,
    canManageStaff: false,
    canManageExpenses: false,
    canExecutePayouts: false,
    canManageCommissions: false,
    canViewFinancials: false,
  });

  // Statement & Order/Support Drafts
  const [statementTargetStoreId, setStatementTargetStoreId] = useState<string>('ALL');
  const [statementOpen, setStatementOpen] = useState(false);
  const [courierDraft, setCourierDraft] = useState<Record<string, string>>({});
  const [issueNoteDraft, setIssueNoteDraft] = useState<Record<string, string>>({});

  const sypOnly = systemConfig.storeCurrencyMode === 'syp_only';
  const sypRate = systemConfig.sypExchangeRate ?? 13500;

  useEffect(() => {
    setDraftTiers(systemConfig.tiers);
    setDraftBasis(systemConfig.qualifyingBasis);
    setDraftSandbox(systemConfig.sandboxPaymentMode);
    setDraftStoreCurrencyMode(systemConfig.storeCurrencyMode || 'both_usd_syp');
    setDraftSypRate(String(systemConfig.sypExchangeRate ?? 13500));
    if (systemConfig.storeCurrencyMode === 'syp_only') {
      setPayoutUnit('SYP');
    }
    setDraftMinSettlement(String(systemConfig.minSettlementUSD));
    setDraftWeeklyDay(systemConfig.weeklySettlementDay || 'Thursday');
    setDraftMonthlyDate(String(systemConfig.monthlySettlementDate ?? 1));
    setDraftDefaultEta(systemConfig.defaultEtaText || '60–120 min');
  }, [systemConfig]);

  useEffect(() => {
    const gov = SYRIAN_GOVERNORATES.find((g) => g.id === newStoreGovId) || SYRIAN_GOVERNORATES[0];
    setNewStoreCity(gov.cities[0]?.[lang] || gov.name[lang]);
  }, [newStoreGovId, lang]);

  useEffect(() => {
    if (!firebaseUser || !hasDashboardAccess) return;
    const unsubs: Array<() => void> = [];

    if (isSoleOwner || canManageStaff) {
      void fetchAllStaffPermissions().then(setStaffList).catch(() => undefined);
    }
    void fetchAllUsersForOwner().then(setUsers).catch(() => undefined);
    if (isSoleOwner) {
      void fetchScaleCounts().then(setScaleCounts).catch(() => undefined);
    }

    unsubs.push(
      subscribeAllStores((list) => {
        setStores(list);
        setPayoutStoreId((prev) => prev || list[0]?.storeId || '');
      })
    );
    unsubs.push(subscribeAllProductsForOwner(setProducts));
    unsubs.push(subscribeCoupons(setCoupons));

    if (isSoleOwner || canMonitorOrders || canTrackDeliveries || canViewFinancials) {
      unsubs.push(subscribeAllOrders(setOrders));
    }
    if (isSoleOwner || canResolveIssues) {
      unsubs.push(subscribeIssuesForStaffOrOwner(setIssues));
    }
    if (isSoleOwner || canExecutePayouts || canViewFinancials) {
      unsubs.push(subscribeAllPayouts(setPayouts));
      unsubs.push(subscribeAllSettlementRequests(setSettlementRequests));
      unsubs.push(subscribeLedgerEntries(setLedgerEntries));
    }
    if (isSoleOwner || canManageExpenses || canViewFinancials) {
      unsubs.push(subscribeOperatingExpenses(setOperatingExpenses));
    }
    if (isSoleOwner || canViewFinancials) {
      unsubs.push(subscribeAuditLogs(setAuditLogs));
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [
    firebaseUser,
    hasDashboardAccess,
    isSoleOwner,
    canManageStaff,
    canMonitorOrders,
    canTrackDeliveries,
    canViewFinancials,
    canResolveIssues,
    canExecutePayouts,
    canManageExpenses,
  ]);

  // Period matching helper
  const matchesPeriodYMD = (ymd: string) => {
    if (periodMode === 'all') return true;
    if (periodMode === 'daily') return ymd === selectedDate;
    return ymd.startsWith(selectedMonth);
  };

  // Lifetime + Period-Scoped Automatic Accounting Engine
  const ownerFinancials = useMemo(() => {
    const activeOrders = orders.filter((o) =>
      ['pending_merchant', 'accepted', 'preparing', 'out_for_delivery', 'delivered'].includes(
        o.status
      )
    );
    const validSalesOrders = orders.filter((o) =>
      ['accepted', 'preparing', 'out_for_delivery', 'delivered'].includes(o.status)
    );

    const periodOrders = orders.filter((o) => matchesPeriodYMD(getTimestampYMD(o.createdAt)));
    const periodActiveOrders = periodOrders.filter((o) =>
      ['pending_merchant', 'accepted', 'preparing', 'out_for_delivery', 'delivered'].includes(
        o.status
      )
    );
    const periodValidSalesOrders = periodOrders.filter((o) =>
      ['accepted', 'preparing', 'out_for_delivery', 'delivered'].includes(o.status)
    );
    const periodPayouts = payouts.filter((p) => matchesPeriodYMD(getTimestampYMD(p.createdAt)));
    const periodExpenses = operatingExpenses.filter((e) => matchesPeriodYMD(e.expenseDate));

    const grossCollectedUSD = periodActiveOrders.reduce(
      (s, o) => s + (o.totalChargedUSD ?? o.subtotalUSD),
      0
    );
    const productSubtotalUSD = periodActiveOrders.reduce((s, o) => s + o.subtotalUSD, 0);
    const customerFeesUSD = periodActiveOrders.reduce((s, o) => s + (o.customerFeeUSD ?? 0), 0);
    const merchantFeesUSD = periodActiveOrders.reduce((s, o) => s + (o.merchantFeeUSD ?? 0), 0);
    const platformRevenueUSD = periodActiveOrders.reduce((s, o) => s + o.platformFeeUSD, 0);
    const periodMerchantNetUSD = periodValidSalesOrders.reduce((s, o) => s + o.merchantNetUSD, 0);
    const periodPaidOutUSD = periodPayouts.reduce((s, p) => s + p.amountUSD, 0);

    const totalOperatingExpensesUSD = periodExpenses.reduce((s, e) => s + e.amountUSD, 0);
    const expensesByCategory: Record<ExpenseCategory, number> = {
      salaries: 0,
      office_rent: 0,
      marketing: 0,
      logistics: 0,
      utilities: 0,
      other: 0,
    };
    periodExpenses.forEach((e) => {
      expensesByCategory[e.category] = (expensesByCategory[e.category] || 0) + e.amountUSD;
    });

    const netProfitAfterExpensesUSD = platformRevenueUSD - totalOperatingExpensesUSD;

    // Lifetime per-store wallet balance (never period-clipped so remaining payable balance is exact)
    const lifetimeMerchantPayableUSD = validSalesOrders.reduce((s, o) => s + o.merchantNetUSD, 0);
    const lifetimePaidOutUSD = payouts.reduce((s, p) => s + p.amountUSD, 0);
    const remainingLiabilityUSD = Math.max(0, lifetimeMerchantPayableUSD - lifetimePaidOutUSD);

    const deliveredCount = periodOrders.filter((o) => o.status === 'delivered').length;
    const rejectedCount = periodOrders.filter((o) => o.status === 'rejected').length;
    const pendingMerchantCount = orders.filter((o) => o.status === 'pending_merchant').length;

    const storeBalances = stores.map((st) => {
      const stOrders = validSalesOrders.filter((o) => o.storeId === st.storeId);
      const stPayouts = payouts.filter((p) => p.storeId === st.storeId);
      const grossUSD = stOrders.reduce((s, o) => s + o.subtotalUSD, 0);
      const commissionUSD = stOrders.reduce(
        (s, o) => s + (o.merchantFeeUSD ?? Math.max(0, o.subtotalUSD - o.merchantNetUSD)),
        0
      );
      const netEarnedUSD = stOrders.reduce((s, o) => s + o.merchantNetUSD, 0);
      const paidUSD = stPayouts.reduce((s, p) => s + p.amountUSD, 0);
      return {
        store: st,
        orderCount: stOrders.length,
        grossUSD,
        commissionUSD,
        netEarnedUSD,
        paidUSD,
        remainingUSD: Math.max(0, netEarnedUSD - paidUSD),
        lastPayout: stPayouts[0] || null,
      };
    });

    const totalDebitsUSD = ledgerEntries.reduce((s, l) => s + l.amountUSD, 0);
    const totalCreditsUSD = totalDebitsUSD;

    return {
      periodOrdersCount: periodOrders.length,
      grossCollectedUSD,
      productSubtotalUSD,
      customerFeesUSD,
      merchantFeesUSD,
      platformRevenueUSD,
      periodMerchantNetUSD,
      periodPaidOutUSD,
      totalOperatingExpensesUSD,
      expensesByCategory,
      netProfitAfterExpensesUSD,
      lifetimeMerchantPayableUSD,
      lifetimePaidOutUSD,
      remainingLiabilityUSD,
      deliveredCount,
      rejectedCount,
      pendingMerchantCount,
      storeBalances,
      totalDebitsUSD,
      totalCreditsUSD,
      periodExpenses,
      periodPayouts,
      periodOrders,
    };
  }, [
    orders,
    payouts,
    stores,
    ledgerEntries,
    operatingExpenses,
    periodMode,
    selectedDate,
    selectedMonth,
  ]);

  const filteredOrders = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return ownerFinancials.periodOrders.filter((o) => {
      if (govFilter !== 'all' && o.governorateId !== govFilter) return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        (o.masterOrderId || '').toLowerCase().includes(q) ||
        o.storeName.toLowerCase().includes(q) ||
        o.recipientName.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q)
      );
    });
  }, [ownerFinancials.periodOrders, globalSearch, govFilter, statusFilter]);

  const filteredStores = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return stores.filter((s) => {
      if (govFilter !== 'all' && s.governorateId !== govFilter) return false;
      if (!q) return true;
      return (
        s.storeName.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [stores, globalSearch, govFilter]);

  const filteredProducts = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (govFilter !== 'all' && p.governorateId !== govFilter) return false;
      if (!q) return true;
      return (
        p.titleAr.toLowerCase().includes(q) ||
        p.titleEn.toLowerCase().includes(q) ||
        p.storeName.toLowerCase().includes(q)
      );
    });
  }, [products, globalSearch, govFilter]);

  const previewBreakdown = useMemo(() => {
    const previewConfig: SystemConfig = {
      ...systemConfig,
      tiers: draftTiers,
      qualifyingBasis: draftBasis,
    };
    return calculateTieredCommission(Number(previewOrderUSD) || 0, 0, previewConfig);
  }, [previewOrderUSD, draftTiers, draftBasis, systemConfig]);

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      await loginUserWithEmail(ownerEmail, ownerPassword);
    } catch (err) {
      setAuthError(formatAuthError(err, lang));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleOwnerGoogleLogin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await loginWithGoogle('customer');
    } catch (err) {
      setAuthError(formatAuthError(err, lang));
    } finally {
      setAuthLoading(false);
    }
  };

  if (!firebaseUser || !hasDashboardAccess) {
    return (
      <section className="max-w-lg mx-auto px-6 py-12">
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-8 space-y-5 shadow-xs">
          <div className="text-center space-y-2">
            <Crown className="w-10 h-10 text-[#C4922A] mx-auto" />
            <h1 className="font-display text-3xl font-bold text-[#16241E]">
              {lang === 'ar' ? 'غرفة التحكم للمالك والأدمنية' : 'Owner & Co-Admin Control Room'}
            </h1>
            <p className="text-xs text-[#5A6B63]">
              {lang === 'ar'
                ? `وصول حصري للمالك (${OWNER_DISPLAY_EMAIL}) أو الأدمن المفوض من المالك.`
                : `Exclusive access for Sole Owner (${OWNER_DISPLAY_EMAIL}) or Owner-authorized Co-Admins.`}
            </p>
          </div>

          {firebaseUser && !hasDashboardAccess && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? `أنت مسجل حالياً بحساب (${firebaseUser.email}) وليس لديه صلاحية مالك أو أدمن شريك.`
                    : `Signed in as ${firebaseUser.email}, which does not have Owner or Co-Admin access.`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void logoutUser()}
                className="px-3 py-1.5 bg-white border border-amber-300 rounded-lg font-semibold text-amber-900 cursor-pointer"
              >
                {lang === 'ar' ? 'تسجيل الخروج والتبديل' : 'Sign Out & Switch Account'}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleOwnerGoogleLogin}
            disabled={authLoading}
            className="w-full py-3 text-sm font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] cursor-pointer disabled:opacity-60"
          >
            {lang === 'ar' ? 'دخول المالك / الأدمن عبر Google' : 'Sign In with Google'}
          </button>

          <div className="relative flex items-center">
            <div className="grow border-t border-[#E2EAE5]" />
            <span className="shrink mx-3 text-[11px] text-[#5A6B63]">
              {lang === 'ar' ? 'أو بالبريد والرقم السري' : 'Or Email & Password'}
            </span>
            <div className="grow border-t border-[#E2EAE5]" />
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleOwnerLogin} className="space-y-4">
            <input
              type="email"
              required
              dir="ltr"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder={OWNER_DISPLAY_EMAIL}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <input
              type="password"
              required
              dir="ltr"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 text-sm font-bold bg-[#16241E] text-white rounded-xl hover:bg-[#243830] cursor-pointer"
            >
              {authLoading
                ? lang === 'ar'
                  ? 'جاري التحقق...'
                  : 'Verifying...'
                : lang === 'ar'
                  ? 'دخول بالإيميل'
                  : 'Sign In'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const handleSaveSystemConfig = async () => {
    setConfigSaving(true);
    setBannerMsg('');
    try {
      await saveSystemConfig({
        configId: 'default',
        tiers: draftTiers,
        qualifyingBasis: draftBasis,
        sandboxPaymentMode: draftSandbox,
        storeCurrencyMode: draftStoreCurrencyMode,
        sypExchangeRate: Math.max(100, Number(draftSypRate) || 13500),
        minSettlementUSD: Math.max(0, Number(draftMinSettlement) || 0),
        weeklySettlementDay: draftWeeklyDay,
        monthlySettlementDate: Math.min(28, Math.max(1, Number(draftMonthlyDate) || 1)),
        defaultEtaText: draftDefaultEta,
      });
      setBannerMsg(
        lang === 'ar'
          ? 'تم حفظ شرائح العمولات وإعدادات العملات والنظام في قاعدة البيانات وتوثيقها في سجل التدقيق.'
          : 'Commission tiers, store currency policy & system settings saved and recorded in auditLogs.'
      );
    } finally {
      setConfigSaving(false);
    }
  };

  const handleQuickStoreCurrencyPolicy = async (targetMode: StoreCurrencyMode) => {
    setSavingCurrencyPolicy(true);
    try {
      const rateNum = Math.max(100, Number(draftSypRate) || sypRate);
      await updateStoreCurrencyPolicy({
        storeCurrencyMode: targetMode,
        sypExchangeRate: rateNum,
        fallbackConfig: systemConfig,
      });
      setDraftStoreCurrencyMode(targetMode);
      if (targetMode === 'syp_only') setPayoutUnit('SYP');
      setBannerMsg(
        targetMode === 'syp_only'
          ? lang === 'ar'
            ? 'تم إيقاف الدفع بالدولار للمتاجر — العملة المعتمدة الآن هي الليرة السورية فقط.'
            : 'USD store payments stopped — SYP Only mode active.'
          : lang === 'ar'
            ? 'تم تفعيل حسابات المتاجر بالدولار والليرة السورية معاً.'
            : 'USD & SYP store accounts enabled.'
      );
    } catch (err) {
      setBannerMsg(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setSavingCurrencyPolicy(false);
    }
  };

  const handleAddTier = () => {
    setDraftTiers((prev) => [
      ...prev,
      {
        id: `tier-${Date.now()}`,
        labelAr: 'شريحة جديدة',
        labelEn: 'New Tier',
        maxUSD: 2000,
        customerFeePct: 4,
        merchantFeePct: 1,
        active: true,
      },
    ]);
  };

  const handleOwnerCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await registerMerchantStore({
      ownerUid: newStoreOwnerUid.trim() || firebaseUser.uid,
      storeName: newStoreName,
      ownerName: newStoreOwnerName,
      commercialRegistry: newStoreRegistry,
      email: newStoreEmail || firebaseUser.email || OWNER_DISPLAY_EMAIL,
      phone: newStorePhone,
      payoutMethod: newStorePayoutMethod,
      payoutAccount: newStorePayoutAccount || 'ShamCash-Verified',
      governorateId: newStoreGovId,
      city: newStoreCity,
      category: newStoreCategory,
      autoApprove: true,
      storePermissions: {
        canReceiveOrders: true,
        canRejectOrders: true,
        canDeliverOrders: true,
        canManageProducts: true,
        canViewFinancials: true,
      },
    });
    setShowAddStoreForm(false);
    setNewStoreName('');
    setNewStoreOwnerName('');
    setNewStoreRegistry('');
    setBannerMsg(
      lang === 'ar'
        ? `تم إنشاء وتفعيل المتجر "${created.storeName}" بنجاح.`
        : `Store "${created.storeName}" added & activated.`
    );
  };

  const confirmDeleteStore = async () => {
    if (!storeToDelete) return;
    try {
      await removeStoreByStaffOrOwner(storeToDelete.storeId);
      setBannerMsg(
        lang === 'ar'
          ? `تم حذف المتجر "${storeToDelete.storeName}" بنجاح.`
          : `Store "${storeToDelete.storeName}" successfully deleted.`
      );
      setStoreToDelete(null);
    } catch (err) {
      setBannerMsg(formatAuthError(err, lang));
    }
  };

  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!expTitle.trim() || !Number.isFinite(amt) || amt <= 0) return;
    setExpBusy(true);
    try {
      await recordOperatingExpense({
        category: expCategory,
        title: expTitle,
        amountUSD: amt,
        expenseDate: expDate || todayStr,
        notes: expNotes,
      });
      setExpTitle('');
      setExpAmount('');
      setExpNotes('');
      setBannerMsg(
        lang === 'ar'
          ? `تم تسجيل المصروف (${formatMoney(amt, 'USD', lang)}) وخصمه تلقائياً من صافي الربح مع ترحيله لدفتر الأستاذ.`
          : `Expense ($${amt}) recorded, deducted from Net Profit, and posted to Double-Entry Ledger.`
      );
    } finally {
      setExpBusy(false);
    }
  };

  const handleExecutePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetStore = stores.find((s) => s.storeId === payoutStoreId);
    const rawNum = Number(payoutAmount);
    if (!targetStore || !Number.isFinite(rawNum) || rawNum <= 0) return;

    const effectiveUnit: 'USD' | 'SYP' = sypOnly ? 'SYP' : payoutUnit;
    const amountUSD =
      effectiveUnit === 'SYP'
        ? Math.max(0.01, Math.round((rawNum / (sypRate > 0 ? sypRate : 13500)) * 100) / 100)
        : Number(rawNum.toFixed(2));
    const unitNote =
      effectiveUnit === 'SYP'
        ? `[${Math.round(rawNum).toLocaleString('en-US')} SYP @ 1$=${sypRate} SYP]`
        : `[${amountUSD.toFixed(2)} USD]`;
    const mergedNotes = [unitNote, payoutNotes.trim()].filter(Boolean).join(' · ');

    await executeOwnerPayoutTransfer({
      store: targetStore,
      amountUSD,
      referenceNumber: payoutRef || `REF-${Date.now().toString().slice(-6)}`,
      notes: mergedNotes,
    });
    setPayoutAmount('');
    setPayoutRef('');
    setPayoutNotes('');
    setBannerMsg(
      lang === 'ar'
        ? `تم تسجيل دفعة بمبلغ ${formatStoreMoney(amountUSD, 'SYP', sypRate, lang)}${
            !sypOnly ? ` (${formatStoreMoney(amountUSD, 'USD', sypRate, lang)})` : ''
          } للمتجر ${targetStore.storeName} وخصمها تلقائياً من الرصيد المتبقي.`
        : `Recorded payout of ${formatStoreMoney(amountUSD, effectiveUnit, sypRate, lang)} to ${targetStore.storeName}; balance auto-deducted.`
    );
  };

  const openEditOrderModal = (ord: GiftOrder) => {
    setEditingOrder(ord);
    setEditRecipientName(ord.recipientName);
    setEditRecipientPhone(ord.recipientPhone);
    setEditRecipientAddress(ord.recipientAddress);
    setEditDeliveryDate(ord.deliveryDate || '');
    setEditDeliveryTimeSlot(ord.deliveryTimeSlot || ord.deliverySlot || '');
    setEditCourier(ord.courierName || '');
    setEditEta(ord.etaMinutes || '60-90 min');
    setEditNotes(ord.orderNotes || '');
    setEditStatus(ord.status);
  };

  const handleSubmitEditOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    setOrderActionBusy(true);
    try {
      await editOrderByAdminOrStaff({
        orderId: editingOrder.orderId,
        recipientName: editRecipientName,
        recipientAddress: editRecipientAddress,
        recipientPhone: editRecipientPhone,
        deliveryDate: editDeliveryDate,
        deliveryTimeSlot: editDeliveryTimeSlot,
        deliverySlot:
          editDeliveryDate && editDeliveryTimeSlot
            ? `${editDeliveryDate} · ${editDeliveryTimeSlot}`
            : editDeliveryTimeSlot,
        courierName: editCourier,
        etaMinutes: editEta,
        orderNotes: editNotes,
        status: editStatus,
      });
      setBannerMsg(
        lang === 'ar'
          ? `تم تحديث بيانات الطلب ${editingOrder.orderId} بنجاح.`
          : `Order ${editingOrder.orderId} updated.`
      );
      setEditingOrder(null);
    } catch (err) {
      setBannerMsg(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setOrderActionBusy(false);
    }
  };

  const handleSubmitTransferOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferOrder || !transferTargetStoreId) return;
    const targetStore = stores.find((s) => s.storeId === transferTargetStoreId);
    if (!targetStore) return;
    setOrderActionBusy(true);
    try {
      await transferOrderToStore({
        order: transferOrder,
        targetStore,
        reason: transferReason,
      });
      setBannerMsg(
        lang === 'ar'
          ? `تم تحويل الطلب ${transferOrder.orderId} إلى متجر "${targetStore.storeName}".`
          : `Order ${transferOrder.orderId} transferred to "${targetStore.storeName}".`
      );
      setTransferOrder(null);
      setTransferTargetStoreId('');
      setTransferReason('');
    } catch (err) {
      setBannerMsg(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setOrderActionBusy(false);
    }
  };

  const handleSubmitCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelOrderTarget) return;
    setOrderActionBusy(true);
    try {
      await cancelOrderByAdminOrStaff({
        orderId: cancelOrderTarget.orderId,
        reason: cancelReason,
      });
      setBannerMsg(
        lang === 'ar'
          ? `تم إلغاء الطلب ${cancelOrderTarget.orderId} واستبعاده من حسابات المبيعات.`
          : `Order ${cancelOrderTarget.orderId} cancelled.`
      );
      setCancelOrderTarget(null);
      setCancelReason('');
    } catch (err) {
      setBannerMsg(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setOrderActionBusy(false);
    }
  };

  const handleConfirmBanStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banTargetStore) return;
    setBanBusy(true);
    try {
      const storeProds = products.filter((p) => p.storeId === banTargetStore.storeId);
      const isCurrentlyBanned = banTargetStore.status === 'banned';
      await banOrUnbanMerchantStore({
        store: banTargetStore,
        ban: !isCurrentlyBanned,
        reason: banReason,
        productsOfStore: storeProds,
      });
      setBannerMsg(
        !isCurrentlyBanned
          ? lang === 'ar'
            ? `تم طرد المتجر "${banTargetStore.storeName}" من التطبيق وإيقاف منتجاته فوراً.`
            : `Store "${banTargetStore.storeName}" banned & items deactivated.`
          : lang === 'ar'
            ? `تمت إعادة تفعيل المتجر "${banTargetStore.storeName}".`
            : `Store "${banTargetStore.storeName}" reinstated.`
      );
      setBanTargetStore(null);
      setBanReason('');
    } catch (err) {
      setBannerMsg(parseFirestoreErrorFriendly(err, lang));
    } finally {
      setBanBusy(false);
    }
  };

  const handleSubmitReversal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversalTarget) return;
    await createReversalLedgerEntry({
      originalEntry: reversalTarget,
      reason: reversalReason || 'Owner financial adjustment',
    });
    setReversalTarget(null);
    setReversalReason('');
    setBannerMsg(
      lang === 'ar'
        ? 'تم ترحيل قيد عكسي جديد مع الإبقاء على القيد الأصلي غير معدل.'
        : 'Reversal entry posted while keeping original ledger entry immutable.'
    );
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    await createOrUpdateCoupon({
      code: couponCode,
      discountPct: Math.min(80, Math.max(1, Number(couponDiscount) || 10)),
      minOrderUSD: Math.max(0, Number(couponMinOrder) || 0),
      active: true,
    });
    setCouponCode('');
    setBannerMsg(
      lang === 'ar' ? 'تم حفظ كود الخصم وتفعيله.' : 'Promo coupon saved and activated.'
    );
  };

  const applyRolePreset = (role: StaffRoleTitle) => {
    setStaffRoleTitle(role);
    if (role === 'admin' && isSoleOwner) {
      setPermFlags({
        canAddStores: true,
        canRemoveStores: true,
        canApproveStores: true,
        canMonitorOrders: true,
        canResolveIssues: true,
        canTrackDeliveries: true,
        canManageStaff: true,
        canManageExpenses: true,
        canExecutePayouts: true,
        canManageCommissions: true,
        canViewFinancials: true,
      });
    } else if (role === 'finance_manager') {
      setPermFlags({
        canAddStores: false,
        canRemoveStores: false,
        canApproveStores: false,
        canMonitorOrders: true,
        canResolveIssues: false,
        canTrackDeliveries: false,
        canManageStaff: false,
        canManageExpenses: false,
        canExecutePayouts: false,
        canManageCommissions: false,
        canViewFinancials: false,
      });
    } else if (role === 'support') {
      setPermFlags({
        canAddStores: false,
        canRemoveStores: false,
        canApproveStores: false,
        canMonitorOrders: true,
        canResolveIssues: true,
        canTrackDeliveries: true,
        canManageStaff: false,
        canManageExpenses: false,
        canExecutePayouts: false,
        canManageCommissions: false,
        canViewFinancials: false,
      });
    } else {
      setPermFlags({
        canAddStores: true,
        canRemoveStores: false,
        canApproveStores: true,
        canMonitorOrders: true,
        canResolveIssues: true,
        canTrackDeliveries: true,
        canManageStaff: false,
        canManageExpenses: false,
        canExecutePayouts: false,
        canManageCommissions: false,
        canViewFinancials: false,
      });
    }
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffErr('');
    setStaffBusy(true);
    const safeRole: StaffRoleTitle =
      staffRoleTitle === 'admin' && !isSoleOwner ? 'operations' : staffRoleTitle;
    const safePerms = isSoleOwner
      ? permFlags
      : {
          ...permFlags,
          canManageStaff: false,
          canManageExpenses: false,
          canExecutePayouts: false,
          canManageCommissions: false,
          canViewFinancials: false,
        };

    try {
      if (staffMode === 'create_new') {
        await createStaffAccountByOwner({
          fullName: staffName,
          email: staffEmail,
          password: staffPassword,
          phone: staffPhone,
          roleTitle: safeRole,
          ...safePerms,
        });
        setStaffName('');
        setStaffEmail('');
        setStaffPassword('');
      } else if (selectedUserUid) {
        const u = users.find((x) => x.uid === selectedUserUid);
        if (!u) return;
        await upsertStaffPermission({
          uid: u.uid,
          email: u.email,
          fullName: u.fullName,
          roleTitle: safeRole,
          active: true,
          ...safePerms,
        });
      }
      setStaffList(await fetchAllStaffPermissions());
      setBannerMsg(
        lang === 'ar' ? 'تم حفظ صلاحيات العضو بنجاح.' : 'RBAC permissions saved.'
      );
    } catch (err) {
      setStaffErr(formatAuthError(err, lang));
    } finally {
      setStaffBusy(false);
    }
  };

  const allNavItems: Array<{
    id: ControlSection;
    labelAr: string;
    labelEn: string;
    icon: typeof BarChart3;
    badge?: number;
    allowed: boolean;
  }> = [
    {
      id: 'overview',
      labelAr: 'غرفة التحكم والمالية',
      labelEn: 'Executive P&L Room',
      icon: BarChart3,
      allowed: true,
    },
    {
      id: 'expenses',
      labelAr: 'المصاريف وصافي الربح P&L',
      labelEn: 'Expenses & Net Profit',
      icon: Receipt,
      allowed: canManageExpenses || canViewFinancials,
    },
    {
      id: 'orders',
      labelAr: 'الطلبات الحية',
      labelEn: 'Live Orders',
      icon: ClipboardList,
      badge: ownerFinancials.pendingMerchantCount || undefined,
      allowed: canMonitorOrders || canTrackDeliveries || canViewFinancials,
    },
    {
      id: 'stores',
      labelAr: 'المتاجر والاعتمادات',
      labelEn: 'Stores & Approvals',
      icon: StoreIcon,
      badge: stores.filter((s) => s.status === 'pending').length || undefined,
      allowed: canAddStores || canApproveStores || canRemoveStores || isSoleOwner,
    },
    {
      id: 'products',
      labelAr: 'مراجعة المنتجات',
      labelEn: 'Products Review',
      icon: Package,
      allowed: canAddStores || canApproveStores || isSoleOwner,
    },
    {
      id: 'commissions',
      labelAr: 'محرك العمولات والشرائح',
      labelEn: 'Commission Engine',
      icon: Calculator,
      allowed: canManageCommissions,
    },
    {
      id: 'ledger',
      labelAr: 'النظام المالي ودفتر الأستاذ',
      labelEn: 'Double-Entry ERP',
      icon: BookOpen,
      allowed: canViewFinancials || canExecutePayouts,
    },
    {
      id: 'settlements',
      labelAr: 'التسويات ودفع المتاجر',
      labelEn: 'Settlements & Payouts',
      icon: Wallet,
      badge: settlementRequests.filter((r) => r.status === 'pending').length || undefined,
      allowed: canExecutePayouts || canViewFinancials,
    },
    {
      id: 'geography',
      labelAr: 'المحافظات والتغطية (١٤)',
      labelEn: '14 Governorates',
      icon: Globe2,
      allowed: true,
    },
    {
      id: 'coupons',
      labelAr: 'الكوبونات والتسويق',
      labelEn: 'Coupons & Promo',
      icon: Tag,
      allowed: canManageCommissions,
    },
    {
      id: 'customers',
      labelAr: 'العملاء (CRM)',
      labelEn: 'Customers CRM',
      icon: Users,
      allowed: isSoleOwner || canViewFinancials || canMonitorOrders,
    },
    {
      id: 'staff',
      labelAr: 'الأدمنية والموظفون RBAC',
      labelEn: 'Co-Admins & Staff RBAC',
      icon: UserCheck,
      allowed: isSoleOwner || canManageStaff,
    },
    {
      id: 'support',
      labelAr: 'تذاكر الدعم والشكاوى',
      labelEn: 'Support Tickets',
      icon: HeadphonesIcon,
      badge: issues.filter((i) => i.status !== 'resolved').length || undefined,
      allowed: canResolveIssues,
    },
    {
      id: 'settings',
      labelAr: 'إعدادات النظام',
      labelEn: 'System Settings',
      icon: Settings,
      allowed: canManageCommissions,
    },
    {
      id: 'audit',
      labelAr: 'الأمان وسجل التدقيق',
      labelEn: 'Security & Audit',
      icon: ShieldCheck,
      allowed: isSoleOwner || canViewFinancials,
    },
  ];

  const navItems = allNavItems.filter((item) => item.allowed);

  const statementStore =
    statementTargetStoreId === 'ALL'
      ? null
      : stores.find((s) => s.storeId === statementTargetStoreId) || null;
  const statementOrders = ownerFinancials.periodOrders.filter((o) =>
    statementStore ? o.storeId === statementStore.storeId : true
  );
  const statementPayouts = ownerFinancials.periodPayouts.filter((p) =>
    statementStore ? p.storeId === statementStore.storeId : true
  );
  const periodLabel =
    periodMode === 'daily'
      ? `${lang === 'ar' ? 'يومي:' : 'Daily:'} ${selectedDate}`
      : periodMode === 'monthly'
        ? `${lang === 'ar' ? 'شهري:' : 'Monthly:'} ${selectedMonth}`
        : lang === 'ar'
          ? 'الإجمالي التراكمي الكامل'
          : 'All-Time Cumulative';

  const selectedPayoutStoreBalance = ownerFinancials.storeBalances.find(
    (b) => b.store.storeId === payoutStoreId
  );

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Top Control Header + Period Switcher + Search */}
      <div className="bg-gradient-to-l from-[#064E2B] to-[#0D5D43] text-white rounded-2xl p-5 sm:p-6 border border-[#C89D3C]/40 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs text-[#F3DF9C] font-semibold">
              <Crown className="w-4 h-4" />
              <span>
                {isSoleOwner
                  ? lang === 'ar'
                    ? 'غرفة التحكم المركزية للمالك الوحيد — SYRIANA CADEAU ERP'
                    : 'Sole-Owner Control Room — SYRIANA CADEAU ERP'
                  : lang === 'ar'
                    ? `غرفة التحكم (أدمن مفوّض: ${staffPerm?.fullName || firebaseUser.email})`
                    : `Authorized Co-Admin Console (${staffPerm?.fullName || firebaseUser.email})`}
              </span>
              <span className="px-2 py-0.5 rounded bg-white/15 text-[10px]">
                {systemConfig.sandboxPaymentMode ? 'Sandbox Mode' : 'Gateway Config'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {lang === 'ar' ? 'غرفة التحكم المحاسبية والإدارية الشاملة' : 'Automated Financial & Operations Control Room'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canViewFinancials && (
              <button
                type="button"
                onClick={() => setStatementOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#C89D3C] text-[#16241E] rounded-xl hover:bg-[#D4AE52] cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'كشف حساب يومي / شهري' : 'Daily/Monthly Statement'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSidebarExpanded((s) => !s)}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer"
            >
              <Menu className="w-3.5 h-3.5" />
              <span>{sidebarExpanded ? (lang === 'ar' ? 'طي القائمة' : 'Collapse') : (lang === 'ar' ? 'توسيع القائمة' : 'Expand')}</span>
            </button>
            <button
              type="button"
              onClick={() => void logoutUser()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'خروج' : 'Sign Out'}</span>
            </button>
          </div>
        </div>

        {/* Automated Daily / Monthly / All-Time Period Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#F3DF9C] font-bold">
              <Calendar className="w-4 h-4" />
              <span>{lang === 'ar' ? 'الفترة المحاسبية:' : 'Accounting Period:'}</span>
            </span>
            {(
              [
                ['all', lang === 'ar' ? 'الإجمالي الكلي' : 'All-Time'],
                ['daily', lang === 'ar' ? 'كشف يومي' : 'Daily'],
                ['monthly', lang === 'ar' ? 'كشف شهري' : 'Monthly'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPeriodMode(mode)}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                  periodMode === mode
                    ? 'bg-[#C89D3C] text-[#16241E]'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {label}
              </button>
            ))}

            {periodMode === 'daily' && (
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-white text-[#16241E] font-bold text-xs"
              />
            )}
            {periodMode === 'monthly' && (
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-white text-[#16241E] font-bold text-xs"
              />
            )}
          </div>
          <div className="text-[11px] text-[#D6EDE2] font-semibold">{periodLabel}</div>
        </div>

        {/* Global Search + Governorate + Status Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-2 border-t border-white/15">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#D6EDE2] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'بحث عام: رقم طلب، طلب رئيسي، متجر، عميل، منتج...'
                  : 'Global search: order ID, master ID, store, customer, product...'
              }
              className="w-full ps-9 pe-3 py-2 text-xs bg-white/15 text-white placeholder:text-[#D6EDE2]/80 border border-white/20 rounded-xl focus:outline-none focus:bg-white/20"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={govFilter}
              onChange={(e) => setGovFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white text-[#16241E] rounded-xl font-semibold"
            >
              <option value="all">
                {lang === 'ar' ? 'كل المحافظات (١٤)' : 'All 14 Governorates'}
              </option>
              {SYRIAN_GOVERNORATES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name[lang]}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white text-[#16241E] rounded-xl font-semibold"
            >
              <option value="all">{lang === 'ar' ? 'جميع حالات الطلب' : 'All Order Statuses'}</option>
              <option value="pending_merchant">{lang === 'ar' ? 'بانتظار المتجر' : 'Pending Merchant'}</option>
              <option value="accepted">{lang === 'ar' ? 'مقبول' : 'Accepted'}</option>
              <option value="preparing">{lang === 'ar' ? 'قيد التجهيز' : 'Preparing'}</option>
              <option value="out_for_delivery">{lang === 'ar' ? 'بالتوصيل' : 'Out for Delivery'}</option>
              <option value="delivered">{lang === 'ar' ? 'تم التسليم' : 'Delivered'}</option>
              <option value="rejected">{lang === 'ar' ? 'مرفوض' : 'Rejected'}</option>
              <option value="cancelled">{lang === 'ar' ? 'ملغي' : 'Cancelled'}</option>
            </select>
          </div>
        </div>
      </div>

      {bannerMsg && (
        <div className="p-3.5 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25 text-xs text-[#0D5D43] font-semibold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{bannerMsg}</span>
          </div>
          <button type="button" onClick={() => setBannerMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mobile Horizontal Nav */}
      <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#0D5D43] text-white'
                  : 'bg-white border border-[#DCE5DF] text-[#42544C]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
              {item.badge && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-[#C89D3C] text-[#16241E] font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Split: Expandable Sidebar + Active Workspace */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside
          className={`hidden lg:flex flex-col shrink-0 bg-white border border-[#DCE5DF] rounded-2xl p-2.5 space-y-1 shadow-xs transition-all ${
            sidebarExpanded ? 'w-64' : 'w-16'
          }`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                title={lang === 'ar' ? item.labelAr : item.labelEn}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0D5D43] text-white'
                    : 'text-[#42544C] hover:bg-[#F3F6F4] hover:text-[#16241E]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {sidebarExpanded && (
                    <span className="truncate">{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                  )}
                </span>
                {sidebarExpanded && item.badge && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] rounded-full font-bold ${
                      active ? 'bg-white text-[#0D5D43]' : 'bg-[#C89D3C] text-[#16241E]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* 1. EXECUTIVE FINANCIAL OVERVIEW & AUTOMATED P&L */}
          {section === 'overview' && (
            <div className="space-y-6">
              {canViewFinancials ? (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5 shadow-xs">
                      <div className="text-xs text-[#5A6B63]">
                        {lang === 'ar' ? 'مبيعات الأوردرات' : 'Order Sales (GMV)'}
                      </div>
                      <div className="text-xl sm:text-2xl font-bold text-[#16241E] mt-1 tabular-nums">
                        {formatMoney(ownerFinancials.grossCollectedUSD, currency, lang)}
                      </div>
                      <div className="text-[11px] text-[#5A6B63] mt-1 tabular-nums">
                        {ownerFinancials.periodOrdersCount} {lang === 'ar' ? 'طلب' : 'orders'} ·{' '}
                        {ownerFinancials.deliveredCount} {lang === 'ar' ? 'مسلّم' : 'delivered'}
                      </div>
                    </div>

                    <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5 shadow-xs">
                      <div className="text-xs text-[#5A6B63]">
                        {lang === 'ar' ? 'أرباح العمولات (قبل المصاريف)' : 'Platform Commission Profit'}
                      </div>
                      <div className="text-xl sm:text-2xl font-bold text-[#0D5D43] mt-1 tabular-nums">
                        {formatMoney(ownerFinancials.platformRevenueUSD, currency, lang)}
                      </div>
                      <div className="text-[10px] text-[#5A6B63] mt-1 tabular-nums">
                        {formatMoney(ownerFinancials.customerFeesUSD, currency, lang)} +{' '}
                        {formatMoney(ownerFinancials.merchantFeesUSD, currency, lang)}
                      </div>
                    </div>

                    <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5 shadow-xs">
                      <div className="text-xs text-[#5A6B63]">
                        {lang === 'ar' ? 'المصاريف (رواتب/إيجار/أخرى)' : 'Operating Expenses'}
                      </div>
                      <div className="text-xl sm:text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                        {formatMoney(ownerFinancials.totalOperatingExpensesUSD, currency, lang)}
                      </div>
                      <div className="text-[11px] text-[#5A6B63] mt-1 tabular-nums">
                        {ownerFinancials.periodExpenses.length}{' '}
                        {lang === 'ar' ? 'بند مصروف' : 'expense entries'}
                      </div>
                    </div>

                    <div
                      className={`rounded-2xl p-5 shadow-xs border ${
                        ownerFinancials.netProfitAfterExpensesUSD >= 0
                          ? 'bg-[#EAF4EE] border-[#0D5D43]/30'
                          : 'bg-red-50 border-red-200'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#0D5D43]">
                        {lang === 'ar' ? 'صافي الربح بعد المصاريف' : 'Net Profit After Expenses'}
                      </div>
                      <div
                        className={`text-xl sm:text-2xl font-bold mt-1 tabular-nums ${
                          ownerFinancials.netProfitAfterExpensesUSD >= 0
                            ? 'text-[#0D5D43]'
                            : 'text-red-700'
                        }`}
                      >
                        {formatMoney(ownerFinancials.netProfitAfterExpensesUSD, currency, lang)}
                      </div>
                      <div className="text-[10px] text-[#42544C] mt-1">
                        {lang === 'ar' ? 'إيراد العمولات − المصاريف' : 'Commissions − Expenses'}
                      </div>
                    </div>

                    <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5 shadow-xs">
                      <div className="text-xs text-[#5A6B63]">
                        {lang === 'ar' ? 'المتبقي المستحق للمتاجر' : 'Remaining Store Payable'}
                      </div>
                      <div className="text-xl sm:text-2xl font-bold text-[#16241E] mt-1 tabular-nums">
                        {formatMoney(ownerFinancials.remainingLiabilityUSD, currency, lang)}
                      </div>
                      <div className="text-[11px] text-[#0D5D43] mt-1 tabular-nums">
                        {lang === 'ar' ? 'المدفوع:' : 'Paid:'}{' '}
                        {formatMoney(ownerFinancials.lifetimePaidOutUSD, currency, lang)}
                      </div>
                    </div>
                  </div>

                  {/* P&L Expense Breakdown + Live Store Balances */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-[#0D5D43]" />
                          <h2 className="font-display text-xl font-bold text-[#16241E]">
                            {lang === 'ar'
                              ? 'تفصيل قائمة الدخل والمصاريف (P&L)'
                              : 'Automated P&L Breakdown'}
                          </h2>
                        </div>
                        {canManageExpenses && (
                          <button
                            type="button"
                            onClick={() => setSection('expenses')}
                            className="px-3 py-1.5 text-xs font-bold bg-[#EAF4EE] text-[#0D5D43] rounded-lg cursor-pointer"
                          >
                            {lang === 'ar' ? '+ تسجيل مصروف' : '+ Record Expense'}
                          </button>
                        )}
                      </div>
                      <div className="space-y-2 text-xs">
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <div
                            key={cat.id}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAFCFB] border border-[#E6ECE8]"
                          >
                            <span className="font-semibold text-[#16241E]">
                              {lang === 'ar' ? cat.ar : cat.en}
                            </span>
                            <span className="font-bold text-[#16241E] tabular-nums">
                              {formatMoney(
                                ownerFinancials.expensesByCategory[cat.id] || 0,
                                currency,
                                lang
                              )}
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between p-3 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25 font-bold text-sm text-[#0D5D43]">
                          <span>
                            {lang === 'ar'
                              ? 'صافي الربح النهائي للفترة'
                              : 'Net Profit for Period'}
                          </span>
                          <span className="tabular-nums">
                            {formatMoney(
                              ownerFinancials.netProfitAfterExpensesUSD,
                              currency,
                              lang
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-display text-xl font-bold text-[#16241E]">
                            {lang === 'ar'
                              ? 'حسابات أصحاب المتاجر (ليرة سورية / دولار فقط)'
                              : 'Store Balances (SYP / USD Only)'}
                          </h2>
                          <p className="text-[11px] text-[#5A6B63]">
                            {sypOnly
                              ? lang === 'ar'
                                ? 'الوضع الحالي: ليرة سورية فقط (الدولار متوقف)'
                                : 'Mode: SYP Only (USD Disabled)'
                              : lang === 'ar'
                                ? `الوضع الحالي: دولار + ليرة سورية (1$ = ${sypRate.toLocaleString('en-US')} ل.س)`
                                : `Mode: USD + SYP (1$ = ${sypRate.toLocaleString('en-US')} SYP)`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={savingCurrencyPolicy}
                            onClick={() =>
                              void handleQuickStoreCurrencyPolicy(sypOnly ? 'both_usd_syp' : 'syp_only')
                            }
                            className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border cursor-pointer ${
                              sypOnly
                                ? 'bg-amber-50 text-amber-900 border-amber-200'
                                : 'bg-[#F3F6F4] text-[#16241E] border-[#DCE5DF]'
                            }`}
                          >
                            {sypOnly
                              ? lang === 'ar'
                                ? 'إعادة تفعيل الدولار'
                                : 'Re-enable USD'
                              : lang === 'ar'
                                ? 'إيقاف الدولار (ليرة فقط)'
                                : 'Stop USD (SYP Only)'}
                          </button>
                          {canExecutePayouts && (
                            <button
                              type="button"
                              onClick={() => setSection('settlements')}
                              className="px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg cursor-pointer"
                            >
                              {lang === 'ar' ? 'تسوية ودفع' : 'Pay Stores'}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2.5 max-h-80 overflow-y-auto">
                        {ownerFinancials.storeBalances.map((b) => (
                          <div
                            key={b.store.storeId}
                            className="p-3 rounded-xl bg-[#FAFCFB] border border-[#E6ECE8] flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="font-bold text-[#16241E]">{b.store.storeName}</div>
                              <div className="text-[#5A6B63] tabular-nums">
                                {lang === 'ar' ? 'صافي مستحق:' : 'Net:'}{' '}
                                {formatStoreMoney(b.netEarnedUSD, 'SYP', sypRate, lang)}
                                {!sypOnly && ` (${formatStoreMoney(b.netEarnedUSD, 'USD', sypRate, lang)})`} ·{' '}
                                {lang === 'ar' ? 'اندفع:' : 'Paid:'}{' '}
                                {formatStoreMoney(b.paidUSD, 'SYP', sypRate, lang)}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <div className="text-end tabular-nums">
                                <div className="font-bold text-[#0D5D43]">
                                  {formatStoreMoney(b.remainingUSD, 'SYP', sypRate, lang)}
                                </div>
                                {!sypOnly && (
                                  <div className="text-[10px] text-[#5A6B63]">
                                    {formatStoreMoney(b.remainingUSD, 'USD', sypRate, lang)}
                                  </div>
                                )}
                              </div>
                              {canExecutePayouts && b.remainingUSD > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayoutStoreId(b.store.storeId);
                                    const amt =
                                      payoutUnit === 'SYP' || sypOnly
                                        ? String(Math.round(b.remainingUSD * sypRate))
                                        : String(Number(b.remainingUSD.toFixed(2)));
                                    setPayoutAmount(amt);
                                    setSection('settlements');
                                  }}
                                  className="px-2.5 py-1 bg-[#0D5D43] text-white rounded-lg font-bold cursor-pointer"
                                >
                                  {lang === 'ar' ? 'دفع' : 'Pay'}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 text-sm text-[#5A6B63]">
                  {lang === 'ar'
                    ? 'مرحباً بك في غرفة التحكم المخصصة لصلاحياتك. استخدم القائمة الجانبية لإدارة الأقسام المصرح بها.'
                    : 'Welcome to your scoped Co-Admin console. Use the navigation menu to manage authorized sections.'}
                </div>
              )}

              {ownerFinancials.pendingMerchantCount > 0 && canMonitorOrders && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-amber-900 font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `تنبيه تشغيل SLA: يوجد ${ownerFinancials.pendingMerchantCount} طلبات بانتظار قبول المتاجر.`
                        : `Operational SLA Alert: ${ownerFinancials.pendingMerchantCount} suborder(s) awaiting merchant acceptance.`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection('orders')}
                    className="px-3 py-1.5 bg-amber-600 text-white rounded-lg font-bold cursor-pointer"
                  >
                    {lang === 'ar' ? 'مراجعة الطلبات' : 'Inspect Orders'}
                  </button>
                </div>
              )}

              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
                <h2 className="font-display text-xl font-bold text-[#16241E]">
                  {lang === 'ar' ? 'الحسابات المسجلة حديثاً ({scaleCounts.totalUsers || users.length})' : 'Recently Registered Accounts'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto">
                  {users.slice(0, 8).map((u) => (
                    <div
                      key={u.uid}
                      className="p-2.5 rounded-xl bg-[#FAFCFB] border border-[#E6ECE8] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#16241E] truncate">{u.fullName}</div>
                        <div className="text-[#5A6B63] truncate">
                          {u.email} · {u.role}
                        </div>
                      </div>
                      {u.role !== 'owner' && canManageStaff && (
                        <button
                          type="button"
                          onClick={() => {
                            setStaffMode('promote_existing');
                            setSelectedUserUid(u.uid);
                            setSection('staff');
                          }}
                          className="px-2.5 py-1 bg-[#EAF4EE] text-[#0D5D43] rounded-lg font-bold shrink-0 cursor-pointer"
                        >
                          {lang === 'ar' ? 'تعيين صلاحيات' : 'Assign RBAC'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. OPERATING EXPENSES & P&L CONTROL ROOM */}
          {section === 'expenses' && (
            <div className="space-y-6">
              {canManageExpenses && (
                <form
                  onSubmit={handleRecordExpense}
                  className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Receipt className="w-5 h-5 text-[#0D5D43]" />
                      <h2 className="font-display text-xl font-bold text-[#16241E]">
                        {lang === 'ar'
                          ? 'تسجيل مصروف تشغيلي (رواتب، إيجار مكاتب، تسويق، أخرى)'
                          : 'Record Operating Expense (Salaries, Rent, Marketing, Other)'}
                      </h2>
                    </div>
                    <span className="text-xs text-[#5A6B63]">
                      {lang === 'ar'
                        ? 'يُخصم تلقائياً من صافي الربح ويُرحّل لدفتر الأستاذ'
                        : 'Auto-deducted from Net Profit & posted to Ledger'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <select
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-semibold"
                    >
                      {EXPENSE_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {lang === 'ar' ? c.ar : c.en}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={expTitle}
                      onChange={(e) => setExpTitle(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'البيان (مثال: راتب فريق العمليات / إيجار مكتب)'
                          : 'Expense description...'
                      }
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl lg:col-span-2"
                    />
                    <input
                      type="number"
                      required
                      min="0.5"
                      step="0.5"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder={lang === 'ar' ? 'المبلغ ($ USD)' : 'Amount ($ USD)'}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                    <input
                      type="date"
                      required
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      value={expNotes}
                      onChange={(e) => setExpNotes(e.target.value)}
                      placeholder={lang === 'ar' ? 'ملاحظات إضافية (اختياري)' : 'Optional notes...'}
                      className="flex-1 min-w-[220px] px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                    <button
                      type="submit"
                      disabled={expBusy}
                      className="px-5 py-2.5 text-xs font-bold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] cursor-pointer disabled:opacity-60"
                    >
                      {expBusy
                        ? lang === 'ar'
                          ? 'جاري الحفظ...'
                          : 'Recording...'
                        : lang === 'ar'
                          ? 'تسجيل المصروف وترحيله'
                          : 'Record & Post Expense'}
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#16241E]">
                      {lang === 'ar'
                        ? `سجل المصاريف وكشف الأرباح والخسائر (${ownerFinancials.periodExpenses.length})`
                        : `Operating Expenses & P&L Statement (${ownerFinancials.periodExpenses.length})`}
                    </h2>
                    <p className="text-xs text-[#5A6B63]">{periodLabel}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStatementOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'طباعة الكشف' : 'Print Statement'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsv(
                          `syriana-expenses-${periodMode}.csv`,
                          ['ExpenseID', 'Date', 'Category', 'Title', 'AmountUSD', 'RecordedBy', 'Notes'],
                          ownerFinancials.periodExpenses.map((e) => [
                            e.expenseId,
                            e.expenseDate,
                            e.category,
                            e.title,
                            e.amountUSD,
                            e.recordedByEmail,
                            e.notes || '',
                          ])
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0D5D43]" />
                      <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
                    </button>
                  </div>
                </div>

                {/* Live P&L Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                    <div className="text-[#5A6B63]">
                      {lang === 'ar' ? 'إيرادات العمولات للفترة' : 'Period Commission Revenue'}
                    </div>
                    <div className="text-lg font-bold text-[#0D5D43] mt-1 tabular-nums">
                      {formatMoney(ownerFinancials.platformRevenueUSD, currency, lang)}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                    <div className="text-[#5A6B63]">
                      {lang === 'ar' ? 'إجمالي المصاريف للفترة' : 'Period Operating Expenses'}
                    </div>
                    <div className="text-lg font-bold text-amber-700 mt-1 tabular-nums">
                      -{formatMoney(ownerFinancials.totalOperatingExpensesUSD, currency, lang)}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25">
                    <div className="font-bold text-[#0D5D43]">
                      {lang === 'ar' ? 'صافي الربح بعد المصاريف' : 'Net Profit After Expenses'}
                    </div>
                    <div className="text-lg font-bold text-[#0D5D43] mt-1 tabular-nums">
                      {formatMoney(ownerFinancials.netProfitAfterExpensesUSD, currency, lang)}
                    </div>
                  </div>
                </div>

                {ownerFinancials.periodExpenses.length === 0 ? (
                  <p className="text-xs text-[#5A6B63] py-6 text-center">
                    {lang === 'ar'
                      ? 'لا توجد مصاريف مسجلة ضمن الفترة المحددة.'
                      : 'No expenses recorded in the selected period.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start border-collapse">
                      <thead>
                        <tr className="border-b border-[#E6ECE8] text-[#5A6B63]">
                          <th className="py-2 px-2 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                          <th className="py-2 px-2 text-start">{lang === 'ar' ? 'البند' : 'Category'}</th>
                          <th className="py-2 px-2 text-start">{lang === 'ar' ? 'البيان' : 'Description'}</th>
                          <th className="py-2 px-2 text-start">{lang === 'ar' ? 'المسجّل' : 'Recorded By'}</th>
                          <th className="py-2 px-2 text-end">{lang === 'ar' ? 'المبلغ' : 'Amount'}</th>
                          {isSoleOwner && <th className="py-2 px-2 text-end">{lang === 'ar' ? 'حذف' : 'Del'}</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {ownerFinancials.periodExpenses.map((ex) => {
                          const catMeta = EXPENSE_CATEGORIES.find((c) => c.id === ex.category);
                          return (
                            <tr key={ex.expenseId} className="border-b border-[#F3F6F4]">
                              <td className="py-2 px-2 font-mono-code text-[#0D5D43]">{ex.expenseDate}</td>
                              <td className="py-2 px-2 font-semibold">
                                {catMeta ? (lang === 'ar' ? catMeta.ar : catMeta.en) : ex.category}
                              </td>
                              <td className="py-2 px-2">
                                <div className="font-bold text-[#16241E]">{ex.title}</div>
                                {ex.notes && <div className="text-[11px] text-[#5A6B63]">{ex.notes}</div>}
                              </td>
                              <td className="py-2 px-2 text-[11px] text-[#5A6B63]">{ex.recordedByEmail}</td>
                              <td className="py-2 px-2 text-end font-bold text-amber-800 tabular-nums">
                                {formatMoney(ex.amountUSD, currency, lang)}
                              </td>
                              {isSoleOwner && (
                                <td className="py-2 px-2 text-end">
                                  <button
                                    type="button"
                                    onClick={() => void deleteOperatingExpense(ex.expenseId)}
                                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. LIVE ORDERS & CONTROL */}
          {section === 'orders' && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-bold text-[#16241E]">
                  {lang === 'ar'
                    ? `مركز الطلبات الفوري (${filteredOrders.length})`
                    : `Live Suborders Control (${filteredOrders.length})`}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'syriana-orders.csv',
                      [
                        'OrderID',
                        'DateTime',
                        'Store',
                        'Governorate',
                        'Status',
                        'PaymentStatus',
                        'SubtotalUSD',
                        'PlatformRevenueUSD',
                        'MerchantNetUSD',
                        'ChargedUSD',
                      ],
                      filteredOrders.map((o) => [
                        o.orderId,
                        formatTimestampDateTime(o.createdAt, 'en'),
                        o.storeName,
                        o.governorateId,
                        o.status,
                        o.paymentStatus,
                        o.subtotalUSD,
                        o.platformFeeUSD,
                        o.merchantNetUSD,
                        o.totalChargedUSD ?? o.subtotalUSD,
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#0D5D43]" />
                  <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
                </button>
              </div>

              <div className="space-y-3">
                {filteredOrders.map((ord) => (
                  <div
                    key={ord.orderId}
                    className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code font-bold text-[#0D5D43]">
                          {ord.orderId}
                        </span>
                        <span className="text-[11px] text-[#5A6B63] font-mono-code">
                          {formatTimestampDateTime(ord.createdAt, lang)}
                        </span>
                        <span className="font-bold text-[#16241E]">{ord.storeName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#EAF4EE] text-[#0D5D43] font-semibold">
                          {ord.paymentStatus}
                        </span>
                      </div>
                      <div className="font-bold text-[#16241E] tabular-nums">
                        {formatMoney(ord.totalChargedUSD ?? ord.subtotalUSD, currency, lang)} ·{' '}
                        <span className="text-[#0D5D43]">{ord.status}</span>
                      </div>
                    </div>

                    <div className="text-[#5A6B63] space-y-1">
                      <div>
                        {ord.itemSummary} · {ord.recipientName} ({ord.recipientAddress})
                        {ord.deliverySlot ? ` · ${ord.deliverySlot}` : ''}
                        {ord.deliveryProof ? ` · Proof: ${ord.deliveryProof}` : ''}
                      </div>
                      {ord.selectedAdditionals && ord.selectedAdditionals.length > 0 && (
                        <div className="text-[11px] font-semibold text-[#0D5D43]">
                          {lang === 'ar' ? 'الإضافات:' : 'Additionals:'}{' '}
                          {ord.selectedAdditionals.map((a) => (lang === 'ar' ? a.titleAr : a.titleEn)).join('، ')}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6ECE8]">
                      <div className="text-[11px] text-[#5A6B63] tabular-nums">
                        {lang === 'ar' ? 'العمولات:' : 'Fees:'}{' '}
                        {lang === 'ar' ? 'عميل' : 'Cust'} {ord.customerFeePct ?? 10}% (
                        {formatMoney(ord.customerFeeUSD ?? 0, 'USD', lang)}) +{' '}
                        {lang === 'ar' ? 'متجر' : 'Merch'} {ord.merchantFeePct ?? 3}% (
                        {formatMoney(ord.merchantFeeUSD ?? 0, 'USD', lang)}) ={' '}
                        <strong className="text-[#0D5D43]">
                          {formatMoney(ord.platformFeeUSD, 'USD', lang)}
                        </strong>{' '}
                        · {lang === 'ar' ? 'صافي المتجر:' : 'Net:'}{' '}
                        <strong>{formatStoreMoney(ord.merchantNetUSD, 'SYP', sypRate, lang)}</strong>
                        {!sypOnly && ` (${formatStoreMoney(ord.merchantNetUSD, 'USD', sypRate, lang)})`}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(canMonitorOrders || isSoleOwner) && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditOrderModal(ord)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#DCE5DF] hover:border-[#0D5D43] rounded-lg font-bold text-[#16241E] cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3 text-[#0D5D43]" />
                              <span>{lang === 'ar' ? 'تعديل' : 'Edit'}</span>
                            </button>
                            {ord.status !== 'delivered' &&
                              ord.status !== 'rejected' &&
                              ord.status !== 'cancelled' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTransferOrder(ord);
                                      const firstAlt = stores.find(
                                        (s) => s.storeId !== ord.storeId && s.status !== 'banned'
                                      );
                                      setTransferTargetStoreId(firstAlt?.storeId || '');
                                      setTransferReason('');
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#EAF4EE] text-[#0D5D43] border border-[#0D5D43]/25 rounded-lg font-bold cursor-pointer"
                                  >
                                    <ArrowLeftRight className="w-3 h-3" />
                                    <span>{lang === 'ar' ? 'تحويل لمتجر' : 'Transfer'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCancelOrderTarget(ord);
                                      setCancelReason('');
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg font-bold cursor-pointer"
                                  >
                                    <XCircle className="w-3 h-3" />
                                    <span>{lang === 'ar' ? 'إلغاء' : 'Cancel'}</span>
                                  </button>
                                </>
                              )}
                          </>
                        )}

                        {canTrackDeliveries &&
                          ord.status !== 'delivered' &&
                          ord.status !== 'rejected' &&
                          ord.status !== 'cancelled' && (
                            <>
                              <input
                                type="text"
                                value={courierDraft[ord.orderId] ?? ord.courierName ?? ''}
                                onChange={(e) =>
                                  setCourierDraft((p) => ({ ...p, [ord.orderId]: e.target.value }))
                                }
                                placeholder={lang === 'ar' ? 'اسم المندوب' : 'Courier'}
                                className="px-2.5 py-1 bg-white border border-[#DCE5DF] rounded-lg w-28"
                              />
                              {(['accepted', 'out_for_delivery', 'delivered'] as OrderStatus[]).map(
                                (st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() =>
                                      void staffUpdateDeliveryTracking({
                                        orderId: ord.orderId,
                                        status: st,
                                        courierName:
                                          courierDraft[ord.orderId] ||
                                          ord.courierName ||
                                          'Store Dispatch',
                                        etaMinutes: ord.etaMinutes,
                                        deliveryProof:
                                          st === 'delivered' ? 'Owner/Admin Verified' : undefined,
                                      })
                                    }
                                    className="px-2.5 py-1 bg-[#0D5D43] text-white rounded-lg font-semibold cursor-pointer"
                                  >
                                    {st}
                                  </button>
                                )
                              )}
                            </>
                          )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. STORES & APPROVALS */}
          {section === 'stores' && (
            <div className="space-y-5">
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-bold text-[#16241E]">
                    {lang === 'ar'
                      ? `إدارة المتاجر المعتمدة (${filteredStores.length})`
                      : `Partner Stores Center (${filteredStores.length})`}
                  </h2>
                  {canAddStores && (
                    <button
                      type="button"
                      onClick={() => setShowAddStoreForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{lang === 'ar' ? 'إضافة وتفعيل متجر' : 'Add & Activate Store'}</span>
                    </button>
                  )}
                </div>

                {showAddStoreForm && canAddStores && (
                  <form
                    onSubmit={handleOwnerCreateStore}
                    className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    <input
                      type="text"
                      required
                      value={newStoreName}
                      onChange={(e) => setNewStoreName(e.target.value)}
                      placeholder={lang === 'ar' ? 'اسم المتجر' : 'Store Name'}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      value={newStoreOwnerName}
                      onChange={(e) => setNewStoreOwnerName(e.target.value)}
                      placeholder={lang === 'ar' ? 'اسم صاحب المتجر' : 'Owner Name'}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    />
                    <input
                      type="email"
                      value={newStoreEmail}
                      onChange={(e) => setNewStoreEmail(e.target.value)}
                      placeholder="store@email.sy"
                      dir="ltr"
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    />
                    <input
                      type="text"
                      value={newStoreOwnerUid}
                      onChange={(e) => setNewStoreOwnerUid(e.target.value)}
                      placeholder={lang === 'ar' ? 'UID التاجر (اختياري)' : 'Merchant UID'}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg font-mono-code"
                    />
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={newStorePhone}
                      onChange={(e) => setNewStorePhone(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    />
                    <input
                      type="text"
                      value={newStoreRegistry}
                      onChange={(e) => setNewStoreRegistry(e.target.value)}
                      placeholder={lang === 'ar' ? 'رقم السجل التجاري' : 'Commercial Registry'}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    />
                    <select
                      value={newStoreGovId}
                      onChange={(e) => setNewStoreGovId(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    >
                      {SYRIAN_GOVERNORATES.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name[lang]}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={newStoreCity}
                      onChange={(e) => setNewStoreCity(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    />
                    <select
                      value={newStoreCategory}
                      onChange={(e) => setNewStoreCategory(e.target.value as StoreCategory)}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    >
                      {(Object.keys(STORE_CATEGORY_LABELS) as StoreCategory[]).map((c) => (
                        <option key={c} value={c}>
                          {STORE_CATEGORY_LABELS[c][lang]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newStorePayoutMethod}
                      onChange={(e) =>
                        setNewStorePayoutMethod(e.target.value as 'iban' | 'sham_cash')
                      }
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    >
                      <option value="sham_cash">Sham Cash</option>
                      <option value="iban">IBAN</option>
                    </select>
                    <input
                      type="text"
                      value={newStorePayoutAccount}
                      onChange={(e) => setNewStorePayoutAccount(e.target.value)}
                      placeholder={lang === 'ar' ? 'حساب التحويل' : 'Payout Account'}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DF] rounded-lg"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-lg cursor-pointer"
                    >
                      {lang === 'ar' ? 'حفظ وتفعيل' : 'Save & Activate'}
                    </button>
                  </form>
                )}

                <div className="space-y-3">
                  {filteredStores.map((st) => {
                    const stProdsCount = products.filter((p) => p.storeId === st.storeId).length;
                    const isBanned = st.status === 'banned';
                    return (
                      <div
                        key={st.storeId}
                        className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                          isBanned
                            ? 'bg-red-50/50 border-red-200'
                            : 'bg-[#FAFCFB] border-[#DCE5DF]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#16241E]">{st.storeName}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isBanned
                                  ? 'bg-red-100 text-red-800'
                                  : st.status === 'approved'
                                    ? 'bg-[#EAF4EE] text-[#0D5D43]'
                                    : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {isBanned ? (lang === 'ar' ? 'مطرود / محظور' : 'Banned') : st.status}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-white border border-[#DCE5DF] text-[10px]">
                              {st.settlementCycle === 'monthly' ? 'Monthly' : 'Weekly'}
                            </span>
                          </div>
                          <div className="text-[#5A6B63]">
                            {st.ownerName} · {SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang]} ({st.city}) · {st.payoutMethod}: {st.payoutAccount} · {stProdsCount} {lang === 'ar' ? 'صنف' : 'items'}
                          </div>
                          {isBanned && st.banReason && (
                            <div className="text-[11px] font-semibold text-red-700">
                              {lang === 'ar' ? 'سبب الطرد:' : 'Ban Reason:'} {st.banReason}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectStore(st)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#DCE5DF] hover:border-[#0D5D43] rounded-lg font-bold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#0D5D43]" />
                            <span>{lang === 'ar' ? `معاينة المعروض (${stProdsCount})` : `Inspect (${stProdsCount})`}</span>
                          </button>
                          {canViewFinancials && (
                            <button
                              type="button"
                              onClick={() => {
                                setStatementTargetStoreId(st.storeId);
                                setStatementOpen(true);
                              }}
                              className="px-2.5 py-1.5 bg-white border border-[#DCE5DF] rounded-lg font-semibold cursor-pointer"
                            >
                              {lang === 'ar' ? 'كشف' : 'Statement'}
                            </button>
                          )}
                          {canApproveStores && !isBanned && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateStoreGovernance({
                                  storeId: st.storeId,
                                  status: st.status === 'approved' ? 'suspended' : 'approved',
                                  canPublishProducts: st.status !== 'approved',
                                  expressVerified: st.status !== 'approved',
                                })
                              }
                              className={`inline-flex items-center gap-1 px-3 py-1.5 font-bold rounded-lg cursor-pointer ${
                                st.status === 'approved'
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-[#0D5D43] text-white'
                              }`}
                            >
                              {st.status === 'approved' ? (
                                <>
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'إيقاف' : 'Suspend'}</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'اعتماد' : 'Approve'}</span>
                                </>
                              )}
                            </button>
                          )}
                          {(canApproveStores || canRemoveStores) && (
                            <button
                              type="button"
                              onClick={() => {
                                setBanTargetStore(st);
                                setBanReason(st.banReason || '');
                              }}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 font-bold rounded-lg cursor-pointer ${
                                isBanned
                                  ? 'bg-[#0D5D43] text-white'
                                  : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>
                                {isBanned
                                  ? lang === 'ar'
                                    ? 'إعادة تفعيل'
                                    : 'Reinstate'
                                  : lang === 'ar'
                                    ? 'طرد التاجر'
                                    : 'Expel'}
                              </span>
                            </button>
                          )}
                          {canRemoveStores && (
                            <button
                              type="button"
                              onClick={() => setStoreToDelete({ storeId: st.storeId, storeName: st.storeName })}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. PRODUCTS CATALOG REVIEW */}
          {section === 'products' && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-2xl font-bold text-[#16241E]">
                {lang === 'ar'
                  ? `كتالوج ومراجعة المنتجات والعروض (${filteredProducts.length})`
                  : `Products & Promo Moderation (${filteredProducts.length})`}
              </h2>
              {filteredProducts.length === 0 ? (
                <p className="text-xs text-[#5A6B63]">
                  {lang === 'ar' ? 'لا توجد منتجات منشورة من التجار حالياً.' : 'No live merchant products yet.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProducts.map((p) => {
                    const hasOffer = Boolean(p.originalPriceUSD && p.originalPriceUSD > p.priceUSD);
                    return (
                      <div
                        key={p.productId}
                        className="p-3.5 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] flex gap-3"
                      >
                        <img
                          src={p.imageUrl || HERO_IMAGE}
                          alt={p.titleAr}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0 text-xs space-y-1">
                          <div className="font-bold text-[#16241E] truncate">
                            {lang === 'ar' ? p.titleAr : p.titleEn}
                          </div>
                          <div className="text-[#5A6B63] truncate">{p.storeName}</div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#0D5D43] tabular-nums">
                              {formatMoney(p.priceUSD, currency, lang)}
                              {hasOffer && (
                                <span className="ms-1.5 line-through text-[#5A6B63] font-normal">
                                  {formatMoney(p.originalPriceUSD!, currency, lang)}
                                </span>
                              )}
                            </span>
                            <span className="text-[10px] text-[#5A6B63]">
                              {p.outOfStock ? 'Out of Stock' : `Stock: ${p.stockQty ?? 25}`}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {hasOffer && (
                              <button
                                type="button"
                                onClick={() =>
                                  void removeProductOfferByAdminOrStaff({
                                    productId: p.productId,
                                    productTitle: p.titleEn,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-md font-bold cursor-pointer"
                              >
                                <Tag className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'حذف العرض' : 'Del Offer'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void updateStoreProduct(p.productId, { active: !p.active })}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-[#DCE5DF] rounded-md cursor-pointer"
                            >
                              {p.active ? (
                                <Eye className="w-3 h-3 text-[#0D5D43]" />
                              ) : (
                                <EyeOff className="w-3 h-3 text-[#5A6B63]" />
                              )}
                              <span>{p.active ? 'Active' : 'Hidden'}</span>
                            </button>
                            {(canRemoveStores || canApproveStores) && (
                              <button
                                type="button"
                                onClick={() => void deleteStoreProduct(p.productId)}
                                className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 6. COMMISSION & FEES ENGINE */}
          {section === 'commissions' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#16241E]">
                      {lang === 'ar'
                        ? 'محرك الشرائح والعمولات الديناميكي'
                        : 'Dynamic Commission & Fees Engine'}
                    </h2>
                    <p className="text-xs text-[#5A6B63]">
                      {lang === 'ar'
                        ? 'تطبّق نسبة الشريحة على كامل قيمة الطلب المؤهلة وتُحسب تلقائياً في كشوفات المتاجر والمنصة.'
                        : 'Applies matched bracket rate across qualifying orders and auto-computes merchant & platform figures.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddTier}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'إضافة شريحة' : 'Add Tier'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={configSaving}
                      onClick={() => void handleSaveSystemConfig()}
                      className="px-4 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer disabled:opacity-60"
                    >
                      {configSaving
                        ? lang === 'ar'
                          ? 'جاري الحفظ...'
                          : 'Saving...'
                        : lang === 'ar'
                          ? 'حفظ وتطبيق الشرائح'
                          : 'Save & Publish Tiers'}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6ECE8] text-[#5A6B63]">
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'وصف الشريحة (AR)' : 'Label (AR)'}</th>
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'وصف الشريحة (EN)' : 'Label (EN)'}</th>
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'الحد الأقصى ($)' : 'Max USD'}</th>
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'رسوم العميل %' : 'Customer %'}</th>
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'عمولة المتجر %' : 'Merchant %'}</th>
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'الحالة' : 'Active'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {draftTiers.map((tier, idx) => (
                        <tr key={tier.id} className="border-b border-[#F3F6F4]">
                          <td className="py-2 px-1">
                            <input
                              type="text"
                              value={tier.labelAr}
                              onChange={(e) =>
                                setDraftTiers((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, labelAr: e.target.value } : x))
                                )
                              }
                              className="w-full px-2 py-1.5 border border-[#DCE5DF] rounded-lg bg-[#FAFCFB]"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <input
                              type="text"
                              value={tier.labelEn}
                              onChange={(e) =>
                                setDraftTiers((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, labelEn: e.target.value } : x))
                                )
                              }
                              className="w-full px-2 py-1.5 border border-[#DCE5DF] rounded-lg bg-[#FAFCFB]"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <input
                              type="number"
                              min="1"
                              value={tier.maxUSD ?? ''}
                              placeholder="∞"
                              onChange={(e) =>
                                setDraftTiers((prev) =>
                                  prev.map((x, i) =>
                                    i === idx
                                      ? {
                                          ...x,
                                          maxUSD:
                                            e.target.value.trim() === ''
                                              ? null
                                              : Number(e.target.value),
                                        }
                                      : x
                                  )
                                )
                              }
                              className="w-24 px-2 py-1.5 border border-[#DCE5DF] rounded-lg bg-[#FAFCFB] tabular-nums"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <input
                              type="number"
                              min="0"
                              max="50"
                              step="0.5"
                              value={tier.customerFeePct}
                              onChange={(e) =>
                                setDraftTiers((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, customerFeePct: Number(e.target.value) } : x
                                  )
                                )
                              }
                              className="w-20 px-2 py-1.5 border border-[#DCE5DF] rounded-lg bg-[#FAFCFB] tabular-nums"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <input
                              type="number"
                              min="0"
                              max="50"
                              step="0.5"
                              value={tier.merchantFeePct}
                              onChange={(e) =>
                                setDraftTiers((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, merchantFeePct: Number(e.target.value) } : x
                                  )
                                )
                              }
                              className="w-20 px-2 py-1.5 border border-[#DCE5DF] rounded-lg bg-[#FAFCFB] tabular-nums"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <input
                              type="checkbox"
                              checked={tier.active}
                              onChange={(e) =>
                                setDraftTiers((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, active: e.target.checked } : x))
                                )
                              }
                              className="accent-[#0D5D43]"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#E6ECE8] text-xs">
                  <span className="font-bold text-[#16241E]">
                    {lang === 'ar' ? 'أساس الاحتساب المؤهل:' : 'Qualifying Order Basis:'}
                  </span>
                  <select
                    value={draftBasis}
                    onChange={(e) =>
                      setDraftBasis(e.target.value as 'products_subtotal' | 'after_discount')
                    }
                    className="px-3 py-2 border border-[#DCE5DF] rounded-xl bg-[#FAFCFB] font-semibold"
                  >
                    <option value="products_subtotal">
                      {lang === 'ar' ? 'قيمة المنتجات قبل الخصم والتوصيل' : 'Products Subtotal (Default)'}
                    </option>
                    <option value="after_discount">
                      {lang === 'ar' ? 'قيمة المنتجات بعد خصم الكوبون' : 'Subtotal After Discount'}
                    </option>
                  </select>
                </div>
              </div>

              <div className="bg-[#EAF4EE] border border-[#0D5D43]/25 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-bold text-sm text-[#0D5D43]">
                    <Coins className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? 'حاسبة معاينة الرسوم المباشرة قبل الحفظ'
                        : 'Live Tiered Fee Preview Calculator'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span>{lang === 'ar' ? 'قيمة الطلب التجريبية ($):' : 'Test Order ($ USD):'}</span>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={previewOrderUSD}
                      onChange={(e) => setPreviewOrderUSD(e.target.value)}
                      className="w-28 px-3 py-1.5 bg-white border border-[#0D5D43]/30 rounded-lg font-bold tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white">
                    <div className="text-[#5A6B63]">{lang === 'ar' ? 'الشريحة المطبقة' : 'Matched Tier'}</div>
                    <div className="font-bold text-[#16241E] mt-1">
                      {lang === 'ar'
                        ? previewBreakdown.matchedTier.labelAr
                        : previewBreakdown.matchedTier.labelEn}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white">
                    <div className="text-[#5A6B63]">
                      {lang === 'ar' ? 'رسوم العميل' : 'Customer Fee'} ({previewBreakdown.customerFeePct}%)
                    </div>
                    <div className="font-bold text-[#16241E] mt-1 tabular-nums">
                      ${previewBreakdown.customerFeeUSD.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white">
                    <div className="text-[#5A6B63]">
                      {lang === 'ar' ? 'عمولة المتجر' : 'Merchant Fee'} ({previewBreakdown.merchantFeePct}%)
                    </div>
                    <div className="font-bold text-[#16241E] mt-1 tabular-nums">
                      ${previewBreakdown.merchantFeeUSD.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white">
                    <div className="text-[#5A6B63]">{lang === 'ar' ? 'إيراد سريانا الكلي' : 'Syriana Revenue'}</div>
                    <div className="font-bold text-[#0D5D43] mt-1 tabular-nums">
                      ${previewBreakdown.platformRevenueUSD.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white">
                    <div className="text-[#5A6B63]">{lang === 'ar' ? 'يدفع العميل / صافي المتجر' : 'Cust Pays / Merch Net'}</div>
                    <div className="font-bold text-[#16241E] mt-1 tabular-nums">
                      ${previewBreakdown.totalCustomerPaysUSD.toFixed(2)} / $
                      {previewBreakdown.merchantNetUSD.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. DOUBLE-ENTRY ACCOUNTING LEDGER */}
          {section === 'ledger' && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#16241E]">
                    {lang === 'ar'
                      ? `دفتر الأستاذ العام والقيد المزدوج (${ledgerEntries.length})`
                      : `Double-Entry General Ledger (${ledgerEntries.length})`}
                  </h2>
                  <p className="text-xs text-[#5A6B63]">
                    {lang === 'ar'
                      ? 'يشمل قيود الطلبات، إيرادات العمولات، دفعات المتاجر، والمصاريف التشغيلية. التصحيح بقيد عكسي فقط.'
                      : 'Includes orders, commissions, store payouts, and operating expenses. Corrections use Reversal Entries only.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'syriana-general-ledger.csv',
                      ['EntryID', 'DateTime', 'Type', 'DebitAccount', 'CreditAccount', 'AmountUSD', 'ReferenceID', 'Notes'],
                      ledgerEntries.map((e) => [
                        e.entryId,
                        formatTimestampDateTime(e.createdAt, 'en'),
                        e.entryType,
                        e.debitAccount,
                        e.creditAccount,
                        e.amountUSD,
                        e.referenceId,
                        e.notes || '',
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#0D5D43]" />
                  <span>{lang === 'ar' ? 'تصدير الدفتر CSV' : 'Export Ledger CSV'}</span>
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="text-[#5A6B63]">{lang === 'ar' ? 'إجمالي المدين (Debits)' : 'Total Debits'}</div>
                  <div className="text-lg font-bold text-[#16241E] tabular-nums">
                    ${ownerFinancials.totalDebitsUSD.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[#5A6B63]">{lang === 'ar' ? 'إجمالي الدائن (Credits)' : 'Total Credits'}</div>
                  <div className="text-lg font-bold text-[#16241E] tabular-nums">
                    ${ownerFinancials.totalCreditsUSD.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[#5A6B63]">{lang === 'ar' ? 'توازن ميزان المراجعة' : 'Trial Balance Check'}</div>
                  <div className="text-sm font-bold text-[#0D5D43] mt-1">
                    ✓ {lang === 'ar' ? 'متوازن (المدين = الدائن)' : 'Balanced (Debits == Credits)'}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6ECE8] text-[#5A6B63]">
                      <th className="py-2 px-2 text-start">Entry ID</th>
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'النوع' : 'Type'}</th>
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'حساب المدين' : 'Debit'}</th>
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'حساب الدائن' : 'Credit'}</th>
                      <th className="py-2 px-2 text-end">{lang === 'ar' ? 'المبلغ' : 'Amount'}</th>
                      <th className="py-2 px-2 text-end">{lang === 'ar' ? 'إجراء' : 'Action'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerEntries.map((le) => (
                      <tr key={le.entryId} className="border-b border-[#F3F6F4]">
                        <td className="py-2 px-2 font-mono-code text-[#0D5D43]">{le.entryId}</td>
                        <td className="py-2 px-2 font-mono-code text-[11px] text-[#5A6B63]">
                          {formatTimestampDateTime(le.createdAt, lang)}
                        </td>
                        <td className="py-2 px-2 font-semibold">{le.entryType}</td>
                        <td className="py-2 px-2 font-mono-code text-[11px]">{le.debitAccount}</td>
                        <td className="py-2 px-2 font-mono-code text-[11px]">{le.creditAccount}</td>
                        <td className="py-2 px-2 text-end font-bold tabular-nums">
                          ${le.amountUSD.toFixed(2)}
                        </td>
                        <td className="py-2 px-2 text-end">
                          {le.entryType !== 'reversal' && isSoleOwner && (
                            <button
                              type="button"
                              onClick={() => setReversalTarget(le)}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-md font-semibold cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'قيد عكسي' : 'Reverse'}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 8. MERCHANT SETTLEMENTS, PAYOUTS & AUTO-REMAINING BALANCES */}
          {section === 'settlements' && (
            <div className="space-y-6">
              {settlementRequests.filter((r) => r.status === 'pending').length > 0 && (
                <div className="bg-white border border-[#C89D3C] rounded-2xl p-6 space-y-3 shadow-xs">
                  <h2 className="font-display text-xl font-bold text-[#16241E]">
                    {lang === 'ar'
                      ? 'طلبات تغيير دورة التسوية بانتظار الموافقة'
                      : 'Pending Settlement Cycle Change Requests'}
                  </h2>
                  {settlementRequests
                    .filter((r) => r.status === 'pending')
                    .map((req) => (
                      <div
                        key={req.requestId}
                        className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#16241E]">{req.storeName}</div>
                          <div className="text-[#5A6B63]">
                            {lang === 'ar' ? 'الدورة المطلوبة:' : 'Requested Cycle:'}{' '}
                            <strong>{req.requestedCycle}</strong>
                            {req.note ? ` · ${req.note}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void reviewSettlementRequest({ request: req, decision: 'approved' })
                            }
                            className="px-3 py-1.5 bg-[#0D5D43] text-white font-bold rounded-lg cursor-pointer"
                          >
                            {lang === 'ar' ? 'اعتماد التغيير' : 'Approve'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void reviewSettlementRequest({ request: req, decision: 'rejected' })
                            }
                            className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 font-bold rounded-lg cursor-pointer"
                          >
                            {lang === 'ar' ? 'رفض' : 'Reject'}
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {/* Store Currency Policy Switch (SYP & USD Only / Disable USD -> SYP Only) */}
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-bold text-sm text-[#16241E]">
                    <Coins className="w-4 h-4 text-[#0D5D43]" />
                    <span>
                      {lang === 'ar'
                        ? 'عملة حسابات ودفع المتاجر (الليرة السورية والدولار فقط)'
                        : 'Store Payout Currency Policy (SYP & USD Only)'}
                    </span>
                  </div>
                  <p className="text-xs text-[#5A6B63]">
                    {sypOnly
                      ? lang === 'ar'
                        ? 'الدفع بالدولار متوقف حالياً للمتاجر — التسوية بالليرة السورية فقط.'
                        : 'USD payouts are stopped — Store accounts run in SYP only.'
                      : lang === 'ar'
                        ? 'حسابات المتاجر تُعرض وتُدفع بالليرة السورية والدولار الأمريكي معاً.'
                        : 'Store accounts operate in both SYP and USD.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min="100"
                    step="100"
                    value={draftSypRate}
                    onChange={(e) => setDraftSypRate(e.target.value)}
                    title={lang === 'ar' ? 'سعر الصرف 1$ بالليرة' : '1 USD -> SYP Rate'}
                    className="px-3 py-1.5 text-xs font-bold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl w-28 tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={savingCurrencyPolicy}
                    onClick={() => void handleQuickStoreCurrencyPolicy('both_usd_syp')}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border cursor-pointer ${
                      !sypOnly
                        ? 'bg-[#0D5D43] text-white border-[#0D5D43]'
                        : 'bg-white text-[#16241E] border-[#DCE5DF]'
                    }`}
                  >
                    {lang === 'ar' ? 'دولار + ليرة سورية' : 'USD + SYP'}
                  </button>
                  <button
                    type="button"
                    disabled={savingCurrencyPolicy}
                    onClick={() => void handleQuickStoreCurrencyPolicy('syp_only')}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border cursor-pointer ${
                      sypOnly
                        ? 'bg-amber-700 text-white border-amber-700'
                        : 'bg-amber-50 text-amber-900 border-amber-200'
                    }`}
                  >
                    {lang === 'ar' ? 'إيقاف الدولار — ليرة سورية فقط' : 'Stop USD — SYP Only'}
                  </button>
                </div>
              </div>

              {canExecutePayouts && (
                <form
                  onSubmit={handleExecutePayout}
                  className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Landmark className="w-5 h-5 text-[#0D5D43]" />
                      <h2 className="font-display text-xl font-bold text-[#16241E]">
                        {lang === 'ar'
                          ? 'دفع مستحقات متجر (ليرة سورية / دولار · خصم تلقائي)'
                          : 'Execute Store Payout (SYP / USD · Auto-Deduct)'}
                      </h2>
                    </div>
                    {selectedPayoutStoreBalance && (
                      <div className="text-xs px-3 py-1.5 rounded-lg bg-[#EAF4EE] text-[#0D5D43] font-bold tabular-nums">
                        {lang === 'ar' ? 'المتبقي لهذا المتجر:' : 'Remaining Due:'}{' '}
                        {formatStoreMoney(selectedPayoutStoreBalance.remainingUSD, 'SYP', sypRate, lang)}
                        {!sypOnly &&
                          ` (${formatStoreMoney(selectedPayoutStoreBalance.remainingUSD, 'USD', sypRate, lang)})`}{' '}
                        ·{' '}
                        {selectedPayoutStoreBalance.store.payoutMethod === 'iban'
                          ? 'IBAN'
                          : 'Sham Cash'}{' '}
                        ({selectedPayoutStoreBalance.store.payoutAccount})
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    <select
                      value={payoutStoreId}
                      onChange={(e) => setPayoutStoreId(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    >
                      {stores.map((st) => (
                        <option key={st.storeId} value={st.storeId}>
                          {st.storeName} (
                          {st.payoutMethod === 'iban' ? 'IBAN' : 'Sham Cash'})
                        </option>
                      ))}
                    </select>
                    <select
                      value={sypOnly ? 'SYP' : payoutUnit}
                      disabled={sypOnly}
                      onChange={(e) => setPayoutUnit(e.target.value as 'USD' | 'SYP')}
                      className="px-3 py-2 text-xs font-bold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl disabled:opacity-75"
                    >
                      <option value="SYP">{lang === 'ar' ? 'ليرة سورية (SYP)' : 'Syrian Pound (SYP)'}</option>
                      {!sypOnly && <option value="USD">{lang === 'ar' ? 'دولار أمريكي (USD)' : 'US Dollar (USD)'}</option>}
                    </select>
                    <input
                      type="number"
                      required
                      min="1"
                      step={payoutUnit === 'SYP' || sypOnly ? '100' : '0.5'}
                      value={payoutAmount}
                      onChange={(e) => setPayoutAmount(e.target.value)}
                      placeholder={
                        payoutUnit === 'SYP' || sypOnly
                          ? lang === 'ar'
                            ? 'المبلغ بالليرة السورية'
                            : 'Amount (SYP)'
                          : lang === 'ar'
                            ? 'المبلغ بالدولار ($)'
                            : 'Amount ($ USD)'
                      }
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl tabular-nums"
                    />
                    <input
                      type="text"
                      required
                      value={payoutRef}
                      onChange={(e) => setPayoutRef(e.target.value)}
                      placeholder={lang === 'ar' ? 'رقم المرجع / الإيصال' : 'Transfer Ref #'}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-mono-code"
                    />
                    <input
                      type="text"
                      value={payoutNotes}
                      onChange={(e) => setPayoutNotes(e.target.value)}
                      placeholder={lang === 'ar' ? 'ملاحظات التحويل' : 'Notes'}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
                  >
                    {lang === 'ar'
                      ? 'تسجيل الدفعة وخصمها تلقائياً'
                      : 'Execute & Auto-Deduct Payout'}
                  </button>
                </form>
              )}

              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
                <h2 className="font-display text-xl font-bold text-[#16241E]">
                  {lang === 'ar'
                    ? 'الأرصدة التلقائية للمتاجر (بالليرة السورية والدولار فقط)'
                    : 'Automated Store Balances (SYP & USD Only)'}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6ECE8] text-[#5A6B63]">
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'المتجر' : 'Store'}</th>
                        <th className="py-2 px-2 text-start">{lang === 'ar' ? 'طريقة الدفع' : 'Method'}</th>
                        <th className="py-2 px-2 text-end">{lang === 'ar' ? 'إجمالي المبيعات' : 'Gross'}</th>
                        <th className="py-2 px-2 text-end">{lang === 'ar' ? 'عمولة المنصة' : 'Commission'}</th>
                        <th className="py-2 px-2 text-end">{lang === 'ar' ? 'صافي التاجر' : 'Net Due'}</th>
                        <th className="py-2 px-2 text-end">{lang === 'ar' ? 'المدفوع' : 'Paid Out'}</th>
                        <th className="py-2 px-2 text-end">{lang === 'ar' ? 'المتبقي له' : 'Remaining'}</th>
                        {canExecutePayouts && <th className="py-2 px-2 text-end">{lang === 'ar' ? 'دفع' : 'Action'}</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {ownerFinancials.storeBalances.map((b) => (
                        <tr key={b.store.storeId} className="border-b border-[#F3F6F4]">
                          <td className="py-2.5 px-2 font-bold text-[#16241E]">
                            {b.store.storeName}
                            {b.lastPayout && (
                              <div className="text-[10px] text-[#5A6B63] font-normal">
                                {lang === 'ar' ? 'آخر دفعة:' : 'Last:'}{' '}
                                {formatTimestampDateTime(b.lastPayout.createdAt, lang)}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-2">
                            <span className="font-semibold">
                              {b.store.payoutMethod === 'iban'
                                ? lang === 'ar'
                                  ? 'تحويل بنكي IBAN'
                                  : 'Bank IBAN'
                                : lang === 'ar'
                                  ? 'شام كاش'
                                  : 'Sham Cash'}
                            </span>
                            <div className="font-mono-code text-[10px] text-[#5A6B63]">
                              {b.store.payoutAccount}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-end tabular-nums">
                            <div>{formatStoreMoney(b.grossUSD, 'SYP', sypRate, lang)}</div>
                            {!sypOnly && (
                              <div className="text-[10px] text-[#5A6B63]">
                                {formatStoreMoney(b.grossUSD, 'USD', sypRate, lang)}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-end tabular-nums text-amber-800">
                            <div>-{formatStoreMoney(b.commissionUSD, 'SYP', sypRate, lang)}</div>
                            {!sypOnly && (
                              <div className="text-[10px]">
                                -{formatStoreMoney(b.commissionUSD, 'USD', sypRate, lang)}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-end tabular-nums text-[#0D5D43] font-semibold">
                            <div>{formatStoreMoney(b.netEarnedUSD, 'SYP', sypRate, lang)}</div>
                            {!sypOnly && (
                              <div className="text-[10px]">
                                {formatStoreMoney(b.netEarnedUSD, 'USD', sypRate, lang)}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-end tabular-nums">
                            <div>{formatStoreMoney(b.paidUSD, 'SYP', sypRate, lang)}</div>
                            {!sypOnly && (
                              <div className="text-[10px] text-[#5A6B63]">
                                {formatStoreMoney(b.paidUSD, 'USD', sypRate, lang)}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-end tabular-nums font-bold text-[#16241E]">
                            <div>{formatStoreMoney(b.remainingUSD, 'SYP', sypRate, lang)}</div>
                            {!sypOnly && (
                              <div className="text-[10px] text-[#0D5D43]">
                                {formatStoreMoney(b.remainingUSD, 'USD', sypRate, lang)}
                              </div>
                            )}
                          </td>
                          {canExecutePayouts && (
                            <td className="py-2.5 px-2 text-end">
                              {b.remainingUSD > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayoutStoreId(b.store.storeId);
                                    const amt =
                                      payoutUnit === 'SYP' || sypOnly
                                        ? String(Math.round(b.remainingUSD * sypRate))
                                        : String(Number(b.remainingUSD.toFixed(2)));
                                    setPayoutAmount(amt);
                                  }}
                                  className="px-2.5 py-1 bg-[#0D5D43] text-white rounded-lg font-bold cursor-pointer"
                                >
                                  {lang === 'ar' ? 'تعبئة الدفع' : 'Pay'}
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Full Payouts History with Date, Time, and Payment Method (SYP / USD Only) */}
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-[#16241E]">
                    {lang === 'ar'
                      ? `سجل الدفعات والحوالات بالتاريخ والوقت (${ownerFinancials.periodPayouts.length})`
                      : `Payout History Log (${ownerFinancials.periodPayouts.length})`}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'syriana-payouts.csv',
                        ['PayoutID', 'DateTime', 'Store', 'Method', 'Account', 'Ref', 'AmountUSD', 'AmountSYP', 'ExecutedBy'],
                        ownerFinancials.periodPayouts.map((p) => [
                          p.payoutId,
                          formatTimestampDateTime(p.createdAt, 'en'),
                          p.storeName,
                          p.payoutMethod === 'iban' ? 'Bank Transfer IBAN' : 'Sham Cash',
                          p.payoutAccount,
                          p.referenceNumber,
                          p.amountUSD,
                          Math.round(p.amountUSD * sypRate),
                          p.executedByEmail,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0D5D43]" />
                    <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
                  </button>
                </div>

                {ownerFinancials.periodPayouts.length === 0 ? (
                  <p className="text-xs text-[#5A6B63] py-4 text-center">
                    {lang === 'ar' ? 'لا توجد دفعات في الفترة المحددة.' : 'No payouts in selected period.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start border-collapse">
                      <thead>
                        <tr className="border-b border-[#E6ECE8] text-[#5A6B63]">
                          <th className="py-2 px-2 text-start">{lang === 'ar' ? 'التاريخ والوقت' : 'Date & Time'}</th>
                          <th className="py-2 px-2 text-start">{lang === 'ar' ? 'المتجر' : 'Store'}</th>
                          <th className="py-2 px-2 text-start">{lang === 'ar' ? 'طريقة الدفع' : 'Method'}</th>
                          <th className="py-2 px-2 text-start">{lang === 'ar' ? 'المرجع' : 'Ref #'}</th>
                          <th className="py-2 px-2 text-end">{lang === 'ar' ? 'المبلغ' : 'Amount'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ownerFinancials.periodPayouts.map((p) => (
                          <tr key={p.payoutId} className="border-b border-[#F3F6F4]">
                            <td className="py-2 px-2 font-mono-code text-[#0D5D43]">
                              {formatTimestampDateTime(p.createdAt, lang)}
                            </td>
                            <td className="py-2 px-2 font-bold text-[#16241E]">{p.storeName}</td>
                            <td className="py-2 px-2">
                              <span className="px-2 py-0.5 rounded bg-[#EAF4EE] text-[#0D5D43] font-semibold">
                                {p.payoutMethod === 'iban'
                                  ? lang === 'ar'
                                    ? 'تحويل بنكي IBAN'
                                    : 'Bank Transfer IBAN'
                                  : lang === 'ar'
                                    ? 'شام كاش (كاش/محفظة)'
                                    : 'Sham Cash'}
                              </span>{' '}
                              <span className="font-mono-code text-[11px] text-[#5A6B63]">
                                ({p.payoutAccount})
                              </span>
                            </td>
                            <td className="py-2 px-2 font-mono-code">{p.referenceNumber}</td>
                            <td className="py-2 px-2 text-end font-bold text-[#16241E] tabular-nums">
                              <div>{formatStoreMoney(p.amountUSD, 'SYP', sypRate, lang)}</div>
                              {!sypOnly && (
                                <div className="text-[10px] font-normal text-[#5A6B63]">
                                  {formatStoreMoney(p.amountUSD, 'USD', sypRate, lang)}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 9. GEOGRAPHIC MANAGEMENT */}
          {section === 'geography' && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-2xl font-bold text-[#16241E]">
                {lang === 'ar'
                  ? 'إدارة المحافظات السورية الـ ١٤ ومناطق التوصيل'
                  : '14 Syrian Governorates & Coverage Zones'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {SYRIAN_GOVERNORATES.map((g) => {
                  const gStores = stores.filter((s) => s.governorateId === g.id).length;
                  const gOrders = ownerFinancials.periodOrders.filter((o) => o.governorateId === g.id).length;
                  return (
                    <div
                      key={g.id}
                      className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-sm text-[#16241E]">
                          <MapPin className="w-4 h-4 text-[#0D5D43]" />
                          <span>{g.name[lang]}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#EAF4EE] text-[#0D5D43] font-semibold">
                          {g.etaMinutes} min
                        </span>
                      </div>
                      <div className="text-[#5A6B63]">
                        {g.dispatchWindow[lang]} · {g.courierCount}{' '}
                        {lang === 'ar' ? 'مندوب متاح' : 'couriers'}
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-[#E6ECE8] font-semibold">
                        <span>
                          {gStores} {lang === 'ar' ? 'متجر حي' : 'live stores'}
                        </span>
                        <span className="text-[#0D5D43]">
                          {gOrders} {lang === 'ar' ? 'طلب' : 'orders'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 10. COUPONS & PROMOTIONS */}
          {section === 'coupons' && (
            <div className="space-y-5">
              <form
                onSubmit={handleSaveCoupon}
                className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs"
              >
                <h2 className="font-display text-xl font-bold text-[#16241E]">
                  {lang === 'ar' ? 'إنشاء أو تحديث كود خصم ترويجي' : 'Create / Update Promo Coupon'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="SYRIANA15"
                    className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-mono-code"
                  />
                  <input
                    type="number"
                    required
                    min="1"
                    max="80"
                    value={couponDiscount}
                    onChange={(e) => setCouponDiscount(e.target.value)}
                    placeholder={lang === 'ar' ? 'نسبة الخصم %' : 'Discount %'}
                    className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                  />
                  <input
                    type="number"
                    required
                    min="0"
                    value={couponMinOrder}
                    onChange={(e) => setCouponMinOrder(e.target.value)}
                    placeholder={lang === 'ar' ? 'الحد الأدنى ($)' : 'Min Order USD'}
                    className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
                  >
                    {lang === 'ar' ? 'حفظ الكوبون' : 'Save Coupon'}
                  </button>
                </div>
              </form>

              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-3 shadow-xs">
                <h3 className="font-display text-lg font-bold text-[#16241E]">
                  {lang === 'ar' ? `الكوبونات المسجلة (${coupons.length})` : `Active Coupons (${coupons.length})`}
                </h3>
                {coupons.map((c) => (
                  <div
                    key={c.couponId}
                    className="p-3.5 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono-code font-bold text-sm text-[#0D5D43]">
                        {c.code}
                      </span>{' '}
                      · <strong>{c.discountPct}%</strong> off · min ${c.minOrderUSD}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void createOrUpdateCoupon({
                            code: c.code,
                            discountPct: c.discountPct,
                            minOrderUSD: c.minOrderUSD,
                            active: !c.active,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                          c.active ? 'bg-[#EAF4EE] text-[#0D5D43]' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {c.active ? 'Active' : 'Paused'}
                      </button>
                      {isSoleOwner && (
                        <button
                          type="button"
                          onClick={() => void deleteCouponByOwner(c.couponId)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 11. CUSTOMERS CRM */}
          {section === 'customers' && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-2xl font-bold text-[#16241E]">
                {lang === 'ar' ? `إدارة العملاء والحسابات (${users.length})` : `Customers & Accounts CRM (${users.length})`}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6ECE8] text-[#5A6B63]">
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'الاسم' : 'Name'}</th>
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'البريد' : 'Email'}</th>
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'الدور' : 'Role'}</th>
                      <th className="py-2 px-2 text-start">{lang === 'ar' ? 'الإقامة' : 'Location'}</th>
                      <th className="py-2 px-2 text-end">{lang === 'ar' ? 'الطلبات' : 'Orders'}</th>
                      <th className="py-2 px-2 text-end">{lang === 'ar' ? 'الإنفاق' : 'Spend'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const uOrders = orders.filter((o) => o.customerUid === u.uid);
                      const spend = uOrders.reduce(
                        (s, o) => s + (o.totalChargedUSD ?? o.subtotalUSD),
                        0
                      );
                      return (
                        <tr key={u.uid} className="border-b border-[#F3F6F4]">
                          <td className="py-2 px-2 font-bold text-[#16241E]">{u.fullName}</td>
                          <td className="py-2 px-2 font-mono-code text-[11px]">{u.email}</td>
                          <td className="py-2 px-2">{u.role}</td>
                          <td className="py-2 px-2">{u.residenceLocation}</td>
                          <td className="py-2 px-2 text-end tabular-nums">{uOrders.length}</td>
                          <td className="py-2 px-2 text-end font-bold tabular-nums">
                            ${spend.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 12. CO-ADMINS & STAFF RBAC MATRIX */}
          {section === 'staff' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveStaff}
                className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#0D5D43]" />
                    <h2 className="font-display text-xl font-bold text-[#16241E]">
                      {isSoleOwner
                        ? lang === 'ar'
                          ? 'إضافة أدمنية شركاء أو موظفين وتحديد صلاحياتهم'
                          : 'Provision Co-Admins & Staff with Custom RBAC'
                        : lang === 'ar'
                          ? 'إضافة موظفين وتحديد صلاحياتهم'
                          : 'Provision Operations Staff & Permissions'}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setStaffMode('create_new')}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                      staffMode === 'create_new'
                        ? 'bg-[#0D5D43] text-white'
                        : 'bg-[#F3F6F4] text-[#42544C]'
                    }`}
                  >
                    {lang === 'ar' ? 'إنشاء حساب جديد بالبريد وكلمة المرور' : 'Create New Account'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStaffMode('promote_existing')}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                      staffMode === 'promote_existing'
                        ? 'bg-[#0D5D43] text-white'
                        : 'bg-[#F3F6F4] text-[#42544C]'
                    }`}
                  >
                    {lang === 'ar' ? 'تعيين صلاحيات لمستخدم مسجل' : 'Assign to Existing User'}
                  </button>
                </div>

                {staffErr && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                    {staffErr}
                  </div>
                )}

                {staffMode === 'create_new' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <input
                      type="text"
                      required
                      value={staffName}
                      onChange={(e) => setStaffName(e.target.value)}
                      placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="member@syrianacadeau.com"
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      dir="ltr"
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder={lang === 'ar' ? 'كلمة المرور' : 'Password'}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                    <input
                      type="tel"
                      dir="ltr"
                      value={staffPhone}
                      onChange={(e) => setStaffPhone(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    />
                    <select
                      value={staffRoleTitle}
                      onChange={(e) => applyRolePreset(e.target.value as StaffRoleTitle)}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-semibold"
                    >
                      <option value="operations">
                        {lang === 'ar' ? 'موظف عمليات ومتاجر (Staff)' : 'Operations Staff'}
                      </option>
                      <option value="finance_manager">
                        {lang === 'ar' ? 'موظف متابعة مالية (Staff)' : 'Finance Staff'}
                      </option>
                      <option value="support">
                        {lang === 'ar' ? 'موظف دعم وشكاوى (Staff)' : 'Support Staff'}
                      </option>
                      {isSoleOwner && (
                        <option value="admin">
                          {lang === 'ar' ? 'أدمن شريك بصلاحيات مخصصة (Co-Admin)' : 'Co-Admin (Executive)'}
                        </option>
                      )}
                    </select>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={selectedUserUid}
                      onChange={(e) => setSelectedUserUid(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                    >
                      <option value="">
                        {lang === 'ar' ? 'اختر مستخدماً مسجلاً...' : 'Select registered user...'}
                      </option>
                      {users.map((u) => (
                        <option key={u.uid} value={u.uid}>
                          {u.fullName} ({u.email})
                        </option>
                      ))}
                    </select>
                    <select
                      value={staffRoleTitle}
                      onChange={(e) => applyRolePreset(e.target.value as StaffRoleTitle)}
                      className="px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-semibold"
                    >
                      <option value="operations">
                        {lang === 'ar' ? 'موظف عمليات ومتاجر (Staff)' : 'Operations Staff'}
                      </option>
                      <option value="finance_manager">
                        {lang === 'ar' ? 'موظف متابعة مالية (Staff)' : 'Finance Staff'}
                      </option>
                      <option value="support">
                        {lang === 'ar' ? 'موظف دعم وشكاوى (Staff)' : 'Support Staff'}
                      </option>
                      {isSoleOwner && (
                        <option value="admin">
                          {lang === 'ar' ? 'أدمن شريك بصلاحيات مخصصة (Co-Admin)' : 'Co-Admin (Executive)'}
                        </option>
                      )}
                    </select>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="text-xs font-bold text-[#16241E]">
                    {lang === 'ar' ? 'صلاحيات التشغيل والمتاجر والطلبات:' : 'Operational Permissions:'}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {(
                      [
                        ['canAddStores', lang === 'ar' ? 'إضافة أصحاب متاجر' : 'Add Stores'],
                        ['canApproveStores', lang === 'ar' ? 'اعتماد وتعديل صلاحيات المتاجر' : 'Approve & Scope Stores'],
                        ['canRemoveStores', lang === 'ar' ? 'حذف متاجر' : 'Remove Stores'],
                        ['canMonitorOrders', lang === 'ar' ? 'مراقبة الطلبات' : 'Monitor Orders'],
                        ['canTrackDeliveries', lang === 'ar' ? 'تحديث التوصيل' : 'Track Deliveries'],
                        ['canResolveIssues', lang === 'ar' ? 'حل الشكاوى' : 'Resolve Issues'],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={permFlags[key]}
                          onChange={(e) =>
                            setPermFlags((prev) => ({ ...prev, [key]: e.target.checked }))
                          }
                          className="accent-[#0D5D43]"
                        />
                        <span className="font-semibold">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {isSoleOwner && staffRoleTitle === 'admin' && (
                  <div className="space-y-3 p-4 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25">
                    <div className="text-xs font-bold text-[#0D5D43]">
                      {lang === 'ar'
                        ? 'صلاحيات الأدمن الشريك التنفيذية (تظهر في لوحة المالك والأدمنية):'
                        : 'Executive Co-Admin Permissions (Control Room Access):'}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      {(
                        [
                          ['canViewFinancials', lang === 'ar' ? 'الاطلاع على المالية والأرباح' : 'View Financials & P&L'],
                          ['canManageExpenses', lang === 'ar' ? 'تسجيل المصاريف والرواتب' : 'Record Expenses'],
                          ['canExecutePayouts', lang === 'ar' ? 'تنفيذ دفعات المتاجر' : 'Execute Store Payouts'],
                          ['canManageCommissions', lang === 'ar' ? 'تعديل العمولات والكوبونات' : 'Manage Commissions'],
                          ['canManageStaff', lang === 'ar' ? 'إدخال وتفويض الموظفين' : 'Provision & Manage Staff'],
                        ] as const
                      ).map(([key, label]) => (
                        <label
                          key={key}
                          className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#DCE5DF] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={permFlags[key]}
                            onChange={(e) =>
                              setPermFlags((prev) => ({ ...prev, [key]: e.target.checked }))
                            }
                            className="accent-[#0D5D43]"
                          />
                          <span className="font-semibold text-[#16241E]">{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={staffBusy}
                  className="px-5 py-2.5 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {staffBusy
                    ? lang === 'ar'
                      ? 'جاري الحفظ...'
                      : 'Saving...'
                    : lang === 'ar'
                      ? 'حفظ وتفعيل الصلاحيات'
                      : 'Save & Activate Permissions'}
                </button>
              </form>

              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-3 shadow-xs">
                <h3 className="font-display text-lg font-bold text-[#16241E]">
                  {lang === 'ar'
                    ? `الأدمنية والموظفون المعتمدون (${staffList.length})`
                    : `Authorized Co-Admins & Staff (${staffList.length})`}
                </h3>
                {staffList.map((st) => {
                  const isTargetAdmin = st.roleTitle === 'admin';
                  const canModifyTarget = isSoleOwner || !isTargetAdmin;
                  return (
                    <div
                      key={st.uid}
                      className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#16241E]">{st.fullName}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isTargetAdmin
                                ? 'bg-[#C89D3C]/25 text-[#78520E]'
                                : 'bg-[#EAF4EE] text-[#0D5D43]'
                            }`}
                          >
                            {isTargetAdmin
                              ? lang === 'ar'
                                ? 'أدمن شريك (Co-Admin)'
                                : 'Co-Admin'
                              : st.roleTitle || 'operations'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              st.active
                                ? 'bg-[#EAF4EE] text-[#0D5D43]'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {st.active
                              ? lang === 'ar'
                                ? 'نشط'
                                : 'Active'
                              : lang === 'ar'
                                ? 'موقوف'
                                : 'Suspended'}
                          </span>
                        </div>
                        <div className="text-[#5A6B63]">{st.email}</div>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {st.canAddStores && <span className="px-1.5 py-0.5 rounded bg-white border border-[#DCE5DF] text-[10px]">{lang === 'ar' ? 'متاجر+' : 'AddStores'}</span>}
                          {st.canApproveStores && <span className="px-1.5 py-0.5 rounded bg-white border border-[#DCE5DF] text-[10px]">{lang === 'ar' ? 'اعتماد' : 'Approve'}</span>}
                          {st.canMonitorOrders && <span className="px-1.5 py-0.5 rounded bg-white border border-[#DCE5DF] text-[10px]">{lang === 'ar' ? 'طلبات' : 'Orders'}</span>}
                          {st.canTrackDeliveries && <span className="px-1.5 py-0.5 rounded bg-white border border-[#DCE5DF] text-[10px]">{lang === 'ar' ? 'توصيل' : 'Delivery'}</span>}
                          {st.canViewFinancials && <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] text-amber-900">{lang === 'ar' ? 'مالية P&L' : 'Financials'}</span>}
                          {st.canManageExpenses && <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] text-amber-900">{lang === 'ar' ? 'مصاريف' : 'Expenses'}</span>}
                          {st.canExecutePayouts && <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] text-amber-900">{lang === 'ar' ? 'دفعات' : 'Payouts'}</span>}
                          {st.canManageStaff && <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] text-amber-900">{lang === 'ar' ? 'إدارة موظفين' : 'ManageStaff'}</span>}
                        </div>
                      </div>
                      {canModifyTarget && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void upsertStaffPermission({
                                uid: st.uid,
                                email: st.email,
                                fullName: st.fullName,
                                roleTitle: st.roleTitle,
                                active: !st.active,
                                canAddStores: st.canAddStores,
                                canRemoveStores: st.canRemoveStores,
                                canApproveStores: st.canApproveStores,
                                canMonitorOrders: st.canMonitorOrders,
                                canResolveIssues: st.canResolveIssues,
                                canTrackDeliveries: st.canTrackDeliveries,
                                canManageStaff: st.canManageStaff,
                                canManageExpenses: st.canManageExpenses,
                                canExecutePayouts: st.canExecutePayouts,
                                canManageCommissions: st.canManageCommissions,
                                canViewFinancials: st.canViewFinancials,
                              }).then(async () => setStaffList(await fetchAllStaffPermissions()))
                            }
                            className="px-3 py-1 bg-white border border-[#DCE5DF] rounded-lg font-bold cursor-pointer"
                          >
                            {st.active
                              ? lang === 'ar'
                                ? 'تعطيل مؤقت'
                                : 'Disable'
                              : lang === 'ar'
                                ? 'تفعيل'
                                : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void removeStaffPermission(st.uid).then(async () =>
                                setStaffList(await fetchAllStaffPermissions())
                              )
                            }
                            className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg font-bold cursor-pointer"
                          >
                            {lang === 'ar' ? 'إلغاء التفويض' : 'Revoke'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 13. SUPPORT CENTER */}
          {section === 'support' && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-2xl font-bold text-[#16241E]">
                {lang === 'ar' ? `تذاكر الدعم والشكاوى (${issues.length})` : `Support Tickets (${issues.length})`}
              </h2>
              {issues.length === 0 ? (
                <p className="text-xs text-[#5A6B63]">
                  {lang === 'ar' ? 'لا توجد تذاكر دعم مفتوحة.' : 'No support tickets.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {issues.map((iss) => (
                    <div
                      key={iss.issueId}
                      className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] text-xs space-y-2"
                    >
                      <div className="flex justify-between font-bold text-[#16241E]">
                        <span>
                          {iss.subject} ({iss.orderId})
                        </span>
                        <span className="text-[#0D5D43]">{iss.status}</span>
                      </div>
                      <p className="text-[#5A6B63]">
                        {iss.reporterName}: {iss.details}
                      </p>
                      {iss.status !== 'resolved' ? (
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={issueNoteDraft[iss.issueId] ?? ''}
                            onChange={(e) =>
                              setIssueNoteDraft((p) => ({ ...p, [iss.issueId]: e.target.value }))
                            }
                            placeholder={lang === 'ar' ? 'ملاحظة الحل...' : 'Resolution note...'}
                            className="flex-1 px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void resolveIssueTicket({
                                issueId: iss.issueId,
                                status: 'resolved',
                                resolutionNote: issueNoteDraft[iss.issueId] || 'Resolved by Control Room',
                              })
                            }
                            className="px-4 py-1.5 bg-[#0D5D43] text-white font-bold rounded-lg cursor-pointer"
                          >
                            {lang === 'ar' ? 'إغلاق وحل' : 'Resolve'}
                          </button>
                        </div>
                      ) : (
                        <div className="text-[#0D5D43] font-semibold">
                          {lang === 'ar' ? 'الحل:' : 'Resolution:'} {iss.resolutionNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 14. SYSTEM CONFIGURATION */}
          {section === 'settings' && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-5 shadow-xs">
              <h2 className="font-display text-2xl font-bold text-[#16241E]">
                {lang === 'ar' ? 'إعدادات التشغيل وبوابة الدفع' : 'System & Gateway Configuration'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="flex items-center justify-between p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] cursor-pointer">
                  <div>
                    <div className="font-bold text-[#16241E]">
                      {lang === 'ar'
                        ? 'تفعيل الطلب بدون دفع للتجربة فقط (Sandbox Mode)'
                        : 'Enable Order Without Payment for Testing (Sandbox Mode)'}
                    </div>
                    <div className="text-[#5A6B63]">
                      {lang === 'ar'
                        ? 'يسمح بإرسال الطلبات مجاناً للتجربة دون إدخال بطاقة أو خصم مالي قبل ربط بوابة الدفع'
                        : 'Allows test checkout without payment or card entry until payment gateway certification'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draftSandbox}
                    onChange={(e) => setDraftSandbox(e.target.checked)}
                    className="w-4 h-4 accent-[#0D5D43]"
                  />
                </label>

                <div className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] space-y-1">
                  <div className="font-bold text-[#16241E]">
                    {lang === 'ar' ? 'الحد الأدنى لمبلغ التسوية ($)' : 'Minimum Settlement ($ USD)'}
                  </div>
                  <input
                    type="number"
                    min="0"
                    value={draftMinSettlement}
                    onChange={(e) => setDraftMinSettlement(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-lg"
                  />
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] space-y-1">
                  <div className="font-bold text-[#16241E]">
                    {lang === 'ar' ? 'يوم التسوية الأسبوعية' : 'Weekly Settlement Day'}
                  </div>
                  <select
                    value={draftWeeklyDay}
                    onChange={(e) => setDraftWeeklyDay(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-lg"
                  >
                    <option value="Sunday">Sunday</option>
                    <option value="Monday">Monday</option>
                    <option value="Wednesday">Wednesday</option>
                    <option value="Thursday">Thursday</option>
                  </select>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] space-y-1">
                  <div className="font-bold text-[#16241E]">
                    {lang === 'ar' ? 'يوم التسوية الشهرية (1–28)' : 'Monthly Settlement Date (1–28)'}
                  </div>
                  <input
                    type="number"
                    min="1"
                    max="28"
                    value={draftMonthlyDate}
                    onChange={(e) => setDraftMonthlyDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-lg"
                  />
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] space-y-1">
                  <div className="font-bold text-[#16241E]">
                    {lang === 'ar' ? 'عملة حسابات المتاجر (سوري / دولار)' : 'Store Accounting Currency Mode'}
                  </div>
                  <select
                    value={draftStoreCurrencyMode}
                    onChange={(e) => setDraftStoreCurrencyMode(e.target.value as StoreCurrencyMode)}
                    className="w-full px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-lg font-semibold"
                  >
                    <option value="both_usd_syp">
                      {lang === 'ar' ? 'الدولار الأمريكي + الليرة السورية' : 'USD + SYP'}
                    </option>
                    <option value="syp_only">
                      {lang === 'ar' ? 'إيقاف الدولار — الليرة السورية فقط' : 'Stop USD — SYP Only'}
                    </option>
                  </select>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] space-y-1">
                  <div className="font-bold text-[#16241E]">
                    {lang === 'ar' ? 'سعر صرف 1$ بالليرة السورية' : 'Store Exchange Rate (1 USD -> SYP)'}
                  </div>
                  <input
                    type="number"
                    min="100"
                    step="100"
                    value={draftSypRate}
                    onChange={(e) => setDraftSypRate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#DCE5DF] rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={configSaving}
                onClick={() => void handleSaveSystemConfig()}
                className="px-6 py-2.5 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer disabled:opacity-60"
              >
                {configSaving
                  ? lang === 'ar'
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : lang === 'ar'
                    ? 'حفظ الإعدادات في قاعدة البيانات'
                    : 'Save System Settings'}
              </button>
            </div>
          )}

          {/* 15. SECURITY & AUDIT LOGS */}
          {section === 'audit' && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#16241E]">
                    {lang === 'ar'
                      ? `سجل التدقيق الأمني الغير قابل للحذف (${auditLogs.length})`
                      : `Immutable Security Audit Logs (${auditLogs.length})`}
                  </h2>
                  <p className="text-xs text-[#5A6B63]">
                    {lang === 'ar'
                      ? 'يسجل جميع تغييرات الشرائح، المصاريف، الطلبات، الحوالات، الصلاحيات، والقيود العكسية.'
                      : 'Records all commission updates, expenses, order dispatches, RBAC changes, payouts & reversals.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'syriana-audit-logs.csv',
                      ['LogID', 'DateTime', 'Action', 'EntityType', 'EntityID', 'ActorEmail', 'Summary'],
                      auditLogs.map((l) => [
                        l.logId,
                        formatTimestampDateTime(l.createdAt, 'en'),
                        l.action,
                        l.entityType,
                        l.entityId,
                        l.actorEmail,
                        l.summary,
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#0D5D43]" />
                  <span>{lang === 'ar' ? 'تصدير السجل CSV' : 'Export Audit CSV'}</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto">
                {auditLogs.map((log) => (
                  <div
                    key={log.logId}
                    className="p-3 rounded-xl bg-[#FAFCFB] border border-[#E6ECE8] text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-code font-bold text-[#0D5D43]">{log.action}</span>
                      <span className="text-[11px] text-[#5A6B63]">
                        {formatTimestampDateTime(log.createdAt, lang)} · {log.actorEmail}
                      </span>
                    </div>
                    <div className="text-[#16241E]">{log.summary}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Ledger Reversal Modal */}
      {reversalTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReversal}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-xl font-bold text-[#16241E]">
              {lang === 'ar'
                ? `ترحيل قيد عكسي للقيد ${reversalTarget.entryId}`
                : `Post Reversal for ${reversalTarget.entryId}`}
            </h3>
            <p className="text-xs text-[#5A6B63]">
              {lang === 'ar'
                ? `سيتم إنشاء قيد عكسي متوازن بمبلغ $${reversalTarget.amountUSD.toFixed(2)} دون تعديل القيد الأصلي.`
                : `Posts an opposing balanced reversal of $${reversalTarget.amountUSD.toFixed(2)} while preserving the original entry.`}
            </p>
            <textarea
              rows={3}
              required
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              placeholder={lang === 'ar' ? 'سبب التسوية أو الاسترداد...' : 'Reversal / refund reason...'}
              className="w-full px-3 py-2 text-xs border border-[#DCE5DF] rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReversalTarget(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'ترحيل القيد العكسي' : 'Post Reversal'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Daily / Monthly / Master Financial Statement Modal */}
      {statementOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE5DF] rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6ECE8] pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#16241E]">
                  {statementStore
                    ? `${lang === 'ar' ? 'كشف حساب:' : 'Statement:'} ${statementStore.storeName}`
                    : lang === 'ar'
                      ? 'الكشف المالي والأرباح والخسائر (P&L)'
                      : 'Master Platform & P&L Financial Statement'}
                </h3>
                <p className="text-xs text-[#5A6B63]">
                  SYRIANA CADEAU · Syriana Trading – Doha, Qatar · <strong>{periodLabel}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={statementTargetStoreId}
                  onChange={(e) => setStatementTargetStoreId(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-lg"
                >
                  <option value="ALL">
                    {lang === 'ar' ? 'كامل المنصة (شامل المصاريف والربح)' : 'Full Platform P&L'}
                  </option>
                  {stores.map((st) => (
                    <option key={st.storeId} value={st.storeId}>
                      {st.storeName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0D5D43] text-white rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'طباعة' : 'Print'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatementOpen(false)}
                  className="p-1.5 text-[#5A6B63] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Summary KPIs inside statement */}
            {!statementStore ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                  <div className="text-[#5A6B63]">{lang === 'ar' ? 'مبيعات الطلبات' : 'Order Sales'}</div>
                  <div className="text-base font-bold text-[#16241E] mt-1 tabular-nums">
                    {formatMoney(ownerFinancials.grossCollectedUSD, currency, lang)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                  <div className="text-[#5A6B63]">{lang === 'ar' ? 'إيراد العمولات' : 'Commissions'}</div>
                  <div className="text-base font-bold text-[#0D5D43] mt-1 tabular-nums">
                    {formatMoney(ownerFinancials.platformRevenueUSD, currency, lang)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                  <div className="text-[#5A6B63]">{lang === 'ar' ? 'المصاريف التشغيلية' : 'Expenses'}</div>
                  <div className="text-base font-bold text-amber-700 mt-1 tabular-nums">
                    -{formatMoney(ownerFinancials.totalOperatingExpensesUSD, currency, lang)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25">
                  <div className="font-bold text-[#0D5D43]">{lang === 'ar' ? 'صافي الربح' : 'Net Profit'}</div>
                  <div className="text-base font-bold text-[#0D5D43] mt-1 tabular-nums">
                    {formatMoney(ownerFinancials.netProfitAfterExpensesUSD, currency, lang)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                  <div className="text-[#5A6B63]">{lang === 'ar' ? 'صافي الطلبات (الفترة)' : 'Net Earned (Period)'}</div>
                  <div className="text-base font-bold text-[#0D5D43] mt-1 tabular-nums">
                    {formatMoney(
                      statementOrders
                        .filter((o) => o.status !== 'rejected' && o.status !== 'pending_merchant')
                        .reduce((s, o) => s + o.merchantNetUSD, 0),
                      currency,
                      lang
                    )}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF]">
                  <div className="text-[#5A6B63]">{lang === 'ar' ? 'الدفعات المحولة (الفترة)' : 'Paid Out (Period)'}</div>
                  <div className="text-base font-bold text-[#16241E] mt-1 tabular-nums">
                    {formatMoney(
                      statementPayouts.reduce((s, p) => s + p.amountUSD, 0),
                      currency,
                      lang
                    )}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#0D5D43]/25">
                  <div className="font-bold text-[#0D5D43]">{lang === 'ar' ? 'الرصيد التراكمي المتبقي' : 'Cumulative Balance'}</div>
                  <div className="text-base font-bold text-[#0D5D43] mt-1 tabular-nums">
                    {formatMoney(
                      ownerFinancials.storeBalances.find(
                        (b) => b.store.storeId === statementStore.storeId
                      )?.remainingUSD ?? 0,
                      currency,
                      lang
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#E6ECE8] text-[#5A6B63]">
                    <th className="py-2 px-2 text-start">Order ID</th>
                    <th className="py-2 px-2 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                    <th className="py-2 px-2 text-start">{lang === 'ar' ? 'المتجر' : 'Store'}</th>
                    <th className="py-2 px-2 text-end">{lang === 'ar' ? 'المنتجات' : 'Subtotal'}</th>
                    <th className="py-2 px-2 text-end">{lang === 'ar' ? 'إيراد سريانا' : 'Platform'}</th>
                    <th className="py-2 px-2 text-end">{lang === 'ar' ? 'صافي المتجر' : 'Merchant Net'}</th>
                  </tr>
                </thead>
                <tbody>
                  {statementOrders.map((o) => (
                    <tr key={o.orderId} className="border-b border-[#F3F6F4]">
                      <td className="py-2 px-2 font-mono-code text-[#0D5D43]">{o.orderId}</td>
                      <td className="py-2 px-2 font-mono-code text-[11px] text-[#5A6B63]">
                        {formatTimestampDateTime(o.createdAt, lang)}
                      </td>
                      <td className="py-2 px-2">{o.storeName}</td>
                      <td className="py-2 px-2 text-end tabular-nums">${o.subtotalUSD.toFixed(2)}</td>
                      <td className="py-2 px-2 text-end tabular-nums text-[#0D5D43]">
                        ${o.platformFeeUSD.toFixed(2)}
                      </td>
                      <td className="py-2 px-2 text-end tabular-nums font-bold">
                        ${o.merchantNetUSD.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {/* Inspect Store Catalog Modal */}
      {inspectStore && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE5DF] rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6ECE8] pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#16241E]">
                  {lang === 'ar'
                    ? `معاينة منتجات وعروض متجر: ${inspectStore.storeName}`
                    : `Store Catalog Inspection: ${inspectStore.storeName}`}
                </h3>
                <p className="text-xs text-[#5A6B63]">
                  {inspectStore.ownerName} · {inspectStore.city} ·{' '}
                  {products.filter((p) => p.storeId === inspectStore.storeId).length}{' '}
                  {lang === 'ar' ? 'صنف' : 'items'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(canApproveStores || canRemoveStores) && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectStore;
                      setInspectStore(null);
                      setBanTargetStore(target);
                      setBanReason(target.banReason || '');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-red-50 text-red-700 border border-red-200 rounded-lg cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>
                      {inspectStore.status === 'banned'
                        ? lang === 'ar'
                          ? 'إعادة تفعيل'
                          : 'Reinstate'
                        : lang === 'ar'
                          ? 'طرد المتجر'
                          : 'Expel Store'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInspectStore(null)}
                  className="p-1.5 text-[#5A6B63] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {products.filter((p) => p.storeId === inspectStore.storeId).length === 0 ? (
              <p className="text-xs text-[#5A6B63] py-8 text-center">
                {lang === 'ar'
                  ? 'لا توجد منتجات منشورة من هذا المتجر حالياً.'
                  : 'No published items for this store yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products
                  .filter((p) => p.storeId === inspectStore.storeId)
                  .map((p) => {
                    const hasOffer = Boolean(p.originalPriceUSD && p.originalPriceUSD > p.priceUSD);
                    return (
                      <div
                        key={p.productId}
                        className="p-3.5 rounded-xl bg-[#FAFCFB] border border-[#DCE5DF] flex gap-3 text-xs"
                      >
                        <img
                          src={p.imageUrl || HERO_IMAGE}
                          alt={p.titleAr}
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 rounded-lg object-cover shrink-0 bg-[#E3EDE7]"
                        />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="font-bold text-sm text-[#16241E] truncate">
                            {lang === 'ar' ? p.titleAr : p.titleEn}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 tabular-nums">
                            <span className="font-bold text-[#0D5D43]">
                              {formatMoney(p.priceUSD, currency, lang)}
                            </span>
                            {hasOffer && (
                              <span className="line-through text-[#84958D]">
                                {formatMoney(p.originalPriceUSD!, currency, lang)}
                              </span>
                            )}
                            <span className="text-[10px] text-[#5A6B63]">
                              · {p.active ? 'Active' : 'Hidden'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {hasOffer && (
                              <button
                                type="button"
                                onClick={() =>
                                  void removeProductOfferByAdminOrStaff({
                                    productId: p.productId,
                                    productTitle: p.titleEn,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-md font-bold cursor-pointer"
                              >
                                <Tag className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'حذف العرض' : 'Remove Offer'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void updateStoreProduct(p.productId, { active: !p.active })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#DCE5DF] rounded-md font-semibold cursor-pointer"
                            >
                              {p.active ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3 text-[#0D5D43]" />}
                              <span>{p.active ? (lang === 'ar' ? 'إخفاء' : 'Hide') : (lang === 'ar' ? 'إظهار' : 'Show')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteStoreProduct(p.productId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-md font-bold cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ban / Expel Store Confirmation Modal */}
      {banTargetStore && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmBanStore}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-xl font-bold text-[#16241E]">
              {banTargetStore.status === 'banned'
                ? lang === 'ar'
                  ? `إعادة تفعيل المتجر: ${banTargetStore.storeName}`
                  : `Reinstate Store: ${banTargetStore.storeName}`
                : lang === 'ar'
                  ? `طرد المتجر من التطبيق: ${banTargetStore.storeName}`
                  : `Expel Merchant: ${banTargetStore.storeName}`}
            </h3>
            <p className="text-xs text-[#5A6B63]">
              {banTargetStore.status === 'banned'
                ? lang === 'ar'
                  ? 'سيتم رفع الحظر وإعادة تفعيل نشر المنتجات.'
                  : 'Removes ban and restores publishing access.'
                : lang === 'ar'
                  ? 'سيتم طرد التاجر فوراً وإيقاف عرض جميع منتجاته وعروضه في التطبيق.'
                  : 'Immediately bans the store and deactivates all its listed products.'}
            </p>
            {banTargetStore.status !== 'banned' && (
              <textarea
                required
                rows={3}
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder={lang === 'ar' ? 'سبب الطرد / مخالفة السياسة...' : 'Policy violation reason...'}
                className="w-full px-3 py-2 text-xs border border-[#DCE5DF] rounded-xl bg-[#FAFCFB]"
              />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBanTargetStore(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={banBusy}
                className={`px-4 py-2 text-xs font-bold text-white rounded-xl cursor-pointer ${
                  banTargetStore.status === 'banned' ? 'bg-[#0D5D43]' : 'bg-red-700'
                }`}
              >
                {banTargetStore.status === 'banned'
                  ? lang === 'ar'
                    ? 'تأكيد التفعيل'
                    : 'Confirm Reinstate'
                  : lang === 'ar'
                    ? 'تأكيد الطرد'
                    : 'Confirm Expulsion'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitEditOrder}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#E6ECE8] pb-3">
              <h3 className="font-display text-xl font-bold text-[#16241E]">
                {lang === 'ar' ? `تعديل الطلب ${editingOrder.orderId}` : `Edit Order ${editingOrder.orderId}`}
              </h3>
              <button type="button" onClick={() => setEditingOrder(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5A6B63]" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'اسم المستلم' : 'Recipient'}</span>
                <input
                  type="text"
                  required
                  value={editRecipientName}
                  onChange={(e) => setEditRecipientName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'هاتف المستلم' : 'Phone'}</span>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={editRecipientPhone}
                  onChange={(e) => setEditRecipientPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold">{lang === 'ar' ? 'العنوان' : 'Address'}</span>
                <input
                  type="text"
                  required
                  value={editRecipientAddress}
                  onChange={(e) => setEditRecipientAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'تاريخ التوصيل' : 'Date'}</span>
                <input
                  type="date"
                  value={editDeliveryDate}
                  onChange={(e) => setEditDeliveryDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'الفترة الزمنية' : 'Time Slot'}</span>
                <input
                  type="text"
                  value={editDeliveryTimeSlot}
                  onChange={(e) => setEditDeliveryTimeSlot(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'المندوب' : 'Courier'}</span>
                <input
                  type="text"
                  value={editCourier}
                  onChange={(e) => setEditCourier(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{lang === 'ar' ? 'الحالة' : 'Status'}</span>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-semibold"
                >
                  <option value="pending_merchant">pending_merchant</option>
                  <option value="accepted">accepted</option>
                  <option value="preparing">preparing</option>
                  <option value="out_for_delivery">out_for_delivery</option>
                  <option value="delivered">delivered</option>
                  <option value="rejected">rejected</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold">{lang === 'ar' ? 'ملاحظات' : 'Notes'}</span>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
              <button
                type="submit"
                disabled={orderActionBusy}
                className="px-5 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transfer Order Modal */}
      {transferOrder && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitTransferOrder}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-xl font-bold text-[#16241E]">
              {lang === 'ar'
                ? `تحويل الطلب ${transferOrder.orderId} إلى متجر آخر`
                : `Transfer Order ${transferOrder.orderId}`}
            </h3>
            <p className="text-xs text-[#5A6B63]">
              {lang === 'ar'
                ? `المتجر الحالي: ${transferOrder.storeName}`
                : `Current store: ${transferOrder.storeName}`}
            </p>
            <div className="space-y-3 text-xs">
              <select
                required
                value={transferTargetStoreId}
                onChange={(e) => setTransferTargetStoreId(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl font-semibold"
              >
                <option value="">{lang === 'ar' ? 'اختر المتجر البديل...' : 'Select target store...'}</option>
                {stores
                  .filter((s) => s.storeId !== transferOrder.storeId && s.status !== 'banned')
                  .map((st) => (
                    <option key={st.storeId} value={st.storeId}>
                      {st.storeName} — {SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang]} ({st.city})
                    </option>
                  ))}
              </select>
              <input
                type="text"
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder={lang === 'ar' ? 'سبب التحويل (اختياري)' : 'Reason (optional)'}
                className="w-full px-3 py-2 bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferOrder(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={orderActionBusy || !transferTargetStoreId}
                className="px-5 py-2 text-xs font-bold bg-[#0D5D43] text-white rounded-xl cursor-pointer disabled:opacity-50"
              >
                {lang === 'ar' ? 'تأكيد التحويل' : 'Confirm Transfer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cancel Order Modal */}
      {cancelOrderTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitCancelOrder}
            className="bg-white border border-[#DCE5DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-xl font-bold text-[#16241E]">
              {lang === 'ar'
                ? `إلغاء الطلب رقم ${cancelOrderTarget.orderId}`
                : `Cancel Order ${cancelOrderTarget.orderId}`}
            </h3>
            <textarea
              rows={3}
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={lang === 'ar' ? 'سبب إلغاء الطلب...' : 'Cancellation reason...'}
              className="w-full px-3 py-2 text-xs bg-[#F3F6F4] border border-[#DCE5DF] rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOrderTarget(null)}
                className="px-4 py-2 text-xs border border-[#DCE5DF] rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'تراجع' : 'Keep'}
              </button>
              <button
                type="submit"
                disabled={orderActionBusy}
                className="px-5 py-2 text-xs font-bold bg-red-700 text-white rounded-xl cursor-pointer"
              >
                {lang === 'ar' ? 'تأكيد الإلغاء' : 'Confirm Cancellation'}
              </button>
            </div>
          </form>
        </div>
      )}
      {storeToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#DCE5DF] space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-lg">
                ⚠️
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#16241E]">
                  {lang === 'ar' ? 'تأكيد حذف المتجر' : 'Confirm Store Deletion'}
                </h3>
                <p className="text-xs text-[#5A6B63]">
                  {lang === 'ar'
                    ? `هل أنت متأكد من حذف المتجر "${storeToDelete.storeName}" وجميع منتجاته نهائياً؟`
                    : `Are you sure you want to delete "${storeToDelete.storeName}" and all its products?`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStoreToDelete(null)}
                className="px-4 py-2 rounded-xl bg-[#F3F6F4] text-[#42544C] hover:bg-[#E3EDE7] text-xs font-bold cursor-pointer transition-all"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => void confirmDeleteStore()}
                className="px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 text-xs font-bold shadow-md cursor-pointer transition-all"
              >
                {lang === 'ar' ? 'تأكيد الحذف' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
