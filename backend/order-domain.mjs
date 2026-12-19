export function canPlaceOrderForRole(role) {
  return role === 'customer' || role === 'merchant';
}

export function validateOrderInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('INVALID_BODY');
  const lines = body.items;
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 50) throw new Error('INVALID_ITEMS');
  const idempotencyKey = String(body.idempotencyKey || '').trim();
  if (!/^[A-Za-z0-9_-]{16,100}$/.test(idempotencyKey)) throw new Error('INVALID_IDEMPOTENCY_KEY');
  const recipientName = clean(body.recipientName, 100);
  const recipientAddress = clean(body.recipientAddress, 300);
  const recipientPhone = clean(body.recipientPhone, 40);
  const orderNotes = clean(body.orderNotes || '', 500);
  const cardMessage = clean(body.cardMessage || '', 500);
  const governorateId = clean(body.governorateId, 80);
  const deliveryCity = clean(body.deliveryCity, 100);
  if (!recipientName || !recipientAddress || !recipientPhone || !governorateId || !deliveryCity) {
    throw new Error('MISSING_DELIVERY_DETAILS');
  }
  const normalized = lines.map((line) => {
    const productId = clean(line?.productId, 120);
    const quantity = Number(line?.quantity);
    const selectedSize = line?.selectedSize == null ? '' : clean(line.selectedSize, 60);
    const lineCardMessage = line?.cardMessage == null ? '' : clean(line.cardMessage, 500);
    if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new Error('INVALID_LINE');
    return { productId, quantity, selectedSize, cardMessage: lineCardMessage };
  });
  return { idempotencyKey, recipientName, recipientAddress, recipientPhone, orderNotes, cardMessage, governorateId, deliveryCity, items: normalized };
}

function clean(value, max) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, max);
}

export function calculateMerchantCommission(subtotalUSD, above1000Rate) {
  if (!Number.isFinite(subtotalUSD) || subtotalUSD <= 0) throw new Error('INVALID_SUBTOTAL');
  let rate;
  if (subtotalUSD <= 100) rate = 0.03;
  else if (subtotalUSD <= 200) rate = 0.025;
  else if (subtotalUSD <= 500) rate = 0.02;
  else if (subtotalUSD <= 1000) rate = 0.01;
  else {
    if (!Number.isFinite(above1000Rate) || above1000Rate < 0 || above1000Rate > 0.2) {
      throw new Error('OWNER_COMMISSION_RATE_NOT_CONFIGURED');
    }
    rate = above1000Rate;
  }
  const feeUSD = Math.round(subtotalUSD * rate * 100) / 100;
  return { rate, feeUSD, merchantNetUSD: Math.round((subtotalUSD - feeUSD) * 100) / 100 };
}

export function validateCommissionRate(value) {
  const rate = Number(value);
  if (!Number.isFinite(rate) || rate < 0 || rate > 0.2) throw new Error('INVALID_COMMISSION_RATE');
  return rate;
}
