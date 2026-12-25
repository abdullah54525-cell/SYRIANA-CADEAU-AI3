/**
 * Syriana Kado customer and merchant policy baseline.
 *
 * IMPORTANT:
 * - Payment gateway is not configured in the current application.
 * - Transfer-fee values are intentionally not hard-coded; the owner must configure
 *   the actual provider fee before any points/refund calculation is enabled.
 * - This module defines the approved policy text and deterministic eligibility rules.
 */
export const POLICY_VERSION = '2026-12-26.2';

export const POLICY_DEADLINES = {
  exchangeDays: 7,
  returnDays: 3,
} as const;

export type CustomerRequestKind = 'exchange' | 'return' | 'cancel';
export type CustomerRequestStatus =
  | 'submitted'
  | 'awaiting_customer_delivery'
  | 'received_by_store'
  | 'inspection_approved'
  | 'inspection_rejected'
  | 'points_credited'
  | 'cancelled'
  | 'rejected';

export interface CustomerPolicyRequest {
  requestId: string;
  orderId: string;
  customerUid: string;
  storeId: string;
  merchantUid: string;
  kind: CustomerRequestKind;
  status: CustomerRequestStatus;
  reason: string;
  productUndamaged: boolean;
  customerDeliversToStore: boolean;
  merchantInspectionApproved?: boolean;
  transferFeeAmount?: number;
  pointsAmount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransferFeeConfig {
  /** Actual fee charged by the payment/transfer provider, in the order currency. */
  fixedAmount: number;
  /** Optional percentage fee, expressed as 0..1 (e.g. 0.025 for 2.5%). */
  percentage: number;
}

export interface PointsCredit {
  grossAmount: number;
  transferFee: number;
  pointsAmount: number;
  currency: string;
}

export const CUSTOMER_POLICY_AR = [
  'الاستبدال متاح خلال 7 أيام فقط من تاريخ توصيل/استلام المنتج، بشرط أن يكون المنتج سليماً وغير مستخدم أو متضرر، وأن يقوم العميل بإيصال المنتج إلى المتجر خلال المهلة المحددة. بعد انتهاء مدة الأيام السبعة لا يكون التطبيق أو المتجر مسؤولاً عن قبول طلب الاستبدال.',
  'الاسترجاع متاح خلال 3 أيام فقط من تاريخ التوصيل. يتولى العميل إعادة المنتج إلى المتجر خلال هذه المهلة، ويقوم صاحب المتجر بفحصه. لا تُعتمد عملية الاسترجاع إلا بعد تأكيد صاحب المتجر أن المنتج سليم وغير متضرر. بعد انتهاء مدة الأيام الثلاثة لا يكون التطبيق أو المتجر مسؤولاً عن قبول طلب الاسترجاع. بعد الموافقة، تُضاف قيمة المنتج إلى نقاط العميل بعد خصم رسوم التحويل الفعلية، وذلك بعد تفعيل وسيلة الدفع وضبط رسومها.',
  'إلغاء الطلب بعد الدفع: عند قبول الإلغاء وفق حالة الطلب، يُعاد صافي المبلغ إلى العميل على هيئة نقاط داخل التطبيق بعد خصم رسوم التحويل الفعلية فقط. لا تُفعّل هذه العملية قبل ربط وسيلة الدفع وتأكيد الرسوم.',
  'الاستبدال المجاني الذي يوافق عليه المتجر بعد إتمام الطلب: يتحمل المتجر تكلفة توصيل المنتج البديل إلى العميل مرة ثانية.',
  'تُستخدم النقاط للشراء من أي متجر داخل تطبيق سريانا كادو، ويظهر للعميل رصيد النقاط وسجل الإضافات والخصومات والاستخدام.',
  'لا يُقبل الاسترجاع أو الاستبدال إذا كان المنتج متضرراً بسبب العميل أو لا تتوافر شروط سلامته. ويجب توثيق نتيجة فحص المتجر وسبب الرفض داخل الطلب.',
] as const;

export const CUSTOMER_POLICY_EN = [
  'Exchange is available for 7 days only from the delivery/receipt date, provided the item is unused, undamaged and in its original condition. The customer must deliver the item to the store within this period. After the 7-day period expires, neither the app nor the store is responsible for accepting an exchange request.',
  'Return is available for 3 days only from the delivery date. The customer must return the item to the store within this period. The merchant must inspect it and explicitly confirm that it is in good condition before approval. After the 3-day period expires, neither the app nor the store is responsible for accepting a return request. After approval, the eligible item value is credited as in-app points after deducting the actual transfer fee, once payment and its fee configuration are enabled.',
  'Order cancellation after payment is subject to the order status. The net refundable amount is credited as in-app points after deducting only the actual transfer fee. This flow must remain disabled until a payment provider and its actual fees are configured.',
  'For a free replacement approved by the store after order completion, the store bears the cost of delivering the replacement to the customer a second time.',
  'Points can be used to purchase from any store in Syriana Kado. The customer can view the points balance and a ledger of credits, deductions and redemptions.',
  'A return or exchange may be declined if the item was damaged by the customer or does not meet the condition requirements. The merchant must record the inspection result and reason in the order.',
] as const;

export const MERCHANT_AGREEMENT_AR = [
  'يلتزم المتجر بإتاحة الاستبدال خلال 7 أيام فقط من تاريخ التوصيل، وفق شروط سلامة المنتج، وعلى العميل إيصال المنتج إلى المتجر خلال المهلة. بعد انتهاء المهلة لا يكون التطبيق أو المتجر مسؤولاً عن قبول طلب الاستبدال.',
  'يلتزم المتجر بإتاحة طلب الاسترجاع خلال 3 أيام فقط من تاريخ التوصيل، ويجب على العميل إيصال المنتج إلى المتجر خلال هذه المهلة. لا يعتمد المتجر الاسترجاع قبل استلام المنتج وفحصه وتسجيل نتيجة الفحص صراحةً. بعد انتهاء المهلة لا يكون التطبيق أو المتجر مسؤولاً عن قبول طلب الاسترجاع.',
  'يتحمل المتجر تكلفة توصيل المنتج البديل مرة ثانية في حالات الاستبدال المجاني التي يوافق عليها بعد إتمام الطلب.',
  'يلتزم المتجر بعدم رفض الطلب تعسفياً خلال المدد المحددة، وتسجيل سبب واضح عند رفض الاسترجاع أو الاستبدال.',
  'تُسجل جميع طلبات الإلغاء والاستبدال والاسترجاع ونتائج الفحص في سجل الطلبات داخل التطبيق.',
] as const;

export const MERCHANT_AGREEMENT_EN = [
  'The store must allow exchanges for 7 days only from delivery, subject to the item-condition requirements. The customer must deliver the item to the store within this period. After the deadline, neither the app nor the store is responsible for accepting an exchange request.',
  'The store must allow return requests for 3 days only from delivery. The customer must deliver the item to the store within this period. The store must receive and inspect the item and explicitly record the inspection result before approving a return. After the deadline, neither the app nor the store is responsible for accepting a return request.',
  'The store bears the second delivery cost for free replacements it approves after order completion.',
  'The store must not reject an eligible in-window request arbitrarily and must record a clear reason for any rejection.',
  'All cancellation, exchange, return requests and inspection outcomes must be recorded in the app order history.',
] as const;

/** A return is eligible only inside the 3-day window and after delivery. */
export function isReturnWithinWindow(deliveredAtMs: number, nowMs = Date.now()): boolean {
  return Number.isFinite(deliveredAtMs)
    && nowMs >= deliveredAtMs
    && nowMs - deliveredAtMs <= POLICY_DEADLINES.returnDays * 24 * 60 * 60 * 1000;
}

/** An exchange is eligible only inside the 7-day window and for an undamaged item. */
export function isExchangeEligible(
  deliveredAtMs: number,
  productUndamaged: boolean,
  nowMs = Date.now()
): boolean {
  return productUndamaged
    && Number.isFinite(deliveredAtMs)
    && nowMs >= deliveredAtMs
    && nowMs - deliveredAtMs <= POLICY_DEADLINES.exchangeDays * 24 * 60 * 60 * 1000;
}

/** No fee is guessed: the caller must supply the provider's configured actual fee. */
export function calculatePointsCredit(
  grossAmount: number,
  currency: string,
  feeConfig: TransferFeeConfig
): PointsCredit {
  if (!Number.isFinite(grossAmount) || grossAmount < 0) {
    throw new Error('Invalid gross amount.');
  }
  if (
    !Number.isFinite(feeConfig.fixedAmount)
    || feeConfig.fixedAmount < 0
    || !Number.isFinite(feeConfig.percentage)
    || feeConfig.percentage < 0
    || feeConfig.percentage > 1
  ) {
    throw new Error('A valid transfer-fee configuration is required.');
  }
  const transferFee = Math.min(
    grossAmount,
    feeConfig.fixedAmount + grossAmount * feeConfig.percentage
  );
  return {
    grossAmount,
    transferFee,
    pointsAmount: Math.max(0, grossAmount - transferFee),
    currency,
  };
}
