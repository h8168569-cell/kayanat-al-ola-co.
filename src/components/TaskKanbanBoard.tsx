import { useMemo, useState } from 'react';
import {
  Calendar,
  GripVertical,
  Lock,
  MessageSquare,
  Paperclip,
  Pencil,
  StickyNote,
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
import { PriorityIndicator } from './StatusIndicator';
import { InspectableRecord, InspectOptions } from './DetailDrawer';

interface TaskKanbanBoardProps {
  lang: Language;
  projects: Project[];
  tasks: WorkTask[];
  attachments: RecordAttachment[];
  recordNotes: RecordNote[];
  isAdmin: boolean;
  canManageTasks?: boolean;
  onInspect: (record: InspectableRecord, options?: InspectOptions) => void;
  onUpdateTaskStatus: (id: string, status: TaskStatus) => void;
  onEditTask?: (task: WorkTask) => void;
  onDeleteTask?: (task: WorkTask) => void;
}

const REFERENCE_TODAY = '2026-11-26';

function parseUtcDate(dateStr: string): number {
  const parsed = Date.parse(`${dateStr}T00:00:00Z`);
  return Number.isNaN(parsed) ? Date.parse(`${REFERENCE_TODAY}T00:00:00Z`) : parsed;
}

const COLUMN_ORDER: TaskStatus[] = ['pending', 'in_progress', 'blocked', 'completed'];

export function TaskKanbanBoard({
  lang,
  projects,
  tasks,
  attachments,
  recordNotes,
  isAdmin,
  canManageTasks = true,
  onInspect,
  onUpdateTaskStatus,
  onEditTask,
  onDeleteTask,
}: TaskKanbanBoardProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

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
      if (att.recordType === 'task') {
        ensure(att.recordId).files += 1;
      }
    }
    for (const n of recordNotes) {
      if (n.recordType === 'task') {
        if (n.entryKind === 'note') {
          ensure(n.recordId).notes += 1;
        } else {
          ensure(n.recordId).chats += 1;
        }
      }
    }
    return map;
  }, [attachments, recordNotes]);

  const getProjectCode = (projectId: string) =>
    projects.find((p) => p.id === projectId)?.code ?? projectId;

  const canChangeStatus = (task: WorkTask) => isAdmin || task.status !== 'completed';

  const timelineMeta = useMemo(() => {
    const todayMs = parseUtcDate(REFERENCE_TODAY);
    const dueMsList = tasks.map((tsk) => parseUtcDate(tsk.dueDate));
    const rawMin =
      dueMsList.length > 0
        ? Math.min(todayMs - 86_400_000, ...dueMsList)
        : todayMs - 86_400_000 * 2;
    const rawMax =
      dueMsList.length > 0
        ? Math.max(todayMs + 86_400_000 * 4, ...dueMsList)
        : todayMs + 86_400_000 * 5;
    const minMs = rawMin - 86_400_000;
    const maxMs = rawMax + 86_400_000;
    const span = Math.max(86_400_000 * 5, maxMs - minMs);

    const dayTicks: { key: string; label: string; pct: number; isToday: boolean }[] = [];
    const totalDays = Math.min(30, Math.ceil(span / 86_400_000));
    const step = totalDays > 14 ? 2 : 1;

    for (let i = 0; i <= totalDays; i += step) {
      const ms = minMs + i * 86_400_000;
      const d = new Date(ms);
      const iso = d.toISOString().slice(0, 10);
      dayTicks.push({
        key: iso,
        label: d.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }),
        pct: ((ms - minMs) / span) * 100,
        isToday: iso === REFERENCE_TODAY,
      });
    }

    const todayPct = ((todayMs - minMs) / span) * 100;
    return { minMs, span, dayTicks, todayPct };
  }, [tasks, isAr]);

  const sortedTasksForTimeline = useMemo(
    () => [...tasks].sort((a, b) => parseUtcDate(a.dueDate) - parseUtcDate(b.dueDate)),
    [tasks]
  );

  const getLaneHeaderClass = (status: TaskStatus) => {
    switch (status) {
      case 'completed':
        return 'bg-[#00854D] text-white';
      case 'in_progress':
        return 'bg-[#0068B3] text-white';
      case 'blocked':
        return 'bg-[#D83A52] text-white';
      case 'pending':
      default:
        return 'bg-[#5E466E] text-white';
    }
  };

  const getLaneDotClass = (status: TaskStatus) => {
    switch (status) {
      case 'completed':
        return 'bg-[#00854D]';
      case 'in_progress':
        return 'bg-[#0068B3]';
      case 'blocked':
        return 'bg-[#D83A52]';
      case 'pending':
      default:
        return 'bg-[#5E466E]';
    }
  };

  return (
    <div className="space-y-5">
      {/* Synchronized Task Due-Date Timeline Strip */}
      <section className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#DFC9EC] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#231F20]">
              {t.tasks.timelineTitle}
            </h2>
            <p className="text-xs text-[#5E466E] mt-0.5">
              {t.tasks.timelineSubtitle}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-mono-data text-[#5E466E]">
            <span className="w-0.5 h-3.5 bg-[#D83A52] inline-block" aria-hidden="true" />
            <span>
              {t.schedule.todayLabel}: {REFERENCE_TODAY}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            {/* Date Header */}
            <div className="relative h-8 border-b border-[#DFC9EC] bg-[#FAF6FD] select-none">
              {timelineMeta.dayTicks.map((tick) => (
                <div
                  key={tick.key}
                  style={{ insetInlineStart: `${tick.pct}%` }}
                  className={`absolute top-0 bottom-0 border-s ps-1.5 flex items-center text-[11px] font-mono-data whitespace-nowrap ${
                    tick.isToday
                      ? 'border-[#D83A52] text-[#D83A52] font-semibold'
                      : 'border-[#DFC9EC] text-[#5E466E]'
                  }`}
                >
                  {tick.label}
                </div>
              ))}
            </div>

            {/* Chronological Task Markers */}
            <div className="divide-y divide-[#DFC9EC]">
              {sortedTasksForTimeline.map((task) => {
                const dueMs = parseUtcDate(task.dueDate);
                const endPct = Math.min(
                  96,
                  Math.max(8, ((dueMs - timelineMeta.minMs) / timelineMeta.span) * 100)
                );
                const spanStartMs = dueMs - 86_400_000 * 2;
                const startPct = Math.max(
                  1,
                  ((spanStartMs - timelineMeta.minMs) / timelineMeta.span) * 100
                );
                const widthPct = Math.max(6, endPct - startPct);
                const counts = taskCollabCounts.get(task.id) || { files: 0, chats: 0, notes: 0 };

                return (
                  <div
                    key={task.id}
                    onClick={() => onInspect({ type: 'task', data: task })}
                    className="w-full text-start grid grid-cols-[290px_1fr] items-center hover:bg-[#FAF6FD] transition-colors cursor-pointer"
                  >
                    <div className="py-2 px-4 border-e border-[#DFC9EC] min-w-0 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-mono-data text-[#0068B3] font-semibold">
                          <span>{task.code}</span>
                          <span className="text-[#9B74B5]" aria-hidden="true">·</span>
                          <span className="text-[#5E466E]">{task.dueDate}</span>
                        </div>
                        <div className="text-xs font-medium text-[#231F20] truncate">
                          {task.title[lang]}
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title={t.collaboration.attachFileBtn}
                          aria-label={`${t.collaboration.attachFileBtn} (${task.code})`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspect({ type: 'task', data: task }, { tab: 'attachments' });
                          }}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono-data tabular-nums text-[#5E466E] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#DFC9EC] rounded-[3px]"
                        >
                          <Paperclip className="w-3 h-3" aria-hidden="true" />
                          {counts.files > 0 && <span>{counts.files}</span>}
                        </button>
                        <button
                          type="button"
                          title={t.collaboration.noteKindChat}
                          aria-label={`${t.collaboration.noteKindChat} (${task.code})`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspect(
                              { type: 'task', data: task },
                              { tab: 'notes', noteKind: 'chat' }
                            );
                          }}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono-data tabular-nums text-[#5E466E] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#DFC9EC] rounded-[3px]"
                        >
                          <MessageSquare className="w-3 h-3" aria-hidden="true" />
                          {counts.chats > 0 && <span>{counts.chats}</span>}
                        </button>
                        <button
                          type="button"
                          title={t.collaboration.noteKindNote}
                          aria-label={`${t.collaboration.noteKindNote} (${task.code})`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspect(
                              { type: 'task', data: task },
                              { tab: 'notes', noteKind: 'note' }
                            );
                          }}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono-data tabular-nums text-[#965400] hover:bg-[#FFF3DD] border border-[#F29B1E]/40 rounded-[3px]"
                        >
                          <StickyNote className="w-3 h-3" aria-hidden="true" />
                          {counts.notes > 0 && <span>{counts.notes}</span>}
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
                            className="inline-flex items-center px-1.5 py-0.5 text-[10px] text-[#5E466E] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#DFC9EC] rounded-[3px] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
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
                            className="inline-flex items-center px-1.5 py-0.5 text-[10px] text-[#D83A52] hover:bg-[#FFEAEF] border border-[#D83A52]/25 rounded-[3px]"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="relative h-9 flex items-center">
                      {timelineMeta.dayTicks.map((tick) => (
                        <div
                          key={tick.key}
                          style={{ insetInlineStart: `${tick.pct}%` }}
                          className={`absolute top-0 bottom-0 border-s pointer-events-none ${
                            tick.isToday ? 'border-[#D83A52]/70' : 'border-[#DFC9EC]/70'
                          }`}
                        />
                      ))}

                      <div
                        style={{
                          insetInlineStart: `${startPct}%`,
                          width: `${widthPct}%`,
                        }}
                        className="relative h-5 rounded-[3px] bg-[#E6D6F0] border border-[#C7A6DC] flex items-center justify-between px-2 overflow-hidden"
                      >
                        <span
                          className={`w-2 h-2 rounded-[2px] ${getLaneDotClass(task.status)} shrink-0`}
                          aria-hidden="true"
                        />
                        <span className="text-[10px] font-mono-data text-[#231F20] truncate ms-1.5">
                          {task.assignee[lang]}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Drag Hint */}
      <div className="flex items-center justify-between text-xs text-[#5E466E] px-0.5">
        <span>{t.tasks.dragHint}</span>
      </div>

      {/* 4-Column Monday Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {COLUMN_ORDER.map((columnStatus) => {
          const laneTasks = tasks.filter((tsk) => tsk.status === columnStatus);
          const isDropTarget = dragOverColumn === columnStatus;

          return (
            <section
              key={columnStatus}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverColumn !== columnStatus) {
                  setDragOverColumn(columnStatus);
                }
              }}
              onDragLeave={() => {
                if (dragOverColumn === columnStatus) {
                  setDragOverColumn(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverColumn(null);
                const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                setDraggedTaskId(null);
                if (!taskId) return;
                const task = tasks.find((item) => item.id === taskId);
                if (!task || task.status === columnStatus || !canChangeStatus(task)) return;
                onUpdateTaskStatus(task.id, columnStatus);
              }}
              className={`rounded-lg border overflow-hidden transition-colors min-h-[260px] flex flex-col ${
                isDropTarget
                  ? 'bg-[#E2F0FA]/35 border-[#0068B3]'
                  : 'bg-[#E6D6F0]/70 border-[#DFC9EC]'
              }`}
            >
              {/* Signature Monday Colored Column Header */}
              <div
                className={`px-3.5 py-2.5 flex items-center justify-between ${getLaneHeaderClass(
                  columnStatus
                )}`}
              >
                <span className="text-xs font-semibold tracking-tight">
                  {t.statuses[columnStatus]}
                </span>
                <span className="font-mono-data tabular-nums text-xs font-semibold opacity-95">
                  {laneTasks.length}
                </span>
              </div>

              {/* Cards */}
              <div className="p-3 flex-1 flex flex-col gap-2.5">
                {laneTasks.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-8 text-xs text-[#5E466E] text-center">
                    {t.tasks.noTasksInColumn}
                  </div>
                ) : (
                  laneTasks.map((task) => {
                    const editable = canChangeStatus(task);
                    const isOverdue =
                      task.status !== 'completed' &&
                      parseUtcDate(task.dueDate) < parseUtcDate(REFERENCE_TODAY);
                    const counts = taskCollabCounts.get(task.id) || { files: 0, chats: 0, notes: 0 };

                    return (
                      <article
                        key={task.id}
                        draggable={editable}
                        onDragStart={(e) => {
                          if (!editable) return;
                          e.dataTransfer.setData('text/plain', task.id);
                          setDraggedTaskId(task.id);
                        }}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverColumn(null);
                        }}
                        className={`bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.04)] rounded-md p-3.5 transition-all duration-150 ${
                          draggedTaskId === task.id
                            ? 'opacity-50'
                            : 'hover:border-[#0068B3]'
                        }`}
                      >
                        {/* Top Metadata Row */}
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {editable && (
                              <GripVertical
                                className="w-3.5 h-3.5 text-[#9B74B5] shrink-0 cursor-grab"
                                aria-hidden="true"
                              />
                            )}
                            <span className="font-mono-data font-semibold text-[#0068B3]">
                              {task.code}
                            </span>
                            <span className="text-[#9B74B5]" aria-hidden="true">·</span>
                            <span className="font-mono-data text-[#5E466E] truncate">
                              {getProjectCode(task.projectId)}
                            </span>
                          </div>
                          <PriorityIndicator priority={task.priority} lang={lang} />
                        </div>

                        {/* Task Title (Click to Inspect) */}
                        <button
                          type="button"
                          onClick={() => onInspect({ type: 'task', data: task })}
                          className="mt-2 w-full text-start text-[13px] font-semibold text-[#231F20] hover:text-[#0068B3] leading-snug line-clamp-2 focus-visible:outline-none focus-visible:underline"
                        >
                          {task.title[lang]}
                        </button>

                        {/* Discipline & Assignee */}
                        <div className="mt-2 text-xs text-[#5E466E] flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>{t.disciplines[task.discipline]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#231F20] truncate">{task.assignee[lang]}</span>
                        </div>

                        {/* Direct Attach File / Chat / Note Actions */}
                        <div className="mt-3 pt-2.5 border-t border-[#DFC9EC] grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onInspect({ type: 'task', data: task }, { tab: 'attachments' })
                            }
                            title={t.collaboration.attachFileBtn}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] font-medium text-[#231F20] bg-[#F4ECF8] hover:bg-[#E2F0FA]/50 hover:text-[#0068B3] border border-[#DFC9EC] rounded-[4px] transition-colors whitespace-nowrap"
                          >
                            <Paperclip className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{t.collaboration.quickAttach}</span>
                            {counts.files > 0 && (
                              <span className="font-mono-data tabular-nums text-[#0068B3]">
                                ({counts.files})
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onInspect(
                                { type: 'task', data: task },
                                { tab: 'notes', noteKind: 'chat' }
                              )
                            }
                            title={t.collaboration.noteKindChat}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] font-medium text-[#231F20] bg-[#F4ECF8] hover:bg-[#E2F0FA]/50 hover:text-[#0068B3] border border-[#DFC9EC] rounded-[4px] transition-colors whitespace-nowrap"
                          >
                            <MessageSquare className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{t.collaboration.quickChat}</span>
                            {counts.chats > 0 && (
                              <span className="font-mono-data tabular-nums text-[#0068B3]">
                                ({counts.chats})
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onInspect(
                                { type: 'task', data: task },
                                { tab: 'notes', noteKind: 'note' }
                              )
                            }
                            title={t.collaboration.noteKindNote}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] font-medium text-[#965400] bg-[#FFF8EB]/70 hover:bg-[#FFF3DD] border border-[#F29B1E]/40 rounded-[4px] transition-colors whitespace-nowrap"
                          >
                            <StickyNote className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{t.collaboration.quickNote}</span>
                            {counts.notes > 0 && (
                              <span className="font-mono-data tabular-nums">({counts.notes})</span>
                            )}
                          </button>
                        </div>

                        {/* Footer: Due Date & Status Switcher */}
                        <div className="mt-2.5 pt-2.5 border-t border-[#DFC9EC] flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-mono-data tabular-nums ${
                              isOverdue ? 'text-[#D83A52] font-semibold' : 'text-[#5E466E]'
                            }`}
                          >
                            <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{task.dueDate}</span>
                          </span>

                          <div className="flex items-center gap-1.5 shrink-0">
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
                                className="p-1 text-[#5E466E] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#C7A6DC] rounded-[4px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <Pencil className="w-3 h-3" aria-hidden="true" />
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
                                className="p-1 text-[#D83A52] hover:bg-[#FFEAEF] border border-[#D83A52]/25 rounded-[4px] transition-colors"
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                              </button>
                            )}
                            {editable ? (
                              <select
                                value={task.status}
                                onChange={(e) =>
                                  onUpdateTaskStatus(task.id, e.target.value as TaskStatus)
                                }
                                aria-label={`${t.tasks.moveToStatus} (${task.code})`}
                                className="px-2 py-1 text-[11px] font-medium text-[#231F20] bg-[#F4ECF8] border border-[#C7A6DC] rounded-[4px] hover:border-[#0068B3] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                              >
                                {COLUMN_ORDER.map((st) => (
                                  <option key={st} value={st}>
                                    {t.statuses[st]}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span
                                title={t.tasks.completedLocked}
                                className="inline-flex items-center gap-1 text-[11px] text-[#5E466E]"
                              >
                                <Lock className="w-3 h-3" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
