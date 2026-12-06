import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  FolderKanban,
  Globe,
  LayoutGrid,
  Menu,
  MessagesSquare,
  Plus,
  Sparkles,
} from 'lucide-react';
import { DepartmentPortal, Language, NavSection, PmsRole, Project } from '../types';
import { translations } from '../i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  lang: Language;
  activeSection: NavSection;
  activeWorkspaceProject?: Project | null;
  projects?: Project[];
  canCreateProjects?: boolean;
  canAccessAccounts?: boolean;
  canAccessProcurement?: boolean;
  canViewActivityLog?: boolean;
  userPortal?: DepartmentPortal;
  userRole?: PmsRole;
  unreadNotificationsCount?: number;
  onToggleLanguage: () => void;
  onSelectWorkspace?: (workspaceId: string, targetSection?: NavSection) => void;
  onSelectSection?: (section: NavSection) => void;
  onOpenNewProject: () => void;
  onOpenAgent: () => void;
  onOpenNotifications: () => void;
  onOpenMobileMenu: () => void;
}

export function TopBar({
  lang,
  activeSection,
  activeWorkspaceProject = null,
  projects = [],
  canCreateProjects = true,
  canAccessAccounts = false,
  canAccessProcurement = false,
  canViewActivityLog = false,
  userPortal,
  userRole,
  unreadNotificationsCount = 0,
  onToggleLanguage,
  onSelectWorkspace,
  onSelectSection,
  onOpenNewProject,
  onOpenAgent,
  onOpenNotifications,
  onOpenMobileMenu,
}: TopBarProps) {
  const t = translations[lang];
  const [openMenu, setOpenMenu] = useState<'project' | 'section' | null>(null);
  const breadcrumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (breadcrumbRef.current && !breadcrumbRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const projectSubPages: { id: NavSection; label: string }[] = [
    { id: 'dashboard', label: t.nav.dashboard },
    { id: 'board', label: t.nav.board },
    { id: 'tasks', label: t.nav.tasks },
    { id: 'drawings', label: t.nav.drawings },
    { id: 'wir', label: t.nav.wir },
    { id: 'submittals', label: t.nav.submittals },
    { id: 'mir', label: t.nav.mir },
    { id: 'schedule', label: t.nav.schedule },
    { id: 'documents', label: t.nav.documents },
    { id: 'chat', label: t.nav.chat },
    { id: 'reports', label: t.nav.reports },
  ];

  const allSectionLinks: { id: NavSection; label: string }[] = [
    ...projectSubPages,
    { id: 'projects', label: t.nav.projects },
    ...(canAccessAccounts ? [{ id: 'accounts' as NavSection, label: t.nav.accounts }] : []),
    ...(canAccessProcurement
      ? [{ id: 'procurement' as NavSection, label: t.nav.procurement }]
      : []),
    { id: 'users', label: t.nav.users },
    ...(canViewActivityLog ? [{ id: 'audit' as NavSection, label: t.nav.audit }] : []),
  ];

  const quickPageLinks: { id: NavSection; shortLabel: string }[] = [
    { id: 'tasks', shortLabel: t.nav.tasks },
    { id: 'drawings', shortLabel: t.nav.drawings },
    { id: 'wir', shortLabel: 'WIR' },
    { id: 'submittals', shortLabel: lang === 'ar' ? 'اعتماد المواد' : 'Submittals' },
    { id: 'mir', shortLabel: 'MIR' },
  ];

  const handleRootClick = () => {
    setOpenMenu(null);
    if (onSelectWorkspace) {
      if (activeWorkspaceProject || activeSection !== 'projects') {
        onSelectWorkspace('all', 'projects');
      } else {
        onSelectWorkspace('all', 'dashboard');
      }
    } else {
      onSelectSection?.('projects');
    }
  };

  const handlePickProject = (workspaceId: string, targetSection?: NavSection) => {
    setOpenMenu(null);
    if (onSelectWorkspace) {
      onSelectWorkspace(workspaceId, targetSection);
    } else if (targetSection) {
      onSelectSection?.(targetSection);
    }
  };

  const handlePickSection = (sectionId: NavSection) => {
    setOpenMenu(null);
    if (sectionId === 'projects' && onSelectWorkspace) {
      onSelectWorkspace('all', 'projects');
      return;
    }
    onSelectSection?.(sectionId);
  };

  const rootLabel = userPortal ? t.portals[userPortal] : t.brandName;

  return (
    <header className="sticky top-0 z-30 h-14 bg-[#E6D6F0]/95 backdrop-blur-sm border-b border-[#DFC9EC] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Zone 1: Mobile Menu + Clickable Upper Path Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 -ms-2 rounded-md text-[#5E466E] hover:bg-white hover:text-[#231F20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav
          ref={breadcrumbRef}
          aria-label="Workspace navigation path"
          className="flex items-center gap-1 sm:gap-1.5 text-sm min-w-0"
        >
          {/* Level 1: Portfolio / Root link */}
          <button
            type="button"
            onClick={handleRootClick}
            title={t.workspaces.goToProjects}
            className="hidden md:inline-flex items-center gap-1.5 px-2 py-1 rounded-[4px] font-medium text-[#5E466E] hover:text-[#0068B3] hover:bg-white/80 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
          >
            <FolderKanban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[160px]">{rootLabel}</span>
          </button>

          <span className="hidden md:inline text-[#9B74B5] select-none" aria-hidden="true">
            /
          </span>

          {/* Level 2: Project Path Selector */}
          <div className="relative min-w-0">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'project' ? null : 'project'))
              }
              aria-expanded={openMenu === 'project'}
              title={t.workspaces.switchHint}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-[4px] text-xs sm:text-sm font-medium transition-colors max-w-[180px] sm:max-w-[260px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3] ${
                openMenu === 'project'
                  ? 'bg-white text-[#0068B3] shadow-sm'
                  : 'text-[#5E466E] hover:text-[#0068B3] hover:bg-white/80'
              }`}
            >
              <span className="truncate whitespace-nowrap">
                {activeWorkspaceProject
                  ? `${activeWorkspaceProject.code} · ${activeWorkspaceProject.name[lang]}`
                  : t.workspaces.allWorkspacesShort}
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
            </button>

            {openMenu === 'project' && (
              <div className="absolute top-full start-0 mt-1.5 w-80 sm:w-[430px] max-w-[92vw] max-h-[70vh] overflow-y-auto bg-white border border-[#C7A6DC] rounded-lg shadow-lg z-50 divide-y divide-[#DFC9EC]">
                <div className="px-3 py-2 bg-[#FAF6FD] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#5E466E]">
                    {t.workspaces.switcherLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePickProject('all', 'projects')}
                    className="text-[11px] font-semibold text-[#0068B3] hover:underline whitespace-nowrap"
                  >
                    {t.workspaces.goToProjects}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handlePickProject('all', activeSection)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-start text-xs transition-colors ${
                    !activeWorkspaceProject
                      ? 'bg-[#E2F0FA]/70 text-[#0068B3] font-semibold'
                      : 'text-[#231F20] hover:bg-[#FAF6FD]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.workspaces.allWorkspaces}</span>
                  </span>
                  {!activeWorkspaceProject && (
                    <Check className="w-3.5 h-3.5 text-[#0068B3] shrink-0" aria-hidden="true" />
                  )}
                </button>

                {projects.map((p) => {
                  const isCurrent = activeWorkspaceProject?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`px-3 py-2 transition-colors ${
                        isCurrent ? 'bg-[#E2F0FA]/40' : 'hover:bg-[#FAF6FD]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handlePickProject(p.id)}
                        className="w-full flex items-center justify-between gap-2 text-start group"
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span className="font-mono-data text-[11px] font-bold text-[#0068B3] shrink-0">
                            {p.code}
                          </span>
                          <span
                            className={`text-xs truncate group-hover:text-[#0068B3] ${
                              isCurrent ? 'font-semibold text-[#0068B3]' : 'font-medium text-[#231F20]'
                            }`}
                          >
                            {p.name[lang]}
                          </span>
                        </div>
                        {isCurrent && (
                          <Check className="w-3.5 h-3.5 text-[#0068B3] shrink-0" aria-hidden="true" />
                        )}
                      </button>

                      {/* Direct per-project sub-page links */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {quickPageLinks.map((pg) => {
                          const isPgActive = isCurrent && activeSection === pg.id;
                          return (
                            <button
                              key={pg.id}
                              type="button"
                              onClick={() => handlePickProject(p.id, pg.id)}
                              className={`px-2 py-0.5 text-[11px] rounded-[3px] border transition-colors whitespace-nowrap ${
                                isPgActive
                                  ? 'bg-[#0068B3] text-white border-[#0068B3] font-semibold'
                                  : 'bg-white text-[#5E466E] border-[#DFC9EC] hover:border-[#0068B3] hover:text-[#0068B3]'
                              }`}
                            >
                              {pg.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <span className="text-[#9B74B5] select-none" aria-hidden="true">
            /
          </span>

          {/* Level 3: Current Page / Module Selector */}
          <div className="relative min-w-0">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'section' ? null : 'section'))
              }
              aria-expanded={openMenu === 'section'}
              title={t.workspaces.switchPageHint}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-[4px] text-xs sm:text-sm font-semibold transition-colors max-w-[160px] sm:max-w-[240px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3] ${
                openMenu === 'section'
                  ? 'bg-white text-[#0068B3] shadow-sm'
                  : 'text-[#231F20] hover:text-[#0068B3] hover:bg-white/80'
              }`}
            >
              <span className="truncate whitespace-nowrap">{t.nav[activeSection]}</span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
            </button>

            {openMenu === 'section' && (
              <div className="absolute top-full start-0 mt-1.5 w-64 max-w-[85vw] max-h-[70vh] overflow-y-auto bg-white border border-[#C7A6DC] rounded-lg shadow-lg z-50 py-1">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#5E466E] bg-[#FAF6FD] border-b border-[#DFC9EC]">
                  {activeWorkspaceProject
                    ? `${activeWorkspaceProject.code} · ${t.workspaces.projectPagesLabel}`
                    : t.workspaces.switchPageHint}
                </div>
                {allSectionLinks.map((sec) => {
                  const isCurrent = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handlePickSection(sec.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-start text-xs transition-colors ${
                        isCurrent
                          ? 'bg-[#E2F0FA]/70 text-[#0068B3] font-semibold'
                          : 'text-[#231F20] hover:bg-[#FAF6FD]'
                      }`}
                    >
                      <span className="truncate">{sec.label}</span>
                      {isCurrent && (
                        <Check className="w-3.5 h-3.5 text-[#0068B3] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {userRole && (
            <>
              <span className="hidden xl:inline text-[#9B74B5]" aria-hidden="true">
                ·
              </span>
              <span className="hidden xl:inline text-xs font-medium text-[#0068B3] whitespace-nowrap">
                {t.roles[userRole]}
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Zone 3: AI Agent + Notifications + Language Toggle + Primary CTA */}
      <div className="flex items-center gap-2.5 shrink-0">
        {activeSection !== 'agent' && (
          <button
            type="button"
            onClick={onOpenAgent}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#6F358E] bg-white hover:bg-[#F4ECF8] border border-[#C7A6DC] rounded-[4px] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F358E]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#6F358E] shrink-0" aria-hidden="true" />
            <span>{t.nav.agent}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenNotifications}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#231F20] bg-white hover:bg-[#FAF6FD] border border-[#C7A6DC] rounded-[4px] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
        >
          <Bell className="w-3.5 h-3.5 text-[#5E466E] shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">{t.notifications.topBarBtn}</span>
          {unreadNotificationsCount > 0 && (
            <span className="px-1.5 py-0.5 text-[11px] font-mono-data font-bold tabular-nums rounded-[3px] bg-[#D83A52] text-white leading-none">
              {unreadNotificationsCount}
            </span>
          )}
        </button>

        {activeSection !== 'chat' && onSelectSection && (
          <button
            type="button"
            onClick={() => onSelectSection('chat')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0068B3] bg-white hover:bg-[#E2F0FA]/60 border border-[#C7A6DC] rounded-[4px] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
          >
            <MessagesSquare className="w-3.5 h-3.5 text-[#0068B3] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t.nav.chat}</span>
          </button>
        )}

        <PWAInstallButton lang={lang} />

        <button
          type="button"
          onClick={onToggleLanguage}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#231F20] bg-white hover:bg-[#FAF6FD] border border-[#C7A6DC] rounded-[4px] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
        >
          <Globe className="w-3.5 h-3.5 text-[#5E466E] shrink-0" aria-hidden="true" />
          <span>{lang === 'en' ? 'العربية' : 'English'}</span>
        </button>

        {canCreateProjects && (
          <button
            type="button"
            onClick={onOpenNewProject}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors duration-150 ease-architectural whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3] focus-visible:ring-offset-2"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.actions.newProject}</span>
          </button>
        )}
      </div>
    </header>
  );
}
