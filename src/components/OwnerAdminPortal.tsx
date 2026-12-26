import {
  Banknote,
  Building2,
  CheckCircle2,
  Crown,
  FileSpreadsheet,
  KeyRound,
  LogOut,
  PlusCircle,
  Printer,
  Shield,
  Store as StoreIcon,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { STORE_CATEGORY_LABELS, SYRIAN_GOVERNORATES } from '../data/catalog';
import { formatMoney } from '../data/translations';
import { isOwnerEmail, OWNER_DISPLAY_EMAIL } from '../firebase';
import { createAccountingExpense, subscribeAccountingExpenses } from '../services/accountingService';
import {
  approveStaffActivationRequest,
  createStaffAccountByOwner,
  rejectStaffActivationRequest,
  sendAccountPasswordReset,
  subscribeStaffActivationRequests,
  fetchAllAdminRecords,
  fetchAllStaffPermissions,
  fetchAllUsersForOwner,
  fetchScaleCounts,
  loginUserWithEmail,
  logoutUser,
  registerMerchantStore,
  removeStaffPermission,
  removeAdminRecord,
  clearAllNonOwnerAdminAccounts,
  removeStoreByStaffOrOwner,
  resolveIssueTicket,
  staffUpdateDeliveryTracking,
  subscribeAllOrders,
  subscribeAllPayouts,
  subscribeAllStores,
  syncPublicStoreDirectory,
  updateStoreImage,
  subscribeIssuesForStaffOrOwner,
  updateStoreGovernance,
  reassignStoresToCategory,
  renameGovernorateCity,
  upsertStaffPermission,
  subscribeAllStorePrivateFinance,
  purgeLegacyBankAccountData,
} from '../services/firestoreService';
import { ChatBoardHighManagement } from './ChatBoardHighManagement';
import { ChatBoardStoreManagement } from './ChatBoardStoreManagement';
import { CustomerChatMonitor } from './CustomerChatMonitor';
import { PlatformCatalogPanel } from './PlatformCatalogPanel';
import { PlatformContentPanel } from './PlatformContentPanel';
import { uploadImageFromDevice } from '../services/mediaService';
import {
  AppUser,
  Currency,
  GiftOrder,
  Language,
  OrderStatus,
  PayoutTransfer,
  StaffPermission,
  StorePrivateFinance,
  Store,
  StoreProduct,
  StoreCategory,
  SupportIssue,
  UserProfile,
  PlatformCatalogConfig,
  PlatformContentConfig,
  StaffActivationRequest,
  AccountingExpense,
} from '../types';

interface OwnerAdminPortalProps {
  lang: Language;
  currency: Currency;
  firebaseUser: AppUser | null;
  staffPerm: StaffPermission | null;
  onGoCustomerAuth: () => void;
  platformCatalog: PlatformCatalogConfig;
  products: StoreProduct[];
  onSavePlatformCatalog: (config: PlatformCatalogConfig) => Promise<void>;
}

type AdminTab =
  | 'overview'
  | 'chat_high_mgmt'
  | 'chat_store_mgmt'
  | 'staff'
  | 'stores'
  | 'orders'
  | 'treasury'
  | 'accounting'
  | 'governorates'
  | 'display'
  | 'designs'
  | 'security';

export function OwnerAdminPortal({
  lang,
  currency,
  firebaseUser,
  staffPerm,
  platformCatalog,
  products,
  onSavePlatformCatalog,
}: OwnerAdminPortalProps) {
  const isOwner = isOwnerEmail(firebaseUser?.email);
  const hasConsoleAccess = isOwner || Boolean(staffPerm?.active);
  const canManageCatalog = isOwner || Boolean(staffPerm?.canManageCatalog);
  const canManageTeam = isOwner || Boolean(staffPerm?.canManageTeam);
  const canManageStores = isOwner || Boolean(staffPerm?.canAddStores || staffPerm?.canApproveStores || staffPerm?.canRemoveStores);
  const canApproveStores = isOwner || Boolean(staffPerm?.canApproveStores);
  const canManageOrders = isOwner || Boolean(staffPerm?.canMonitorOrders || staffPerm?.canTrackDeliveries || staffPerm?.canResolveIssues);
  const canManageAccounting = isOwner || Boolean(staffPerm?.canManageAccounting || staffPerm?.canExecutePayouts);
  const canRecordExpenses = isOwner || Boolean(staffPerm?.canManageAccounting);
  const canAccessHighMgmt = isOwner || Boolean(staffPerm?.canAccessHighMgmtChat);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Direct Owner Auth Form State
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [scaleCounts, setScaleCounts] = useState<{
    totalUsers: number;
    totalStores: number;
    totalOrders: number;
  } | null>(null);
  const [scaleCountError, setScaleCountError] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [staffList, setStaffList] = useState<StaffPermission[]>([]);
  const [adminRecords, setAdminRecords] = useState<Array<{ uid: string; email: string }>>([]);
  const [activationRequests, setActivationRequests] = useState<StaffActivationRequest[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [storeActionMessage, setStoreActionMessage] = useState('');
  const [storeActionBusyId, setStoreActionBusyId] = useState('');
  const [storeImageBusyId, setStoreImageBusyId] = useState('');
  const [pendingStoreDelete, setPendingStoreDelete] = useState<{ storeId: string; storeName: string } | null>(null);
  const [privateFinanceByStore, setPrivateFinanceByStore] = useState<Record<string, StorePrivateFinance>>({});
  const [financeMigrationStatus, setFinanceMigrationStatus] = useState('');
  const [financeMigrationBusy, setFinanceMigrationBusy] = useState(false);
  const [orders, setOrders] = useState<GiftOrder[]>([]);
  const [payouts, setPayouts] = useState<PayoutTransfer[]>([]);
  const [expenses, setExpenses] = useState<AccountingExpense[]>([]);
  const [expenseCategory, setExpenseCategory] = useState<AccountingExpense['category']>('operations');
  const [expenseDescription, setExpenseDescription] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseReference, setExpenseReference] = useState('');
  const [expenseMessage, setExpenseMessage] = useState('');
  const [expenseBusy, setExpenseBusy] = useState(false);
  const [issues, setIssues] = useState<SupportIssue[]>([]);

  // Staff Provisioning Mode ('create_new' creates real Firebase Auth + user + permission; 'promote_existing' promotes a registered user)
  const [staffMode, setStaffMode] = useState<'create_new' | 'promote_existing'>('create_new');
  const [selectedUserUid, setSelectedUserUid] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('+963 9');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRoleType, setStaffRoleType] = useState<'employee' | 'admin' | 'manager' | 'accountant'>('employee');
  const [staffBusy, setStaffBusy] = useState(false);
  const [staffActionBusy, setStaffActionBusy] = useState(false);
  const [staffStatusMsg, setStaffStatusMsg] = useState('');
  const [staffErrorMsg, setStaffErrorMsg] = useState('');
  const [permFlags, setPermFlags] = useState({
    canAddStores: false,
    canRemoveStores: false,
    canApproveStores: false,
    canMonitorOrders: false,
    canResolveIssues: false,
    canTrackDeliveries: false,
    canManageCatalog: false,
    canManageAccounting: false,
    canExecutePayouts: false,
    canManageTeam: false,
    canAccessHighMgmtChat: false,
    canViewPayoutAccounts: false,
  });

  // Owner Direct Add & Activate Store Form
  const [showAddStoreForm, setShowAddStoreForm] = useState(false);
  const [newStoreOwnerUid, setNewStoreOwnerUid] = useState('');
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreOwnerName, setNewStoreOwnerName] = useState('');
  const [newStoreEmail, setNewStoreEmail] = useState('');
  const [newStorePhone, setNewStorePhone] = useState('+963 9');
  const [newStorePayoutMethod, setNewStorePayoutMethod] = useState<'iban' | 'sham_cash'>('sham_cash');
  const [newStorePayoutAccount, setNewStorePayoutAccount] = useState('');
  const [newStoreGovId, setNewStoreGovId] = useState(SYRIAN_GOVERNORATES[0].id);
  const [newStoreCity, setNewStoreCity] = useState(
    SYRIAN_GOVERNORATES[0].cities[0]?.ar || SYRIAN_GOVERNORATES[0].name.ar
  );
  const [newStoreCategory, setNewStoreCategory] = useState<StoreCategory | string>('gift_stores');
  const [storeFeedbackMsg, setStoreFeedbackMsg] = useState('');
  const [storeSaving, setStoreSaving] = useState(false);

  // Order courier/resolution drafts
  const [courierDraft, setCourierDraft] = useState<Record<string, string>>({});
  const [issueNoteDraft, setIssueNoteDraft] = useState<Record<string, string>>({});

  // Payout Execution Form
  const [payoutStoreId, setPayoutStoreId] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutRef, setPayoutRef] = useState('');
  const [payoutNotes, setPayoutNotes] = useState('');
  const [payoutStatusMsg, setPayoutStatusMsg] = useState('');

  // Statement Viewer
  const [statementTargetStoreId, setStatementTargetStoreId] = useState<string>('ALL');
  const [statementOpen, setStatementOpen] = useState(false);

  const selectedAddStoreGovBase = SYRIAN_GOVERNORATES.find((g) => g.id === newStoreGovId) || SYRIAN_GOVERNORATES[0];
  const selectedAddStoreGov = { ...selectedAddStoreGovBase, name: platformCatalog.governorateNames?.[selectedAddStoreGovBase.id] || selectedAddStoreGovBase.name };
  const selectedAddStoreCities =
    platformCatalog?.governorateCities?.[selectedAddStoreGov.id] || selectedAddStoreGov.cities;

  useEffect(() => {
    setNewStoreCity(selectedAddStoreCities[0]?.[lang] || selectedAddStoreGov.name[lang]);
  }, [newStoreGovId, lang, selectedAddStoreGov, selectedAddStoreCities]);

  useEffect(() => {
    if (!firebaseUser || !hasConsoleAccess) return;
    if (isOwner) {
      void fetchScaleCounts()
        .then((counts) => {
          setScaleCounts(counts);
          setScaleCountError(false);
        })
        .catch(() => {
          setScaleCounts(null);
          setScaleCountError(true);
        });
      void fetchAllUsersForOwner().then(setUsers);
      void fetchAllStaffPermissions().then(setStaffList);
      void fetchAllAdminRecords().then(setAdminRecords);
    }

    const canReadStores = isOwner || canManageStores || canManageCatalog
      || Boolean(staffPerm?.canMonitorOrders || staffPerm?.canTrackDeliveries);
    if (!canReadStores) setStores([]);
    if (!isOwner && !canManageTeam) setActivationRequests([]);
    if (!canManageOrders) setOrders([]);
    if (!isOwner && !staffPerm?.canResolveIssues) setIssues([]);
    if (!canManageAccounting) {
      setPayouts([]);
      setExpenses([]);
    }
    if (!isOwner && !staffPerm?.canViewPayoutAccounts) setPrivateFinanceByStore({});
    const unsubRequests = (isOwner || canManageTeam)
      ? subscribeStaffActivationRequests(setActivationRequests)
      : () => undefined;
    const u1 = canReadStores ? subscribeAllStores(setStores) : () => undefined;
    const u2 = canManageOrders ? subscribeAllOrders(setOrders) : () => undefined;
    const u3 = canManageAccounting ? subscribeAllPayouts(setPayouts) : () => undefined;
    const u4 = (isOwner || staffPerm?.canResolveIssues)
      ? subscribeIssuesForStaffOrOwner(setIssues)
      : () => undefined;
    const u5 = canManageAccounting ? subscribeAccountingExpenses(setExpenses) : () => undefined;
    const u6 = isOwner || staffPerm?.canViewPayoutAccounts
      ? subscribeAllStorePrivateFinance((items) => setPrivateFinanceByStore(Object.fromEntries(items.map((item) => [item.storeId, item]))))
      : () => undefined;
    return () => {
      unsubRequests();
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
    };
  }, [firebaseUser, hasConsoleAccess, isOwner, canManageTeam, canManageStores, canManageCatalog, canManageOrders, canManageAccounting, staffPerm?.canMonitorOrders, staffPerm?.canTrackDeliveries, staffPerm?.canResolveIssues, staffPerm?.canViewPayoutAccounts]);

  const handleAddExpense = async (event: React.FormEvent) => {
    event.preventDefault();
    setExpenseBusy(true);
    setExpenseMessage('');
    try {
      await createAccountingExpense({
        category: expenseCategory,
        description: expenseDescription,
        amountUSD: Number(expenseAmount),
        reference: expenseReference,
      });
      setExpenseDescription('');
      setExpenseAmount('');
      setExpenseReference('');
      setExpenseMessage(lang === 'ar' ? 'تم تسجيل المصروف.' : 'Expense recorded.');
    } catch (error) {
      setExpenseMessage(error instanceof Error ? error.message : lang === 'ar' ? 'تعذر تسجيل المصروف.' : 'Could not record expense.');
    } finally {
      setExpenseBusy(false);
    }
  };

  const treasurySummary = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'rejected');
    const totalCollectedUSD = activeOrders.reduce((s, o) => s + o.subtotalUSD, 0);
    const platformRevenueUSD = activeOrders.reduce((s, o) => s + o.platformFeeUSD, 0);
    const totalMerchantNetUSD = activeOrders.reduce((s, o) => s + o.merchantNetUSD, 0);
    const totalTransferredUSD = payouts.reduce((s, p) => s + p.amountUSD, 0);
    const remainingOwedUSD = Math.max(0, totalMerchantNetUSD - totalTransferredUSD);
    return {
      totalCollectedUSD,
      platformRevenueUSD,
      totalMerchantNetUSD,
      totalTransferredUSD,
      remainingOwedUSD,
    };
  }, [orders, payouts]);

  const storeFinancialRows = useMemo(() => {
    return stores.map((store) => {
      const storeOrders = orders.filter(
        (o) =>
          o.storeId === store.storeId &&
          ['accepted', 'preparing', 'out_for_delivery', 'delivered'].includes(o.status)
      );
      const gross = storeOrders.reduce((s, o) => s + o.subtotalUSD, 0);
      const net = storeOrders.reduce((s, o) => s + o.merchantNetUSD, 0);
      const paid = payouts
        .filter((p) => p.storeId === store.storeId)
        .reduce((s, p) => s + p.amountUSD, 0);
      return {
        store,
        orderCount: storeOrders.length,
        grossUSD: gross,
        netUSD: net,
        paidUSD: paid,
        remainingUSD: Math.max(0, net - paid),
      };
    });
  }, [stores, orders, payouts]);

  useEffect(() => {
    if (!isOwner || stores.length === 0) return;
    void syncPublicStoreDirectory(stores).catch((error) => {
      console.error('Could not synchronize the public store directory.', error);
    });
  }, [isOwner, stores]);

  const pendingStores = useMemo(() => stores.filter((s) => s.status === 'pending'), [stores]);

  const handleOwnerEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      localStorage.setItem('sc_owner_login_intent', '1');
      await loginUserWithEmail(ownerEmail || OWNER_DISPLAY_EMAIL, ownerPassword);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : lang === 'ar' ? 'بيانات الدخول غير صحيحة.' : 'Invalid owner credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Keep this permission-driven tab reset effect above all conditional returns.
  useEffect(() => {
    const canSeeActiveTab =
      activeTab === 'overview' ||
      (activeTab === 'chat_high_mgmt' && canAccessHighMgmt) ||
      (activeTab === 'chat_store_mgmt' && (canManageStores || Boolean(staffPerm?.canMonitorOrders || staffPerm?.canTrackDeliveries))) ||
      (activeTab === 'staff' && canManageTeam) ||
      (activeTab === 'stores' && canManageStores) ||
      (activeTab === 'orders' && canManageOrders) ||
      ((activeTab === 'treasury' || activeTab === 'accounting') && canManageAccounting) ||
      ((activeTab === 'governorates' || activeTab === 'display' || activeTab === 'designs') && canManageCatalog) ||
      (activeTab === 'security' && canManageTeam);
    if (!canSeeActiveTab) setActiveTab('overview');
  }, [activeTab, canAccessHighMgmt, canManageStores, canManageOrders, canManageTeam, canManageAccounting, canManageCatalog, staffPerm?.canMonitorOrders, staffPerm?.canTrackDeliveries]);

  if (!firebaseUser) {
    return (
      <section className="max-w-xl mx-auto px-6 py-12">
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="text-center space-y-2">
            <Crown className="w-11 h-11 text-[#0D5D43] mx-auto drop-shadow-xs" />
            <h1 className="font-display text-3xl font-bold text-[#141517]">
              {lang === 'ar' ? 'لوحة تحكم المالك الوحيد والأدمن' : 'Sole Owner & Super Admin Console'}
            </h1>
            <p className="text-xs sm:text-sm text-[#4B4E52]">
              {lang === 'ar'
                ? `مخصصة حصراً للمالك الوحيد (${OWNER_DISPLAY_EMAIL}) — شركة سريانا للتجارة، قطر.`
                : `Exclusively bound to Sole Owner (${OWNER_DISPLAY_EMAIL}) — Syriana Trading, Qatar.`}
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <div className="relative flex py-1 items-center">
            <div className="grow border-t border-[#DCD7CB]" />
            <span className="shrink mx-3 text-[11px] text-[#5B554E]">
              {lang === 'ar' ? 'أو عبر البريد والرقم السري' : 'Or with Email & Password'}
            </span>
            <div className="grow border-t border-[#DCD7CB]" />
          </div>

          <form onSubmit={handleOwnerEmailSignIn} className="space-y-3">
            <input
              type="email"
              required
              dir="ltr"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder={OWNER_DISPLAY_EMAIL}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#0D5D43]"
            />
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder={lang === 'ar' ? 'الرقم السري' : 'Password'}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg focus:outline-none focus:border-[#0D5D43]"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 text-sm font-semibold bg-[#141517] text-white rounded-lg hover:bg-[#26282C] cursor-pointer disabled:opacity-60"
            >
              {authLoading
                ? lang === 'ar'
                  ? 'جاري التحقق...'
                  : 'Signing In...'
                : lang === 'ar'
                  ? 'دخول المالك بالإيميل'
                  : 'Sign In with Email'}
            </button>
          </form>

          <div className="space-y-2 rounded-lg border border-[#E4E0D5] bg-[#F8F6EF] p-3 text-[11px] leading-relaxed text-[#4B4E52]">
            <p>
              {lang === 'ar'
                ? 'استخدم البريد الإلكتروني وكلمة المرور للدخول. إذا لم تكن كلمة المرور مفعّلة لحسابك، أرسل رابط تعيين كلمة مرور إلى بريد المالك.'
                : 'Sign in with your email and password. If your password is not set, send a password setup link to the owner email.'}
            </p>
            <button
              type="button"
              onClick={async () => {
                setAuthError('');
                try {
                  await sendAccountPasswordReset(ownerEmail || OWNER_DISPLAY_EMAIL);
                  setAuthError(
                    lang === 'ar'
                      ? `تم إرسال رابط تعيين كلمة المرور إلى ${ownerEmail || OWNER_DISPLAY_EMAIL}. افتحه من بريدك ثم عد وسجّل الدخول.`
                      : `Password setup link sent to ${ownerEmail || OWNER_DISPLAY_EMAIL}.`
                  );
                } catch (error) {
                  setAuthError(error instanceof Error ? error.message : 'Reset failed');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141517] px-3 py-2 text-[11px] font-bold text-white cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {lang === 'ar' ? 'إرسال رابط تعيين كلمة المرور للمالك' : 'Send owner password link'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!hasConsoleAccess) {
    return (
      <section className="max-w-xl mx-auto px-6 py-14">
        <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-8 text-center space-y-4">
          <Shield className="w-10 h-10 text-[#CE1126] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#141517]">
            {lang === 'ar' ? 'لا توجد صلاحية إدارية مفعّلة' : 'No active administration permission'}
          </h1>
          <p className="text-sm text-[#4B4E52]">
            {lang === 'ar'
              ? `هذه اللوحة متاحة للمالك أو الموظف ذي الصلاحية. الحساب الحالي: ${firebaseUser.email}`
              : `This console requires the owner or an active staff permission. Current account: ${firebaseUser.email}`}
          </p>
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#141517] text-white rounded-lg cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تسجيل الخروج والدخول بحساب المالك' : 'Sign Out & Switch Account'}</span>
          </button>
        </div>
      </section>
    );
  }

  const handleSelectExistingUser = (uid: string) => {
    setSelectedUserUid(uid);
    const found = users.find((u) => u.uid === uid);
    if (found) {
      setStaffEmail(found.email);
      setStaffName(found.fullName);
    }
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffErrorMsg('');
    setStaffStatusMsg('');
    setStaffBusy(true);
    try {
      if (staffMode === 'create_new') {
        await createStaffAccountByOwner({
          fullName: staffName,
          email: staffEmail,
          password: staffPassword,
          phone: staffPhone,
          roleType: staffRoleType,
          ...permFlags,
        });
        setStaffStatusMsg(
          lang === 'ar'
            ? `تم إنشاء حساب الموظف (${staffName}) وتفعيل صلاحياته بنجاح! يمكنه الدخول فوراً عبر الإيميل والرقم السري من خانة الموظفين.`
            : `Staff account (${staffName}) created and permissions activated!`
        );
        setStaffPassword('');
        setStaffRoleType('employee');
      } else {
        if (!selectedUserUid) {
          throw new Error(lang === 'ar' ? 'يرجى اختيار الحساب من القائمة.' : 'Select a user first.');
        }
        await upsertStaffPermission({
          uid: selectedUserUid,
          email: staffEmail.trim().toLowerCase(),
          fullName: staffName.trim(),
          active: true,
          roleType: staffRoleType,
          ...permFlags,
        });
        setStaffStatusMsg(
          lang === 'ar'
            ? `تم تفعيل ومنح صلاحيات الموظف لـ (${staffName}) بنجاح.`
            : `Staff permissions activated for ${staffName}.`
        );
      }
      const [updatedStaff, updatedUsers] = await Promise.all([
        fetchAllStaffPermissions(),
        fetchAllUsersForOwner(),
      ]);
      setStaffList(updatedStaff);
      setUsers(updatedUsers);
      setSelectedUserUid('');
      setStaffEmail('');
      setStaffName('');
      setStaffRoleType('employee');
      setPermFlags({
        canAddStores: false,
        canRemoveStores: false,
        canApproveStores: false,
        canMonitorOrders: false,
        canResolveIssues: false,
        canTrackDeliveries: false,
        canManageCatalog: false,
        canManageAccounting: false,
        canExecutePayouts: false,
        canManageTeam: false,
        canAccessHighMgmtChat: false,
        canViewPayoutAccounts: false,
      });
    } catch (err) {
      setStaffErrorMsg(err instanceof Error ? err.message : 'Failed to provision staff');
    } finally {
      setStaffBusy(false);
    }
  };

  const handleToggleStaffFlag = async (
    staff: StaffPermission,
    field: keyof Omit<StaffPermission, 'uid' | 'email' | 'fullName' | 'assignedBy' | 'updatedAt'>
  ) => {
    if (staffActionBusy) return;
    setStaffActionBusy(true);
    setStaffErrorMsg('');
    setStaffStatusMsg('');
    try {
      await upsertStaffPermission({
        uid: staff.uid,
        email: staff.email,
        fullName: staff.fullName,
        roleType: staff.roleType,
        active: field === 'active' ? !staff.active : staff.active,
        canAddStores: field === 'canAddStores' ? !staff.canAddStores : staff.canAddStores,
        canRemoveStores: field === 'canRemoveStores' ? !staff.canRemoveStores : staff.canRemoveStores,
        canApproveStores: field === 'canApproveStores' ? !staff.canApproveStores : staff.canApproveStores,
        canMonitorOrders: field === 'canMonitorOrders' ? !staff.canMonitorOrders : staff.canMonitorOrders,
        canResolveIssues: field === 'canResolveIssues' ? !staff.canResolveIssues : staff.canResolveIssues,
        canTrackDeliveries:
          field === 'canTrackDeliveries' ? !staff.canTrackDeliveries : staff.canTrackDeliveries,
        canManageCatalog:
          field === 'canManageCatalog' ? !staff.canManageCatalog : staff.canManageCatalog,
        canManageAccounting:
          field === 'canManageAccounting' ? !staff.canManageAccounting : Boolean(staff.canManageAccounting),
        canExecutePayouts:
          field === 'canExecutePayouts' ? !staff.canExecutePayouts : Boolean(staff.canExecutePayouts),
        canManageTeam:
          field === 'canManageTeam' ? !staff.canManageTeam : Boolean(staff.canManageTeam),
        canAccessHighMgmtChat:
          field === 'canAccessHighMgmtChat' ? !staff.canAccessHighMgmtChat : Boolean(staff.canAccessHighMgmtChat),
        canViewPayoutAccounts:
          field === 'canViewPayoutAccounts' ? !staff.canViewPayoutAccounts : Boolean(staff.canViewPayoutAccounts),
      });
      setStaffList(await fetchAllStaffPermissions());
      setStaffStatusMsg(lang === 'ar' ? 'تم تحديث صلاحيات الموظف.' : 'Staff permissions updated.');
    } catch (error) {
      setStaffErrorMsg(error instanceof Error ? error.message : (lang === 'ar' ? 'تعذر تحديث صلاحيات الموظف.' : 'Could not update staff permissions.'));
    } finally {
      setStaffActionBusy(false);
    }
  };

  const handleDeleteStaff = async (uid: string) => {
    if (staffActionBusy) return;
    setStaffActionBusy(true);
    setStaffErrorMsg('');
    setStaffStatusMsg('');
    try {
      await removeStaffPermission(uid);
      setStaffList(await fetchAllStaffPermissions());
      setStaffStatusMsg(lang === 'ar' ? 'تم إلغاء صلاحيات الموظف.' : 'Staff access removed.');
    } catch (error) {
      setStaffErrorMsg(error instanceof Error ? error.message : (lang === 'ar' ? 'تعذر إلغاء صلاحيات الموظف.' : 'Could not remove staff access.'));
    } finally {
      setStaffActionBusy(false);
    }
  };

  const handleDeleteAdminRecord = async (uid: string) => {
    if (staffActionBusy) return;
    setStaffActionBusy(true);
    setStaffErrorMsg('');
    setStaffStatusMsg('');
    try {
      await removeAdminRecord(uid);
      setAdminRecords(await fetchAllAdminRecords());
      setStaffStatusMsg(lang === 'ar' ? 'تمت إزالة سجل الأدمن القديم.' : 'Legacy admin record removed.');
    } catch (error) {
      setStaffErrorMsg(error instanceof Error ? error.message : (lang === 'ar' ? 'تعذرت إزالة سجل الأدمن.' : 'Could not remove admin record.'));
    } finally {
      setStaffActionBusy(false);
    }
  };

  const handleOwnerCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (storeSaving) return;
    setStoreSaving(true);
    setStoreFeedbackMsg('');
    const targetOwnerUid = newStoreOwnerUid.trim() || firebaseUser.uid;
    try {
      await registerMerchantStore({
        ownerUid: targetOwnerUid,
        storeName: newStoreName,
        ownerName: newStoreOwnerName,
        email: newStoreEmail || firebaseUser.email || OWNER_DISPLAY_EMAIL,
        phone: newStorePhone,
        governorateId: newStoreGovId,
        city: newStoreCity,
        category: newStoreCategory,
        autoApprove: true,
      });
      setStoreFeedbackMsg(
        lang === 'ar'
          ? `تمت إضافة وتفعيل متجر (${newStoreName}) مباشرة مع صلاحية النشر في الواجهة.`
          : `Store (${newStoreName}) added and immediately approved.`
      );
      setNewStoreName('');
      setNewStoreOwnerName('');
      setNewStoreEmail('');
      setNewStorePayoutAccount('');
      setShowAddStoreForm(false);
    } catch (error) {
      setStoreFeedbackMsg(error instanceof Error ? error.message : String(error));
    } finally {
      setStoreSaving(false);
    }
  };

  const handleStoreImageUpload = async (file: File | undefined, storeId: string) => {
    if (!file || storeImageBusyId) return;
    setStoreImageBusyId(storeId);
    setStoreActionMessage(lang === 'ar' ? 'جارٍ رفع صورة المتجر...' : 'Uploading store image...');
    try {
      const imageUrl = await uploadImageFromDevice(file, 'store', storeId);
      await updateStoreImage(storeId, imageUrl);
      setStoreActionMessage(lang === 'ar' ? 'تم رفع صورة المتجر وحفظها بنجاح.' : 'Store image uploaded and saved.');
    } catch (error) {
      setStoreActionMessage(error instanceof Error ? error.message : (lang === 'ar' ? 'تعذر رفع صورة المتجر.' : 'Store image upload failed.'));
    } finally {
      setStoreImageBusyId('');
    }
  };

  const handleDeleteStore = async (storeId: string, storeName: string) => {
    if (storeActionBusyId) return;
    setStoreActionBusyId(storeId);
    setStoreActionMessage(lang === 'ar' ? 'جارٍ حذف المتجر ومنتجاته...' : 'Deleting store and its products...');
    try {
      await removeStoreByStaffOrOwner(storeId);
      setPendingStoreDelete(null);
      setStoreActionMessage(lang === 'ar' ? `تم حذف متجر "${storeName}" بنجاح.` : `Store "${storeName}" was deleted successfully.`);
    } catch (error) {
      setStoreActionMessage(error instanceof Error ? error.message : (lang === 'ar' ? 'تعذر حذف المتجر. لم يتم تأكيد الحذف.' : 'Store deletion failed. The deletion was not confirmed.'));
    } finally {
      setStoreActionBusyId('');
    }
  };

  const handleExecutePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutStatusMsg(
      lang === 'ar'
        ? 'التحويلات المالية متوقفة مؤقتاً حتى ربط خدمة مالية آمنة على الخادم. لم يتم تنفيذ أي تحويل.'
        : 'Payouts are temporarily disabled until a secure server-side financial service is connected. No transfer was executed.'
    );
  };

  const tab = (key: AdminTab, label: string): { key: AdminTab; label: string } => ({ key, label });
  const tabs: Array<{ key: AdminTab; label: string }> = [
    { key: 'overview', label: lang === 'ar' ? 'نظرة شاملة (Dashboard)' : 'Overview' },
    { key: 'chat_high_mgmt', label: lang === 'ar' ? '💬 لوحة الدردشة: الإدارة العليا' : 'High Mgmt Chat' },
    { key: 'chat_store_mgmt', label: lang === 'ar' ? '🏬 لوحة الدردشة: إدارة المتاجر' : 'Store Mgmt Chat' },
    {
      key: 'staff',
      label: lang === 'ar' ? `الموظفون والصلاحيات (${staffList.length})` : `Staff (${staffList.length})`,
    },
    {
      key: 'stores',
      label:
        pendingStores.length > 0
          ? lang === 'ar'
            ? `المتاجر (${pendingStores.length} بانتظار الاعتماد)`
            : `Stores (${pendingStores.length} pending)`
          : lang === 'ar'
            ? `كافة المتاجر (${stores.length})`
            : `All Stores (${stores.length})`,
    },
    { key: 'orders', label: lang === 'ar' ? `الطلبات والمشاكل (${orders.length})` : 'Orders & Issues' },
    { key: 'treasury', label: lang === 'ar' ? 'التحويلات وكشف الحساب' : 'Treasury & Statements' },
    { key: 'accounting', label: lang === 'ar' ? '⚖️ النظام المحاسبي (Part 5)' : 'Accounting' },
    { key: 'governorates', label: lang === 'ar' ? '🗺️ المحافظات والمدن' : 'Governorates & Cities' },
    { key: 'display', label: lang === 'ar' ? '🧩 مجموعات عرض التطبيق وأقسام المتاجر' : 'App Display Groups & Store Sections' },
    { key: 'designs', label: lang === 'ar' ? '🎨 تصاميم التطبيق والعروض' : 'App Designs & Promotions' },
    { key: 'security', label: lang === 'ar' ? '🛡️ مركز الأمان (Part 7)' : 'Security Center' },
  ];

  const visibleTabs = isOwner ? tabs : tabs.filter((item) => {
    if (item.key === 'overview') return true;
    if (item.key === 'staff' || item.key === 'security') return canManageTeam;
    if (item.key === 'stores') return canManageStores;
    if (item.key === 'orders') return canManageOrders;
    if (item.key === 'treasury' || item.key === 'accounting') return canManageAccounting;
    if (item.key === 'governorates' || item.key === 'display' || item.key === 'designs') return canManageCatalog;
    if (item.key === 'chat_high_mgmt') return canAccessHighMgmt;
    if (item.key === 'chat_store_mgmt') return canManageStores || Boolean(staffPerm?.canMonitorOrders || staffPerm?.canTrackDeliveries);
    return false;
  });

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Owner Header */}
      <div className="bg-gradient-to-br from-[#073B21] via-[#0B532F] to-[#141517] text-white border-b-4 border-[#CE1126] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6EE7B7]">
            <Crown className="w-4 h-4 text-[#CE1126]" />
            <span>
              {isOwner ? (lang === 'ar' ? 'المالك الأعلى · شركة سريانا للتجارة (قطر)' : 'Platform Owner · Syriana Trading (Qatar)') : (lang === 'ar' ? 'مركز الموظفين والإدارة' : 'Staff Administration Console')}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            {firebaseUser.email || OWNER_DISPLAY_EMAIL}
          </h1>
          <p className="text-xs text-[#E9EFEA]">
            {lang === 'ar'
              ? 'صلاحية مطلقة على إضافة الموظفين وتحديد صلاحياتهم، اعتماد المتاجر، مراقبة الطلبات، تنفيذ التحويلات المالية، وكشوفات الحساب.'
              : 'Full governance over staff creation & permissions, store approvals, orders, financial payouts, and platform statements.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {canManageAccounting && <button
            type="button"
            onClick={() => {
              setStatementTargetStoreId('ALL');
              setStatementOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold bg-[#CE1126] text-white rounded-lg hover:bg-[#AD0E20] cursor-pointer shadow"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{lang === 'ar' ? 'كشف حساب التطبيق الكامل' : 'Full Platform Statement'}</span>
          </button>}
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{lang === 'ar' ? 'خروج' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {/* Pending Store Approvals Alert */}
      {canApproveStores && pendingStores.length > 0 && (
        <div className="bg-[#FCFBF8] border border-[#007A3D] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-bold text-[#007A3D]">
              {lang === 'ar'
                ? `يوجد ${pendingStores.length} متاجر جديدة بانتظار موافقتك ومنحها صلاحية النشر:`
                : `${pendingStores.length} store(s) awaiting your approval:`}
            </div>
            <div className="text-xs text-[#4B4E52]">
              {pendingStores.map((s) => s.storeName).join(' · ')}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingStores.map((st) => (
              <button
                key={st.storeId}
                type="button"
                onClick={() =>
                  void updateStoreGovernance({
                    storeId: st.storeId,
                    status: 'approved',
                    canPublishProducts: true,
                    expressVerified: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar' ? `اعتماد ${st.storeName}` : `Approve ${st.storeName}`}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#DCD7CB]">
        {visibleTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === tab.key
                ? 'bg-[#007A3D] text-white'
                : 'bg-[#FCFBF8] text-[#4B4E52] border border-[#DCD7CB] hover:text-[#141517]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs text-[#5B554E]">
                <Users className="w-4 h-4 text-[#007A3D]" />
                <span>{lang === 'ar' ? 'حسابات العملاء والتجار' : 'Registered Accounts'}</span>
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-2 tabular-nums">
                {scaleCounts ? scaleCounts.totalUsers.toLocaleString() : '—'}
              </div>
              <div className="text-[11px] text-[#7D756C] mt-1">
                {lang === 'ar' ? 'بنية قابلة للتوسع +١ مليون عميل' : 'Indexed for 1M+ scale'}
              </div>
            </div>

            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs text-[#5B554E]">
                <StoreIcon className="w-4 h-4 text-[#007A3D]" />
                <span>{lang === 'ar' ? 'المتاجر المسجلة' : 'Registered Stores'}</span>
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-2 tabular-nums">
                {scaleCounts ? scaleCounts.totalStores.toLocaleString() : '—'}
              </div>
              <div className="text-[11px] text-[#7D756C] mt-1">
                {lang === 'ar' ? 'بنية قابلة للتوسع +١٠٠ ألف متجر' : 'Indexed for 100K+ stores'}
              </div>
            </div>

            {canManageAccounting && <>
            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs text-[#5B554E]">
                <Banknote className="w-4 h-4 text-[#007A3D]" />
                <span>{lang === 'ar' ? 'قيمة الطلبات المسجلة' : 'Recorded Order Value'}</span>
              </div>
              <div className="text-2xl font-bold text-[#007A3D] mt-2 tabular-nums">
                {formatMoney(treasurySummary.totalCollectedUSD, currency, lang)}
              </div>
              <div className="text-[11px] text-[#7D756C] mt-1">
                {lang === 'ar' ? 'عمولة تقديرية غير محصلة (١٠٪): ' : 'Estimated platform fee (not collected, 10%): '}
                {formatMoney(treasurySummary.platformRevenueUSD, currency, lang)}
              </div>
            </div>

            <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs text-[#5B554E]">
                <Building2 className="w-4 h-4 text-[#CE1126]" />
                <span>{lang === 'ar' ? 'حصة المتاجر التقديرية غير المحصلة' : 'Estimated Merchant Share (not collected)'}</span>
              </div>
              <div className="text-2xl font-bold text-[#141517] mt-2 tabular-nums">
                {formatMoney(treasurySummary.remainingOwedUSD, currency, lang)}
              </div>
              <div className="text-[11px] text-[#7D756C] mt-1">
                {lang === 'ar' ? 'تحويلات مسجلة للمتاجر: ' : 'Recorded merchant transfers: '}
                {formatMoney(treasurySummary.totalTransferredUSD, currency, lang)}
              </div>
            </div>
            </>}
          </div>

          {scaleCountError && (
            <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              {lang === 'ar'
                ? 'تعذر تحميل مؤشرات الحسابات والمتاجر من Firestore. لا تعني الشرطة أن العدد صفر؛ تحقق من الاتصال والصلاحيات وحدود الاستخدام.'
                : 'Could not load account and store metrics from Firestore. A dash does not mean zero; check connectivity, permissions, and usage limits.'}
            </div>
          )}

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <div className="font-bold">{lang === 'ar' ? 'بوابة الدفع متوقفة حالياً' : 'Online payments are currently disabled'}</div>
            <p className="mt-1 text-xs leading-6">{lang === 'ar'
              ? 'الأرقام المالية أدناه تمثل قيماً وقيوداً مسجلة داخل النظام فقط، ولا تعني أن أموال العملاء تم تحصيلها. لن يتم اعتبار أي طلب مدفوع قبل ربط وسيط دفع والتحقق الخادمي.'
              : 'Financial figures below represent records in the system only; they do not mean customer funds were collected. No order is treated as paid until a payment provider is integrated and verified server-side.'}</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCD7CB] rounded-xl p-4">
              <div className="text-xs text-[#5B554E]">{lang === 'ar' ? 'إجمالي الطلبات' : 'Total Orders'}</div>
              <div className="mt-2 text-2xl font-bold tabular-nums">{orders.length.toLocaleString()}</div>
              <div className="mt-1 text-[11px] text-[#7D756C]">{lang === 'ar' ? 'كل الحالات المسجلة' : 'All recorded statuses'}</div>
            </div>
            <div className="bg-white border border-[#DCD7CB] rounded-xl p-4">
              <div className="text-xs text-[#5B554E]">{lang === 'ar' ? 'طلبات بانتظار المتجر' : 'Awaiting Merchant'}</div>
              <div className="mt-2 text-2xl font-bold tabular-nums">{orders.filter((o) => o.status === 'pending_merchant').length.toLocaleString()}</div>
              <div className="mt-1 text-[11px] text-[#7D756C]">{lang === 'ar' ? 'تحتاج قبولاً أو رفضاً' : 'Need acceptance or rejection'}</div>
            </div>
            <div className="bg-white border border-[#DCD7CB] rounded-xl p-4">
              <div className="text-xs text-[#5B554E]">{lang === 'ar' ? 'متاجر بانتظار الموافقة' : 'Stores Awaiting Approval'}</div>
              <div className="mt-2 text-2xl font-bold tabular-nums">{pendingStores.length.toLocaleString()}</div>
              <div className="mt-1 text-[11px] text-[#7D756C]">{lang === 'ar' ? 'طلبات تسجيل المتاجر' : 'Store registration requests'}</div>
            </div>
            <div className="bg-white border border-[#DCD7CB] rounded-xl p-4">
              <div className="text-xs text-[#5B554E]">{lang === 'ar' ? 'الشكاوى المفتوحة' : 'Open Support Issues'}</div>
              <div className="mt-2 text-2xl font-bold tabular-nums">{issues.filter((issue) => issue.status !== 'resolved').length.toLocaleString()}</div>
              <div className="mt-1 text-[11px] text-[#7D756C]">{lang === 'ar' ? 'تحتاج متابعة الفريق' : 'Require team follow-up'}</div>
            </div>
          </div>

          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-xl font-bold text-[#141517]">{lang === 'ar' ? 'ملخص التشغيل' : 'Operations Snapshot'}</h2>
              <span className="text-[11px] text-[#7D756C]">{lang === 'ar' ? 'بيانات مباشرة حسب صلاحيات حسابك' : 'Live data within your account permissions'}</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              {[
                { label: lang === 'ar' ? 'طلبات قيد التجهيز' : 'Preparing', value: orders.filter((o) => o.status === 'preparing').length },
                { label: lang === 'ar' ? 'طلبات مع المتجر للتسليم' : 'Out for Delivery', value: orders.filter((o) => o.status === 'out_for_delivery').length },
                { label: lang === 'ar' ? 'طلبات مكتملة' : 'Delivered', value: orders.filter((o) => o.status === 'delivered').length },
                { label: lang === 'ar' ? 'تحويلات مسجلة' : 'Recorded Payouts', value: payouts.length },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-[#E5E0D5] bg-white p-3">
                  <div className="text-[#5B554E]">{item.label}</div>
                  <div className="mt-2 text-xl font-bold tabular-nums text-[#0D5D43]">{item.value.toLocaleString()}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => setActiveTab('orders')} className="rounded-lg bg-[#0D5D43] px-4 py-2 text-xs font-semibold text-white">{lang === 'ar' ? 'فتح إدارة الطلبات' : 'Open Orders'}</button>
              <button type="button" onClick={() => setActiveTab('stores')} className="rounded-lg border border-[#DCD7CB] bg-white px-4 py-2 text-xs font-semibold">{lang === 'ar' ? 'إدارة المتاجر' : 'Manage Stores'}</button>
              <button type="button" onClick={() => setActiveTab('accounting')} className="rounded-lg border border-[#DCD7CB] bg-white px-4 py-2 text-xs font-semibold">{lang === 'ar' ? 'لوحة المحاسبة' : 'Accounting'}</button>
              <button type="button" onClick={() => setActiveTab('staff')} className="rounded-lg border border-[#DCD7CB] bg-white px-4 py-2 text-xs font-semibold">{lang === 'ar' ? 'الموظفون والصلاحيات' : 'Staff & Permissions'}</button>
            </div>
          </div>

          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6">
            <h2 className="font-display text-xl font-bold text-[#141517] mb-4">
              {lang === 'ar' ? 'المستخدمون المسجلون حديثاً' : 'Recent Registered Accounts'}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="border-b border-[#DCD7CB] text-[#5B554E]">
                  <tr>
                    <th className="py-2 text-start">{lang === 'ar' ? 'الاسم' : 'Name'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'البريد' : 'Email'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'مكان الإقامة' : 'Residence'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'الدور' : 'Role'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'إجراء سريع' : 'Quick Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE7DF]">
                  {users.slice(0, 20).map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 font-medium text-[#141517]">{u.fullName}</td>
                      <td className="py-2.5" dir="ltr">
                        {u.email}
                      </td>
                      <td className="py-2.5">{u.residenceLocation}</td>
                      <td className="py-2.5 font-semibold text-[#007A3D]">{u.role}</td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('staff');
                            setStaffMode('promote_existing');
                            handleSelectExistingUser(u.uid);
                          }}
                          className="text-[#007A3D] font-semibold hover:underline cursor-pointer"
                        >
                          {lang === 'ar' ? 'منح صلاحية موظف' : 'Assign as Staff'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STAFF & GRANULAR PERMISSIONS */}
      {activeTab === 'staff' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveStaff}
            className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#141517]">
                  {lang === 'ar'
                    ? 'إضافة موظف وتحديد صلاحياته'
                    : 'Create Staff Account & Assign Permissions'}
                </h2>
                <p className="text-xs text-[#4B4E52] mt-1">
                  {lang === 'ar'
                    ? 'جميع الصلاحيات غير مفعلة افتراضياً؛ فعّل فقط الصلاحيات التي تريد منحها لهذا الموظف قبل الحفظ.'
                    : 'All permissions are disabled by default. Enable only the permissions this staff member needs before saving.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#EAE7DF] rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setStaffMode('create_new')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 font-semibold rounded-md cursor-pointer ${
                    staffMode === 'create_new' ? 'bg-[#007A3D] text-white' : 'text-[#4B4E52]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'إنشاء موظف جديد' : 'Create New Staff'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStaffMode('promote_existing')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 font-semibold rounded-md cursor-pointer ${
                    staffMode === 'promote_existing' ? 'bg-[#007A3D] text-white' : 'text-[#4B4E52]'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'من الحسابات المسجلة' : 'Existing User'}</span>
                </button>
              </div>
            </div>

            {staffStatusMsg && (
              <div className="p-3.5 rounded-lg bg-[#EAF4EE] border border-[#007A3D]/40 text-xs font-medium text-[#073B21]">
                {staffStatusMsg}
              </div>
            )}
            {staffErrorMsg && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {staffErrorMsg}
              </div>
            )}

            {staffMode === 'create_new' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم الموظف الكامل' : 'Staff Full Name'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder={lang === 'ar' ? 'إيميل الموظف' : 'Staff Email'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  placeholder="+963 9..."
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  dir="ltr"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder={lang === 'ar' ? 'كلمة السر للموظف (٦+ أحرف)' : 'Staff Password (6+ chars)'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  required
                  value={selectedUserUid}
                  onChange={(e) => handleSelectExistingUser(e.target.value)}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                >
                  <option value="">
                    {lang === 'ar' ? 'اختر حساباً مسجلاً لترقيته موظفاً...' : 'Select Registered Account...'}
                  </option>
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.fullName} — {u.email}
                    </option>
                  ))}
                </select>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder={lang === 'ar' ? 'إيميل الموظف' : 'Staff Email'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم الموظف' : 'Staff Name'}
                  className="px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
                />
              </div>
            )}

            <select
              value={staffRoleType}
              onChange={(e) => setStaffRoleType(e.target.value as 'employee' | 'admin' | 'manager' | 'accountant')}
              className="w-full sm:w-72 px-3.5 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
            >
              <option value="employee">{lang === 'ar' ? 'موظف' : 'Employee'}</option>
              <option value="admin">{lang === 'ar' ? 'أدمن' : 'Admin'}</option>
              <option value="manager">{lang === 'ar' ? 'مدير' : 'Manager'}</option>
              <option value="accountant">{lang === 'ar' ? 'محاسب' : 'Accountant'}</option>
            </select>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              {(
                [
                  ['canAddStores', lang === 'ar' ? 'إضافة متاجر' : 'Add Stores'],
                  ['canApproveStores', lang === 'ar' ? 'صلاحيات للمتاجر' : 'Store Perms'],
                  ['canRemoveStores', lang === 'ar' ? 'إزالة متاجر' : 'Remove Stores'],
                  ['canMonitorOrders', lang === 'ar' ? 'مراقبة الطلبات' : 'Monitor Orders'],
                  ['canTrackDeliveries', lang === 'ar' ? 'تتبع التسليم' : 'Track Delivery'],
                  ['canResolveIssues', lang === 'ar' ? 'حل المشاكل' : 'Resolve Issues'],
                          ['canManageCatalog', lang === 'ar' ? 'إدارة المحافظات والأقسام' : 'Manage Catalog'],
                          ['canManageAccounting', lang === 'ar' ? 'إدارة الحسابات' : 'Accounting'],
                          ['canExecutePayouts', lang === 'ar' ? 'تنفيذ التحويلات' : 'Payouts'],
                          ['canManageTeam', lang === 'ar' ? 'إدارة الفريق' : 'Manage Team'],
                          ['canAccessHighMgmtChat', lang === 'ar' ? 'دردشة الإدارة العليا' : 'High Mgmt Chat'],
                          ['canViewPayoutAccounts', lang === 'ar' ? 'الاطلاع على الحسابات البنكية للمتاجر' : 'View Store Bank Accounts'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                    permFlags[key]
                      ? 'border-[#007A3D] bg-[#EAF4EE] text-[#073B21] font-semibold'
                      : 'border-[#DCD7CB] bg-[#F4F2EC] text-[#4B4E52]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={permFlags[key]}
                    onChange={() =>
                      setPermFlags((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className="accent-[#007A3D]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <button
              type="submit"
              disabled={staffBusy}
              className="px-6 py-2.5 text-xs sm:text-sm font-bold bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] cursor-pointer disabled:opacity-60"
            >
              {staffBusy
                ? lang === 'ar'
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : staffMode === 'create_new'
                  ? lang === 'ar'
                    ? 'إنشاء حساب الموظف وتفعيل الصلاحيات'
                    : 'Create Staff & Activate Permissions'
                  : lang === 'ar'
                    ? 'حفظ ومنح صلاحية الموظف'
                    : 'Save Staff Permissions'}
            </button>
          </form>

          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-bold text-[#141517]">
                  {lang === 'ar' ? 'طلبات تفعيل حسابات الموظفين' : 'Staff activation requests'}
                </h3>
                <p className="text-xs text-[#5B554E] mt-1">
                  {lang === 'ar'
                    ? 'الموظف ينشئ حسابه بنفسه من التطبيق ثم يرسل طلب تفعيل، وبموافقتك هنا يستطيع الدخول بالبريد وكلمة المرور.'
                    : 'An employee creates their own account in the app, sends an activation request, and can sign in with email and password once you approve it here.'}
                </p>
              </div>
              <span className="rounded-full bg-[#EAF4EE] px-3 py-1 text-[11px] font-bold text-[#007A3D] tabular-nums">
                {activationRequests.filter((request) => request.status === 'pending').length}{' '}
                {lang === 'ar' ? 'بانتظار الموافقة' : 'pending'}
              </span>
            </div>
            {activationRequests.filter((request) => request.status === 'pending').length === 0 ? (
              <p className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'لا توجد طلبات تفعيل جديدة.' : 'No new activation requests.'}
              </p>
            ) : (
              <div className="divide-y divide-[#EAE7DF]">
                {activationRequests
                  .filter((request) => request.status === 'pending')
                  .map((request) => (
                    <div
                      key={request.email}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div className="text-xs">
                        <div className="font-semibold text-sm text-[#141517]">
                          {request.fullName || request.email}
                        </div>
                        <div className="text-[#5B554E]" dir="ltr">
                          {request.email} {request.phone ? `· ${request.phone}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await approveStaffActivationRequest(request, request.requestedRole || 'employee');
                              setStaffList(await fetchAllStaffPermissions());
                              setStaffStatusMsg(
                                lang === 'ar'
                                  ? `تم تفعيل حساب ${request.email}. يمكنه الدخول الآن بالبريد وكلمة المرور.`
                                  : `${request.email} activated and can sign in now.`
                              );
                            } catch (error) {
                              setStaffErrorMsg(error instanceof Error ? error.message : 'Approval failed');
                            }
                          }}
                          className="rounded bg-[#007A3D] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          {lang === 'ar' ? 'تفعيل' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await rejectStaffActivationRequest(request);
                            } catch (error) {
                              setStaffErrorMsg(error instanceof Error ? error.message : 'Rejection failed');
                            }
                          }}
                          className="rounded bg-red-50 px-3 py-1.5 text-xs font-bold text-[#CE1126] cursor-pointer"
                        >
                          {lang === 'ar' ? 'رفض' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            {isOwner && (
              <div className="rounded-lg border border-red-300 bg-red-50 p-4 space-y-2">
                <h3 className="font-bold text-sm text-red-900">{lang === 'ar' ? 'تنظيف حسابات الإدارة غير حساب المالك' : 'Clear non-owner administration accounts'}</h3>
                <p className="text-xs text-red-900">{lang === 'ar' ? 'يزيل جميع سجلات صلاحيات الموظفين والأدمن غير المالك، ويحوّل ملفات المستخدمين ذات دور الإدارة إلى عميل. لا يمس حساب المالك أو حسابات التجار والعملاء أو المتاجر أو الطلبات أو السجلات المالية. لا يحذف هويات تسجيل الدخول من Firebase Authentication.' : 'Removes every non-owner staff/admin permission record and demotes admin-role profiles to customer. Preserves the owner, merchants, customers, stores, orders and financial records. Firebase Authentication identities are not deleted.'}</p>
                <button type="button" disabled={staffBusy} onClick={async () => {
                  if (!window.confirm(lang === 'ar' ? 'تأكيد إزالة جميع صلاحيات حسابات الإدارة غير حساب المالك؟ سيبقى حساب المالك وحده بصلاحيات الإدارة.' : 'Confirm removing all non-owner administrative access? The owner account will be preserved.')) return;
                  setStaffBusy(true);
                  setStaffErrorMsg('');
                  setStaffStatusMsg('');
                  try {
                    const result = await clearAllNonOwnerAdminAccounts();
                    const [updatedStaff, updatedUsers, updatedAdmins] = await Promise.all([
                      fetchAllStaffPermissions(), fetchAllUsersForOwner(), fetchAllAdminRecords(),
                    ]);
                    setStaffList(updatedStaff);
                    setUsers(updatedUsers);
                    setAdminRecords(updatedAdmins);
                    setStaffStatusMsg(lang === 'ar'
                      ? `اكتمل التنظيف: إزالة ${result.staff} سجل موظف و${result.admins} سجل أدمن، وتحويل ${result.demotedUsers} ملف إدارة إلى عميل. بقي حساب المالك.`
                      : `Cleanup complete: removed ${result.staff} staff records and ${result.admins} admin records; demoted ${result.demotedUsers} profiles. Owner preserved.`);
                  } catch (error) {
                    setStaffErrorMsg(error instanceof Error ? error.message : 'Administrative cleanup failed');
                  } finally {
                    setStaffBusy(false);
                  }
                }} className="px-3 py-2 rounded bg-red-700 text-white text-xs font-bold disabled:opacity-50">
                  {staffBusy ? (lang === 'ar' ? 'جارٍ التنظيف...' : 'Cleaning...') : (lang === 'ar' ? 'إزالة جميع حسابات الإدارة غير المالك' : 'Remove all non-owner admin access')}
                </button>
              </div>
            )}
            {adminRecords.filter((record) => !isOwnerEmail(record.email)).length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-2">
                <h3 className="font-bold text-sm text-amber-900">{lang === 'ar' ? 'سجلات أدمن قديمة قابلة للإزالة' : 'Legacy admin records'}</h3>
                {adminRecords.filter((record) => !isOwnerEmail(record.email)).map((record) => (
                  <div key={record.uid} className="flex items-center justify-between gap-3 text-xs">
                    <span dir="ltr">{record.email || record.uid}</span>
                    <button type="button" disabled={staffActionBusy} onClick={() => void handleDeleteAdminRecord(record.uid)} className="px-2.5 py-1 rounded bg-red-100 text-red-800 font-semibold cursor-pointer disabled:opacity-50">{lang === 'ar' ? 'إزالة' : 'Remove'}</button>
                  </div>
                ))}
              </div>
            )}
            <h3 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar' ? 'الموظفون الحاليون وصلاحياتهم' : 'Active Staff Matrix'}
            </h3>
            {staffList.length === 0 ? (
              <p className="text-xs text-[#5B554E]">
                {lang === 'ar' ? 'لم يتم تعيين موظفين بعد.' : 'No staff assigned yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[#EAE7DF]">
                {staffList.map((st) => (
                  <div key={st.uid} className="py-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm text-[#141517]">
                          {st.fullName}
                        </span>{' '}
                        <span className="text-xs text-[#5B554E]" dir="ltr">
                          ({st.email}) · {st.roleType || (lang === 'ar' ? 'موظف' : 'Employee')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={staffActionBusy}
                          onClick={() => void handleToggleStaffFlag(st, 'active')}
                          className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                            st.active
                              ? 'bg-[#EAF4EE] text-[#007A3D]'
                              : 'bg-red-50 text-[#CE1126]'
                          }`}
                        >
                          {st.active
                            ? lang === 'ar'
                              ? 'حساب نشط'
                              : 'Active'
                            : lang === 'ar'
                              ? 'معطل'
                              : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await sendAccountPasswordReset(st.email);
                              setStaffStatusMsg(
                                lang === 'ar'
                                  ? `تم إرسال رابط تعيين كلمة المرور إلى ${st.email}.`
                                  : `Password reset link sent to ${st.email}.`
                              );
                            } catch (error) {
                              setStaffErrorMsg(error instanceof Error ? error.message : 'Reset failed');
                            }
                          }}
                          className="px-2.5 py-1 text-xs font-semibold rounded bg-[#F1F0EC] text-[#33463E] cursor-pointer"
                          title={lang === 'ar' ? 'إرسال رابط كلمة مرور للموظف' : 'Send password reset'}
                        >
                          {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                        </button>
                        <button
                          type="button"
                          disabled={staffActionBusy}
                          onClick={() => void handleDeleteStaff(st.uid)}
                          className="p-1.5 text-[#CE1126] hover:bg-red-50 rounded cursor-pointer disabled:opacity-50"
                          title={lang === 'ar' ? 'إلغاء صلاحيات الموظف' : 'Remove Staff'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {(
                        [
                          ['canAddStores', lang === 'ar' ? 'إضافة متاجر' : 'Add Stores'],
                          ['canApproveStores', lang === 'ar' ? 'صلاحيات المتاجر' : 'Store Perms'],
                          ['canRemoveStores', lang === 'ar' ? 'إزالة متاجر' : 'Remove Stores'],
                          ['canMonitorOrders', lang === 'ar' ? 'مراقبة الطلبات' : 'Monitor Orders'],
                          ['canTrackDeliveries', lang === 'ar' ? 'تتبع التسليم' : 'Track Delivery'],
                          ['canResolveIssues', lang === 'ar' ? 'حل المشاكل' : 'Resolve Issues'],
                          ['canManageCatalog', lang === 'ar' ? 'إدارة الكتالوج' : 'Catalog'],
                          ['canManageAccounting', lang === 'ar' ? 'الحسابات' : 'Accounting'],
                          ['canExecutePayouts', lang === 'ar' ? 'التحويلات' : 'Payouts'],
                          ['canManageTeam', lang === 'ar' ? 'إدارة الفريق' : 'Manage Team'],
                          ['canAccessHighMgmtChat', lang === 'ar' ? 'دردشة الإدارة العليا' : 'High Chat'],
                          ['canViewPayoutAccounts', lang === 'ar' ? 'عرض الحساب البنكي للمتاجر' : 'View Store Bank Accounts'],
                        ] as const
                      ).map(([field, label]) => (
                        <button
                          key={field}
                          type="button"
                          onClick={() => void handleToggleStaffFlag(st, field)}
                          className={`px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                            st[field]
                              ? 'bg-[#007A3D] text-white border-[#007A3D]'
                              : 'bg-[#F4F2EC] text-[#7D756C] border-[#DCD7CB]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: STORES GOVERNANCE + DIRECT STORE ADD */}
      {activeTab === 'stores' && (
        <div className="space-y-6">
          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-[#141517]">
                {lang === 'ar' ? `إدارة كافة المتاجر (${stores.length})` : `All Stores (${stores.length})`}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddStoreForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#007A3D] text-white rounded-lg cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>
                  {lang === 'ar' ? 'إضافة وتفعيل متجر مباشر' : 'Add & Activate Store'}
                </span>
              </button>
            </div>

            {storeFeedbackMsg && (
              <div className="p-3 rounded-lg bg-[#EAF4EE] border border-[#007A3D]/40 text-xs text-[#073B21]">
                {storeFeedbackMsg}
              </div>
            )}

            {showAddStoreForm && (
              <form
                onSubmit={handleOwnerCreateStore}
                className="p-5 rounded-xl bg-[#F4F2EC] border border-[#CBC5B7] space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={newStoreName}
                    onChange={(e) => setNewStoreName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم المتجر' : 'Store Name'}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={newStoreOwnerName}
                    onChange={(e) => setNewStoreOwnerName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم صاحب المتجر' : 'Owner Full Name'}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  />
                  <select
                    value={newStoreOwnerUid}
                    onChange={(e) => {
                      const uid = e.target.value;
                      setNewStoreOwnerUid(uid);
                      const found = users.find((u) => u.uid === uid);
                      if (found) {
                        setNewStoreOwnerName(found.fullName);
                        setNewStoreEmail(found.email);
                        setNewStorePhone(found.phone);
                      }
                    }}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  >
                    <option value="">
                      {lang === 'ar' ? 'ربط بحساب الإدارة أو اختر تاجراً...' : 'Bind to Merchant User (Optional)'}
                    </option>
                    {users.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.fullName} ({u.email})
                      </option>
                    ))}
                  </select>
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={newStoreEmail}
                    onChange={(e) => setNewStoreEmail(e.target.value)}
                    placeholder={lang === 'ar' ? 'إيميل المتجر' : 'Store Email'}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  />
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={newStorePhone}
                    onChange={(e) => setNewStorePhone(e.target.value)}
                    placeholder="+963 9..."
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  />
                  <p className="text-xs text-amber-800">{lang === 'ar' ? 'لن يتم تسجيل أو اعتماد أي حساب بنكي حالياً. ستتم إضافة بيانات التحويل لاحقاً بعد التحقق منها.' : 'No payout account is collected or activated now. Verified payout details can be added later.'}</p>
                  <select
                    value={newStoreGovId}
                    onChange={(e) => setNewStoreGovId(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  >
                    {SYRIAN_GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name[lang]}
                      </option>
                    ))}
                  </select>
                  {selectedAddStoreCities.length > 0 ? (
                    <select
                      value={newStoreCity}
                      onChange={(e) => setNewStoreCity(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                    >
                      {selectedAddStoreCities.map((c) => (
                        <option key={c.en} value={c[lang]}>
                          {c[lang]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={newStoreCity}
                      onChange={(e) => setNewStoreCity(e.target.value)}
                      placeholder={lang === 'ar' ? 'دمشق (أو الحي)' : 'Damascus / District'}
                      className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                    />
                  )}
                  <select
                    value={newStoreCategory}
                    onChange={(e) => setNewStoreCategory(e.target.value as StoreCategory)}
                    className="px-3 py-2 text-sm bg-white border border-[#CBC5B7] rounded-lg"
                  >
                    {[
                      ...Object.keys(STORE_CATEGORY_LABELS).map((id) => ({ id, label: platformCatalog?.categoryLabels?.[id]?.[lang] || STORE_CATEGORY_LABELS[id][lang] })),
                      ...(platformCatalog?.customCategories || []).map((item) => ({ id: item.id, label: item.label[lang] })),
                    ].filter((item) => !(platformCatalog?.hiddenCategoryIds || []).includes(item.id)).map((item) => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={storeSaving}
                  className="px-5 py-2.5 text-xs font-bold bg-[#007A3D] text-white rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {storeSaving ? (lang === 'ar' ? 'جارٍ الحفظ...' : 'Saving...') : lang === 'ar' ? 'حفظ وتفعيل المتجر فوراً' : 'Create & Approve Store'}
                </button>
              </form>
            )}

            {storeActionMessage && <div role="status" aria-live="polite" className="mb-3 rounded-lg border border-[#C6DDD1] bg-[#EAF4EE] p-3 text-xs font-semibold text-[#073B21]">{storeActionMessage}</div>}
            <div dir="ltr" className="grid gap-4 xl:grid-cols-2">
              <section dir={lang === 'ar' ? 'rtl' : 'ltr'} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                <h3 className="mb-2 font-bold text-sm text-amber-900">{lang === 'ar' ? `متاجر بانتظار الاعتماد (${pendingStores.length})` : `Pending approval (${pendingStores.length})`}</h3>
                <div className="divide-y divide-[#EAE7DF]">{stores.filter((st) => st.status === 'pending').map((st) => (
                <div
                  key={st.storeId}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-2">
                    {st.storeImageUrl && <img src={st.storeImageUrl} alt={st.storeName} className="h-16 w-16 shrink-0 rounded-lg border border-[#DCD7CB] object-cover" />}
                    <label className={`cursor-pointer rounded-lg border border-[#007A3D] px-2 py-1.5 text-[10px] font-bold text-[#007A3D] ${storeImageBusyId === st.storeId ? 'opacity-60 pointer-events-none' : ''}`}>{storeImageBusyId === st.storeId ? (lang === 'ar' ? 'جارٍ الرفع...' : 'Uploading...') : (lang === 'ar' ? 'تغيير صورة المتجر' : 'Change store image')}<input type="file" accept="image/*" className="block max-w-[190px] text-[10px] text-[#007A3D] file:mr-2 file:rounded file:border-0 file:bg-[#007A3D] file:px-2 file:py-1 file:text-white" disabled={Boolean(storeImageBusyId)} onChange={(event) => { const input = event.currentTarget; const file = input.files?.[0]; input.value = ''; void handleStoreImageUpload(file, st.storeId); }} /></label>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-semibold text-sm text-[#141517]">
                      {st.storeName} · <span className="text-[#007A3D]">{st.ownerName}</span>
                    </div>
                    <div className="text-xs text-[#5B554E]">
                      {(platformCatalog.governorateNames?.[st.governorateId]?.[lang] || SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang])} ({st.city}) ·{' '}
                      {STORE_CATEGORY_LABELS[st.category]?.[lang] || platformCatalog?.customCategories?.find((category) => category.id === st.category)?.label?.[lang] || st.category} · {st.phone}
                    </div>
                    <div className="text-[11px] text-[#5B554E]">{st.email} · {lang === 'ar' ? 'السجل التجاري' : 'Commercial registry'}: {st.commercialRegistry || '—'} · {lang === 'ar' ? 'رقم الهوية' : 'ID'}: {st.nationalId || '—'}</div>
                    <div className={`text-[10px] font-semibold ${st.status === 'pending' ? 'text-amber-700' : st.status === 'approved' ? 'text-[#007A3D]' : 'text-red-700'}`}>{st.status === 'pending' ? (lang === 'ar' ? 'بانتظار الاعتماد' : 'Pending approval') : st.status === 'approved' ? (lang === 'ar' ? 'معتمد' : 'Approved') : (lang === 'ar' ? 'معلق' : 'Suspended')}</div>
                    <div className="text-[11px] font-mono-code text-[#7D756C]">
                      (lang === 'ar' ? 'لا يوجد حساب بنكي معتمد' : 'No verified bank account')
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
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
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                        st.status === 'approved'
                          ? 'bg-[#EAF4EE] text-[#007A3D]'
                          : 'bg-[#007A3D] text-white'
                      }`}
                    >
                      {st.status === 'approved'
                        ? lang === 'ar'
                          ? 'معتمد (تعليق)'
                          : 'Approved (Suspend)'
                        : lang === 'ar'
                          ? 'اعتماد المتجر الآن'
                          : 'Approve Store'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStatementTargetStoreId(st.storeId);
                        setStatementOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-[#EAE7DF] text-[#141517] rounded-lg cursor-pointer"
                    >
                      {lang === 'ar' ? 'كشف حساب المتجر' : 'Statement'}
                    </button>
                    {pendingStoreDelete?.storeId === st.storeId ? (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2">
                        <span className="text-[11px] font-bold text-red-800">{lang === 'ar' ? 'تأكيد حذف المتجر نهائياً؟' : 'Confirm permanent deletion?'}</span>
                        <button type="button" disabled={Boolean(storeActionBusyId)} onClick={() => void handleDeleteStore(st.storeId, st.storeName)} className="rounded bg-red-700 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50">{storeActionBusyId === st.storeId ? (lang === 'ar' ? 'جارٍ الحذف...' : 'Deleting...') : (lang === 'ar' ? 'نعم، احذف' : 'Yes, delete')}</button>
                        <button type="button" disabled={Boolean(storeActionBusyId)} onClick={() => setPendingStoreDelete(null)} className="rounded border border-gray-300 bg-white px-3 py-1.5 text-[11px] font-bold text-gray-700">{lang === 'ar' ? 'إلغاء' : 'Cancel'}</button>
                      </div>
                    ) : (
                      <button type="button" disabled={Boolean(storeActionBusyId)} onClick={() => setPendingStoreDelete({ storeId: st.storeId, storeName: st.storeName })} className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-[#CE1126] hover:bg-red-100 disabled:opacity-50" aria-label={lang === 'ar' ? 'حذف المتجر نهائياً' : 'Delete store permanently'}>
                        <Trash2 className="w-4 h-4" />
                        <span>{lang === 'ar' ? 'حذف المتجر' : 'Delete store'}</span>
                      </button>
                    )}
                  </div>
                </div>

                ))}</div>
              </section>
              <section dir={lang === 'ar' ? 'rtl' : 'ltr'} className="rounded-xl border border-[#C6DDD1] bg-[#F8FBF9] p-3">
                <h3 className="mb-2 font-bold text-sm text-[#073B21]">{lang === 'ar' ? `المتاجر المعتمدة والمعلقة (${stores.filter((st) => st.status !== 'pending').length})` : `Approved stores (${stores.filter((st) => st.status === 'approved').length})`}</h3>
                <div className="divide-y divide-[#EAE7DF]">{stores.filter((st) => st.status !== 'pending').map((st) => (
                <div
                  key={st.storeId}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    {st.storeImageUrl && <img src={st.storeImageUrl} alt={st.storeName} className="h-16 w-16 shrink-0 rounded-lg border border-[#DCD7CB] object-cover" />}
                    <label className={`cursor-pointer rounded-lg border border-[#007A3D] px-2 py-1.5 text-[10px] font-bold text-[#007A3D] ${storeImageBusyId === st.storeId ? 'opacity-60 pointer-events-none' : ''}`}>
                      {storeImageBusyId === st.storeId ? (lang === 'ar' ? 'جارٍ الرفع...' : 'Uploading...') : (lang === 'ar' ? 'رفع / تغيير صورة المتجر' : 'Upload / change store image')}
                      <input type="file" accept="image/*" disabled={Boolean(storeImageBusyId)} className="mt-1 block max-w-[190px] text-[10px] text-[#007A3D] file:mr-2 file:rounded file:border-0 file:bg-[#007A3D] file:px-2 file:py-1 file:text-white" onChange={(event) => { const input = event.currentTarget; const file = input.files?.[0]; input.value = ''; void handleStoreImageUpload(file, st.storeId); }} />
                    </label>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-semibold text-sm text-[#141517]">
                      {st.storeName} · <span className="text-[#007A3D]">{st.ownerName}</span>
                    </div>
                    <div className="text-xs text-[#5B554E]">
                      {SYRIAN_GOVERNORATES.find((g) => g.id === st.governorateId)?.name[lang]} ({st.city}) ·{' '}
                      {STORE_CATEGORY_LABELS[st.category]?.[lang] || platformCatalog?.customCategories?.find((category) => category.id === st.category)?.label?.[lang] || st.category} · {st.phone}
                    </div>
                    <div className="text-[11px] font-mono-code text-[#7D756C]">
                      (lang === 'ar' ? 'لا يوجد حساب بنكي معتمد' : 'No verified bank account')
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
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
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                        st.status === 'approved'
                          ? 'bg-[#EAF4EE] text-[#007A3D]'
                          : 'bg-[#007A3D] text-white'
                      }`}
                    >
                      {st.status === 'approved'
                        ? lang === 'ar'
                          ? 'معتمد (تعليق)'
                          : 'Approved (Suspend)'
                        : lang === 'ar'
                          ? 'اعتماد المتجر الآن'
                          : 'Approve Store'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStatementTargetStoreId(st.storeId);
                        setStatementOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-[#EAE7DF] text-[#141517] rounded-lg cursor-pointer"
                    >
                      {lang === 'ar' ? 'كشف حساب المتجر' : 'Statement'}
                    </button>
                    {pendingStoreDelete?.storeId === st.storeId ? (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2">
                        <span className="text-[11px] font-bold text-red-800">{lang === 'ar' ? 'تأكيد حذف المتجر نهائياً؟' : 'Confirm permanent deletion?'}</span>
                        <button type="button" disabled={Boolean(storeActionBusyId)} onClick={() => void handleDeleteStore(st.storeId, st.storeName)} className="rounded bg-red-700 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50">{storeActionBusyId === st.storeId ? (lang === 'ar' ? 'جارٍ الحذف...' : 'Deleting...') : (lang === 'ar' ? 'نعم، احذف' : 'Yes, delete')}</button>
                        <button type="button" disabled={Boolean(storeActionBusyId)} onClick={() => setPendingStoreDelete(null)} className="rounded border border-gray-300 bg-white px-3 py-1.5 text-[11px] font-bold text-gray-700">{lang === 'ar' ? 'إلغاء' : 'Cancel'}</button>
                      </div>
                    ) : (
                      <button type="button" disabled={Boolean(storeActionBusyId)} onClick={() => setPendingStoreDelete({ storeId: st.storeId, storeName: st.storeName })} className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-[#CE1126] hover:bg-red-100 disabled:opacity-50" aria-label={lang === 'ar' ? 'حذف المتجر نهائياً' : 'Delete store permanently'}>
                        <Trash2 className="w-4 h-4" />
                        <span>{lang === 'ar' ? 'حذف المتجر' : 'Delete store'}</span>
                      </button>
                    )}
                  </div>
                </div>

                ))}</div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ALL ORDERS & ISSUES */}
      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#141517]">
              {lang === 'ar' ? `كافة طلبات المنصة (${orders.length})` : `All Orders (${orders.length})`}
            </h2>
            <div className="divide-y divide-[#EAE7DF]">
              {orders.map((ord) => (
                <div key={ord.orderId} className="py-4 text-xs space-y-2">
                  <div className="flex justify-between font-semibold">
                    <span className="font-mono-code text-[#007A3D]">{ord.orderId}</span>
                    <span className="tabular-nums">
                      {formatMoney(ord.subtotalUSD, currency, lang)} · {ord.status}
                    </span>
                  </div>
                  <div className="text-[#141517] font-medium">
                    {ord.storeName} → {ord.recipientName} ({ord.recipientAddress})
                  </div>
                  <div className="text-[#5B554E]">
                    {lang === 'ar' ? 'العميل:' : 'Customer:'} {ord.customerName} ({ord.customerResidence})
                  </div>
                  {ord.status !== 'delivered' && ord.status !== 'rejected' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={courierDraft[ord.orderId] ?? ord.courierName ?? ''}
                        onChange={(e) =>
                          setCourierDraft((prev) => ({ ...prev, [ord.orderId]: e.target.value }))
                        }
                        placeholder={lang === 'ar' ? 'اسم المندوب' : 'Courier name'}
                        className="px-2.5 py-1 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded"
                      />
                      {(['preparing', 'out_for_delivery', 'delivered'] as OrderStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            void staffUpdateDeliveryTracking({
                              orderId: ord.orderId,
                              status: st,
                              courierName: courierDraft[ord.orderId] || ord.courierName || 'Store Delivery Team',
                              etaMinutes: ord.etaMinutes,
                            })
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#141517] text-white rounded cursor-pointer"
                        >
                          {st === 'preparing'
                            ? lang === 'ar'
                              ? 'تجهيز'
                              : 'Prepare'
                            : st === 'out_for_delivery'
                              ? lang === 'ar'
                                ? 'مع المندوب'
                                : 'Out for Delivery'
                              : lang === 'ar'
                                ? 'تم التسليم'
                                : 'Delivered'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#141517]">
              {lang === 'ar' ? `المشاكل والبلاغات (${issues.length})` : `Support Tickets (${issues.length})`}
            </h2>
            <div className="divide-y divide-[#EAE7DF]">
              {issues.map((iss) => (
                <div key={iss.issueId} className="py-3 text-xs space-y-1.5">
                  <div className="flex justify-between font-bold">
                    <span>{iss.subject}</span>
                    <span className="text-[#007A3D]">{iss.status}</span>
                  </div>
                  <p className="text-[#5B554E]">{iss.details}</p>
                  {iss.status !== 'resolved' && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={issueNoteDraft[iss.issueId] || ''}
                        onChange={(e) =>
                          setIssueNoteDraft((prev) => ({ ...prev, [iss.issueId]: e.target.value }))
                        }
                        placeholder={lang === 'ar' ? 'ملاحظة الحل...' : 'Resolution note...'}
                        className="flex-1 px-2.5 py-1 text-xs bg-[#F4F2EC] border border-[#CBC5B7] rounded"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void resolveIssueTicket({
                            issueId: iss.issueId,
                            status: 'resolved',
                            resolutionNote: issueNoteDraft[iss.issueId] || 'Resolved by Owner',
                          })
                        }
                        className="px-3 py-1 bg-[#007A3D] text-white rounded text-[11px] font-semibold cursor-pointer"
                      >
                        {lang === 'ar' ? 'إغلاق وحل المشكلة' : 'Mark Resolved'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: TREASURY, PAYOUT EXECUTION & ACCOUNT STATEMENTS */}
      {activeTab === 'treasury' && (
        <div className="space-y-8">
          <form
            onSubmit={handleExecutePayout}
            className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-bold text-[#141517]">
              {lang === 'ar'
                ? 'تنفيذ تحويل مالي لمتجر (IBAN / كاش شام)'
                : 'Execute Financial Payout Transfer to Store'}
            </h2>
            <p className="text-sm text-amber-700">
              {lang === 'ar'
                ? 'تم إيقاف التحويلات من لوحة المتصفح مؤقتاً لحماية أرصدة التجار. سيُعاد تفعيلها بعد ربط خدمة مالية آمنة على الخادم.'
                : 'Browser-based payouts are temporarily disabled to protect merchant balances. They will be re-enabled after a secure server-side financial service is connected.'}
            </p>

            {payoutStatusMsg && (
              <div className="p-3 rounded-lg bg-[#EAF4EE] border border-[#007A3D]/40 text-xs text-[#073B21]">
                {payoutStatusMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                required
                value={payoutStoreId}
                onChange={(e) => setPayoutStoreId(e.target.value)}
                className="px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              >
                <option value="">
                  {lang === 'ar' ? 'اختر المتجر للتحويل...' : 'Select Store...'}
                </option>
                {storeFinancialRows.map((row) => (
                  <option key={row.store.storeId} value={row.store.storeId}>
                    {row.store.storeName} (متبقي: ${row.remainingUSD.toFixed(2)})
                  </option>
                ))}
              </select>

              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                placeholder={lang === 'ar' ? 'المبلغ بالدولار (USD)' : 'Amount (USD)'}
                className="px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg tabular-nums"
              />

              <input
                type="text"
                required
                value={payoutRef}
                onChange={(e) => setPayoutRef(e.target.value)}
                placeholder={lang === 'ar' ? 'رقم مرجع الحوالة / الإشعار' : 'Transfer Reference #'}
                className="px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg font-mono-code"
              />

              <input
                type="text"
                value={payoutNotes}
                onChange={(e) => setPayoutNotes(e.target.value)}
                placeholder={lang === 'ar' ? 'ملاحظات التحويل (اختياري)' : 'Notes (optional)'}
                className="px-3 py-2.5 text-sm bg-[#F4F2EC] border border-[#CBC5B7] rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled
              className="px-6 py-3 text-xs sm:text-sm font-semibold bg-gray-400 text-white rounded-lg cursor-not-allowed"
            >
              {lang === 'ar' ? 'تأكيد وتنفيذ التحويل الآن' : 'Execute & Record Transfer'}
            </button>
          </form>

          {isOwner && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
              <div className="font-bold text-sm text-red-900">{lang === 'ar' ? 'إلغاء وحذف بيانات الحسابات البنكية الوهمية' : 'Invalidate and delete fake bank-account data'}</div>
              <p className="text-xs text-red-900">{lang === 'ar' ? 'لا توجد حالياً حسابات بنكية معتمدة. هذا الإجراء يحذف بيانات الحسابات القديمة من السجلات الخاصة والمتاجر والتحويلات، ولا يحذف أرصدة المتاجر أو سجل التحويلات المالي.' : 'No bank account is currently verified. This removes old bank details from private finance, store and payout records. It does not delete merchant balances or payout history.'}</p>
              <button type="button" disabled={financeMigrationBusy} onClick={async () => {
                if (!window.confirm(lang === 'ar' ? 'تأكيد حذف جميع بيانات الحسابات البنكية القديمة غير المعتمدة؟' : 'Confirm deletion of all unverified legacy bank-account data?')) return;
                setFinanceMigrationBusy(true); setFinanceMigrationStatus('');
                try { const result = await purgeLegacyBankAccountData(); setFinanceMigrationStatus(lang === 'ar' ? `تم حذف بيانات الحسابات من ${result.privateAccounts} سجل خاص، وتنظيف ${result.stores} متجر و${result.payouts} سجل تحويل.` : `Removed bank details from ${result.privateAccounts} private records, cleaned ${result.stores} stores and ${result.payouts} payouts.`); }
                catch (error) { setFinanceMigrationStatus(error instanceof Error ? error.message : 'Cleanup failed'); }
                finally { setFinanceMigrationBusy(false); }
              }} className="px-4 py-2 rounded-lg bg-red-700 text-white text-xs font-bold disabled:opacity-50">{financeMigrationBusy ? (lang === 'ar' ? 'جارٍ الحذف...' : 'Deleting...') : (lang === 'ar' ? 'حذف بيانات الحسابات الوهمية' : 'Delete fake bank-account data')}</button>
              {financeMigrationStatus && <p className="text-xs font-semibold text-red-950">{financeMigrationStatus}</p>}
            </div>
          )}
          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-[#141517]">
              {lang === 'ar' ? 'كشف أرصدة المتاجر ومبالغها' : 'Store Financial Balances'}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="border-b border-[#DCD7CB] text-[#5B554E]">
                  <tr>
                    <th className="py-2 text-start">{lang === 'ar' ? 'المتجر' : 'Store'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'حساب التحويل' : 'Payout Account'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'صافي المستحق' : 'Net Owed'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'تم تحويله' : 'Paid Out'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'الرصيد التقديري غير المستحق بعد' : 'Estimated balance (not yet payable)'}</th>
                    <th className="py-2 text-start">{lang === 'ar' ? 'كشف حساب' : 'Statement'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE7DF]">
                  {storeFinancialRows.map((row) => (
                    <tr key={row.store.storeId}>
                      <td className="py-3 font-semibold text-[#141517]">{row.store.storeName}</td>
                      <td className="py-3 font-mono-code">
                        {(lang === 'ar' ? 'لا يوجد حساب بنكي معتمد' : 'No verified bank account')}
                      </td>
                      <td className="py-3 tabular-nums">
                        {formatMoney(row.netUSD, currency, lang)}
                      </td>
                      <td className="py-3 text-[#007A3D] font-semibold tabular-nums">
                        {formatMoney(row.paidUSD, currency, lang)}
                      </td>
                      <td className="py-3 text-[#CE1126] font-bold tabular-nums">
                        {formatMoney(row.remainingUSD, currency, lang)}
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => {
                            setStatementTargetStoreId(row.store.storeId);
                            setStatementOpen(true);
                          }}
                          className="text-[#007A3D] font-semibold hover:underline cursor-pointer"
                        >
                          {lang === 'ar' ? 'إصدار كشف' : 'View'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Printable Financial Statement Modal */}
      {statementOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-[#FCFBF8] border border-[#DCD7CB] rounded-xl max-w-3xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#DCD7CB] pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#141517]">
                  {statementTargetStoreId === 'ALL'
                    ? lang === 'ar'
                      ? 'كشف الحساب المالي الشامل — سريانا كدو'
                      : 'Full Platform Financial Statement'
                    : lang === 'ar'
                      ? `كشف حساب المتجر: ${
                          stores.find((s) => s.storeId === statementTargetStoreId)?.storeName || ''
                        }`
                      : `Store Statement`}
                </h3>
                <p className="text-xs text-[#5B554E]">
                  {lang === 'ar'
                    ? `سريانا للتجارة — الدوحة، قطر · المالك: ${OWNER_DISPLAY_EMAIL}`
                    : `Syriana Trading — Doha, Qatar · Owner: ${OWNER_DISPLAY_EMAIL}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#007A3D] text-white rounded-lg cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}</span>
              </button>
            </div>

            {statementTargetStoreId === 'ALL' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F4F2EC] rounded-lg">
                    <div className="text-[#5B554E]">{lang === 'ar' ? 'قيمة الطلبات المسجلة (غير مدفوعة)' : 'Recorded order value (unpaid)'}</div>
                    <div className="font-bold text-sm tabular-nums">
                      {formatMoney(treasurySummary.totalCollectedUSD, currency, lang)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F4F2EC] rounded-lg">
                    <div className="text-[#5B554E]">{lang === 'ar' ? 'عمولة المنصة التقديرية غير المحصلة' : 'Estimated platform fee (not collected)'}</div>
                    <div className="font-bold text-sm text-[#007A3D] tabular-nums">
                      {formatMoney(treasurySummary.platformRevenueUSD, currency, lang)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F4F2EC] rounded-lg">
                    <div className="text-[#5B554E]">{lang === 'ar' ? 'التحويلات المسجلة للمتاجر' : 'Recorded store transfers'}</div>
                    <div className="font-bold text-sm text-[#141517] tabular-nums">
                      {formatMoney(treasurySummary.totalTransferredUSD, currency, lang)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F4F2EC] rounded-lg">
                    <div className="text-[#5B554E]">{lang === 'ar' ? 'الحصة التقديرية المتبقية (غير مستحقة للدفع بعد)' : 'Estimated remaining merchant share (not yet payable)'}</div>
                    <div className="font-bold text-sm text-[#CE1126] tabular-nums">
                      {formatMoney(treasurySummary.remainingOwedUSD, currency, lang)}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              (() => {
                const row = storeFinancialRows.find(
                  (r) => r.store.storeId === statementTargetStoreId
                );
                const storePayouts = payouts.filter(
                  (p) => p.storeId === statementTargetStoreId
                );
                return (
                  <div className="space-y-4 text-xs">
                    {row && (
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 bg-[#F4F2EC] rounded-lg">
                          <div className="text-[#5B554E]">{lang === 'ar' ? 'الصافي التقديري غير المحصل' : 'Estimated net (not collected)'}</div>
                          <div className="font-bold text-sm tabular-nums">
                            {formatMoney(row.netUSD, currency, lang)}
                          </div>
                        </div>
                        <div className="p-3 bg-[#F4F2EC] rounded-lg">
                          <div className="text-[#5B554E]">{lang === 'ar' ? 'التحويلات المسجلة' : 'Recorded transfers'}</div>
                          <div className="font-bold text-sm text-[#007A3D] tabular-nums">
                            {formatMoney(row.paidUSD, currency, lang)}
                          </div>
                        </div>
                        <div className="p-3 bg-[#F4F2EC] rounded-lg">
                          <div className="text-[#5B554E]">{lang === 'ar' ? 'الرصيد التقديري غير المستحق بعد' : 'Estimated balance (not yet payable)'}</div>
                          <div className="font-bold text-sm text-[#CE1126] tabular-nums">
                            {formatMoney(row.remainingUSD, currency, lang)}
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="divide-y divide-[#EAE7DF]">
                      {storePayouts.map((p) => (
                        <div key={p.payoutId} className="py-2 flex justify-between">
                          <span>
                            {p.referenceNumber} · {p.payoutMethod} · {(lang === 'ar' ? 'لا يوجد حساب بنكي معتمد' : 'No verified bank account')}
                          </span>
                          <span className="font-bold text-[#007A3D] tabular-nums">
                            +{formatMoney(p.amountUSD, currency, lang)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()
            )}

            <div className="flex justify-end pt-3 border-t border-[#DCD7CB]">
              <button
                type="button"
                onClick={() => setStatementOpen(false)}
                className="px-4 py-2 text-xs font-medium bg-[#141517] text-white rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* TAB: HIGH MANAGEMENT CHAT */}
      {activeTab === 'chat_high_mgmt' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#EAF3EE] border border-[#C6DDD1] text-xs text-[#0D5D43]">
            <span className="font-bold">لوحة الإدارة العليا (High Management Console): </span>
قنوات داخل المنصة للمالك والآدمن والموظفين المخولين. السجل محفوظ ومراقب إدارياً؛ لا يُعد تشفيراً طرفياً.
          </div>
          <ChatBoardHighManagement
            currentUser={firebaseUser}
            profile={null}
            staffPerm={null}
            userRole="owner"
          />
        </div>
      )}

      {/* TAB: STORE MANAGEMENT CHAT */}
      {activeTab === 'chat_store_mgmt' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#EAF3EE] border border-[#C6DDD1] text-xs text-[#0D5D43]">
            <span className="font-bold">لوحة إدارة المتاجر (Store Management Console): </span>
            قنوات مباشرة لكافة المتاجر مع الإدارة العليا مع أداة حصر التعامل بموظف محدد، ومتابعة فورية للطلبات والتسويات.
          </div>
          <ChatBoardStoreManagement
            currentUser={firebaseUser}
            profile={null}
            staffPerm={null}
            userRole="owner"
            stores={stores}
          />
          <CustomerChatMonitor currentUser={firebaseUser} canMonitor={Boolean(firebaseUser)} lang={lang} />
        </div>
      )}

      {activeTab === 'accounting' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <div className="font-bold">{lang === 'ar' ? 'الدفع الإلكتروني غير مفعّل' : 'Online payments are disabled'}</div>
            <p className="mt-1 text-xs leading-6">{lang === 'ar'
              ? 'الأرقام أدناه محسوبة من السجلات الموجودة فقط. قيمة الطلبات والعمولات ومستحقات المتاجر تقديرية وليست أموالاً محصلة أو إيرادات مكتسبة. لا توجد مطابقة بوابة أو قيود يومية حتى يتم ربط التحصيل والتحقق منه خادمياً.'
              : 'Figures below are calculated only from existing records. Order value, platform fees and merchant net are estimates, not collected funds or earned revenue. No gateway reconciliation or journal entries exist until collections are integrated and verified server-side.'}</p>
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: lang === 'ar' ? 'قيمة الطلبات المسجلة' : 'Recorded order value', value: orders.reduce((sum, order) => sum + (Number(order.subtotalUSD) || 0), 0) },
              { label: lang === 'ar' ? 'عمولات تقديرية غير محصلة' : 'Estimated uncollected fees', value: orders.reduce((sum, order) => sum + (Number(order.platformFeeUSD) || 0), 0) },
              { label: lang === 'ar' ? 'صافي المتاجر التقديري' : 'Estimated merchant net', value: orders.reduce((sum, order) => sum + (Number(order.merchantNetUSD) || 0), 0) },
              { label: lang === 'ar' ? 'تحويلات مسجلة' : 'Recorded payouts', value: payouts.reduce((sum, payout) => sum + (Number(payout.amountUSD) || 0), 0) },
            ].map((metric) => (
              <div key={metric.label} className="rounded-xl border border-[#DCD7CB] bg-white p-5">
                <div className="text-xs text-[#5B554E]">{metric.label}</div>
                <div className="mt-2 text-xl font-bold tabular-nums text-[#0D5D43]">{formatMoney(metric.value, currency, lang)}</div>
                <div className="mt-1 text-[10px] text-[#777]">{lang === 'ar' ? 'محسوب من البيانات المسجلة' : 'Calculated from recorded data'}</div>
              </div>
            ))}
          </div>

          <section className="rounded-2xl border border-[#DCD7CB] bg-white p-5 space-y-3">
            <h3 className="font-bold text-base text-[#16241E]">{lang === 'ar' ? 'كشف الطلبات والتسويات المسجلة' : 'Orders & recorded settlements'}</h3>
            {orders.length === 0 ? (
              <p className="rounded-lg bg-[#F8FAF9] p-5 text-center text-xs text-[#5B554E]">{lang === 'ar' ? 'لا توجد طلبات مسجلة حالياً. لن تُنشأ قيود مالية افتراضية.' : 'No orders are currently recorded. No synthetic financial entries are created.'}</p>
            ) : (
              <div className="overflow-x-auto"><table className="w-full text-xs text-start">
                <thead><tr className="border-b bg-[#F8FAF9]"><th className="p-3">{lang === 'ar' ? 'رقم الطلب' : 'Order'}</th><th className="p-3">{lang === 'ar' ? 'المتجر' : 'Store'}</th><th className="p-3">{lang === 'ar' ? 'الحالة' : 'Status'}</th><th className="p-3">{lang === 'ar' ? 'القيمة' : 'Order value'}</th><th className="p-3">{lang === 'ar' ? 'العمولة التقديرية' : 'Estimated fee'}</th><th className="p-3">{lang === 'ar' ? 'صافي المتجر التقديري' : 'Estimated merchant net'}</th><th className="p-3">{lang === 'ar' ? 'حالة الدفع' : 'Payment status'}</th></tr></thead>
                <tbody>{orders.map((order) => <tr key={order.orderId} className="border-b"><td className="p-3 font-mono">{order.orderId}</td><td className="p-3">{order.storeName}</td><td className="p-3">{order.status}</td><td className="p-3 tabular-nums">{formatMoney(order.subtotalUSD, currency, lang)}</td><td className="p-3 tabular-nums">{formatMoney(order.platformFeeUSD, currency, lang)}</td><td className="p-3 tabular-nums">{formatMoney(order.merchantNetUSD, currency, lang)}</td><td className="p-3">{order.paymentStatus}</td></tr>)}</tbody>
              </table></div>
            )}
          </section>

          <section className="rounded-2xl border border-[#DCD7CB] bg-white p-5 space-y-3">
            <h3 className="font-bold text-base text-[#16241E]">{lang === 'ar' ? 'سجل التحويلات الفعلية المدخلة' : 'Recorded payout history'}</h3>
            {payouts.length === 0 ? <p className="text-xs text-[#777]">{lang === 'ar' ? 'لا توجد تحويلات مسجلة.' : 'No payouts recorded.'}</p> : payouts.map((payout) => (
              <div key={payout.payoutId} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-xs">
                <div><div className="font-bold">{payout.storeName}</div><div className="text-[#777]">{payout.referenceNumber} · {payout.payoutMethod}</div></div>
                <div className="font-bold tabular-nums">{formatMoney(payout.amountUSD, currency, lang)}</div>
              </div>
            ))}
          </section>

          <section className="rounded-2xl border border-[#DCD7CB] bg-white p-5 space-y-4">
            <div>
              <h3 className="font-bold text-base text-[#16241E]">{lang === 'ar' ? 'سجل المصروفات التشغيلية والرواتب' : 'Operating Expenses & Payroll Register'}</h3>
              <p className="mt-1 text-xs text-[#777]">{lang === 'ar' ? 'سجل إداري للمصروفات المدخلة يدوياً. لا يتم إنشاء مصروفات أو رواتب تلقائياً.' : 'Manual expense register. No expenses or payroll are generated automatically.'}</p>
            </div>
            {canRecordExpenses && (
              <form onSubmit={handleAddExpense} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2 rounded-xl bg-[#F8FAF9] p-3">
                <select value={expenseCategory} onChange={(event) => setExpenseCategory(event.target.value as AccountingExpense['category'])} className="rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-xs">
                  <option value="salary">{lang === 'ar' ? 'رواتب وأجور' : 'Salaries & wages'}</option>
                  <option value="rent">{lang === 'ar' ? 'إيجار' : 'Rent'}</option>
                  <option value="electricity">{lang === 'ar' ? 'كهرباء' : 'Electricity'}</option>
                  <option value="internet">{lang === 'ar' ? 'إنترنت واتصالات' : 'Internet & telecom'}</option>
                  <option value="marketing">{lang === 'ar' ? 'تسويق' : 'Marketing'}</option>
                  <option value="operations">{lang === 'ar' ? 'تشغيل' : 'Operations'}</option>
                  <option value="other">{lang === 'ar' ? 'أخرى' : 'Other'}</option>
                </select>
                <input required value={expenseDescription} onChange={(event) => setExpenseDescription(event.target.value)} placeholder={lang === 'ar' ? 'وصف المصروف / المستفيد' : 'Expense description / payee'} className="rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-xs" />
                <input required type="number" min="0.01" step="0.01" value={expenseAmount} onChange={(event) => setExpenseAmount(event.target.value)} placeholder="Amount USD" className="rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-xs" />
                <input value={expenseReference} onChange={(event) => setExpenseReference(event.target.value)} placeholder={lang === 'ar' ? 'رقم مرجعي (اختياري)' : 'Reference (optional)'} className="rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-xs" />
                <button type="submit" disabled={expenseBusy} className="rounded-lg bg-[#0D5D43] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{expenseBusy ? (lang === 'ar' ? 'جارٍ الحفظ...' : 'Saving...') : (lang === 'ar' ? 'تسجيل المصروف' : 'Record expense')}</button>
              </form>
            )}
            {expenseMessage && <p className="text-xs font-semibold text-[#0D5D43]">{expenseMessage}</p>}
            <div className="flex items-center justify-between rounded-lg bg-[#F8FAF9] p-3 text-xs">
              <span>{lang === 'ar' ? 'إجمالي المصروفات المسجلة' : 'Total recorded expenses'}</span>
              <strong className="tabular-nums">{formatMoney(expenses.reduce((sum, entry) => sum + entry.amountUSD, 0), currency, lang)}</strong>
            </div>
            {expenses.length === 0 ? <p className="text-xs text-[#777]">{lang === 'ar' ? 'لا توجد مصروفات مدخلة.' : 'No expenses entered.'}</p> : expenses.map((entry) => (
              <div key={entry.entryId} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-xs">
                <div><div className="font-bold">{entry.description}</div><div className="text-[#777]">{entry.category} · {entry.createdByEmail} {entry.reference ? '· ' + entry.reference : ''}</div></div>
                <strong className="tabular-nums">{formatMoney(entry.amountUSD, currency, lang)}</strong>
              </div>
            ))}
          </section>
        </div>
      )}

      {activeTab === 'governorates' && (
        <PlatformCatalogPanel
          mode="governorates"
          lang={lang}
          config={platformCatalog}
          stores={stores}
          onReassignStores={async (storeIds, categoryId) => { await reassignStoresToCategory(storeIds, categoryId); }}
          onAddStoreToCategory={(categoryId) => { setNewStoreCategory(categoryId as StoreCategory); setShowAddStoreForm(true); setActiveTab('stores'); }}
          onRenameCity={renameGovernorateCity}
          onSave={onSavePlatformCatalog}
        />
      )}

      {activeTab === 'display' && (
        <PlatformCatalogPanel
          mode="display"
          lang={lang}
          config={platformCatalog}
          stores={stores}
          onReassignStores={async (storeIds, categoryId) => { await reassignStoresToCategory(storeIds, categoryId); }}
          onAddStoreToCategory={(categoryId) => { setNewStoreCategory(categoryId as StoreCategory); setShowAddStoreForm(true); setActiveTab('stores'); }}
          onSave={onSavePlatformCatalog}
        />
      )}

      {activeTab === 'designs' && (
        <div className="space-y-8">
          <PlatformCatalogPanel
            mode="design"
            lang={lang}
            config={platformCatalog}
            stores={stores}
            onReassignStores={async (storeIds, categoryId) => { await reassignStoresToCategory(storeIds, categoryId); }}
            onSave={onSavePlatformCatalog}
          />
          <PlatformContentPanel
            lang={lang}
            stores={stores}
            products={products}
            content={{
              banners: platformCatalog.banners || [],
              featuredStores: platformCatalog.featuredStores || [],
              offers: platformCatalog.offers || [],
              offerGroups: platformCatalog.offerGroups || [],
            } as PlatformContentConfig}
            onSave={async (next) => {
              await onSavePlatformCatalog({
                ...platformCatalog,
                banners: next.banners,
                featuredStores: next.featuredStores,
                offers: next.offers,
                offerGroups: next.offerGroups,
              });
            }}
          />
        </div>
      )}

      {/* TAB: SECURITY CENTER (PDF PAGE 35 & 38) */}
      {activeTab === 'security' && (
        <div className="space-y-8 animate-fadeIn">
          {/* Critical Security Controls in Owner Hands */}
          <div className="bg-white border border-[#DCE5DF] rounded-3xl p-6 shadow-sm space-y-4">
            <h4 className="font-bold text-base text-[#16241E] flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#0D5D43]" />
              <span>ضوابط الأمان الحرجة بيد المالك (Critical Controls)</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#F9FBFA] border border-[#E2EAE5] flex items-center justify-between">
                <div>
                  <span className="font-bold text-xs text-[#16241E] block">إلزام MFA لكافة الأدوار الإدارية</span>
                  <span className="text-[11px] text-[#5A6B63]">لم يتم ربط فرض المصادقة الثنائية تقنياً بعد.</span>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                  غير موصول
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#F9FBFA] border border-[#E2EAE5] flex items-center justify-between">
                <div>
                  <span className="font-bold text-xs text-[#16241E] block">تجميد الصرف 48 ساعة</span>
                  <span className="text-[11px] text-[#5A6B63]">لا يوجد حالياً تحقق زمني أو قفل صرف آلي عند تغيير الحساب.</span>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                  غير موصول
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#F9FBFA] border border-[#E2EAE5] flex items-center justify-between">
                <div>
                  <span className="font-bold text-xs text-[#16241E] block">حد الصرف اليومي للآدمن</span>
                  <span className="text-[11px] text-[#5A6B63]">هذا حد مقترح للسياسة، ولم يتم فرضه برمجياً على عمليات الصرف.</span>
                </div>
                <span className="font-mono font-bold text-xs text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                  غير مطبّق
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-xs text-red-900 block">مفتاح الطوارئ: إيقاف كافة أوامر الصرف</span>
                  <span className="text-[11px] text-red-700">ميزة الإيقاف الشامل غير موصولة؛ لا تستخدم هذا القسم كإجراء طوارئ فعلي.</span>
                </div>
                <button
                  type="button"
                  disabled
                  title="Emergency payout freeze is not implemented"
                  className="px-3.5 py-1.5 rounded-xl bg-gray-400 text-white font-bold text-xs cursor-not-allowed opacity-70"
                >
                  غير متاح حالياً
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#DCE5DF] rounded-3xl p-6 shadow-sm space-y-2">
            <h4 className="font-bold text-base text-[#16241E]">سجل الأحداث الأمنية</h4>
            <p className="text-sm text-[#5A6B63]">لا يوجد سجل تدقيق موصول حالياً؛ لن تُعرض هنا أحداث تمثيلية على أنها حقيقية.</p>
          </div>
        </div>
      )}

    </section>
  );
}
