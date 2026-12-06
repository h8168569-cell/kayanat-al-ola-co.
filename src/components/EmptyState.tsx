import { SearchX } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../i18n';

interface EmptyStateProps {
  lang: Language;
  onReset: () => void;
}

export function EmptyState({ lang, onReset }: EmptyStateProps) {
  const t = translations[lang];

  return (
    <div className="py-12 px-6 text-center bg-white border border-[#DFC9EC] rounded-lg shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
      <div className="mx-auto w-10 h-10 rounded-[6px] bg-[#E6D6F0] flex items-center justify-center text-[#0068B3] mb-3">
        <SearchX className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-bold text-[#231F20]">{t.common.noResultsTitle}</h3>
      <p className="mt-1 text-xs text-[#5E466E] max-w-md mx-auto">{t.common.noResultsDesc}</p>
      <button
        type="button"
        onClick={onReset}
        className="mt-4 inline-flex items-center px-3.5 py-2 text-xs font-medium text-[#0068B3] bg-[#E2F0FA]/60 hover:bg-[#E2F0FA] rounded-[4px] transition-colors"
      >
        {t.actions.clearFilters}
      </button>
    </div>
  );
}
