import { useState } from 'react';
import { ArrowUpRight, Check, Pencil, Plus, Search, Table2, Trash2 } from 'lucide-react';
import {
  DrawingItem,
  Language,
  MIRItem,
  NavSection,
  Project,
  ProjectStatus,
  SubmittalItem,
  WIRItem,
  WorkTask,
} from '../types';
import { translations } from '../i18n';
import { StatusIndicator } from './StatusIndicator';
import { EmptyState } from './EmptyState';
import { InspectableRecord } from './DetailDrawer';

interface ProjectsViewProps {
  lang: Language;
  projects: Project[];
  tasks?: WorkTask[];
  drawings?: DrawingItem[];
  wirs?: WIRItem[];
  submittals?: SubmittalItem[];
  mirs?: MIRItem[];
  activeWorkspaceId?: string;
  isAdmin?: boolean;
  canCreateProjects?: boolean;
  onOpenWorkspace?: (projectId: string, targetSection?: NavSection) => void;
  onOpenNewProject: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
  onInspect: (record: InspectableRecord) => void;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Eng\.|م\.)\s*/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return ((parts[0]?.[0] || '') + (parts[parts.length - 1]?.[0] || '')).toUpperCase();
}

export function ProjectsView({
  lang,
  projects,
  tasks = [],
  drawings = [],
  wirs = [],
  submittals = [],
  mirs = [],
  activeWorkspaceId = 'all',
  isAdmin = false,
  canCreateProjects = true,
  onOpenWorkspace,
  onOpenNewProject,
  onEditProject,
  onDeleteProject,
  onInspect,
}: ProjectsViewProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');

  const filtered = projects.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.code.toLowerCase().includes(q) ||
      p.name.en.toLowerCase().includes(q) ||
      p.name.ar.toLowerCase().includes(q) ||
      p.client.en.toLowerCase().includes(q) ||
      p.client.ar.toLowerCase().includes(q) ||
      p.location.en.toLowerCase().includes(q) ||
      p.location.ar.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const activeContracts = filtered.filter(
    (p) => p.status === 'active' || p.status === 'at_risk'
  ).length;
  const avgCompletion =
    filtered.length > 0
      ? Math.round(filtered.reduce((acc, p) => acc + p.progress, 0) / filtered.length)
      : 0;

  const filterTabs: { id: 'all' | ProjectStatus; label: string }[] = [
    { id: 'all', label: t.common.allStatuses },
    { id: 'active', label: t.statuses.active },
    { id: 'at_risk', label: t.statuses.at_risk },
    { id: 'planning', label: t.statuses.planning },
    { id: 'completed', label: t.statuses.completed },
  ];

  return (
    <div className="space-y-5">
      {/* Monday Board Header */}
      <div className="bg-white border border-[#DFC9EC] rounded-lg px-6 pt-5 pb-0 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#231F20] tracking-tight">
              {t.projects.title}
            </h1>
            <p className="mt-1 text-sm text-[#5E466E]">{t.projects.subtitle}</p>
          </div>

          {canCreateProjects && (
            <button
              type="button"
              onClick={onOpenNewProject}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors duration-150 ease-architectural whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.actions.newProject}</span>
            </button>
          )}
        </div>

        {/* Underlined Board View Tab + Filter Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-t border-[#DFC9EC] pt-2">
          <div className="flex items-center gap-5 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold text-[#0068B3] border-b-2 border-[#0068B3] whitespace-nowrap">
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAr ? 'الجدول الرئيسي' : 'Main Table'}</span>
            </span>

            <div className="flex items-center gap-1 py-1">
              {filterTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-[#E2F0FA]/70 text-[#0068B3]'
                      : 'text-[#5E466E] hover:bg-[#FAF6FD] hover:text-[#231F20]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full lg:w-72 pb-2 lg:pb-1">
            <Search
              className="w-4 h-4 text-[#5E466E] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              className="w-full ps-9 pe-3 py-1.5 text-xs bg-[#F4ECF8] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
            />
          </div>
        </div>
      </div>

      {/* Portfolio Summary Numbers Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4">
          <div className="text-xs font-medium text-[#5E466E]">
            {isAr ? 'إجمالي المشاريع المعروضة' : 'Filtered Projects'}
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono-data tabular-nums text-[#231F20]">
            {filtered.length}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4">
          <div className="text-xs font-medium text-[#5E466E]">
            {isAr ? 'العقود قيد التنفيذ' : 'Active & At-Risk Contracts'}
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono-data tabular-nums text-[#0068B3]">
            {activeContracts}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4">
          <div className="text-xs font-medium text-[#5E466E]">
            {isAr ? 'متوسط نسبة الإنجاز' : 'Average Physical Progress'}
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono-data tabular-nums text-[#00854D]">
            {avgCompletion}%
          </div>
        </div>
      </div>

      {/* Monday Main Table */}
      {filtered.length === 0 ? (
        <EmptyState
          lang={lang}
          onReset={() => {
            setSearch('');
            setStatusFilter('all');
          }}
        />
      ) : (
        <div className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.projects.colCode}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                    {t.projects.colName}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.projects.colLocation}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.projects.colManager}
                  </th>
                  <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.status}
                  </th>
                  <th className="py-2.5 px-4 text-end border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.projects.colProgress}
                  </th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFC9EC] text-sm">
                {filtered.map((project) => {
                  const taskCount = tasks.filter((x) => x.projectId === project.id).length;
                  const drawingCount = drawings.filter((x) => x.projectId === project.id).length;
                  const wirCount = wirs.filter((x) => x.projectId === project.id).length;
                  const submittalCount = submittals.filter((x) => x.projectId === project.id).length;
                  const mirCount = mirs.filter((x) => x.projectId === project.id).length;

                  const projectLinks: { section: NavSection; label: string; count: number }[] = [
                    { section: 'tasks', label: t.nav.tasks, count: taskCount },
                    { section: 'drawings', label: t.nav.drawings, count: drawingCount },
                    { section: 'wir', label: 'WIR', count: wirCount },
                    {
                      section: 'submittals',
                      label: isAr ? 'اعتماد المواد' : 'Material Submittals',
                      count: submittalCount,
                    },
                    { section: 'mir', label: 'MIR', count: mirCount },
                  ];

                  return (
                  <tr
                    key={project.id}
                    onClick={() => onInspect({ type: 'project', data: project })}
                    className="hover:bg-[#FAF6FD] transition-colors cursor-pointer"
                  >
                    <td className="py-2 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                      {project.code}
                    </td>
                    <td className="py-2.5 px-4 border-e border-[#DFC9EC] min-w-[290px]">
                      <div className="font-semibold text-[#231F20]">{project.name[lang]}</div>
                      <div className="text-xs text-[#5E466E] mt-0.5">{project.client[lang]}</div>
                      {onOpenWorkspace && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1">
                          {projectLinks.map((lnk) => (
                            <button
                              key={lnk.section}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenWorkspace(project.id, lnk.section);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#5E466E] bg-[#FAF6FD] hover:bg-[#E2F0FA] hover:text-[#0068B3] border border-[#DFC9EC] rounded-[3px] transition-colors whitespace-nowrap"
                            >
                              <span>{lnk.label}</span>
                              <span className="font-mono-data tabular-nums text-[10px] text-[#0068B3]">
                                ({lnk.count})
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#5E466E] whitespace-nowrap">
                      {project.location[lang]}
                    </td>
                    <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#0068B3]/15 text-[#0068B3] text-[10px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(project.manager[lang])}
                        </span>
                        <span>{project.manager[lang]}</span>
                      </div>
                    </td>
                    <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                      <StatusIndicator status={project.status} lang={lang} variant="cell" />
                    </td>
                    <td className="py-2 px-4 border-e border-[#DFC9EC] text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-20 h-2.5 bg-[#E6D6F0] rounded-[2px] overflow-hidden">
                          <div
                            className={`h-full rounded-[2px] ${
                              project.status === 'at_risk'
                                ? 'bg-[#6F358E]'
                                : project.status === 'completed'
                                ? 'bg-[#00854D]'
                                : 'bg-[#0068B3]'
                            }`}
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <span className="font-mono-data tabular-nums text-xs font-semibold text-[#231F20] w-8 text-end">
                          {project.progress}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-4 text-end whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {onOpenWorkspace && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenWorkspace(project.id);
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[4px] transition-colors ${
                              activeWorkspaceId === project.id
                                ? 'bg-[#E2F0FA] text-[#0068B3]'
                                : 'bg-[#FAF6FD] text-[#231F20] hover:bg-[#0068B3] hover:text-white'
                            }`}
                          >
                            {activeWorkspaceId === project.id ? (
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {activeWorkspaceId === project.id
                                ? t.workspaces.activeWorkspaceBadge
                                : t.workspaces.openWorkspace}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspect({ type: 'project', data: project });
                          }}
                          className="px-2 py-1 text-xs font-medium text-[#0068B3] hover:bg-[#E2F0FA]/50 rounded-[4px] transition-colors"
                        >
                          {t.actions.viewDetails}
                        </button>
                        {(canCreateProjects || isAdmin) && (
                          <>
                            <button
                              type="button"
                              disabled={project.status === 'completed' && !isAdmin}
                              title={
                                project.status === 'completed' && !isAdmin
                                  ? t.projects.completedLocked
                                  : t.actions.editDetails
                              }
                              aria-label={t.actions.editDetails}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditProject(project);
                              }}
                              className="p-1.5 text-[#5E466E] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 disabled:opacity-35 disabled:pointer-events-none rounded-[4px] transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              title={t.actions.removeProject}
                              aria-label={t.actions.removeProject}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteProject(project);
                              }}
                              className="p-1.5 text-[#5E466E] hover:text-[#D83A52] hover:bg-[#FFEAEF] rounded-[4px] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
