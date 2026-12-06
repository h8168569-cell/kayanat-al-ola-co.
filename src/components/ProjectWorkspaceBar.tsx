import {
  ArrowLeft,
  ArrowRight,
  CalendarRange,
  CheckSquare,
  ClipboardCheck,
  Eye,
  FileCheck,
  FolderOpen,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  MessagesSquare,
  PackageCheck,
} from 'lucide-react';
import { Language, NavSection, Project } from '../types';
import { translations } from '../i18n';
import { StatusIndicator } from './StatusIndicator';

interface ProjectWorkspaceBarProps {
  lang: Language;
  project: Project;
  allProjects: Project[];
  activeSection: NavSection;
  counts: {
    tasks: number;
    drawings: number;
    wir: number;
    submittals: number;
    mir: number;
    schedule: number;
    documents: number;
    chat?: number;
  };
  onSelectSection: (section: NavSection) => void;
  onSelectWorkspace: (workspaceId: string, targetSection?: NavSection) => void;
  onInspectProject: (project: Project) => void;
}

export function ProjectWorkspaceBar({
  lang,
  project,
  allProjects,
  activeSection,
  counts,
  onSelectSection,
  onSelectWorkspace,
  onInspectProject,
}: ProjectWorkspaceBarProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const tabs: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    {
      id: 'dashboard',
      label: t.workspaces.overviewPage,
      icon: LayoutDashboard,
    },
    {
      id: 'board',
      label: t.nav.board,
      icon: LayoutGrid,
      count: counts.tasks,
    },
    {
      id: 'tasks',
      label: t.nav.tasks,
      icon: CheckSquare,
      count: counts.tasks,
    },
    {
      id: 'drawings',
      label: t.nav.drawings,
      icon: FileCheck,
      count: counts.drawings,
    },
    {
      id: 'wir',
      label: t.nav.wir,
      icon: ClipboardCheck,
      count: counts.wir,
    },
    {
      id: 'submittals',
      label: t.nav.submittals,
      icon: Layers,
      count: counts.submittals,
    },
    {
      id: 'mir',
      label: t.nav.mir,
      icon: PackageCheck,
      count: counts.mir,
    },
    {
      id: 'schedule',
      label: t.nav.schedule,
      icon: CalendarRange,
      count: counts.schedule,
    },
    {
      id: 'documents',
      label: t.nav.documents,
      icon: FolderOpen,
      count: counts.documents,
    },
    {
      id: 'chat',
      label: t.nav.chat,
      icon: MessagesSquare,
      count: counts.chat,
    },
  ];

  return (
    <section
      aria-label={t.workspaces.projectPagesLabel}
      className="mb-5 bg-white border border-[#DFC9EC] rounded-lg shadow-[0_1px_2px_rgba(111,53,142,0.03)] overflow-hidden"
    >
      {/* Active Project Header Row */}
      <div className="px-4 sm:px-5 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <button
            type="button"
            onClick={() => onSelectWorkspace('all', 'projects')}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#5E466E] hover:text-[#0068B3] hover:bg-[#FAF6FD] border border-[#DFC9EC] rounded-[4px] transition-colors whitespace-nowrap shrink-0"
          >
            <BackArrow className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.workspaces.goToProjects}</span>
          </button>

          <span className="font-mono-data text-xs font-bold text-[#0068B3] whitespace-nowrap">
            {project.code}
          </span>

          <h2 className="text-sm sm:text-base font-bold text-[#231F20] truncate max-w-[420px]">
            {project.name[lang]}
          </h2>

          <span className="hidden xl:inline text-xs text-[#5E466E] truncate max-w-[320px]">
            {project.client[lang]} · {project.location[lang]}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <StatusIndicator status={project.status} lang={lang} />

          {allProjects.length > 1 && (
            <select
              value={project.id}
              onChange={(e) => onSelectWorkspace(e.target.value, activeSection)}
              aria-label={t.workspaces.switchHint}
              className="px-2.5 py-1 text-xs bg-[#F4ECF8] border border-[#C7A6DC] rounded-[4px] text-[#231F20] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] max-w-[210px]"
            >
              {allProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name[lang]}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => onInspectProject(project)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0068B3] hover:bg-[#E2F0FA]/60 border border-[#C7A6DC] rounded-[4px] transition-colors whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.actions.viewDetails}</span>
          </button>
        </div>
      </div>

      {/* Dedicated Project Page Tabs */}
      <div className="border-t border-[#DFC9EC] bg-[#FAF6FD] px-2 sm:px-4 overflow-x-auto">
        <nav
          aria-label={t.workspaces.projectPagesLabel}
          className="flex items-center gap-1 min-w-max"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectSection(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3] ${
                  isActive
                    ? 'border-[#0068B3] text-[#0068B3] font-semibold bg-white'
                    : 'border-transparent text-[#5E466E] hover:text-[#231F20] hover:bg-white/70 font-medium'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-[#0068B3]' : 'text-[#5E466E]'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`font-mono-data tabular-nums text-[11px] ${
                      isActive ? 'text-[#0068B3]' : 'text-[#5E466E]/80'
                    }`}
                  >
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
