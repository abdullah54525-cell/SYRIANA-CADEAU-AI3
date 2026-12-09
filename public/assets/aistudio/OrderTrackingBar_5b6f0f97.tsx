import { AlertTriangle, Check, CheckCircle2, Clock, Gift, Package, Truck } from 'lucide-react';
import { Language, OrderStatus } from '../types';

interface OrderTrackingBarProps {
  status: OrderStatus;
  lang: Language;
  courierName?: string;
  etaMinutes?: string;
  rejectionReason?: string;
  deliveryProof?: string;
  compact?: boolean;
}

const TRACKING_STAGES = [
  {
    key: 'received',
    label: { ar: 'تم استلام الطلب', en: 'Order Received' },
    icon: Package,
  },
  {
    key: 'preparing',
    label: { ar: 'جاري التحضير', en: 'Preparing' },
    icon: Gift,
  },
  {
    key: 'delivering',
    label: { ar: 'الآن بالتوصيل', en: 'Out for Delivery' },
    icon: Truck,
  },
  {
    key: 'delivered',
    label: { ar: 'تم التسليم', en: 'Delivered' },
    icon: CheckCircle2,
  },
] as const;

export function getTrackingStageIndex(status: OrderStatus): number {
  switch (status) {
    case 'pending_merchant':
    case 'accepted':
      return 0;
    case 'preparing':
      return 1;
    case 'out_for_delivery':
      return 2;
    case 'delivered':
      return 3;
    case 'rejected':
    case 'cancelled':
      return -1;
  }
}

function getStageDetailText(status: OrderStatus, lang: Language): string {
  switch (status) {
    case 'pending_merchant':
      return lang === 'ar'
        ? 'تم استلام طلبك بنجاح وبانتظار تأكيد المتجر المباشر.'
        : 'Order received and awaiting store confirmation.';
    case 'accepted':
      return lang === 'ar'
        ? 'تم استلام وقبول الطلب من المتجر وسيدخل مرحلة التجهيز قريباً.'
        : 'Store accepted your gift order and will begin preparing shortly.';
    case 'preparing':
      return lang === 'ar'
        ? 'يقوم المتجر الآن بتجهيز الهدية وتغليفها وكتابة بطاقة الإهداء.'
        : 'The store is wrapping your gift and preparing the card.';
    case 'out_for_delivery':
      return lang === 'ar'
        ? 'المندوب في طريقه الآن لتسليم الهدية إلى المستلم.'
        : 'Courier is on the way to deliver your gift to the recipient.';
    case 'delivered':
      return lang === 'ar'
        ? 'تم تسليم الهدية بنجاح إلى المستلم. شكراً لثقتكم بسريانا كادو.'
        : 'Gift delivered successfully to your loved one.';
    case 'rejected':
      return lang === 'ar'
        ? 'تم رفض الطلب من المتجر. يمكنك التواصل مع الدعم.'
        : 'Order was declined by the store.';
    case 'cancelled':
      return lang === 'ar'
        ? 'تم إلغاء الطلب من قبل إدارة العمليات. تواصل مع الدعم عند الحاجة.'
        : 'Order was cancelled by operations.';
  }
}

export function OrderTrackingBar({
  status,
  lang,
  courierName,
  etaMinutes,
  rejectionReason,
  deliveryProof,
  compact = false,
}: OrderTrackingBarProps) {
  if (status === 'rejected' || status === 'cancelled') {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-bold text-red-700">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {status === 'cancelled'
              ? lang === 'ar'
                ? 'تم إلغاء الطلب من إدارة المنصة'
                : 'Order Cancelled by Platform'
              : lang === 'ar'
                ? 'تم إلغاء / رفض الطلب من المتجر'
                : 'Order Declined by Store'}
          </span>
        </div>
        {rejectionReason && (
          <p className="text-xs text-red-800">
            {lang === 'ar' ? `السبب: ${rejectionReason}` : `Reason: ${rejectionReason}`}
          </p>
        )}
      </div>
    );
  }

  const activeIndex = getTrackingStageIndex(status);
  const progressPercent = (activeIndex / (TRACKING_STAGES.length - 1)) * 100;

  return (
    <div
      className={`rounded-2xl bg-[#F3F6F4] border border-[#DCE5DF] ${
        compact ? 'p-3.5 space-y-3' : 'p-4 space-y-3.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0D5D43]">
          <span className="w-2 h-2 rounded-full bg-[#0D5D43] animate-pulse" aria-hidden="true" />
          <span>{TRACKING_STAGES[activeIndex].label[lang]}</span>
        </span>
        {etaMinutes && status !== 'delivered' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6B63] tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#C4922A]" aria-hidden="true" />
            <span>
              {lang === 'ar' ? `المدة التقديرية: ${etaMinutes}` : `Est. ${etaMinutes}`}
            </span>
          </span>
        )}
      </div>

      <div className="relative pt-1">
        <div
          className="absolute top-[19px] inset-x-[12.5%] h-1 bg-[#DCE5DF] rounded-full overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full bg-[#0D5D43] rounded-full transition-all duration-500 start-0 relative"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="relative grid grid-cols-4 gap-1">
          {TRACKING_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const isCompleted = idx < activeIndex || (idx === 3 && activeIndex === 3);
            const isCurrent = idx === activeIndex && activeIndex < 3;
            const isReached = idx <= activeIndex;

            return (
              <div key={stage.key} className="flex flex-col items-center text-center gap-1.5">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all z-10 ${
                    isCompleted
                      ? 'bg-[#0D5D43] border-[#0D5D43] text-white shadow-sm'
                      : isCurrent
                        ? 'bg-white border-[#0D5D43] text-[#0D5D43] ring-4 ring-[#0D5D43]/15'
                        : 'bg-white border-[#CEDAD3] text-[#8E9E96]'
                  }`}
                >
                  {isCompleted && idx < activeIndex ? (
                    <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  ) : (
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>

                <span
                  className={`text-[10px] sm:text-[11px] leading-tight px-0.5 ${
                    isReached ? 'font-bold text-[#0D5D43]' : 'font-medium text-[#75867E]'
                  }`}
                >
                  {stage.label[lang]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {!compact && (
        <div className="pt-2 border-t border-[#E2EAE5] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-[#42544C]">
          <span>{getStageDetailText(status, lang)}</span>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {courierName && (
              <span className="font-semibold text-[#0D5D43]">
                {lang === 'ar' ? `المندوب: ${courierName}` : `Courier: ${courierName}`}
              </span>
            )}
            {deliveryProof && (
              <span className="font-mono-code text-[#8F6516]">
                {lang === 'ar' ? `إثبات التسليم: ${deliveryProof}` : `Proof: ${deliveryProof}`}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
