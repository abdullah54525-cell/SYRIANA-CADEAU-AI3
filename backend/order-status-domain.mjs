export const ORDER_STATUSES = Object.freeze([
  'pending_merchant', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'rejected'
]);

const NEXT_STATUSES = Object.freeze({
  pending_merchant: ['accepted', 'rejected'],
  accepted: ['preparing', 'rejected'],
  preparing: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: [],
  rejected: []
});

export function isValidOrderTransition(currentStatus, nextStatus) {
  return typeof currentStatus === 'string'
    && typeof nextStatus === 'string'
    && (currentStatus === nextStatus || (NEXT_STATUSES[currentStatus] || []).includes(nextStatus));
}
