import { useState } from 'react';
import { Check, Copy, Download, Share, Smartphone, X } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { KayanatLogo } from './KayanatLogo';

interface PWAInstallButtonProps {
  lang: Language;
  compactOnMobile?: boolean;
}

export function PWAInstallButton({
  lang,
  compactOnMobile = true,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } =
    usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const t = translations[lang].pwa;
  const actionsT = translations[lang].actions;
  const isAr = lang === 'ar';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={t.installBtn}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#6F358E] bg-white hover:bg-[#F4ECF8] border border-[#C7A6DC] rounded-[4px] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F358E]"
      >
        <Download className="w-3.5 h-3.5 text-[#6F358E] shrink-0" aria-hidden="true" />
        <span className={compactOnMobile ? 'hidden md:inline' : ''}>
          {t.installBtn}
        </span>
        {compactOnMobile && (
          <span className="md:hidden">{t.installShort}</span>
        )}
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E143D]/60 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div className="w-full max-w-md rounded-lg bg-white border border-[#DFC9EC] shadow-xl overflow-hidden">
            <div className="h-1 w-full grid grid-cols-3" aria-hidden="true">
              <div className="bg-[#6F358E]" />
              <div className="bg-[#F29B1E]" />
              <div className="bg-[#0068B3]" />
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-lg border border-[#DFC9EC] bg-[#F4ECF8] flex items-center justify-center p-1.5 shrink-0">
                    <KayanatLogo className="w-full h-full object-contain" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="pwa-install-title"
                      className="text-base font-bold text-[#231F20] truncate"
                    >
                      {t.modalTitle}
                    </h2>
                    <p className="text-xs text-[#5E466E] mt-0.5 leading-relaxed">
                      {t.modalSubtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label={actionsT.close}
                  className="p-1.5 text-[#5E466E] hover:text-[#231F20] hover:bg-[#FAF6FD] rounded-md shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {isIOS ? (
                  <div className="p-3.5 rounded-md border border-[#DFC9EC] bg-[#FAF6FD] space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#6F358E]">
                      <Share className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.iosTitle}</span>
                    </div>
                    <ol className="text-xs text-[#231F20] space-y-1.5 list-decimal list-inside leading-relaxed">
                      <li>{t.iosStep1}</li>
                      <li>{t.iosStep2}</li>
                    </ol>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-md border border-[#DFC9EC] bg-[#FAF6FD] space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#6F358E]">
                      <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.desktopTitle}</span>
                    </div>
                    <ol className="text-xs text-[#231F20] space-y-1.5 list-decimal list-inside leading-relaxed">
                      <li>{t.desktopStep1}</li>
                      <li>{t.desktopStep2}</li>
                    </ol>
                  </div>
                )}

                {isInIframe && (
                  <div className="p-3 rounded-md border border-[#F29B1E]/40 bg-[#FFF8EB] text-xs text-[#965400] space-y-2.5">
                    <p className="leading-relaxed">{t.iframeHint}</p>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#231F20] bg-white hover:bg-[#FAF6FD] border border-[#C7A6DC] rounded-[4px] transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#00854D]" aria-hidden="true" />
                          <span className="text-[#00854D]">{t.copiedLink}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#5E466E]" aria-hidden="true" />
                          <span>{t.copyLinkBtn}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#6F358E] hover:bg-[#592775] rounded-[4px] transition-colors"
                >
                  {actionsT.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
