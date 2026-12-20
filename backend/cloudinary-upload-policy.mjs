export function resolveStoreImageFolder({ isOwner, staffCanManageCatalog, userUid, entityId, profileRole }) {
  if (isOwner || staffCanManageCatalog) {
    return `syriana-cadeau/platform/${userUid}/stores/${entityId}`;
  }
  if (!userUid || entityId !== userUid || profileRole !== 'merchant') return null;
  return `syriana-cadeau/merchant-applications/${userUid}/store`;
}
