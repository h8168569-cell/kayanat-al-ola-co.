import { useMemo, useState } from 'react';
import {
  Columns3,
  MessageSquare,
  Paperclip,
  Pencil,
  Plus,
  Search,
  StickyNote,
  Table2,
  Trash2,
} from 'lucide-react';
import {
  Language,
  Project,
  RecordAttachment,
  RecordNote,
  TaskStatus,
  WorkTask,
} from '../types';
import { translations } from '../i18n';
import { PriorityIndicator, StatusIndicator } from './StatusIndicator';
import { EmptyState } from './EmptyState';
import { InspectableRecord, InspectOptions } from './DetailDrawer';
import { TaskKanbanBoard } from './TaskKanbanBoard';

interface TasksViewProps {
  lang: Language;
  projects: Project[];
  activeProject?: Project | null;
  tasks: WorkTask[];
  attachments: RecordAttachment[];
  recordNotes: RecordNote[];
  isAdmin: boolean;
  canManageTasks?: boolean;
  currentUserEmail?: string;
  currentUserName?: string;
  onAddTask: () => void;
  onInspect: (record: InspectableRecord, options?: InspectOptions) => void;
  onUpdateTaskStatus: (id: string, status: TaskStatus) => void;
  onEditTask?: (task: WorkTask) => void;
  onDeleteTask?: (task: WorkTask) => void;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Eng\.|م\.)\s*/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return ((parts[0]?.[0] || '') + (parts[parts.length - 1]?.[0] || '')).toUpperCase();
}

