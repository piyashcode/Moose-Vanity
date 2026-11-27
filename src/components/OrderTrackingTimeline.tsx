import React, { useState } from 'react';
import {
  Check,
  Copy,
  MapPin,
  MessageCircle,
  PackageCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { Order, ORDER_STATUS_STEPS } from '../types/moose';

interface OrderTrackingTimelineProps {
  order: Order;
  onAskAboutOrder?: (order: Order) => void;
  compact?: boolean;
}

const STATUS_BADGE_STYLES: Record<Order['status'], string> = {
  pending: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  confirmed: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
  shipped: 'bg-[#FFEDD5] text-[#9A3412] border-[#FED7AA]',
  delivered: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  cancelled: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
};

export const OrderTrackingTimeline: React.FC<OrderTrackingTimelineProps> = ({
  order,
  onAskAboutOrder,
  compact = false,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);

  const trackingLabel = order.trackingCode || `MOOSE-${order.id.slice(0, 6).toUpperCase()}`;
  const currentStepIdx = ORDER_STATUS_STEPS.findIndex((s) => s.key === order.status);
  const createdDate = order.createdAt?.toDate ? order.createdAt.toDate() : null;
  const updatedDate = order.updatedAt?.toDate ? order.updatedAt.toDate() : null;

  const handleCopyCode = () => {
    void navigator.clipboard?.writeText(trackingLabel);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <article className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              title="Copy tracking code"
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#181715] bg-[#FAF9F6] border border-[#E5E0D8] px-2.5 py-1 rounded-lg hover:border-[#181715] transition-colors"
            >
              <span>{trackingLabel}</span>
              {copiedCode ? (
                <Check className="w-3 h-3 text-[#16A34A]" />
              ) : (
                <Copy className="w-3 h-3 text-[#8C877E]" />
              )}
            </button>

            <span
              className={`px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded-full border ${
                STATUS_BADGE_STYLES[order.status]
              }`}
            >
              {order.status}
            </span>
          </div>

          <p className="text-sm font-semibold text-[#181715]">{order.itemSummary}</p>
          <p className="text-[11px] text-[#6E6A63]">
            {order.paymentMethod} · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
            {createdDate ? ` · Ordered ${createdDate.toLocaleDateString()}` : ''}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-base font-semibold text-[#181715] tabular-nums">
            ${order.total.toFixed(2)}
          </p>
          {order.estimatedDelivery && order.status !== 'cancelled' && (
            <p className="text-[11px] text-[#6E6A63] mt-0.5">
              Est: <span className="font-medium text-[#181715]">{order.estimatedDelivery}</span>
            </p>
          )}
        </div>
      </div>

      {/* Step-by-Step Fulfillment Progress */}
      {order.status === 'cancelled' ? (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FEE2E2]/50 border border-[#FCA5A5] text-xs text-[#991B1B]">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Order Cancelled</p>
            <p className="mt-0.5 text-[#7F1D1D]">
              {order.statusNote ||
                'This order has been cancelled. Contact Moose concierge if you need assistance.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-[#FAF9F6] border border-[#F2EFEA] rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-4 gap-2">
            {ORDER_STATUS_STEPS.map((step, idx) => {
              const isCompleted = currentStepIdx > idx || order.status === 'delivered';
              const isCurrent = currentStepIdx === idx && order.status !== 'delivered';
              return (
                <div key={step.key} className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 transition-colors ${
                        isCompleted
                          ? 'bg-[#181715] text-white'
                          : isCurrent
                          ? 'bg-[#D95D41] text-white ring-4 ring-[#D95D41]/15'
                          : 'bg-white border border-[#D7D2C9] text-[#8C877E]'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                    </span>
                    {idx < ORDER_STATUS_STEPS.length - 1 && (
                      <div
                        className={`h-0.5 flex-1 rounded-full ${
                          currentStepIdx > idx ? 'bg-[#181715]' : 'bg-[#E5E0D8]'
                        }`}
                      />
                    )}
                  </div>
                  <div>
                    <p
                      className={`text-[11px] font-semibold leading-tight ${
                        isCompleted || isCurrent ? 'text-[#181715]' : 'text-[#8C877E]'
                      }`}
                    >
                      {step.label}
                    </p>
                    {!compact && (
                      <p className="text-[10px] text-[#6E6A63] hidden sm:block mt-0.5">
                        {step.hint}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {order.statusNote && (
            <div className="pt-2.5 border-t border-[#E5E0D8] flex items-start gap-2 text-xs text-[#4A4742]">
              <PackageCheck className="w-4 h-4 text-[#D95D41] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <span className="font-medium text-[#181715]">Atelier Update: </span>
                <span>{order.statusNote}</span>
                {updatedDate && (
                  <span className="text-[10px] text-[#8C877E] ml-2">
                    ({updatedDate.toLocaleDateString()})
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Courier & Delivery Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-[#6E6A63]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <Truck className="w-3.5 h-3.5 text-[#8C877E]" />
            <span>{order.carrier || 'Moose Atelier Courier'}</span>
            {order.trackingNumber && (
              <span className="font-mono text-[#181715]">· #{order.trackingNumber}</span>
            )}
          </span>
          <span className="inline-flex items-center gap-1 max-w-[260px] truncate">
            <MapPin className="w-3.5 h-3.5 text-[#8C877E] shrink-0" />
            <span className="truncate">{order.address}</span>
          </span>
        </div>

        {onAskAboutOrder && (
          <button
            type="button"
            onClick={() => onAskAboutOrder(order)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#181715] hover:text-[#D95D41] transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Ask Concierge</span>
          </button>
        )}
      </div>
    </article>
  );
};
