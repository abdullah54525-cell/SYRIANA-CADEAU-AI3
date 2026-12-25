import fs from 'node:fs';
import assert from 'node:assert/strict';

const merchant = fs.readFileSync('src/components/MerchantPortal.tsx', 'utf8');
const staff = fs.readFileSync('src/components/StaffPortal.tsx', 'utf8');
const service = fs.readFileSync('src/services/firestoreService.ts', 'utf8');
const rules = fs.readFileSync('firestore.rules', 'utf8');

assert.match(merchant, /registerUserWithEmail\([\s\S]*?role: 'merchant'/,
  'Merchant signup must create a merchant-role Firebase profile.');
assert.match(merchant, /const handleRegisterStore = async[\s\S]*?try \{[\s\S]*?registerMerchantStore\([\s\S]*?catch \(error\)/,
  'Store registration must catch and display Firestore errors.');
assert.match(merchant, /setStoreRegistrationBusy\(true\)/,
  'Store registration must show a pending state.');
assert.match(merchant, /disabled=\{storeRegistrationBusy\}/,
  'Store registration must prevent duplicate submissions.');
assert.doesNotMatch(merchant, /GoogleAuthProvider|loginWithGoogle|handleGoogleMerchantSignIn|Continue with Google|الدخول بحساب Google/,
  'Merchant authentication must use email and password only.');
assert.match(merchant, /min="0\.01"[\s\S]*?step="0\.01"[\s\S]*?value=\{editProdPrice\}/,
  'Editing an existing product must allow decimal prices.');
assert.match(merchant, /setEditProdAudience\(prod\.audience \|\| 'unisex'\)/,
  'Editing a fashion product must preload its saved audience.');
assert.match(merchant, /setEditProdSizesText\(\(prod\.sizes \|\| \[\]\)\.join\(', '\)\)/,
  'Editing a fashion product must preload its saved sizes.');
assert.match(merchant, /const isWearable = activeStore\?\.category === 'fashion' \|\| activeStore\?\.category === 'fashion_shoes_accessories'[\s\S]*?audience: editProdAudience, sizes: parsedSizes/,
  'Saving a fashion product must persist audience and size changes.');
assert.match(merchant, /const handleToggleProductActive = async[\s\S]*?catch \(error\)/,
  'Product activation and pause failures must be displayed instead of silently ignored.');
assert.match(merchant, /disabled=\{editProductBusy\}/,
  'Editing a product must prevent duplicate submissions.');
assert.match(merchant, /if \(addProductBusy\) return[\s\S]*?setAddProductBusy\(true\)[\s\S]*?finally \{[\s\S]*?setAddProductBusy\(false\)/,
  'Adding products must prevent duplicate writes and always clear its pending state.');
assert.match(merchant, /disabled=\{!activeStore\.canPublishProducts \|\| addProductBusy\}/,
  'The add-product button must be disabled while a product is being saved.');
assert.match(merchant, /activateMerchantRoleForCurrentUser\(\)/,
  'Existing customer accounts signing into the merchant portal must be upgraded before store registration.');
assert.match(service, /export async function activateMerchantRoleForCurrentUser/,
  'Email-based merchant login must have a safe customer-to-merchant activation path.');
assert.match(service, /export async function activateMerchantRoleForCurrentUser[\s\S]*?profile\.role === 'customer'[\s\S]*?role: 'merchant'/,
  'Existing email-authenticated customer profiles must be upgraded before merchant store registration.');
assert.match(merchant, /!activeStore \|\| showAddAnotherStore/,
  'New merchants without a store must see the first-store registration form.');
assert.match(service, /const cleanEmail = params\.email\.trim\(\)\.toLowerCase\(\)/,
  'Email must be normalized before Firebase Auth creation to match Firestore email claims.');
assert.match(service, /await deleteUser\(cred\.user\)/,
  'A newly created Auth identity must be rolled back if its Firestore profile cannot be created.');
assert.match(service, /handleFirestoreError\(error, OperationType\.WRITE, `users\/\$\{cred\.user\.uid\}`\)/,
  'Email profile creation failures must be surfaced rather than silently reported as successful.');
assert.match(service, /export async function registerMerchantStore\(/,
  'Merchant store registration must use the Firestore service layer.');
assert.match(merchant, /categorySectionId/,
  'Merchant registration must assign the store to a child category section.');
assert.match(merchant, /storeImageUrl/,
  'Merchant registration must save a store image URL.');
assert.match(service, /category: params\.store\.categorySectionId \|\| params\.store\.category/,
  'New products must be saved under their store section, not only the main category.');

assert.match(rules, /match \/users\/\{uid\}[\s\S]*?request\.resource\.data\.role in \['customer', 'merchant'\]/,
  'Firestore must permit a signed-in user to create their own merchant profile.');
assert.match(rules, /match \/stores\/\{id\}[\s\S]*?merchantAccount\(\)[\s\S]*?request\.resource\.data\.status == 'pending'/,
  'New merchant store registration must remain pending until approved.');
assert.match(staff, /autoApprove: false/, 'Staff-created stores must remain pending for owner approval.');
assert.match(staff, /setStoreCreationBusy\(true\)/, 'Staff store creation must expose a busy state.');
assert.match(staff, /catch \(error\)[\s\S]*?setStoreCreationMessage/, 'Staff store creation failures must be visible.');
assert.doesNotMatch(staff, /payoutAccount: newPayout|value=\{newPayout\}/, 'Staff store form must not collect payout details that are not securely persisted.');
assert.match(staff, /إنشاء المتجر وإرساله للاعتماد/, 'Staff UI must not claim a pending store is approved.');
console.log('Merchant registration checks passed: account profile, first store form, safe pending store creation, visible errors, and duplicate-submit protection.');
