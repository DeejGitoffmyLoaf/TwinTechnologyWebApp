import React from 'react';
import { ShieldAlert, X } from 'lucide-react';

interface WorkspaceConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  details?: string[];
  confirmLabel?: string;
  isSubmitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const WorkspaceConfirmModal: React.FC<WorkspaceConfirmModalProps> = ({
  open,
  title,
  description,
  details = [],
  confirmLabel = 'Confirm Action',
  isSubmitting = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workspace-confirm-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#0F131A] border border-white/[0.1] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0070F3]/15 border border-[#0070F3]/30 flex items-center justify-center text-[#00A3FF]">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h2
              id="workspace-confirm-title"
              className="font-display text-lg font-semibold text-white"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="text-[#94A3B8] hover:text-white transition-colors p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#CBD5E1] leading-relaxed mb-4">{description}</p>

        {details.length > 0 && (
          <ul className="mb-5 space-y-1.5 rounded-lg bg-[#07090D] border border-white/[0.06] p-3 text-xs text-[#94A3B8]">
            {details.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
                • {item}
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg border border-white/[0.1] bg-[#161C26] hover:bg-[#1E2634] text-sm font-medium text-[#E2E8F0] transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] hover:opacity-95 text-sm font-medium text-white transition-opacity disabled:opacity-50 whitespace-nowrap"
          >
            {isSubmitting ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
