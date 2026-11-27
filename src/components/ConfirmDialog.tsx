import React from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  detailLines?: { label: string; value: string }[];
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  detailLines,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md bg-white border border-[#E5E0D8] rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-start justify-between px-6 pt-5 pb-3 border-b border-[#F2EFEA]">
          <h3 id="confirm-dialog-title" className="font-display text-2xl font-semibold text-[#181715]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="p-1.5 rounded-lg text-[#6E6A63] hover:text-[#181715] hover:bg-[#F2EFEA] transition-colors"
            aria-label="Close confirmation dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-4 space-y-4">
          <p className="text-sm text-[#4A4742] leading-relaxed">{description}</p>

          {detailLines && detailLines.length > 0 && (
            <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-lg p-3.5 space-y-2">
              {detailLines.map((item) => (
                <div key={item.label} className="flex items-start justify-between gap-3 text-xs">
                  <span className="text-[#6E6A63] shrink-0">{item.label}</span>
                  <span className="text-[#181715] font-medium text-right break-all">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-[#FAF9F6] border-t border-[#E5E0D8]">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 text-xs font-medium text-[#181715] bg-white border border-[#D7D2C9] rounded-full hover:bg-[#F2EFEA] transition-colors whitespace-nowrap shrink-0"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`px-5 py-2 text-xs font-medium text-white rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
              destructive
                ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                : 'bg-[#181715] hover:bg-[#D95D41]'
            }`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
