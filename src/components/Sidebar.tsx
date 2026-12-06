import { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarRange,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  ClipboardCheck,
  FileCheck,
  FolderKanban,
  FolderOpen,
  Landmark,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MessagesSquare,
  PackageCheck,
  ScrollText,
  ShoppingCart,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { DepartmentPortal, Language, NavSection, PmsRole, Project } from '../types';
import { translations } from '../i18n';
import { KayanatLogo } from './KayanatLogo';

const WORKSPACE_BADGE_COLORS = [
  'bg-[#0068B3] text-white',
  'bg-[#6F358E] text-white',
  'bg-[#F29B1E] text-[#231F20]',
  'bg-[#00854D] text-white',
];

interface SidebarProps {
  lang: Language;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  userEmail: string;
  userDisplayName: string;
  userRole?: PmsRole;
  userPortal?: DepartmentPortal;
  canAccessAccounts?: boolean;
  canAccessProcurement?: boolean;
  canViewActivityLog?: boolean;
  pendingAccessCount?: number;
  projects?: Project[];
  activeWorkspaceId?: string;
  onSelectWorkspace?: (workspaceId: string, targetSection?: NavSection) => void;
  onSignOut: () => void;
}

export function Sidebar({
  lang,
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  userEmail,
  userDisplayName,
  userRole,
  userPortal,
  canAccessAccounts = false,
  canAccessProcurement = false,
  canViewActivityLog = false,
  pendingAccessCount = 0,
  projects = [],
  activeWorkspaceId = 'all',
  onSelectWorkspace,
  onSignOut,
}: SidebarProps) {
  const t = translations[lang];
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (activeWorkspaceId && activeWorkspaceId !== 'all') {
      setExpandedProjects((prev) =>
        prev[activeWorkspaceId] ? prev : { ...prev, [activeWorkspaceId]: true }
      );
    }
  }, [activeWorkspaceId]);

  const activeWorkspaceIndex = projects.findIndex((p) => p.id === activeWorkspaceId);
  const activeProject =
    activeWorkspaceIndex >= 0 ? projects[activeWorkspaceIndex] : null;
  const activeBadgeColor =
    activeWorkspaceIndex >= 0
      ? WORKSPACE_BADGE_COLORS[activeWorkspaceIndex % WORKSPACE_BADGE_COLORS.length]
      : 'bg-[#2E143D] text-white';

  const boardLabel = t.nav.board;

  const projectSubPages: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: t.workspaces.overviewPage, icon: LayoutDashboard },
    { id: 'board', label: boardLabel, icon: LayoutGrid },
    { id: 'tasks', label: t.nav.tasks, icon: CheckSquare },
    { id: 'drawings', label: t.nav.drawings, icon: FileCheck },
    { id: 'wir', label: t.nav.wir, icon: ClipboardCheck },
    { id: 'submittals', label: t.nav.submittals, icon: Layers },
    { id: 'mir', label: t.nav.mir, icon: PackageCheck },
    { id: 'schedule', label: t.nav.schedule, icon: CalendarRange },
    { id: 'documents', label: t.nav.documents, icon: FolderOpen },
    { id: 'chat', label: t.nav.chat, icon: MessagesSquare },
  ];

  const operationsItems: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    ...(canAccessAccounts
      ? [{ id: 'accounts' as NavSection, label: t.nav.accounts, icon: Landmark }]
      : []),
    ...(canAccessProcurement
      ? [{ id: 'procurement' as NavSection, label: t.nav.procurement, icon: ShoppingCart }]
      : []),
  ];

  const governanceItems: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'reports', label: t.nav.reports, icon: BarChart3 },
    { id: 'users', label: t.nav.users, icon: Users },
    ...(canViewActivityLog
      ? [{ id: 'audit' as NavSection, label: t.nav.audit, icon: ScrollText }]
      : []),
  ];

  const groups: {
    label: string;
    items: {
      id: NavSection;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
    }[];
  }[] = [
    {
      label: t.navGroups.overview,
      items: [
        { id: 'board', label: boardLabel, icon: LayoutGrid },
        { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
        { id: 'chat', label: t.nav.chat, icon: MessagesSquare },
        { id: 'agent', label: t.nav.agent, icon: Sparkles },
      ],
    },
    {
      label: t.navGroups.execution,
      items: [
        { id: 'projects', label: t.nav.projects, icon: FolderKanban },
        { id: 'schedule', label: t.nav.schedule, icon: CalendarRange },
        { id: 'tasks', label: t.nav.tasks, icon: CheckSquare },
      ],
    },
    {
      label: t.navGroups.quality,
      items: [
        { id: 'wir', label: t.nav.wir, icon: ClipboardCheck },
        { id: 'mir', label: t.nav.mir, icon: PackageCheck },
        { id: 'submittals', label: t.nav.submittals, icon: Layers },
        { id: 'drawings', label: t.nav.drawings, icon: FileCheck },
        { id: 'documents', label: t.nav.documents, icon: FolderOpen },
      ],
    },
    ...(operationsItems.length > 0
      ? [
          {
            label: t.navGroups.operations,
            items: operationsItems,
          },
        ]
      : []),
    {
      label: t.navGroups.governance,
      items: governanceItems,
    },
  ];

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const toggleProjectExpanded = (projectId: string) => {
    setExpandedProjects((prev) => ({
      ...prev,
      [projectId]: !(prev[projectId] ?? activeWorkspaceId === projectId),
    }));
  };

  const userInitials =
    userDisplayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'K';

  const roleOrPortalSubtitle = userRole
    ? t.roles[userRole]
    : userPortal
    ? t.portals[userPortal]
    : userEmail;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-[#231F20] select-none">
      {/* Kayanat Tri-Color Arch Horizon Stripe */}
      <div className="h-[3px] w-full grid grid-cols-3 shrink-0" aria-hidden="true">
        <div className="bg-[#6F358E]" />
        <div className="bg-[#F29B1E]" />
        <div className="bg-[#0068B3]" />
      </div>

      {/* Workspace Brand Lockup */}
      <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[#DFC9EC] shrink-0 bg-white">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          aria-label={t.brandName}
          className="flex-1 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3] rounded-md py-0.5"
        >
          <KayanatLogo className="w-36 h-auto object-contain" />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t.actions.close}
          className="lg:hidden p-1.5 text-[#5E466E] hover:text-[#231F20] hover:bg-[#FAF6FD] rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Project Workspace Switcher */}
      {onSelectWorkspace && (
        <div className="px-3 py-2.5 border-b border-[#DFC9EC] bg-[#F4ECF8] shrink-0">
          <div className="px-1 mb-1 text-[10px] font-semibold text-[#5E466E]">
            {t.workspaces.switcherLabel}
          </div>
          <button
            type="button"
            onClick={() => setSwitcherOpen((prev) => !prev)}
            aria-expanded={switcherOpen}
            title={t.workspaces.switchHint}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 bg-white hover:bg-[#FAF6FD] border border-[#C7A6DC] rounded-[6px] text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
          >
            <span
              className={`w-7 h-7 rounded-[4px] flex items-center justify-center text-[10px] font-mono-data font-bold shrink-0 ${activeBadgeColor}`}
            >
              {activeProject ? (
                activeProject.code.replace(/^KYN-?/i, '').slice(0, 3) || 'PRJ'
              ) : (
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#231F20] truncate">
                {activeProject
                  ? activeProject.name[lang]
                  : t.workspaces.allWorkspacesShort}
              </div>
              <div className="text-[10px] font-mono-data text-[#5E466E] truncate">
                {activeProject
                  ? activeProject.code
                  : `${projects.length} ${t.workspaces.projectsCountSuffix}`}
              </div>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-[#5E466E] shrink-0" aria-hidden="true" />
          </button>

          {switcherOpen && (
            <div className="mt-1.5 max-h-60 overflow-y-auto bg-white border border-[#C7A6DC] rounded-[6px] shadow-sm divide-y divide-[#DFC9EC]">
              <button
                type="button"
                onClick={() => {
                  onSelectWorkspace('all');
                  setSwitcherOpen(false);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-start text-xs transition-colors ${
                  activeWorkspaceId === 'all'
                    ? 'bg-[#E2F0FA]/70 text-[#0068B3] font-semibold'
                    : 'text-[#231F20] hover:bg-[#FAF6FD]'
                }`}
              >
                <span className="w-6 h-6 rounded-[4px] bg-[#2E143D] text-white flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="flex-1 truncate">{t.workspaces.allWorkspaces}</span>
                {activeWorkspaceId === 'all' && (
                  <Check className="w-3.5 h-3.5 text-[#0068B3] shrink-0" aria-hidden="true" />
                )}
              </button>

              {projects.map((project, idx) => {
                const isSelected = activeWorkspaceId === project.id;
                const badgeClass =
                  WORKSPACE_BADGE_COLORS[idx % WORKSPACE_BADGE_COLORS.length];
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      onSelectWorkspace(project.id);
                      setSwitcherOpen(false);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-start text-xs transition-colors ${
                      isSelected
                        ? 'bg-[#E2F0FA]/70 text-[#0068B3] font-semibold'
                        : 'text-[#231F20] hover:bg-[#FAF6FD]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-[4px] flex items-center justify-center text-[9px] font-mono-data font-bold shrink-0 ${badgeClass}`}
                    >
                      {project.code.replace(/^KYN-?/i, '').slice(0, 3) || 'PRJ'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{project.name[lang]}</div>
                      <div className="text-[10px] font-mono-data text-[#5E466E] truncate">
                        {project.code}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[#0068B3] shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Workspace Boards Navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-[#5E466E]">
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                const isAgentItem = item.id === 'agent';
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-[6px] transition-colors duration-150 ease-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3] ${
                        isActive
                          ? isAgentItem
                            ? 'bg-[#F4ECF8] text-[#6F358E] font-semibold'
                            : 'bg-[#E2F0FA]/80 text-[#0068B3] font-semibold'
                          : 'text-[#231F20] hover:bg-[#FAF6FD]'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? isAgentItem
                              ? 'text-[#6F358E]'
                              : 'text-[#0068B3]'
                            : isAgentItem
                            ? 'text-[#6F358E]/80'
                            : 'text-[#5E466E]'
                        }`}
                      />
                      <span className="truncate whitespace-nowrap flex-1 text-start">
                        {item.label}
                      </span>
                      {item.id === 'users' && pendingAccessCount > 0 && (
                        <span className="font-mono-data tabular-nums text-[11px] font-semibold text-[#D83A52]">
                          {pendingAccessCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* Per-Project Dedicated Pages Tree */}
        {onSelectWorkspace && projects.length > 0 && (
          <div className="pt-2 border-t border-[#DFC9EC]">
            <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-[#5E466E]">
              {t.workspaces.projectPagesLabel}
            </div>
            <ul className="space-y-1">
              {projects.map((project, idx) => {
                const isProjectActive = activeWorkspaceId === project.id;
                const isExpanded = expandedProjects[project.id] ?? isProjectActive;
                const badgeClass =
                  WORKSPACE_BADGE_COLORS[idx % WORKSPACE_BADGE_COLORS.length];

                return (
                  <li key={project.id} className="rounded-[6px]">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleProjectExpanded(project.id)}
                        aria-expanded={isExpanded}
                        className={`flex-1 min-w-0 flex items-center gap-2 px-2 py-1.5 text-xs rounded-[6px] text-start transition-colors ${
                          isProjectActive
                            ? 'bg-[#F4ECF8] text-[#231F20] font-semibold'
                            : 'text-[#231F20] hover:bg-[#FAF6FD]'
                        }`}
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-[#5E466E] shrink-0" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-[#5E466E] shrink-0 rtl:rotate-180" aria-hidden="true" />
                        )}
                        <span
                          className={`w-5 h-5 rounded-[3px] flex items-center justify-center text-[9px] font-mono-data font-bold shrink-0 ${badgeClass}`}
                        >
                          {project.code.replace(/^KYN-?/i, '').slice(0, 3) || 'PRJ'}
                        </span>
                        <span className="truncate flex-1">{project.name[lang]}</span>
                      </button>
                    </div>

                    {isExpanded && (
                      <ul className="mt-0.5 ms-4 ps-2 border-s border-[#DFC9EC] space-y-0.5">
                        {projectSubPages.map((pg) => {
                          const PgIcon = pg.icon;
                          const isPgActive = isProjectActive && activeSection === pg.id;
                          return (
                            <li key={`${project.id}-${pg.id}`}>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectWorkspace(project.id, pg.id);
                                  onCloseMobile();
                                }}
                                className={`w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded-[5px] text-start transition-colors ${
                                  isPgActive
                                    ? 'bg-[#E2F0FA]/80 text-[#0068B3] font-semibold'
                                    : 'text-[#5E466E] hover:bg-[#FAF6FD] hover:text-[#231F20]'
                                }`}
                              >
                                <PgIcon
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isPgActive ? 'text-[#0068B3]' : 'text-[#5E466E]'
                                  }`}
                                  aria-hidden="true"
                                />
                                <span className="truncate whitespace-nowrap">{pg.label}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      {/* Signed-in Account Footer */}
      <div className="px-3 py-3 border-t border-[#DFC9EC] bg-[#F4ECF8] flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#6F358E] text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {userInitials}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#231F20] truncate">
              {userDisplayName}
            </div>
            <div className="text-[11px] text-[#0068B3] font-medium truncate">
              {roleOrPortalSubtitle}
            </div>
            <div className="text-[10px] text-[#5E466E] truncate font-mono-data">
              {userEmail}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          title={lang === 'en' ? 'Sign out' : 'تسجيل الخروج'}
          aria-label={lang === 'en' ? 'Sign out' : 'تسجيل الخروج'}
          className="p-2 text-[#5E466E] hover:text-[#231F20] hover:bg-[#DFC9EC]/70 rounded-md transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-e border-[#DFC9EC] bg-white">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2E143D]/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
