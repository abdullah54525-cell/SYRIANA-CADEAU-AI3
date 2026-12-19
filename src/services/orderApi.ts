const ORDER_API_URL = (import.meta.env.VITE_ORDER_API_URL || 'https://syriana-cadeau-order-api-mhwe.onrender.com').trim().replace(/\/$/, '');

export interface TrustedOrderRequest {
  idempotencyKey: string;
  governorateId: string;
  deliveryCity: string;
  recipientName: string;
  recipientAddress: string;
  recipientPhone: string;
  orderNotes?: string;
  cardMessage?: string;
  items: Array<{
    productId: string;
    quantity: number;
    selectedSize?: string;
    cardMessage?: string;
  }>;
}

export interface TrustedOrderResponse {
  masterOrderId: string;
  totalUSD: number;
  paymentStatus: 'pending_payment_setup';
  subOrders: Array<{
    orderId: string;
    storeId: string;
    status: 'pending_merchant';
    subtotalUSD: number;
  }>;
}

export async function submitTrustedOrder(
  idToken: string,
  payload: TrustedOrderRequest
): Promise<TrustedOrderResponse> {
  if (!ORDER_API_URL) throw new Error('ORDER_API_NOT_CONFIGURED');
  const response = await fetch(`${ORDER_API_URL}/v1/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorCode = typeof result.error === 'string' ? result.error : 'ORDER_SUBMISSION_FAILED';
    throw new Error(errorCode);
  }
  return result as TrustedOrderResponse;
}

export async function updateTrustedOrderStatus(
  idToken: string,
  payload: { orderId: string; status: string; rejectionReason?: string; courierName?: string; etaMinutes?: string }
): Promise<void> {
  if (!ORDER_API_URL) throw new Error('ORDER_API_NOT_CONFIGURED');
  const response = await fetch(`${ORDER_API_URL}/v1/orders/${encodeURIComponent(payload.orderId)}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status: payload.status,
      ...(payload.rejectionReason ? { rejectionReason: payload.rejectionReason } : {}),
      ...(payload.courierName ? { courierName: payload.courierName } : {}),
      ...(payload.etaMinutes ? { etaMinutes: payload.etaMinutes } : {})
    })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'ORDER_STATUS_UPDATE_FAILED');
}
