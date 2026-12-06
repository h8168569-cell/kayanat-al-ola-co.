import { useState } from 'react';
import {
  Briefcase,
  Building2,
  CalendarClock,
  Crown,
  Globe,
  Landmark,
  LogIn,
  Mail,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { DepartmentPortal, Language } from '../types';
import { translations } from '../i18n';
import { KayanatLogo } from './KayanatLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface SignInScreenProps {
  lang: Language;
  onToggleLanguage: () => void;
  onSignIn: (selectedPortal: DepartmentPortal, companyEmail?: string) => void;
  loading: boolean;
  error: string | null;
}

export function SignInScreen({
  lang,
  onToggleLanguage,
  onSignIn,
  loading,
  error,
}: SignInScreenProps) {
  const isAr = lang === 'ar';
  const t = translations[lang];
  const [imgFailed, setImgFailed] = useState(false);
  const [companyEmail, setCompanyEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [selectedPortal, setSelectedPortal] =
    useState<DepartmentPortal>('project_management');

  const portals: Array<{
    id: DepartmentPortal;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'executive',
      title: t.portals.executive,
      desc: t.portals.executiveDesc,
      icon: Crown,
    },
    {
      id: 'project_management',
      title: t.portals.project_management,
      desc: t.portals.project_managementDesc,
      icon: Briefcase,
    },
    {
      id: 'accounts',
      title: t.portals.accounts,
      desc: t.portals.accountsDesc,
      icon: Landmark,
    },
    {
      id: 'procurement',
      title: t.portals.procurement,
      desc: t.portals.procurementDesc,
      icon: ShoppingCart,
    },
    {
      id: 'attendance',
      title: t.portals.attendance,
      desc: t.portals.attendanceDesc,
      icon: CalendarClock,
    },
  ];

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = companyEmail.trim();
    if (trimmed && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(trimmed)) {
      setEmailError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح للشركة أو تركه فارغاً لاختيار الحساب.'
          : 'Please enter a valid company email address or leave blank to pick an account.'
      );
      return;
    }
    setEmailError('');
    onSignIn(selectedPortal, trimmed || undefined);
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F4ECF8] grid grid-cols-1 lg:grid-cols-12 items-stretch"
    >
      {/* Architectural Showcase Column */}
      <div className="relative lg:col-span-6 min-h-[260px] lg:min-h-screen bg-[#2E143D] overflow-hidden flex flex-col justify-between p-6 sm:p-10">
        {!imgFailed ? (
          <img
            src="/src/assets/images/kayanat_tower_hero_1795682658394.jpg"
            alt={
              isAr
                ? 'برج كيانات التجاري والطبي في الرياض'
                : 'Kayanat Al Ola modern commercial tower in Riyadh'
            }
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#2E143D] via-[#47205E] to-[#6F358E]/65 flex items-center justify-center"
            aria-hidden="true"
          >
            <Building2 className="w-24 h-24 text-white/10" />
          </div>
        )}

        {/* Measured Scrim for Guaranteed WCAG AA Contrast */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#2E143D]/95 via-[#2E143D]/70 to-[#6F358E]/35"
          aria-hidden="true"
        />

        {/* Brand Header Over Photo */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-3 bg-white/95 backdrop-blur-sm px-3.5 py-2 rounded-lg shadow-sm border border-white/40">
            <KayanatLogo className="h-11 w-auto object-contain shrink-0" />
            <div className="border-s border-[#DFC9EC] ps-3">
              <div className="text-xs font-bold text-[#231F20] tracking-tight">
                {isAr ? 'كيانات الأولى' : 'Kayanat Al Ola Co.'}
              </div>
              <div className="text-[11px] text-[#5E466E]">
                {isAr ? 'نظام إدارة المشاريع والإدارات' : 'Enterprise Work OS'}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Architectural Statement */}
        <div className="relative z-10 max-w-xl mt-12 lg:mt-0">
          <div className="text-xs font-semibold text-[#F29B1E] tracking-wide mb-2">
            {isAr
              ? 'إدارة المشاريع، المالية والمشتريات'
              : 'Projects, Finance & Procurement OS'}
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight leading-tight text-balance">
            {isAr
              ? 'منصة موحدة لإدارة المشاريع، الحسابات، والمشتريات مع سجل نشاط تنفيذي.'
              : 'Unified control for projects, accounts, procurement, and executive oversight.'}
          </h2>
          <div className="mt-5 pt-5 border-t border-white/15 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#DFC9EC]">
            <span>{isAr ? 'إدارة المشاريع' : 'Project Management'}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span>{isAr ? 'الحسابات والمالية' : 'Accounts'}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span>{isAr ? 'المشتريات' : 'Procurement'}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span>{isAr ? 'سجل نشاط PM و CEO' : 'PM & CEO Activity Log'}</span>
          </div>
        </div>
      </div>

      {/* Sign-In Form Column */}
      <div className="relative lg:col-span-6 bg-white flex flex-col justify-between p-6 sm:p-10 lg:p-12 border-s border-[#DFC9EC]">
        {/* Kayanat Tri-Color Arch Horizon Stripe */}
        <div
          className="absolute top-0 inset-x-0 h-1 grid grid-cols-3"
          aria-hidden="true"
        >
          <div className="bg-[#6F358E]" />
          <div className="bg-[#F29B1E]" />
          <div className="bg-[#0068B3]" />
        </div>

        <div className="flex items-center justify-end gap-2">
          <PWAInstallButton lang={lang} compactOnMobile={false} />
          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#231F20] bg-[#F4ECF8] hover:bg-[#E6D6F0] border border-[#C7A6DC] rounded-[4px] transition-colors duration-150"
          >
            <Globe className="w-3.5 h-3.5 text-[#5E466E]" aria-hidden="true" />
            <span>{isAr ? 'English' : 'العربية'}</span>
          </button>
        </div>

        <main className="max-w-md w-full mx-auto my-auto py-6">
          <div className="mb-5">
            <KayanatLogo className="w-48 sm:w-52 h-auto object-contain" />
          </div>

          <div className="text-xs font-semibold text-[#6F358E] mb-1.5">
            {isAr
              ? 'مرحباً بكم في كيانات الأولى · بوابة بريد الشركة'
              : 'Welcome to Kayanat Al Ola · Company Mail Portal'}
          </div>
          <h1 className="text-2xl font-bold text-[#231F20] tracking-tight">
            {isAr
              ? 'تسجيل الدخول ببريد الشركة'
              : 'Company Mail Sign-In'}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#5E466E] leading-relaxed">
            {t.portals.subtitle}
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Company Mail Input */}
            <div>
              <label
                htmlFor="company-mail-input"
                className="block text-xs font-semibold text-[#231F20] mb-1.5"
              >
                {isAr ? 'البريد الإلكتروني للشركة' : 'Company Mail Address'}
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#5E466E] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="company-mail-input"
                  type="email"
                  value={companyEmail}
                  onChange={(e) => {
                    setCompanyEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  placeholder={isAr ? 'name@kayanatalola.sa' : 'name@kayanatalola.sa'}
                  dir="ltr"
                  className="w-full ps-9 pe-3 py-2.5 text-sm font-mono-data bg-[#FAF6FD] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#5E466E]">
                {isAr
                  ? 'أدخل بريد الشركة (Google Workspace) أو اتركه فارغاً لاختيار حسابك من نافذة تسجيل الدخول.'
                  : 'Enter your company mail (Google Workspace) or leave blank to select your account in the sign-in window.'}
              </p>
            </div>

            {/* Department Portal Selector */}
            <div className="space-y-2" role="radiogroup" aria-label={t.portals.title}>
              {portals.map((portal) => {
                const Icon = portal.icon;
                const active = selectedPortal === portal.id;
                const activeCardClass =
                  portal.id === 'executive'
                    ? 'border-[#6F358E] bg-[#F4ECF8]/55'
                    : portal.id === 'procurement'
                    ? 'border-[#F29B1E] bg-[#FFF8EB]'
                    : portal.id === 'accounts'
                    ? 'border-[#00854D] bg-[#D5F5E3]/45'
                    : portal.id === 'attendance'
                    ? 'border-[#6F358E] bg-[#FAF6FD]'
                    : 'border-[#0068B3] bg-[#E2F0FA]/45';
                const activeBadgeClass =
                  portal.id === 'executive'
                    ? 'bg-[#6F358E] text-white'
                    : portal.id === 'procurement'
                    ? 'bg-[#F29B1E] text-[#231F20]'
                    : portal.id === 'accounts'
                    ? 'bg-[#00854D] text-white'
                    : portal.id === 'attendance'
                    ? 'bg-[#47205E] text-white'
                    : 'bg-[#0068B3] text-white';
                return (
                  <button
                    key={portal.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedPortal(portal.id)}
                    className={`w-full text-start px-3.5 py-2 rounded-[6px] border transition-colors flex items-center gap-3 ${
                      active
                        ? activeCardClass
                        : 'border-[#DFC9EC] bg-white hover:bg-[#FAF6FD]'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-[4px] flex items-center justify-center shrink-0 ${
                        active
                          ? activeBadgeClass
                          : 'bg-[#F4ECF8] text-[#5E466E]'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#231F20] truncate">
                        {portal.title}
                      </div>
                      <div className="text-[11px] text-[#5E466E] truncate">
                        {portal.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {(emailError || error) && (
              <div className="px-3.5 py-2.5 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] border border-[#D83A52]/25 rounded-[4px]">
                {emailError || error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-60 rounded-[4px] transition-colors duration-150 ease-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3] focus-visible:ring-offset-2"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {loading
                  ? isAr
                    ? 'جاري تسجيل الدخول...'
                    : 'Signing in...'
                  : isAr
                  ? 'تسجيل الدخول ببريد الشركة'
                  : 'Sign In with Company Mail'}
              </span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#DFC9EC] flex items-start gap-2.5 text-xs text-[#5E466E] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#0068B3] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isAr
                ? 'تعتمد الصلاحيات وسجل نشاط مدير المشاريع والرئيس التنفيذي على اعتماد المسؤول وقواعد أمان Firestore.'
                : 'Role access, company mail sign-in, and PM & CEO Activity Log are enforced via Admin approval and Firestore rules.'}
            </span>
          </div>
        </main>

        <footer className="text-center lg:text-start text-xs text-[#5E466E]">
          {isAr
            ? 'كيانات الأولى للمشاريع · الرياض، المملكة العربية السعودية'
            : 'Kayanat Al Ola For Projects · Riyadh, Saudi Arabia'}
        </footer>
      </div>
    </div>
  );
}

