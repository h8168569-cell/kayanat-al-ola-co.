import { Clock, Globe, LogOut, ShieldAlert } from 'lucide-react';
import { Language, UserAccessStatus } from '../types';
import { translations } from '../i18n';
import { KayanatLogo } from './KayanatLogo';

interface AccessPendingScreenProps {
  lang: Language;
  displayName: string;
  email: string;
  accessStatus: UserAccessStatus;
  onToggleLanguage: () => void;
  onSignOut: () => void;
}

export function AccessPendingScreen({
  lang,
  displayName,
  email,
  accessStatus,
  onToggleLanguage,
  onSignOut,
}: AccessPendingScreenProps) {
  const t = translations[lang];
  const isRevoked = accessStatus === 'revoked';

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F4ECF8] flex flex-col justify-between p-6 sm:p-10"
    >
      {/* Top Bar */}
      <div className="max-w-2xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <KayanatLogo className="h-14 w-auto object-contain shrink-0" />
          <div className="border-s border-[#DFC9EC] ps-3">
            <div className="text-sm font-bold text-[#231F20]">{t.brandName}</div>
            <div className="text-xs text-[#5E466E]">{t.companyFull}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleLanguage}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-[#5E466E]" aria-hidden="true" />
          <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </div>

      {/* Main Status Card */}
      <main className="max-w-lg w-full mx-auto my-auto py-8">
        <div className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="h-1.5 w-full grid grid-cols-3" aria-hidden="true">
            <div className="bg-[#6F358E]" />
            <div className="bg-[#F29B1E]" />
            <div className="bg-[#0068B3]" />
          </div>
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div
                className={`w-11 h-11 rounded-[6px] flex items-center justify-center shrink-0 ${
                  isRevoked
                    ? 'bg-[#FFEAEF] text-[#D83A52] border border-[#D83A52]/25'
                    : 'bg-[#FFF8EB] text-[#965400] border border-[#F29B1E]/40'
                }`}
              >
                {isRevoked ? (
                  <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Clock className="w-5 h-5" aria-hidden="true" />
                )}
              </div>
              <div>
                <h1 className="text-lg font-bold text-[#231F20] tracking-tight">
                  {isRevoked ? t.permissions.revokedTitle : t.permissions.pendingTitle}
                </h1>
                <p className="mt-1.5 text-sm text-[#5E466E] leading-relaxed">
                  {isRevoked ? t.permissions.revokedSubtitle : t.permissions.pendingSubtitle}
                </p>
              </div>
            </div>

            <div className="border-t border-b border-[#DFC9EC] py-4 space-y-3">
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="text-[#5E466E]">{t.permissions.requestedAccount}</span>
                <div className="text-end min-w-0">
                  <div className="font-semibold text-[#231F20] truncate">{displayName}</div>
                  <div className="font-mono-data text-[#5E466E] truncate">{email}</div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="text-[#5E466E]">{t.permissions.statusLabel}</span>
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    isRevoked ? 'text-[#D83A52]' : 'text-[#965400]'
                  }`}
                >
                  {isRevoked ? (
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isRevoked ? t.permissions.statusRevoked : t.permissions.statusPending}
                  </span>
                </span>
              </div>
            </div>

            {!isRevoked && (
              <p className="text-xs text-[#5E466E] leading-relaxed">
                {t.permissions.awaitingAdminNote}
              </p>
            )}

            <button
              type="button"
              onClick={onSignOut}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] transition-colors"
            >
              <LogOut className="w-4 h-4 text-[#5E466E]" aria-hidden="true" />
              <span>{t.permissions.signOutSwitch}</span>
            </button>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-[#5E466E]">
        {t.companyFull}
      </footer>
    </div>
  );
}
