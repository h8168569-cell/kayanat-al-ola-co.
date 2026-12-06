import { useState } from 'react';
import { GanttChartSquare, Table2 } from 'lucide-react';
import { Language, Project, ScheduleMilestone } from '../types';
import { translations } from '../i18n';
import { StatusIndicator } from './StatusIndicator';
import { EmptyState } from './EmptyState';
import { GanttChart } from './GanttChart';

interface ScheduleViewProps {
  lang: Language;
  projects: Project[];
  milestones: ScheduleMilestone[];
}

export function ScheduleView({ lang, projects, milestones }: ScheduleViewProps) {
  const t = translations[lang];
  const [viewMode, setViewMode] = useState<'gantt' | 'table'>('gantt');
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = milestones.filter((m) => {
    const matchesProject = selectedProject === 'all' || m.projectId === selectedProject;
    const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
    return matchesProject && matchesStatus;
  });

  const filteredProjects =
    selectedProject === 'all'
      ? projects
      : projects.filter((p) => p.id === selectedProject);

  const completedCount = filtered.filter((m) => m.status === 'completed').length;
  const criticalCount = filtered.filter((m) => m.isCritical).length;
  const delayedCount = filtered.filter((m) => m.status === 'delayed').length;

  return (
    <div className="space-y-5">
      {/* Monday Board Header */}
      <div className="bg-white border border-[#DFC9EC] rounded-lg px-6 pt-5 pb-0 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="pb-4">
          <h1 className="text-xl sm:text-2xl font-bold text-[#231F20] tracking-tight">
            {t.schedule.title}
          </h1>
          <p className="mt-1 text-sm text-[#5E466E]">{t.schedule.subtitle}</p>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-t border-[#DFC9EC] pt-2 pb-2">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('gantt')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  viewMode === 'gantt'
                    ? 'border-[#0068B3] text-[#0068B3]'
                    : 'border-transparent text-[#5E466E] hover:text-[#231F20]'
                }`}
              >
                <GanttChartSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.schedule.viewGantt}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  viewMode === 'table'
                    ? 'border-[#0068B3] text-[#0068B3]'
                    : 'border-transparent text-[#5E466E] hover:text-[#231F20]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.schedule.viewTable}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(['all', 'in_progress', 'completed', 'delayed', 'upcoming'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-[#E2F0FA]/70 text-[#0068B3]'
                      : 'text-[#5E466E] hover:bg-[#FAF6FD] hover:text-[#231F20]'
                  }`}
                >
                  {st === 'all' ? t.common.allStatuses : t.statuses[st]}
                </button>
              ))}
            </div>
          </div>

          {projects.length > 1 && (
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              aria-label={t.common.project}
              className="px-3 py-1.5 text-xs bg-[#F4ECF8] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] min-w-[220px]"
            >
              <option value="all">{t.common.allProjects}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name[lang]}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4">
          <div className="text-xs text-[#5E466E]">{t.schedule.summaryTotal}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-data tabular-nums text-[#231F20]">
            {filtered.length}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4">
          <div className="text-xs text-[#5E466E]">{t.schedule.summaryCompleted}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-data tabular-nums text-[#00854D]">
            {completedCount}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4">
          <div className="text-xs text-[#5E466E]">{t.schedule.summaryCritical}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-data tabular-nums text-[#0068B3]">
            {criticalCount}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4">
          <div className="text-xs text-[#5E466E]">{t.schedule.summaryDelayed}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-data tabular-nums text-[#D83A52]">
            {delayedCount}
          </div>
        </div>
      </div>

      {/* Gantt Chart or Schedule Main Table */}
      {filtered.length === 0 ? (
        <EmptyState
          lang={lang}
          onReset={() => {
            setSelectedProject('all');
            setStatusFilter('all');
          }}
        />
      ) : viewMode === 'gantt' ? (
        <GanttChart
          lang={lang}
          projects={filteredProjects}
          milestones={filtered}
        />
      ) : (
        <div className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.schedule.colWbs}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                    {t.schedule.colActivity}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.schedule.colPhase}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.schedule.colDates}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.schedule.colPath}
                  </th>
                  <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.status}
                  </th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">
                    {t.schedule.colProgress}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFC9EC] text-sm">
                {filtered.map((ms) => {
                  const prj = projects.find((p) => p.id === ms.projectId);
                  return (
                    <tr key={ms.id} className="hover:bg-[#FAF6FD] transition-colors">
                      <td className="py-2 px-4 border-e border-[#DFC9EC] font-mono-data text-xs text-[#5E466E] whitespace-nowrap">
                        {ms.wbsCode}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] min-w-[260px]">
                        <div className="font-semibold text-[#231F20]">{ms.title[lang]}</div>
                        <div className="text-xs text-[#5E466E] mt-0.5">
                          <span className="font-mono-data text-[#0068B3]">{prj?.code}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{prj?.name[lang]}</span>
                        </div>
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#5E466E] whitespace-nowrap">
                        {ms.phase[lang]}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {ms.startDate} → {ms.endDate}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs whitespace-nowrap">
                        <span
                          className={
                            ms.isCritical
                              ? 'font-semibold text-[#D83A52]'
                              : 'text-[#5E466E]'
                          }
                        >
                          {ms.isCritical ? t.common.criticalPath : t.common.standardActivity}
                        </span>
                      </td>
                      <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                        <StatusIndicator status={ms.status} lang={lang} variant="cell" />
                      </td>
                      <td className="py-2 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <div className="w-20 h-2.5 bg-[#E6D6F0] rounded-[2px] overflow-hidden">
                            <div
                              className={`h-full rounded-[2px] ${
                                ms.status === 'delayed'
                                  ? 'bg-[#6F358E]'
                                  : ms.status === 'completed'
                                  ? 'bg-[#00854D]'
                                  : 'bg-[#0068B3]'
                              }`}
                              style={{ width: `${ms.progress}%` }}
                            />
                          </div>
                          <span className="font-mono-data tabular-nums text-xs font-semibold text-[#231F20] w-9 text-end">
                            {ms.progress}%
                          </span>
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
