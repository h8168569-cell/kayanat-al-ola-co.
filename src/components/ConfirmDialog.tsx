import { AlertTriangle, X } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../i18n';

interface ConfirmDialogProps {
  lang: Language;
  isOpen: boolean;
  title: string;
  description: string;
  targetLabel: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
}

export function ConfirmDialog({
  lang,
  isOpen,
  title,
  description,
  targetLabel,
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  if (!isOpen) return null;
  const t = translations[lang];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#2E143D]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md bg-white border border-[#DFC9EC] rounded-lg shadow-xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DFC9EC]">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-[4px] bg-[#FFEAEF] border border-[#D83A52]/25 text-[#D83A52] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="confirm-dialog-title"
                className="text-sm font-bold text-[#231F20]"
              >
                {title}
              </h2>
              <p className="mt-0.5 text-xs font-mono-data text-[#5E466E] break-all">
                {targetLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label={t.actions.close}
            className="p-1.5 text-[#5E466E] hover:text-[#231F20] hover:bg-[#FAF6FD] rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-4">
          <p className="text-xs text-[#5E466E] leading-relaxed">{description}</p>
        </div>

        <div className="px-6 py-3.5 bg-[#FAF6FD] border-t border-[#DFC9EC] flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] transition-colors"
          >
            {t.actions.cancel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className="px-4 py-2 text-xs font-medium text-white bg-[#D83A52] hover:opacity-90 disabled:opacity-60 rounded-[4px] transition-opacity"
          >
            {loading ? t.actions.deleting : t.actions.confirmDelete}
          </button>
        </div>
      </div>
    </div>
  );
}
