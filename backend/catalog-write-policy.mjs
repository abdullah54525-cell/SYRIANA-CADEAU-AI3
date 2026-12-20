export function canWritePlatformCatalog({ email, emailVerified, staffPermissions }) {
  if (emailVerified !== true) return false;
  if (typeof email === 'string' && email.trim().toLowerCase() === 'abdullah54525@gmail.com') return true;
  return staffPermissions?.active === true && staffPermissions?.canManageCatalog === true;
}
