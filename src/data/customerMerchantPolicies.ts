/**
 * Syriana Kado customer and merchant policy baseline.
 *
 * IMPORTANT:
 * - Payment gateway is not configured in the current application.
 * - Transfer-fee values are intentionally not hard-coded; the owner must configure
 *   the actual provider fee before any points/refund calculation is enabled.
 * - This module defines the approved policy text and deterministic eligibility rules.
 */
export const POLICY_VERSION = '2026-12-26.1';

export const POLICY_DEADLINES = {
  exchangeDays: 15,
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
  'الاستبدال خلال 15 يوماً من تاريخ استلام المنتج، بشرط أن يكون المنتج سليماً وغير مستخدم أو متضرر، وأن يعيده العميل إلى المتجر ويتحمل توصيله إلى المتجر.',
  'الاسترجاع خلال 3 أيام من تاريخ التوصيل. يتولى العميل إعادة المنتج إلى المتجر، ويقوم صاحب المتجر بفحصه. لا تُعتمد عملية الاسترجاع إلا بعد تأكيد صاحب المتجر أن المنتج سليم وغير متضرر. بعد الموافقة، تُضاف قيمة المنتج إلى نقاط العميل بعد خصم رسوم التحويل الفعلية.',
  'إلغاء الطلب بعد الدفع: عند قبول الإلغاء وفق حالة الطلب، يُعاد صافي المبلغ إلى العميل على هيئة نقاط داخل التطبيق بعد خصم رسوم التحويل الفعلية فقط. لا تُفعّل هذه العملية قبل ربط وسيلة الدفع وتأكيد الرسوم.',
  'الاستبدال المجاني الذي يوافق عليه المتجر بعد إتمام الطلب: يتحمل المتجر تكلفة توصيل المنتج البديل إلى العميل مرة ثانية.',
  'تُستخدم النقاط للشراء من أي متجر داخل تطبيق سريانا كادو، ويظهر للعميل رصيد النقاط وسجل الإضافات والخصومات والاستخدام.',
  'لا يُقبل الاسترجاع أو الاستبدال إذا كان المنتج متضرراً بسبب العميل أو لا تتوافر شروط سلامته. ويجب توثيق نتيجة فحص المتجر وسبب الرفض داخل الطلب.',
] as const;

export const CUSTOMER_POLICY_EN = [
  'Exchange is available within 15 days from delivery if the item is unused, undamaged and in its original condition. The customer is responsible for delivering the item back to the store.',
  'Return is available within 3 days from delivery. The customer returns the item to the store. The merchant must inspect it and explicitly confirm that it is in good condition before approval. After approval, the net item value is credited as in-app points after deducting the actual transfer fee.',
  'Order cancellation after payment is subject to the order status. The net refundable amount is credited as in-app points after deducting only the actual transfer fee. This flow must remain disabled until a payment provider and its actual fees are configured.',
  'For a free replacement approved by the store after order completion, the store bears the cost of delivering the replacement to the customer a second time.',
  'Points can be used to purchase from any store in Syriana Kado. The customer can view the points balance and a ledger of credits, deductions and redemptions.',
  'A return or exchange may be declined if the item was damaged by the customer or does not meet the condition requirements. The merchant must record the inspection result and reason in the order.',
] as const;

export const MERCHANT_AGREEMENT_AR = [
  'يلتزم المتجر بإتاحة الاستبدال وفق المدد والشروط المنشورة في سياسة التطبيق.',
  'في طلب الاسترجاع، لا يملك المتجر اعتماد الاسترجاع قبل استلام المنتج وفحصه وتسجيل نتيجة الفحص صراحةً.',
  'يتحمل المتجر تكلفة توصيل المنتج البديل مرة ثانية في حالات الاستبدال المجاني التي يوافق عليها.',
  'يلتزم المتجر بعدم رفض الطلب تعسفياً، وتسجيل سبب واضح عند رفض الاسترجاع أو الاستبدال.',
  'تُسجل جميع طلبات الإلغاء والاستبدال والاسترجاع ونتائج الفحص في سجل الطلبات داخل التطبيق.',
] as const;

export const MERCHANT_AGREEMENT_EN = [
  'The store must honor exchanges within the deadlines and conditions published in the app policy.',
  'A return cannot be approved until the store receives and inspects the item and explicitly records the inspection result.',
  'The store bears the second delivery cost for free replacements it approves.',
  'The store must not reject a request arbitrarily and must record a clear reason for any rejection.',
  'All cancellation, exchange and return requests and inspection outcomes must be recorded in the app order history.',
] as const;

/** A return is eligible only inside the 3-day window and after delivery. */
export function isReturnWithinWindow(deliveredAtMs: number, nowMs = Date.now()): boolean {
  return Number.isFinite(deliveredAtMs)
    && nowMs >= deliveredAtMs
    && nowMs - deliveredAtMs <= POLICY_DEADLINES.returnDays * 24 * 60 * 60 * 1000;
}

/** An exchange is eligible only inside the 15-day window and for an undamaged item. */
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
