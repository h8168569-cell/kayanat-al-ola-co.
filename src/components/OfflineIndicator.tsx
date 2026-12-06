import { WifiOff } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  lang: Language;
}

export function OfflineIndicator({ lang }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="fixed bottom-4 start-4 z-50 inline-flex items-center gap-2 rounded-md border border-[#F29B1E]/60 bg-[#2E143D] px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#F29B1E] shrink-0" aria-hidden="true" />
      <span>{translations[lang].pwa.offlineBanner}</span>
    </div>
  );
}
