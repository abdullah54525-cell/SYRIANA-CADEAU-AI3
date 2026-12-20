import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/services/firestoreService.ts', 'utf8');
const portal = fs.readFileSync('src/components/OwnerAdminPortal.tsx', 'utf8');
const rules = fs.readFileSync('firestore.rules', 'utf8');
const start = source.indexOf('export async function createStaffAccountByOwner(');
const end = source.indexOf('/** Owner-only reset of administrative access.', start);
assert.ok(start >= 0 && end > start, 'Owner staff provisioning function must exist');
const implementation = source.slice(start, end);

assert.match(implementation, /await auth\.authStateReady\(\)/, 'Wait for Firebase auth restoration');
assert.match(implementation, /await sessionUser\.reload\(\)/, 'Refresh the authenticated owner profile');
assert.match(implementation, /await sessionUser\.getIdToken\(true\)/, 'Refresh the owner ID token');
assert.match(implementation, /isOwnerEmail\(ownerUser\.email\)/, 'Only the configured owner email may provision staff');
assert.match(implementation, /ownerUser\.emailVerified/, 'Require verified owner email');
assert.match(implementation, /getSecondaryProvisionAuth\(\)/, 'Create staff users in the isolated secondary Auth instance');
assert.match(implementation, /assignedBy = ownerUser\.email/, 'Record the verified owner as the assigning authority');


assert.match(portal, /const unsubRequests = \(isOwner \|\| canManageTeam\)/,
  'Only the owner or staff with team-management permission should subscribe to staff activation requests.');
assert.match(portal, /const u1 = canReadStores \? subscribeAllStores\(setStores\) : \(\) => undefined/,
  'Store subscriptions must be limited to roles with store or operational visibility permissions.');
assert.match(portal, /const u4 = \(isOwner \|\| staffPerm\?\.canResolveIssues\)/,
  'Issue subscriptions must be limited to the owner or issue-resolution staff.');
const permissionResetHook = portal.indexOf('// Keep this permission-driven tab reset effect above all conditional returns.');
const loginReturn = portal.indexOf('if (!firebaseUser) {');
assert.ok(permissionResetHook >= 0 && permissionResetHook < loginReturn,
  'The permission-driven tab reset hook must run before conditional login/access returns to preserve React hook order.');
assert.match(portal, /const canSeeActiveTab =([\\s\\S]*?)if \(!canSeeActiveTab\) setActiveTab\('overview'\)/,
  'Revoked staff permissions must move the user away from a now-forbidden tab.');
assert.match(rules, /perm\('canAddStores'\)[\s\S]*?perm\('canTrackDeliveries'\)/,
  'Store reads must be scoped to staff with a relevant permission.');
assert.match(portal, /const handleToggleStaffFlag = async[\s\S]*?catch \(error\)[\s\S]*?Could not update staff permissions/,
  'Staff permission toggle failures must be caught and shown to the owner.');
assert.match(portal, /const handleDeleteStaff = async[\s\S]*?catch \(error\)[\s\S]*?Could not remove staff access/,
  'Staff permission removal failures must be caught and shown to the owner.');
assert.match(portal, /const handleDeleteAdminRecord = async[\s\S]*?catch \(error\)[\s\S]*?Could not remove admin record/,
  'Legacy admin record removal failures must be caught and shown to the owner.');
assert.match(portal, /disabled=\{staffActionBusy\}[\s\S]*?handleToggleStaffFlag/,
  'Staff actions must prevent repeated submissions while a write is pending.');

console.log('Owner staff-account and permission-scoped data access invariants passed.');
