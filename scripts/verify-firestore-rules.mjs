import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  setDoc,
  writeBatch,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';

const projectId = 'demo-syriana-cadeau-rules';
const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const testEnv = await initializeTestEnvironment({ projectId, firestore: { rules } });

const ownerEmail = 'abdullah54525@gmail.com';
const staffUid = 'staff_add_store';
const merchantUid = 'merchant_owner';
const accountantUid = 'accountant_1';
const customerUid = 'customer_private';

try {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'staffPermissions', staffUid), {
      uid: staffUid,
      active: true,
      canAddStores: true,
      canManageTeam: true,
      canManageCatalog: true,
    });
    await setDoc(doc(db, 'staffPermissions', 'staff_remove_store'), {
      uid: 'staff_remove_store',
      active: true,
      canRemoveStores: true,
    });
    await setDoc(doc(db, 'stores', 'store_to_remove'), {
      storeId: 'store_to_remove',
      ownerUid: merchantUid,
      status: 'pending',
      canPublishProducts: false,
      expressVerified: false,
    });
    await setDoc(doc(db, 'storePublicProfiles', 'store_to_remove'), {
      storeId: 'store_to_remove',
      ownerUid: merchantUid,
      storeName: 'Store to remove',
      governorateId: 'damascus',
      city: 'Damascus',
      category: 'gifts',
      isVisible: false,
    });
    await setDoc(doc(db, 'stores', 'store_keep_profile'), {
      storeId: 'store_keep_profile',
      ownerUid: merchantUid,
      status: 'pending',
      canPublishProducts: false,
      expressVerified: false,
    });
    await setDoc(doc(db, 'storePublicProfiles', 'store_keep_profile'), {
      storeId: 'store_keep_profile',
      ownerUid: merchantUid,
      storeName: 'Store that must remain',
      governorateId: 'damascus',
      city: 'Damascus',
      category: 'gifts',
      isVisible: false,
    });
    await setDoc(doc(db, 'stores', 'catalog_city_rename'), {
      storeId: 'catalog_city_rename', ownerUid: merchantUid, status: 'approved', canPublishProducts: true, expressVerified: true, governorateId: 'damascus', city: 'Damascus',
    });
    await setDoc(doc(db, 'storePublicProfiles', 'catalog_city_rename'), {
      storeId: 'catalog_city_rename', ownerUid: merchantUid, storeName: 'City rename store', governorateId: 'damascus', city: 'Damascus', category: 'gifts', isVisible: true,
    });
    await setDoc(doc(db, 'staffPermissions', accountantUid), {
      uid: accountantUid,
      active: true,
      canManageAccounting: true,
    });
    await setDoc(doc(db, 'staffPermissions', 'support_staff'), {
      uid: 'support_staff',
      active: true,
      canResolveIssues: true,
    });
    await setDoc(doc(db, 'staffPermissions', 'operations_staff'), {
      uid: 'operations_staff',
      active: true,
      canMonitorOrders: true,
    });
    await setDoc(doc(db, 'issues', 'support_issue'), {
      issueId: 'support_issue',
      reportedByUid: customerUid,
      status: 'open',
      subject: 'Order question',
    });
    await setDoc(doc(db, 'orders', 'order_private'), {
      orderId: 'order_private', customerUid: 'customer_private', merchantUid: 'merchant_owner', status: 'pending_merchant',
    });
    await setDoc(doc(db, 'payouts', 'payout_existing'), {
      payoutId: 'payout_existing',
      merchantUid,
      amountUSD: 25,
      status: 'pending',
    });
    await setDoc(doc(db, 'users', customerUid), {
      uid: customerUid,
      role: 'customer',
      email: 'customer@example.com',
      phone: '+963900000000',
      residenceLocation: 'Damascus',
    });
    await setDoc(doc(db, 'staffRequests', 'request_1'), {
      uid: 'requester_1',
      email: 'requester@example.com',
      fullName: 'Requester',
      status: 'pending',
    });
  });

  const staffDb = testEnv.authenticatedContext(staffUid, {
    email: 'staff@example.com',
    email_verified: true,
  }).firestore();
  await assertSucceeds(updateDoc(doc(staffDb, 'stores', 'catalog_city_rename'), { city: 'ريف دمشق' }));
  await assertSucceeds(updateDoc(doc(staffDb, 'storePublicProfiles', 'catalog_city_rename'), { city: 'ريف دمشق' }));
  await assertFails(updateDoc(doc(staffDb, 'stores', 'catalog_city_rename'), { storeName: 'Not allowed by catalog permission' }));
  const storeRemovalStaffDb = testEnv.authenticatedContext('staff_remove_store', {
    email: 'store-removal@example.com',
    email_verified: true,
  }).firestore();
  const ownerDb = testEnv.authenticatedContext('owner_uid', {
    email: ownerEmail,
    email_verified: true,
  }).firestore();
  const unverifiedOwnerDb = testEnv.authenticatedContext('unverified_owner_uid', {
    email: ownerEmail,
    email_verified: false,
  }).firestore();
  const accountantDb = testEnv.authenticatedContext(accountantUid, {
    email: 'accountant@example.com',
    email_verified: true,
  }).firestore();
  const supportDb = testEnv.authenticatedContext('support_staff', {
    email: 'support@example.com',
    email_verified: true,
  }).firestore();
  const operationsDb = testEnv.authenticatedContext('operations_staff', {
    email: 'operations@example.com',
    email_verified: true,
  }).firestore();
  const merchantDb = testEnv.authenticatedContext(merchantUid, {
    email: 'merchant@example.com',
    email_verified: true,
  }).firestore();
  const customerDb = testEnv.authenticatedContext(customerUid, {
    email: 'customer@example.com',
    email_verified: true,
  }).firestore();
  const newMerchantUid = 'new_merchant_signup';
  const newMerchantDb = testEnv.authenticatedContext(newMerchantUid, {
    email: 'new-merchant@example.com',
    email_verified: false,
  }).firestore();

  await assertSucceeds(getDoc(doc(customerDb, 'users', customerUid)));
  // Existing customers may explicitly upgrade only to merchant; they cannot self-assign privileged roles.
  await assertSucceeds(updateDoc(doc(customerDb, 'users', customerUid), {
    role: 'merchant',
    updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(doc(customerDb, 'users', customerUid), {
    role: 'owner',
    updatedAt: serverTimestamp(),
  }));
  // A new merchant can create their own profile and submit a pending store
  // registration. Publishing remains disabled until owner/staff approval.
  await assertSucceeds(setDoc(doc(newMerchantDb, 'users', newMerchantUid), {
    uid: newMerchantUid,
    role: 'merchant',
    fullName: 'New Merchant',
    email: 'new-merchant@example.com',
    phone: '+963900000001',
    residenceLocation: 'Syria',
  }));
  const merchantStoreBatch = writeBatch(newMerchantDb);
  merchantStoreBatch.set(doc(newMerchantDb, 'stores', 'new_merchant_store'), {
    storeId: 'new_merchant_store',
    ownerUid: newMerchantUid,
    storeName: 'New Merchant Store',
    ownerName: 'New Merchant',
    email: 'new-merchant@example.com',
    phone: '+963900000001',
    governorateId: 'damascus',
    city: 'Damascus',
    category: 'gifts',
    status: 'pending',
    canPublishProducts: false,
    expressVerified: false,
  });
  merchantStoreBatch.set(doc(newMerchantDb, 'storePublicProfiles', 'new_merchant_store'), {
    storeId: 'new_merchant_store',
    ownerUid: newMerchantUid,
    storeName: 'New Merchant Store',
    governorateId: 'damascus',
    city: 'Damascus',
    category: 'gifts',
    isVisible: false,
    updatedAt: new Date(),
  });
  await assertSucceeds(merchantStoreBatch.commit());
  await assertFails(getDoc(doc(staffDb, 'users', customerUid)));
  await assertSucceeds(getDoc(doc(ownerDb, 'users', customerUid)));
  await assertFails(getDoc(doc(unverifiedOwnerDb, 'users', customerUid)));
  await assertFails(setDoc(doc(unverifiedOwnerDb, 'admins', 'unverified_owner_uid'), {
    uid: 'unverified_owner_uid',
    email: ownerEmail,
  }));
  await assertFails(getDoc(doc(staffDb, 'orders', 'order_private')));
  await assertFails(getDoc(doc(accountantDb, 'orders', 'order_private')));
  // Staff subscriptions must match their assigned permissions, not merely an active staff flag.
  await assertFails(getDoc(doc(accountantDb, 'stores', 'store_to_remove')));
  await assertSucceeds(getDoc(doc(operationsDb, 'stores', 'store_to_remove')));
  await assertSucceeds(getDoc(doc(operationsDb, 'orders', 'order_private')));
  await assertSucceeds(getDoc(doc(supportDb, 'orders', 'order_private')));
  await assertSucceeds(getDoc(doc(supportDb, 'issues', 'support_issue')));
  await assertFails(getDoc(doc(supportDb, 'stores', 'store_to_remove')));

  await assertFails((async () => {
    const profileOnly = writeBatch(storeRemovalStaffDb);
    profileOnly.delete(doc(storeRemovalStaffDb, 'storePublicProfiles', 'store_keep_profile'));
    await profileOnly.commit();
  })());
  const removeStoreBatch = writeBatch(storeRemovalStaffDb);
  removeStoreBatch.delete(doc(storeRemovalStaffDb, 'stores', 'store_to_remove'));
  removeStoreBatch.delete(doc(storeRemovalStaffDb, 'storePublicProfiles', 'store_to_remove'));
  await assertSucceeds(removeStoreBatch.commit());

  await assertFails(setDoc(doc(merchantDb, 'payouts', 'merchant_attempt'), {
    merchantUid,
    amountUSD: 1000,
    status: 'paid',
  }));
  await assertFails(updateDoc(doc(accountantDb, 'payouts', 'payout_existing'), {
    status: 'paid',
  }));
  await assertFails(updateDoc(doc(ownerDb, 'payouts', 'payout_existing'), {
    status: 'approved',
  }));
  await assertFails(setDoc(doc(ownerDb, 'payouts', 'owner_direct_payout'), {
    payoutId: 'owner_direct_payout',
    merchantUid,
    amountUSD: 1,
    status: 'paid',
  }));
  await assertFails(setDoc(doc(customerDb, 'orders', 'client_created_order'), {
    customerUid,
    status: 'paid',
  }));

  const expense = {
    category: 'rent', description: 'Office rent', amountUSD: 500,
    createdByUid: accountantUid, createdByEmail: 'accountant@example.com',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  };
  await assertSucceeds(setDoc(doc(accountantDb, 'accountingEntries', 'valid_expense'), expense));
  await assertFails(setDoc(doc(accountantDb, 'accountingEntries', 'injected_expense'), {
    ...expense, approved: true, payoutStatus: 'paid',
  }));

  const batch = writeBatch(staffDb);
  batch.set(doc(staffDb, 'stores', 'staff_pending_store'), {
    storeId: 'staff_pending_store',
    ownerUid: merchantUid,
    storeName: 'Pending Store',
    ownerName: 'Merchant',
    email: 'merchant@example.com',
    phone: '+963911111111',
    governorateId: 'damascus',
    city: 'Damascus',
    category: 'gifts',
    status: 'pending',
    canPublishProducts: false,
    expressVerified: false,
  });
  batch.set(doc(staffDb, 'storePublicProfiles', 'staff_pending_store'), {
    storeId: 'staff_pending_store',
    ownerUid: merchantUid,
    storeName: 'Pending Store',
    governorateId: 'damascus',
    city: 'Damascus',
    category: 'gifts',
    isVisible: false,
    updatedAt: new Date(),
  });
  await assertSucceeds(batch.commit());

  const invalidStoreBatch = writeBatch(staffDb);
  invalidStoreBatch.set(doc(staffDb, 'stores', 'staff_approved_store'), {
    storeId: 'staff_approved_store',
    ownerUid: merchantUid,
    status: 'approved',
    canPublishProducts: true,
    expressVerified: true,
  });
  await assertFails(invalidStoreBatch.commit());

  await assertFails(updateDoc(doc(staffDb, 'staffRequests', 'request_1'), {
    status: 'approved',
    reviewedBy: 'staff@example.com',
    reviewedAt: serverTimestamp(),
    grantedRole: 'admin',
  }));
  await assertSucceeds(updateDoc(doc(staffDb, 'staffRequests', 'request_1'), {
    status: 'approved',
    reviewedBy: 'staff@example.com',
    reviewedAt: serverTimestamp(),
  }));

  console.log('Firestore rules checks passed: user PII access, pending staff store creation, restricted staff-request review, complete browser-side payout write denial, and blocked client order creation.');
} finally {
  await testEnv.cleanup();
}