export function TasksView({
  lang,
  projects,
  activeProject = null,
  tasks,
  attachments,
  recordNotes,
  isAdmin,
  canManageTasks = true,
  currentUserEmail = '',
  currentUserName = '',
  onAddTask,
  onInspect,
  onUpdateTaskStatus,
  onEditTask,
  onDeleteTask,
}: TasksViewProps) {
  const t = translations[lang];
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState<'all' | 'mine'>('all');

  const taskCollabCounts = useMemo(() => {
    const map = new Map<string, { files: number; chats: number; notes: number }>();
    const ensure = (id: string) => {
      let entry = map.get(id);
      if (!entry) {
        entry = { files: 0, chats: 0, notes: 0 };
        map.set(id, entry);
      }
      return entry;
    };
    for (const att of attachments) {
      if (att.recordType === 'task') ensure(att.recordId).files += 1;
    }
    for (const n of recordNotes) {
      if (n.recordType === 'task') {
        if (n.entryKind === 'note') ensure(n.recordId).notes += 1;
        else ensure(n.recordId).chats += 1;
      }
    }
    return map;
  }, [attachments, recordNotes]);

  const normalizedEmail = currentUserEmail.trim().toLowerCase();
  const normalizedName = currentUserName
    .replace(/^(eng\.?|م\.?|مهندس)\s+/i, '')
    .trim()
    .toLowerCase();

  const filteredForBoard = tasks.filter((task) => {
    const matchesProject = projectFilter === 'all' || task.projectId === projectFilter;
    const matchesAssignee =
      assigneeFilter === 'all' ||
      (Boolean(normalizedEmail) &&
        (task.assigneeEmail || '').trim().toLowerCase() === normalizedEmail) ||
      (Boolean(normalizedName) &&
        (task.assignee.en.trim().toLowerCase().includes(normalizedName) ||
          task.assignee.ar.trim().toLowerCase().includes(normalizedName)));
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      task.code.toLowerCase().includes(q) ||
      task.title.en.toLowerCase().includes(q) ||
      task.title.ar.toLowerCase().includes(q) ||
      task.assignee.en.toLowerCase().includes(q) ||
      task.assignee.ar.toLowerCase().includes(q);
    return matchesProject && matchesAssignee && matchesSearch;
  });

  const filteredForTable = filteredForBoard.filter(
    (task) => statusFilter === 'all' || task.status === statusFilter
  );

  const activeItemsCount =
    viewMode === 'kanban' ? filteredForBoard.length : filteredForTable.length;

  return (
    <div className="space-y-5">
      {/* Monday Board Header */}
      <div className="bg-white border border-[#DFC9EC] rounded-lg px-6 pt-5 pb-0 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#231F20] tracking-tight">
              {activeProject ? `${activeProject.code} — ${t.tasks.title}` : t.tasks.title}
            </h1>
            <p className="mt-1 text-sm text-[#5E466E]">
              {activeProject
                ? `${activeProject.name[lang]} · ${t.tasks.subtitle}`
                : t.tasks.subtitle}
            </p>
          </div>

          {canManageTasks && (
            <button
              type="button"
              onClick={onAddTask}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors duration-150 ease-architectural whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.actions.newTask}</span>
            </button>
          )}
        </div>

        {/* Underlined View Tabs + Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-t border-[#DFC9EC] pt-2 pb-2">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  viewMode === 'kanban'
                    ? 'border-[#0068B3] text-[#0068B3]'
                    : 'border-transparent text-[#5E466E] hover:text-[#231F20]'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.tasks.viewKanban}</span>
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
                <span>{t.tasks.viewTable}</span>
              </button>
            </div>

            {viewMode === 'table' && (
              <div className="flex flex-wrap items-center gap-1">
                {(['all', 'in_progress', 'pending', 'blocked', 'completed'] as const).map((st) => (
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
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {(normalizedEmail || normalizedName) && (
              <div className="inline-flex items-center gap-1 p-0.5 bg-[#F4ECF8] border border-[#C7A6DC] rounded-[4px]">
                <button
                  type="button"
                  onClick={() => setAssigneeFilter('all')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                    assigneeFilter === 'all'
                      ? 'bg-white text-[#0068B3] font-semibold shadow-xs'
                      : 'text-[#5E466E] hover:text-[#231F20]'
                  }`}
                >
                  {t.tasks.filterAllAssignees}
                </button>
                <button
                  type="button"
                  onClick={() => setAssigneeFilter('mine')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                    assigneeFilter === 'mine'
                      ? 'bg-white text-[#0068B3] font-semibold shadow-xs'
                      : 'text-[#5E466E] hover:text-[#231F20]'
                  }`}
                >
                  {t.tasks.filterMyTasks}
                </button>
              </div>
            )}

            {!activeProject && projects.length > 1 && (
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                aria-label={t.common.project}
                className="px-3 py-1.5 text-xs bg-[#F4ECF8] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
              >
                <option value="all">{t.common.allProjects}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name[lang]}
                  </option>
                ))}
              </select>
            )}

            <div className="relative sm:w-64">
              <Search
                className="w-4 h-4 text-[#5E466E] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.common.searchPlaceholder}
                className="w-full ps-9 pe-3 py-1.5 text-xs bg-[#F4ECF8] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
              />
            </div>
          </div>
        </div>
      </div>

      {!canManageTasks && (
        <div className="px-4 py-2.5 text-xs text-[#965400] bg-[#FFF3DD] border border-[#F29B1E]/60 rounded-[4px]">
          {t.permissions.noPermissionTasks}
        </div>
      )}

      {activeItemsCount === 0 ? (
        <EmptyState
          lang={lang}
          onReset={() => {
            setSearch('');
            setStatusFilter('all');
            setProjectFilter('all');
            setAssigneeFilter('all');
          }}
        />
      ) : viewMode === 'kanban' ? (
        <TaskKanbanBoard
          lang={lang}
          projects={projects}
          tasks={filteredForBoard}
          attachments={attachments}
          recordNotes={recordNotes}
          isAdmin={isAdmin}
          canManageTasks={canManageTasks}
          onInspect={onInspect}
          onUpdateTaskStatus={canManageTasks ? onUpdateTaskStatus : () => {}}
          onEditTask={onEditTask}
          onDeleteTask={onDeleteTask}
        />
      ) : (
        <div className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.tasks.colCode}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                    {t.tasks.colTask}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.discipline}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.tasks.colAssignee}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.tasks.colDueDate}
                  </th>
                  <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.tasks.colPriority}
                  </th>
                  <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.status}
                  </th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFC9EC] text-sm">
                {filteredForTable.map((task) => {
                  const prj = projects.find((p) => p.id === task.projectId);
                  const counts = taskCollabCounts.get(task.id) || { files: 0, chats: 0, notes: 0 };
                  return (
                    <tr
                      key={task.id}
                      onClick={() => onInspect({ type: 'task', data: task })}
                      className="hover:bg-[#FAF6FD] transition-colors cursor-pointer"
                    >
                      <td className="py-2 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                        {task.code}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] min-w-[260px]">
                        <div className="font-semibold text-[#231F20]">{task.title[lang]}</div>
                        <div className="text-xs text-[#5E466E] mt-0.5 font-mono-data">
                          {prj?.code}
                        </div>
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {t.disciplines[task.discipline]}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-[#0068B3]/15 text-[#0068B3] text-[10px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(task.assignee[lang])}
                          </span>
                          <span>{task.assignee[lang]}</span>
                        </div>
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {task.dueDate}
                      </td>
                      <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                        <PriorityIndicator priority={task.priority} lang={lang} variant="cell" />
                      </td>
                      <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                        <StatusIndicator status={task.status} lang={lang} variant="cell" />
                      </td>
                      <td className="py-2 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            title={t.collaboration.attachFileBtn}
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspect({ type: 'task', data: task }, { tab: 'attachments' });
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#231F20] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#C7A6DC] rounded-[4px] transition-colors"
                          >
                            <Paperclip className="w-3 h-3" aria-hidden="true" />
                            <span>{t.collaboration.quickAttach}</span>
                            {counts.files > 0 && (
                              <span className="font-mono-data tabular-nums text-[#0068B3]">
                                ({counts.files})
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            title={t.collaboration.noteKindChat}
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspect(
                                { type: 'task', data: task },
                                { tab: 'notes', noteKind: 'chat' }
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#231F20] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#C7A6DC] rounded-[4px] transition-colors"
                          >
                            <MessageSquare className="w-3 h-3" aria-hidden="true" />
                            <span>{t.collaboration.quickChat}</span>
                            {counts.chats > 0 && (
                              <span className="font-mono-data tabular-nums text-[#0068B3]">
                                ({counts.chats})
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            title={t.collaboration.noteKindNote}
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspect(
                                { type: 'task', data: task },
                                { tab: 'notes', noteKind: 'note' }
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#965400] bg-[#FFF8EB]/70 hover:bg-[#FFF3DD] border border-[#F29B1E]/40 rounded-[4px] transition-colors"
                          >
                            <StickyNote className="w-3 h-3" aria-hidden="true" />
                            <span>{t.collaboration.quickNote}</span>
                            {counts.notes > 0 && (
                              <span className="font-mono-data tabular-nums">({counts.notes})</span>
                            )}
                          </button>

                          {(canManageTasks || isAdmin) && onEditTask && (
                            <button
                              type="button"
                              disabled={task.status === 'completed' && !isAdmin}
                              title={
                                task.status === 'completed' && !isAdmin
                                  ? t.tasks.completedLocked
                                  : t.actions.editDetails
                              }
                              aria-label={`${t.actions.editDetails} (${task.code})`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditTask(task);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#231F20] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#C7A6DC] rounded-[4px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>{t.actions.editDetails}</span>
                            </button>
                          )}

                          {(canManageTasks || isAdmin) && onDeleteTask && (
                            <button
                              type="button"
                              title={t.actions.deleteRecord}
                              aria-label={`${t.actions.deleteRecord} (${task.code})`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteTask(task);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] hover:bg-[#FFD6DF] border border-[#D83A52]/25 rounded-[4px] transition-colors"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>{t.actions.deleteRecord}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspect({ type: 'task', data: task });
                            }}
                            className="ms-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E]"
                          >
                            {t.actions.viewDetails}
                          </button>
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
