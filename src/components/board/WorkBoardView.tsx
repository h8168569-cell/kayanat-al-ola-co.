/**
 * Work Board — a monday-style board for Kayanat Al Ola Co. tasks.
 *
 * Views: Main table (grouped, inline editing), Kanban (drag to change status),
 * Calendar (by due date) and Chart (portfolio breakdown).
 *
 * This component depends only on React and the app's types, and ships its own
 * stylesheet (workBoard.css) so it renders the same everywhere. All writes go
 * through the callbacks passed from App.tsx, so Firestore rules, permissions,
 * audit logging and assignee notifications keep working unchanged.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import type {
  Discipline,
  Language,
  Project,
  RecordNote,
  TaskPriority,
  TaskStatus,
  UserMember,
  WorkTask,
} from '../../types';
import type { InspectableRecord, InspectOptions } from '../DetailDrawer';
import './workBoard.css';

/* ------------------------------------------------------------------ */
/* Label metadata                                                      */
/* ------------------------------------------------------------------ */

interface LabelMeta {
  color: string;
  light?: boolean;
  en: string;
  ar: string;
}

const STATUS_ORDER: TaskStatus[] = ['pending', 'in_progress', 'blocked', 'completed'];
const STATUS_META: Record<TaskStatus, LabelMeta> = {
  pending: { color: '#C4C4C4', light: true, en: 'Not started', ar: 'لم يبدأ' },
  in_progress: { color: '#FDAB3D', en: 'Working on it', ar: 'قيد العمل' },
  blocked: { color: '#E2445C', en: 'Stuck', ar: 'متوقف' },
  completed: { color: '#00C875', en: 'Done', ar: 'تم' },
};

const PRIORITY_ORDER: TaskPriority[] = ['high', 'medium', 'low'];
const PRIORITY_META: Record<TaskPriority, LabelMeta> = {
  high: { color: '#401694', en: 'High', ar: 'عالية' },
  medium: { color: '#5559DF', en: 'Medium', ar: 'متوسطة' },
  low: { color: '#579BFC', en: 'Low', ar: 'منخفضة' },
};

const DISCIPLINE_ORDER: Discipline[] = ['civil', 'structural', 'architectural', 'mep', 'hse'];
const DISCIPLINE_META: Record<Discipline, LabelMeta> = {
  civil: { color: '#9D99B9', en: 'Civil', ar: 'مدني' },
  structural: { color: '#225091', en: 'Structural', ar: 'إنشائي' },
  architectural: { color: '#A25DDC', en: 'Architectural', ar: 'معماري' },
  mep: { color: '#0086C0', en: 'MEP', ar: 'كهروميكانيك' },
  hse: { color: '#FF642E', en: 'HSE', ar: 'السلامة' },
};

const GROUP_COLORS = ['#579BFC', '#A25DDC', '#00C875', '#FDAB3D', '#E2445C', '#037F4C', '#FF642E', '#0086C0', '#9D50DD', '#CAB641'];
const AVATAR_COLORS = ['#6F358E', '#0068B3', '#F29B1E', '#00A27A', '#E2445C', '#5559DF', '#037F4C', '#BB3354', '#225091', '#7E3B8A'];

/* ------------------------------------------------------------------ */
/* Strings                                                             */
/* ------------------------------------------------------------------ */

const STR = {
  en: {
    title: 'Work Board',
    subtitle: 'Every task across your projects, in one board',
    mainTable: 'Main table',
    kanban: 'Kanban',
    calendar: 'Calendar',
    chart: 'Chart',
    gantt: 'Gantt',
    start: 'Start date',
    zoomDay: 'Days',
    zoomWeek: 'Weeks',
    zoomMonth: 'Months',
    noStart: 'No start date — set one in the table or drag the handle',
    dragHint: 'Drag to move · drag the ends to change dates',
    duration: 'days',
    newTask: 'New task',
    search: 'Search',
    person: 'Person',
    filter: 'Filter',
    sort: 'Sort',
    groupBy: 'Group by',
    hideDone: 'Hide done',
    item: 'Task',
    owner: 'Owner',
    status: 'Status',
    priority: 'Priority',
    discipline: 'Discipline',
    due: 'Due date',
    code: 'Code',
    project: 'Project',
    addTask: '+ Add task',
    open: 'Open',
    updates: 'Updates',
    delete: 'Delete task',
    tasks: 'tasks',
    task: 'task',
    selected: 'selected',
    clear: 'Clear',
    setStatus: 'Status',
    setPriority: 'Priority',
    searchPeople: 'Search or type a name',
    assignTo: 'Assign to',
    useName: 'Assign to',
    people: 'People',
    clearFilters: 'Clear all',
    noResults: 'No tasks match your filters',
    noResultsHint: 'Try clearing the search or filters.',
    noProjects: 'Create a project first',
    noProjectsHint: 'Each project becomes a group on this board.',
    readOnly: 'View only',
    today: 'Today',
    more: 'more',
    total: 'Total tasks',
    overdue: 'Overdue',
    byGroup: 'Status by group',
    workload: 'Workload by owner',
    byPriority: 'Tasks by priority',
    byDiscipline: 'Tasks by discipline',
    unassigned: 'Unassigned',
    groupByLabels: {
      project: 'Project',
      status: 'Status',
      priority: 'Priority',
      discipline: 'Discipline',
      owner: 'Owner',
    },
    emptyGroup: 'No tasks yet',
    collapse: 'Collapse group',
    expand: 'Expand group',
    selectAll: 'Select all in group',
  },
  ar: {
    title: 'لوحة العمل',
    subtitle: 'جميع مهام مشاريعك في لوحة واحدة',
    mainTable: 'الجدول الرئيسي',
    kanban: 'كانبان',
    calendar: 'التقويم',
    chart: 'الرسوم',
    gantt: 'جانت',
    start: 'تاريخ البدء',
    zoomDay: 'أيام',
    zoomWeek: 'أسابيع',
    zoomMonth: 'أشهر',
    noStart: 'لا يوجد تاريخ بدء — حدده في الجدول أو اسحب المقبض',
    dragHint: 'اسحب للتحريك · اسحب الأطراف لتغيير التواريخ',
    duration: 'أيام',
    newTask: 'مهمة جديدة',
    search: 'بحث',
    person: 'الشخص',
    filter: 'تصفية',
    sort: 'ترتيب',
    groupBy: 'تجميع حسب',
    hideDone: 'إخفاء المنجز',
    item: 'المهمة',
    owner: 'المسؤول',
    status: 'الحالة',
    priority: 'الأولوية',
    discipline: 'التخصص',
    due: 'تاريخ الاستحقاق',
    code: 'الرمز',
    project: 'المشروع',
    addTask: '+ إضافة مهمة',
    open: 'فتح',
    updates: 'التحديثات',
    delete: 'حذف المهمة',
    tasks: 'مهام',
    task: 'مهمة',
    selected: 'محددة',
    clear: 'إلغاء',
    setStatus: 'الحالة',
    setPriority: 'الأولوية',
    searchPeople: 'ابحث أو اكتب اسماً',
    assignTo: 'إسناد إلى',
    useName: 'إسناد إلى',
    people: 'الأشخاص',
    clearFilters: 'مسح الكل',
    noResults: 'لا توجد مهام مطابقة',
    noResultsHint: 'جرّب مسح البحث أو عوامل التصفية.',
    noProjects: 'أنشئ مشروعاً أولاً',
    noProjectsHint: 'كل مشروع يصبح مجموعة في هذه اللوحة.',
    readOnly: 'عرض فقط',
    today: 'اليوم',
    more: 'المزيد',
    total: 'إجمالي المهام',
    overdue: 'متأخرة',
    byGroup: 'الحالة حسب المجموعة',
    workload: 'عبء العمل حسب المسؤول',
    byPriority: 'المهام حسب الأولوية',
    byDiscipline: 'المهام حسب التخصص',
    unassigned: 'غير مسند',
    groupByLabels: {
      project: 'المشروع',
      status: 'الحالة',
      priority: 'الأولوية',
      discipline: 'التخصص',
      owner: 'المسؤول',
    },
    emptyGroup: 'لا توجد مهام بعد',
    collapse: 'طي المجموعة',
    expand: 'توسيع المجموعة',
    selectAll: 'تحديد الكل في المجموعة',
  },
};

/* ------------------------------------------------------------------ */
/* Icons (inline so the board has no icon-library dependency)          */
/* ------------------------------------------------------------------ */

type IconProps = { size?: number; style?: CSSProperties; className?: string };
const svg = (path: ReactNode) =>
  function Icon({ size = 16, style, className }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={style}
        className={className}
        aria-hidden="true"
      >
        {path}
      </svg>
    );
  };

const IconTable = svg(<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18" /></>);
const IconKanban = svg(<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 7v7M12 7v4M16 7v9" /></>);
const IconCalendar = svg(<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>);
const IconChart = svg(<><path d="M3 3v18h18" /><path d="M7 16v-5M12 16V7M17 16v-8" /></>);
const IconGantt = svg(<><path d="M3 4v16h18" /><rect x="6" y="6" width="8" height="3" rx="1" /><rect x="10" y="11" width="9" height="3" rx="1" /><rect x="7" y="16" width="6" height="3" rx="1" /></>);
const IconSearch = svg(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
const IconUser = svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>);
const IconFilter = svg(<path d="M3 5h18l-7 8v6l-4 2v-8z" />);
const IconSort = svg(<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" />);
const IconChevron = svg(<path d="m6 9 6 6 6-6" />);
const IconPlus = svg(<path d="M12 5v14M5 12h14" />);
const IconOpen = svg(<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />);
const IconChat = svg(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />);
const IconTrash = svg(<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />);
const IconClose = svg(<path d="M18 6 6 18M6 6l12 12" />);
const IconAlert = svg(<><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></>);
const IconCheck = svg(<><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>);
const IconEye = svg(<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>);
const IconLeft = svg(<path d="m15 18-6-6 6-6" />);
const IconRight = svg(<path d="m9 18 6-6-6-6" />);
const IconGroup = svg(<><rect x="3" y="4" width="18" height="6" rx="1" /><rect x="3" y="14" width="18" height="6" rx="1" /></>);
const IconBoard = svg(<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>);

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayIso = () => toIso(new Date());
const parseIso = (iso: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const addDaysIso = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toIso(d);
};
const locale = (lang: Language) => (lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB');
const formatShortDate = (iso: string, lang: Language) => {
  const d = parseIso(iso);
  if (!d) return '—';
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(locale(lang), {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
};

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};
const avatarColor = (name: string) => AVATAR_COLORS[hash(name.toLowerCase()) % AVATAR_COLORS.length];
const initials = (name: string) =>
  name
    .replace(/^(eng\.|dr\.|mr\.|ms\.|م\.|د\.)\s*/i, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?';

const ownerKey = (task: WorkTask) => (task.assignee?.en || '').trim().toLowerCase();
const isOverdue = (task: WorkTask) => task.status !== 'completed' && !!task.dueDate && task.dueDate < todayIso();

function Avatar({ name, small }: { name: string; small?: boolean }) {
  if (!name.trim()) {
    return (
      <span className={`kb-avatar${small ? ' kb-avatar-sm' : ''}`} style={{ background: '#C3C6D4' }}>
        <IconUser size={small ? 12 : 14} />
      </span>
    );
  }
  return (
    <span className={`kb-avatar${small ? ' kb-avatar-sm' : ''}`} style={{ background: avatarColor(name) }} title={name}>
      {initials(name)}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Popover                                                             */
/* ------------------------------------------------------------------ */

interface PopoverState {
  key: string;
  kind: 'status' | 'priority' | 'discipline' | 'person' | 'filter' | 'personFilter' | 'bulkStatus' | 'bulkPriority';
  taskId?: string;
  rect: DOMRect;
}

function Popover({
  anchor,
  onClose,
  children,
  width,
}: {
  anchor: DOMRect;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: anchor.bottom + 4, left: anchor.left });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = anchor.left + anchor.width / 2 - w / 2;
    left = Math.max(8, Math.min(left, vw - w - 8));
    let top = anchor.bottom + 4;
    if (top + h > vh - 8 && anchor.top - h - 4 > 8) top = anchor.top - h - 4;
    setPos({ top, left });
  }, [anchor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onScroll = (e: Event) => {
      if (ref.current && e.target instanceof Node && ref.current.contains(e.target)) return;
      onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  return (
    <div ref={ref} className="kb-popover" role="dialog" style={{ top: pos.top, left: pos.left, ...(width ? { width, maxWidth: width } : {}) }}>
      {children}
    </div>
  );
}

function LabelPicker<K extends string>({
  order,
  meta,
  current,
  lang,
  onPick,
}: {
  order: K[];
  meta: Record<K, LabelMeta>;
  current?: K;
  lang: Language;
  onPick: (key: K) => void;
}) {
  return (
    <div className="kb-popover-labels">
      {order.map((k) => (
        <button
          key={k}
          type="button"
          className={`kb-popover-label${meta[k].light ? ' kb-label-light' : ''}`}
          style={{ background: meta[k].color }}
          aria-current={current === k}
          onClick={() => onPick(k)}
        >
          {meta[k][lang]}
        </button>
      ))}
    </div>
  );
}

interface OwnerOption {
  key: string;
  nameEn: string;
  nameAr: string;
  email?: string;
  whatsapp?: string;
}

function PersonPicker({
  owners,
  lang,
  onPick,
  t,
}: {
  owners: OwnerOption[];
  lang: Language;
  onPick: (owner: OwnerOption) => void;
  t: (typeof STR)['en'];
}) {
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const list = owners.filter(
    (o) => !query || o.nameEn.toLowerCase().includes(query) || o.nameAr.includes(q.trim()) || (o.email || '').toLowerCase().includes(query)
  );
  const exact = owners.some((o) => o.nameEn.toLowerCase() === query || o.nameAr === q.trim());
  return (
    <div>
      <input
        autoFocus
        className="kb-popover-search"
        placeholder={t.searchPeople}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (list[0]) onPick(list[0]);
            else if (q.trim()) onPick({ key: query, nameEn: q.trim(), nameAr: q.trim() });
          }
        }}
      />
      <div className="kb-popover-heading">{t.people}</div>
      <div className="kb-popover-list">
        {list.map((o) => (
          <button key={o.key} type="button" className="kb-popover-item" onClick={() => onPick(o)}>
            <Avatar name={o.nameEn} small />
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {lang === 'ar' ? o.nameAr : o.nameEn}
              </span>
              {o.email && (
                <span className="kb-mono" style={{ display: 'block', fontSize: 11 }}>
                  {o.email}
                </span>
              )}
            </span>
          </button>
        ))}
        {q.trim() && !exact && (
          <button type="button" className="kb-popover-item" onClick={() => onPick({ key: query, nameEn: q.trim(), nameAr: q.trim() })}>
            <IconPlus size={14} />
            <span>
              {t.useName} “{q.trim()}”
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

type BoardViewMode = 'table' | 'gantt' | 'kanban' | 'calendar' | 'chart';
type GanttZoom = 'day' | 'week' | 'month';
type GroupBy = 'project' | 'status' | 'priority' | 'discipline' | 'owner';
type SortKey = 'title' | 'owner' | 'status' | 'priority' | 'discipline' | 'startDate' | 'dueDate' | 'code';

interface GanttDrag {
  id: string;
  mode: 'move' | 'start' | 'end';
  startX: number;
  /** Day numbers (days since epoch, UTC). */
  origStart: number;
  origEnd: number;
  curStart: number;
  curEnd: number;
  /** Task had no start date (shown as a single-day milestone). */
  noStart: boolean;
  moved: boolean;
}

const DAY_MS = 864e5;
const isoToDay = (iso: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? Math.round(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / DAY_MS) : null;
};
const dayToIso = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10);
const dayToDate = (n: number) => new Date(n * DAY_MS);
const GANTT_PX: Record<GanttZoom, number> = { day: 36, week: 14, month: 4 };
const GANTT_LABEL_W = 300;
const GANTT_LABEL_W_NARROW = 160;
const GANTT_ROW_H = 38;

interface BoardGroup {
  key: string;
  title: string;
  color: string;
  tasks: WorkTask[];
  /** Field defaults applied to tasks created from this group's add row. */
  defaults: Partial<WorkTask>;
}

export interface WorkBoardViewProps {
  lang: Language;
  projects: Project[];
  activeProject?: Project | null;
  tasks: WorkTask[];
  users: UserMember[];
  recordNotes: RecordNote[];
  isAdmin: boolean;
  canManageTasks: boolean;
  currentUserName: string;
  currentUserEmail: string;
  onAddTask: (task: WorkTask) => void | Promise<void>;
  onUpdateTask: (task: WorkTask) => void | Promise<void>;
  onUpdateTaskStatus: (id: string, status: TaskStatus) => void | Promise<void>;
  onInspect: (record: InspectableRecord, options?: InspectOptions) => void;
  onDeleteTask: (task: WorkTask) => void;
  /** Opens the full "new task" form (attachments, notes, WhatsApp). */
  onOpenNewTaskForm?: () => void;
}

const readPref = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
};
const writePref = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
};

export function WorkBoardView({
  lang,
  projects,
  activeProject,
  tasks,
  users,
  recordNotes,
  isAdmin,
  canManageTasks,
  currentUserName,
  currentUserEmail,
  onAddTask,
  onUpdateTask,
  onUpdateTaskStatus,
  onInspect,
  onDeleteTask,
  onOpenNewTaskForm,
}: WorkBoardViewProps) {
  const t = STR[lang];

  const [view, setView] = useState<BoardViewMode>(() =>
    readPref('kayanat_board_view', ['table', 'gantt', 'kanban', 'calendar', 'chart'] as const, 'table')
  );
  const [groupBy, setGroupBy] = useState<GroupBy>(() =>
    readPref('kayanat_board_group', ['project', 'status', 'priority', 'discipline', 'owner'] as const, 'project')
  );
  const [search, setSearch] = useState('');
  const [personFilter, setPersonFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<TaskStatus[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority[]>([]);
  const [disciplineFilter, setDisciplineFilter] = useState<Discipline[]>([]);
  const [hideDone, setHideDone] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [editingTitle, setEditingTitle] = useState<{ id: string; value: string } | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [popover, setPopover] = useState<PopoverState | null>(null);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const lastClosed = useRef<{ key: string; at: number } | null>(null);
  const [ganttZoom, setGanttZoom] = useState<GanttZoom>(() => readPref('kayanat_board_gantt_zoom', ['day', 'week', 'month'] as const, 'day'));
  const [drag, setDrag] = useState<GanttDrag | null>(null);
  const dragRef = useRef<GanttDrag | null>(null);
  const ganttScrollRef = useRef<HTMLDivElement>(null);
  const todayMarkRef = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 720);
  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < 720);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => writePref('kayanat_board_view', view), [view]);
  useEffect(() => writePref('kayanat_board_group', groupBy), [groupBy]);
  useEffect(() => writePref('kayanat_board_gantt_zoom', ganttZoom), [ganttZoom]);
  // Bring today into view when the Gantt opens or the zoom changes.
  useEffect(() => {
    if (view !== 'gantt') return;
    const id = window.setTimeout(() => todayMarkRef.current?.scrollIntoView({ inline: 'center', block: 'nearest' }), 30);
    return () => window.clearTimeout(id);
  }, [view, ganttZoom]);

  // Drop selections for tasks that no longer exist.
  useEffect(() => {
    setSelected((prev) => prev.filter((id) => tasks.some((tk) => tk.id === id)));
  }, [tasks]);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const notesCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const n of recordNotes) {
      if (n.recordType === 'task') m.set(n.recordId, (m.get(n.recordId) || 0) + 1);
    }
    return m;
  }, [recordNotes]);

  const owners: OwnerOption[] = useMemo(() => {
    const m = new Map<string, OwnerOption>();
    for (const u of users) {
      if (!u.active) continue;
      const key = u.name.en.trim().toLowerCase();
      if (!key) continue;
      m.set(key, {
        key,
        nameEn: u.name.en,
        nameAr: u.name.ar || u.name.en,
        email: u.email,
        whatsapp: u.whatsappPhone,
      });
    }
    for (const tk of tasks) {
      const key = ownerKey(tk);
      if (key && !m.has(key)) {
        m.set(key, {
          key,
          nameEn: tk.assignee.en,
          nameAr: tk.assignee.ar || tk.assignee.en,
          email: tk.assigneeEmail,
          whatsapp: tk.assigneeWhatsapp,
        });
      }
    }
    return [...m.values()].sort((a, b) => a.nameEn.localeCompare(b.nameEn));
  }, [users, tasks]);

  const boardOwners = useMemo(() => {
    const keys = new Set(tasks.map(ownerKey).filter(Boolean));
    return owners.filter((o) => keys.has(o.key));
  }, [owners, tasks]);

  /* ---------- filtering & sorting ---------- */

  const activeFilterCount = statusFilter.length + priorityFilter.length + disciplineFilter.length + (hideDone ? 1 : 0);
  const isFiltering = !!search.trim() || !!personFilter || activeFilterCount > 0;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((tk) => {
      if (hideDone && tk.status === 'completed') return false;
      if (statusFilter.length && !statusFilter.includes(tk.status)) return false;
      if (priorityFilter.length && !priorityFilter.includes(tk.priority)) return false;
      if (disciplineFilter.length && !disciplineFilter.includes(tk.discipline)) return false;
      if (personFilter && ownerKey(tk) !== personFilter) return false;
      if (q) {
        const p = projectById.get(tk.projectId);
        const hay = [tk.title.en, tk.title.ar, tk.code, tk.assignee.en, tk.assignee.ar, p?.code, p?.name.en, p?.name.ar]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, search, personFilter, statusFilter, priorityFilter, disciplineFilter, hideDone, projectById]);

  const sortTasks = (list: WorkTask[]) => {
    if (!sort) return list;
    const val = (tk: WorkTask): string | number => {
      switch (sort.key) {
        case 'title':
          return tk.title[lang].toLowerCase();
        case 'owner':
          return (tk.assignee[lang] || tk.assignee.en || '').toLowerCase();
        case 'status':
          return STATUS_ORDER.indexOf(tk.status);
        case 'priority':
          return PRIORITY_ORDER.indexOf(tk.priority);
        case 'discipline':
          return DISCIPLINE_ORDER.indexOf(tk.discipline);
        case 'startDate':
          return tk.startDate || tk.dueDate || '9999';
        case 'dueDate':
          return tk.dueDate || '9999';
        case 'code':
          return tk.code;
      }
    };
    return [...list].sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir;
    });
  };

  const groups: BoardGroup[] = useMemo(() => {
    const result: BoardGroup[] = [];
    if (groupBy === 'project') {
      projects.forEach((p, i) => {
        const list = filtered.filter((tk) => tk.projectId === p.id);
        if (isFiltering && list.length === 0) return;
        result.push({
          key: `p:${p.id}`,
          title: `${p.name[lang]}`,
          color: GROUP_COLORS[i % GROUP_COLORS.length],
          tasks: list,
          defaults: { projectId: p.id },
        });
      });
      const orphans = filtered.filter((tk) => !projectById.has(tk.projectId));
      if (orphans.length) {
        result.push({ key: 'p:other', title: '—', color: '#C4C4C4', tasks: orphans, defaults: {} });
      }
    } else if (groupBy === 'status') {
      STATUS_ORDER.forEach((s) => {
        result.push({ key: `s:${s}`, title: STATUS_META[s][lang], color: STATUS_META[s].color, tasks: filtered.filter((tk) => tk.status === s), defaults: { status: s } });
      });
    } else if (groupBy === 'priority') {
      PRIORITY_ORDER.forEach((p) => {
        result.push({ key: `pr:${p}`, title: PRIORITY_META[p][lang], color: PRIORITY_META[p].color, tasks: filtered.filter((tk) => tk.priority === p), defaults: { priority: p } });
      });
    } else if (groupBy === 'discipline') {
      DISCIPLINE_ORDER.forEach((d) => {
        result.push({ key: `d:${d}`, title: DISCIPLINE_META[d][lang], color: DISCIPLINE_META[d].color, tasks: filtered.filter((tk) => tk.discipline === d), defaults: { discipline: d } });
      });
    } else {
      const byOwner = new Map<string, WorkTask[]>();
      for (const tk of filtered) {
        const k = ownerKey(tk);
        byOwner.set(k, [...(byOwner.get(k) || []), tk]);
      }
      [...byOwner.entries()]
        .sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
        .forEach(([k, list]) => {
          const name = k ? (lang === 'ar' ? list[0].assignee.ar || list[0].assignee.en : list[0].assignee.en) : t.unassigned;
          result.push({
            key: `o:${k}`,
            title: name,
            color: k ? avatarColor(list[0].assignee.en) : '#C4C4C4',
            tasks: list,
            defaults: k ? { assignee: { ...list[0].assignee }, ...(list[0].assigneeEmail ? { assigneeEmail: list[0].assigneeEmail } : {}) } : {},
          });
        });
    }
    if (groupBy !== 'project' && isFiltering) return result.filter((g) => g.tasks.length > 0);
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupBy, projects, filtered, isFiltering, lang, projectById]);

  /* ---------- permissions ---------- */

  const canEditFields = (tk: WorkTask) => canManageTasks && (tk.status !== 'completed' || isAdmin);
  const canEditStatus = () => canManageTasks;
  const fallbackProjectId = activeProject?.id || projects[0]?.id || '';

  /* ---------- mutations ---------- */

  const updateField = (tk: WorkTask, patch: Partial<WorkTask>) => {
    if (!canEditFields(tk)) return;
    void onUpdateTask({ ...tk, ...patch });
  };

  // Keep start <= due whichever end is edited.
  const setStartDate = (tk: WorkTask, start: string) => {
    if (!start) return;
    updateField(tk, start > tk.dueDate ? { startDate: start, dueDate: start } : { startDate: start });
  };
  const setDueDate = (tk: WorkTask, due: string) => {
    if (!due) return;
    updateField(tk, tk.startDate && due < tk.startDate ? { dueDate: due, startDate: due } : { dueDate: due });
  };

  const setStatus = (tk: WorkTask, status: TaskStatus) => {
    if (!canEditStatus() || tk.status === status) return;
    void onUpdateTaskStatus(tk.id, status);
  };

  const assignOwner = (tk: WorkTask, o: OwnerOption) => {
    if (!canEditFields(tk)) return;
    // Rebuild without contact fields so stale e-mail/WhatsApp never carry over (Firestore rejects undefined).
    const { assigneeEmail: _e, assigneeWhatsapp: _w, ...rest } = tk;
    void _e;
    void _w;
    void onUpdateTask({
      ...rest,
      assignee: { en: o.nameEn, ar: o.nameAr || o.nameEn },
      ...(o.email ? { assigneeEmail: o.email } : {}),
      ...(o.whatsapp ? { assigneeWhatsapp: o.whatsapp } : {}),
    });
  };

  const createTask = (group: BoardGroup | null, title: string) => {
    const clean = title.trim();
    if (!clean || !canManageTasks) return;
    const projectId = (group?.defaults.projectId as string | undefined) || fallbackProjectId;
    if (!projectId) return;
    const ownerName = currentUserName || currentUserEmail.split('@')[0] || '';
    const task: WorkTask = {
      id: `tsk_${Date.now()}`,
      code: `TSK-${String(Math.floor(400 + Math.random() * 500))}`,
      projectId,
      title: { en: clean, ar: clean },
      discipline: 'civil',
      assignee: { en: ownerName, ar: ownerName },
      ...(currentUserEmail ? { assigneeEmail: currentUserEmail } : {}),
      startDate: todayIso(),
      dueDate: addDaysIso(7),
      priority: 'medium',
      status: 'pending',
      ...(group?.defaults || {}),
    };
    void onAddTask(task);
  };

  const commitTitle = () => {
    if (!editingTitle) return;
    const tk = tasks.find((x) => x.id === editingTitle.id);
    const v = editingTitle.value.trim();
    setEditingTitle(null);
    if (!tk || !v || v === tk.title[lang]) return;
    updateField(tk, { title: lang === 'ar' ? { ...tk.title, ar: v } : { ...tk.title, en: v } });
  };

  /* ---------- popover helpers ---------- */

  const openPopover = (e: ReactMouseEvent<HTMLElement>, kind: PopoverState['kind'], taskId?: string) => {
    const key = `${kind}:${taskId || ''}`;
    if (lastClosed.current && lastClosed.current.key === key && Date.now() - lastClosed.current.at < 250) return;
    setPopover({ key, kind, taskId, rect: e.currentTarget.getBoundingClientRect() });
  };
  const closePopover = () => {
    setPopover((p) => {
      if (p) lastClosed.current = { key: p.key, at: Date.now() };
      return null;
    });
  };
  const popTask = popover?.taskId ? tasks.find((x) => x.id === popover.taskId) : undefined;

  const toggleIn = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const clearFilters = () => {
    setSearch('');
    setPersonFilter(null);
    setStatusFilter([]);
    setPriorityFilter([]);
    setDisciplineFilter([]);
    setHideDone(false);
  };

  const toggleSort = (key: SortKey) => {
    setSort((s) => (!s || s.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null));
  };

  const selectedTasks = tasks.filter((tk) => selected.includes(tk.id));

  /* ---------- small renderers ---------- */

  const labelCell = (meta: LabelMeta, onClick: ((e: ReactMouseEvent<HTMLElement>) => void) | null, label?: string) =>
    onClick ? (
      <button
        type="button"
        className={`kb-label-cell${meta.light ? ' kb-label-light' : ''}`}
        style={{ background: meta.color }}
        onClick={onClick}
        aria-haspopup="dialog"
      >
        {label ?? meta[lang]}
      </button>
    ) : (
      <div className={`kb-label-cell${meta.light ? ' kb-label-light' : ''}`} style={{ background: meta.color }}>
        {label ?? meta[lang]}
      </div>
    );

  const battery = (counts: { color: string; n: number; label: string }[], total: number) => (
    <div className="kb-battery" title={counts.filter((c) => c.n).map((c) => `${c.label}: ${c.n}`).join(' · ')}>
      {total > 0 && counts.map((c) => (c.n ? <span key={c.label} style={{ background: c.color, width: `${(c.n / total) * 100}%` }} /> : null))}
    </div>
  );

  const statusCounts = (list: WorkTask[]) => STATUS_ORDER.map((s) => ({ color: STATUS_META[s].color, n: list.filter((x) => x.status === s).length, label: STATUS_META[s][lang] }));
  const priorityCounts = (list: WorkTask[]) => PRIORITY_ORDER.map((p) => ({ color: PRIORITY_META[p].color, n: list.filter((x) => x.priority === p).length, label: PRIORITY_META[p][lang] }));

  const showProjectColumn = groupBy !== 'project' && projects.length > 1;

  // Fixed column widths so every group's table lines up, like monday.
  const columnWidths = [
    6,
    ...(canManageTasks ? [36] : []),
    330, // task
    150, // owner
    140, // status
    120, // priority
    120, // start
    120, // due
    130, // discipline
    ...(showProjectColumn ? [180] : []),
    100, // code
    ...(canManageTasks ? [44] : []),
  ];
  const tableWidth = columnWidths.reduce((a, b) => a + b, 0);

  const sortHeader = (key: SortKey, label: string) => (
    <button type="button" onClick={() => toggleSort(key)} title={t.sort}>
      {label}
      {sort?.key === key && <IconChevron size={12} style={{ transform: sort.dir === -1 ? 'rotate(180deg)' : undefined }} />}
    </button>
  );

  /* ---------- table view ---------- */

  const renderGroup = (g: BoardGroup) => {
    const isCollapsed = !!collapsed[g.key];
    const rows = sortTasks(g.tasks);
    const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.id));
    const toggle = () => setCollapsed((c) => ({ ...c, [g.key]: !c[g.key] }));

    if (isCollapsed) {
      return (
        <section key={g.key} className="kb-group">
          <div className="kb-group-collapsed" style={{ borderInlineStartColor: g.color }}>
            <button type="button" className="kb-group-toggle" onClick={toggle} aria-label={t.expand} aria-expanded={false} style={{ color: g.color }}>
              <IconChevron style={{ transform: lang === 'ar' ? 'rotate(90deg)' : 'rotate(-90deg)' }} />
            </button>
            <span className="kb-group-title" style={{ color: g.color }}>
              {g.title}
            </span>
            <span className="kb-group-count">
              {g.tasks.length} {g.tasks.length === 1 ? t.task : t.tasks}
            </span>
            <div style={{ flex: 1, maxWidth: 260, marginInlineStart: 'auto' }}>{battery(statusCounts(g.tasks), g.tasks.length)}</div>
          </div>
        </section>
      );
    }

    const draft = drafts[g.key] || '';
    const canAddHere = canManageTasks && (!!g.defaults.projectId || !!fallbackProjectId);
    const dueDates = g.tasks.flatMap((x) => [x.startDate || '', x.dueDate]).filter(Boolean).sort();

    return (
      <section key={g.key} className="kb-group" aria-label={g.title}>
        <div className="kb-group-head">
          <button type="button" className="kb-group-toggle" onClick={toggle} aria-label={t.collapse} aria-expanded style={{ color: g.color }}>
            <IconChevron />
          </button>
          <span className="kb-group-title" style={{ color: g.color }}>
            {g.title}
          </span>
          <span className="kb-group-count">
            {g.tasks.length} {g.tasks.length === 1 ? t.task : t.tasks}
          </span>
        </div>

        <table className="kb-table" style={{ width: tableWidth }}>
          <colgroup>
            {columnWidths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className="kb-col-edge" style={{ background: g.color }} />
              {canManageTasks && (
                <th className="kb-col-check">
                  <input
                    type="checkbox"
                    className="kb-check"
                    aria-label={t.selectAll}
                    checked={allSelected}
                    disabled={rows.length === 0}
                    onChange={() =>
                      setSelected((prev) =>
                        allSelected ? prev.filter((id) => !rows.some((r) => r.id === id)) : [...new Set([...prev, ...rows.map((r) => r.id)])]
                      )
                    }
                  />
                </th>
              )}
              <th className="kb-col-item" style={{ textAlign: 'start' }}>
                {sortHeader('title', t.item)}
              </th>
              <th className="kb-col-person">{sortHeader('owner', t.owner)}</th>
              <th className="kb-col-status">{sortHeader('status', t.status)}</th>
              <th className="kb-col-priority">{sortHeader('priority', t.priority)}</th>
              <th className="kb-col-date">{sortHeader('startDate', t.start)}</th>
              <th className="kb-col-date">{sortHeader('dueDate', t.due)}</th>
              <th className="kb-col-discipline">{sortHeader('discipline', t.discipline)}</th>
              {showProjectColumn && <th className="kb-col-project">{t.project}</th>}
              <th className="kb-col-code">{sortHeader('code', t.code)}</th>
              {canManageTasks && <th className="kb-col-end" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((tk) => {
              const editable = canEditFields(tk);
              const overdue = isOverdue(tk);
              const nCount = notesCount.get(tk.id) || 0;
              const isSel = selected.includes(tk.id);
              const ownerName = tk.assignee[lang] || tk.assignee.en || '';
              return (
                <tr key={tk.id} className={isSel ? 'kb-selected' : undefined}>
                  <td className="kb-col-edge" style={{ background: g.color }} />
                  {canManageTasks && (
                    <td className="kb-col-check">
                      <input
                        type="checkbox"
                        className="kb-check"
                        aria-label={tk.title[lang]}
                        checked={isSel}
                        onChange={() => setSelected((prev) => toggleIn(prev, tk.id))}
                      />
                    </td>
                  )}
                  <td className="kb-col-item">
                    <div className="kb-item-cell">
                      {editingTitle?.id === tk.id ? (
                        <input
                          autoFocus
                          className="kb-item-input"
                          value={editingTitle.value}
                          onChange={(e) => setEditingTitle({ id: tk.id, value: e.target.value })}
                          onBlur={commitTitle}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitTitle();
                            if (e.key === 'Escape') setEditingTitle(null);
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          className="kb-item-title"
                          title={tk.title[lang]}
                          onClick={() =>
                            editable ? setEditingTitle({ id: tk.id, value: tk.title[lang] }) : onInspect({ type: 'task', data: tk })
                          }
                        >
                          {tk.title[lang]}
                        </button>
                      )}
                      <button type="button" className="kb-open-btn" onClick={() => onInspect({ type: 'task', data: tk })}>
                        <IconOpen size={12} />
                        {t.open}
                      </button>
                      <button
                        type="button"
                        className={`kb-updates-btn${nCount ? ' kb-has-updates' : ''}`}
                        title={t.updates}
                        aria-label={`${t.updates} (${nCount})`}
                        onClick={() => onInspect({ type: 'task', data: tk }, { tab: 'notes' })}
                      >
                        <IconChat size={18} />
                        {nCount > 0 && <span className="kb-updates-count">{nCount}</span>}
                      </button>
                    </div>
                  </td>
                  <td className="kb-col-person">
                    {editable ? (
                      <button type="button" className="kb-person-cell" onClick={(e) => openPopover(e, 'person', tk.id)} aria-haspopup="dialog">
                        <Avatar name={tk.assignee.en || ''} small />
                        <span className="kb-person-name">{ownerName}</span>
                      </button>
                    ) : (
                      <div className="kb-person-cell">
                        <Avatar name={tk.assignee.en || ''} small />
                        <span className="kb-person-name">{ownerName}</span>
                      </div>
                    )}
                  </td>
                  <td className="kb-col-status">
                    {labelCell(STATUS_META[tk.status] || STATUS_META.pending, canEditStatus() ? (e) => openPopover(e, 'status', tk.id) : null)}
                  </td>
                  <td className="kb-col-priority">
                    {labelCell(PRIORITY_META[tk.priority] || PRIORITY_META.medium, editable ? (e) => openPopover(e, 'priority', tk.id) : null)}
                  </td>
                  <td className="kb-col-date">
                    <div className="kb-date-cell">
                      <span style={tk.startDate ? undefined : { color: '#C3C6D4' }}>{tk.startDate ? formatShortDate(tk.startDate, lang) : '—'}</span>
                      <input
                        type="date"
                        aria-label={t.start}
                        value={tk.startDate || ''}
                        disabled={!editable}
                        onChange={(e) => setStartDate(tk, e.target.value)}
                      />
                    </div>
                  </td>
                  <td className="kb-col-date">
                    <div className="kb-date-cell">
                      {tk.status === 'completed' ? (
                        <IconCheck size={15} className="kb-date-icon-done" />
                      ) : overdue ? (
                        <IconAlert size={15} className="kb-date-icon-overdue" />
                      ) : null}
                      <span className={overdue ? 'kb-date-overdue' : undefined} style={tk.status === 'completed' ? { textDecoration: 'line-through', color: '#676879' } : undefined}>
                        {formatShortDate(tk.dueDate, lang)}
                      </span>
                      <input
                        type="date"
                        aria-label={t.due}
                        value={tk.dueDate || ''}
                        disabled={!editable}
                        onChange={(e) => setDueDate(tk, e.target.value)}
                      />
                    </div>
                  </td>
                  <td className="kb-col-discipline">
                    {labelCell(DISCIPLINE_META[tk.discipline] || DISCIPLINE_META.civil, editable ? (e) => openPopover(e, 'discipline', tk.id) : null)}
                  </td>
                  {showProjectColumn && (
                    <td className="kb-col-project">
                      <span className="kb-project-text" title={projectById.get(tk.projectId)?.name[lang]}>
                        {projectById.get(tk.projectId)?.name[lang] || '—'}
                      </span>
                    </td>
                  )}
                  <td className="kb-col-code">
                    <span className="kb-mono">{tk.code}</span>
                  </td>
                  {canManageTasks && (
                    <td className="kb-col-end">
                      <button type="button" className="kb-row-menu" title={t.delete} aria-label={t.delete} onClick={() => onDeleteTask(tk)}>
                        <IconTrash size={15} />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}

            {canAddHere && (
              <tr className="kb-add-row">
                <td className="kb-col-edge" style={{ background: g.color, opacity: 0.5 }} />
                <td className="kb-col-check" />
                <td className="kb-col-item" colSpan={1}>
                  <div className="kb-item-cell">
                    <input
                      className="kb-add-input"
                      placeholder={t.addTask}
                      aria-label={`${t.addTask} — ${g.title}`}
                      value={draft}
                      onChange={(e) => setDrafts((d) => ({ ...d, [g.key]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && draft.trim()) {
                          createTask(g, draft);
                          setDrafts((d) => ({ ...d, [g.key]: '' }));
                        }
                        if (e.key === 'Escape') setDrafts((d) => ({ ...d, [g.key]: '' }));
                      }}
                      onBlur={() => {
                        if (draft.trim()) {
                          createTask(g, draft);
                          setDrafts((d) => ({ ...d, [g.key]: '' }));
                        }
                      }}
                    />
                  </div>
                </td>
                <td colSpan={6 + (showProjectColumn ? 1 : 0) + 1 + 1} style={{ borderInlineEnd: 0 }} />
              </tr>
            )}

            {g.tasks.length > 0 && (
              <tr className="kb-summary-row">
                <td colSpan={canManageTasks ? 3 : 2} />
                <td className="kb-summary-cell" />
                <td className="kb-summary-cell">{battery(statusCounts(g.tasks), g.tasks.length)}</td>
                <td className="kb-summary-cell">{battery(priorityCounts(g.tasks), g.tasks.length)}</td>
                <td className="kb-summary-cell" />
                <td className="kb-summary-cell">
                  <span className="kb-summary-text">
                    {dueDates.length ? `${formatShortDate(dueDates[0], lang)} – ${formatShortDate(dueDates[dueDates.length - 1], lang)}` : ''}
                  </span>
                </td>
                <td className="kb-summary-cell" />
                {showProjectColumn && <td className="kb-summary-cell" />}
                <td className="kb-summary-cell" />
                {canManageTasks && <td />}
              </tr>
            )}
          </tbody>
        </table>
        {g.tasks.length === 0 && !canAddHere && <div className="kb-summary-text" style={{ padding: '8px 12px' }}>{t.emptyGroup}</div>}
      </section>
    );
  };

  /* ---------- gantt view ---------- */

  const renderGantt = () => {
    const px = GANTT_PX[ganttZoom];
    const labelW = narrow ? GANTT_LABEL_W_NARROW : GANTT_LABEL_W;
    const rtl = lang === 'ar';
    const todayDay = isoToDay(todayIso()) as number;
    const ganttGroups = groups.filter((g) => !isFiltering || g.tasks.length > 0);

    // Visible range: every task's dates plus today, padded and aligned to a Sunday.
    const allDays: number[] = [todayDay];
    for (const tk of filtered) {
      const d = isoToDay(tk.dueDate);
      const st = tk.startDate ? isoToDay(tk.startDate) : null;
      if (d !== null) allDays.push(d);
      if (st !== null) allDays.push(st);
    }
    const padBefore = ganttZoom === 'month' ? 30 : ganttZoom === 'week' ? 14 : 7;
    const padAfter = ganttZoom === 'month' ? 90 : ganttZoom === 'week' ? 42 : 21;
    let rangeStart = Math.min(...allDays) - padBefore;
    rangeStart -= dayToDate(rangeStart).getUTCDay(); // back to Sunday
    const rangeEnd = Math.max(...allDays) + padAfter;
    const totalDays = rangeEnd - rangeStart + 1;
    const timelineW = totalDays * px;
    const pos = (day: number) => (day - rangeStart) * px;

    const fmt = (day: number, opts: Intl.DateTimeFormatOptions) => dayToDate(day).toLocaleDateString(locale(lang), { timeZone: 'UTC', ...opts });

    // Header rows.
    const top: { key: string; start: number; days: number; label: string }[] = [];
    const bottom: { key: string; start: number; days: number; label: string; weekend?: boolean; today?: boolean }[] = [];
    for (let d = rangeStart; d <= rangeEnd; d++) {
      const date = dayToDate(d);
      const topKey = ganttZoom === 'month' ? String(date.getUTCFullYear()) : `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
      const last = top[top.length - 1];
      if (last && last.key === topKey) last.days++;
      else top.push({ key: topKey, start: d, days: 1, label: ganttZoom === 'month' ? topKey : fmt(d, { month: 'long', year: 'numeric' }) });

      if (ganttZoom === 'day') {
        const wd = date.getUTCDay();
        bottom.push({ key: String(d), start: d, days: 1, label: String(date.getUTCDate()), weekend: wd === 5 || wd === 6, today: d === todayDay });
      } else if (ganttZoom === 'week') {
        if (date.getUTCDay() === 0 || d === rangeStart) bottom.push({ key: String(d), start: d, days: 0, label: fmt(d, { day: 'numeric', month: 'short' }) });
        bottom[bottom.length - 1].days++;
      } else {
        const mk = `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
        const lb = bottom[bottom.length - 1];
        if (lb && lb.key === mk) lb.days++;
        else bottom.push({ key: mk, start: d, days: 1, label: fmt(d, { month: 'short' }) });
      }
    }

    // Day / week grid and weekend shading painted as backgrounds (range starts on a Sunday).
    const dirWord = rtl ? 'to left' : 'to right';
    const gridBg =
      ganttZoom === 'day'
        ? `repeating-linear-gradient(${dirWord}, transparent 0 ${px * 5}px, rgba(103,104,121,0.06) ${px * 5}px ${px * 7}px), repeating-linear-gradient(${dirWord}, transparent 0 ${px - 1}px, #eef0f4 ${px - 1}px ${px}px)`
        : ganttZoom === 'week'
        ? `repeating-linear-gradient(${dirWord}, transparent 0 ${px * 7 - 1}px, #eef0f4 ${px * 7 - 1}px ${px * 7}px)`
        : 'none';

    const beginDrag = (e: ReactPointerEvent<HTMLElement>, tk: WorkTask, mode: GanttDrag['mode']) => {
      if (!canEditFields(tk)) return;
      const due = isoToDay(tk.dueDate);
      if (due === null) return;
      const st = tk.startDate ? isoToDay(tk.startDate) : null;
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture not supported */
      }
      const d: GanttDrag = {
        id: tk.id,
        mode,
        startX: e.clientX,
        origStart: st ?? due,
        origEnd: due,
        curStart: st ?? due,
        curEnd: due,
        noStart: st === null,
        moved: false,
      };
      dragRef.current = d;
      setDrag(d);
    };

    const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d) return;
      const delta = Math.round(((e.clientX - d.startX) * (rtl ? -1 : 1)) / px);
      let curStart = d.origStart;
      let curEnd = d.origEnd;
      if (d.mode === 'move') {
        curStart += delta;
        curEnd += delta;
      } else if (d.mode === 'start') {
        curStart = Math.min(d.origStart + delta, d.origEnd);
      } else {
        curEnd = Math.max(d.origEnd + delta, d.noStart ? -Infinity : d.origStart);
        if (d.noStart) curStart = curEnd;
      }
      if (curStart === d.curStart && curEnd === d.curEnd) return;
      const next = { ...d, curStart, curEnd, moved: d.moved || Math.abs(e.clientX - d.startX) > 3 };
      dragRef.current = next;
      setDrag(next);
    };

    const endDrag = () => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d) return;
      const tk = tasks.find((x) => x.id === d.id);
      if (!tk) return;
      if (!d.moved) {
        onInspect({ type: 'task', data: tk });
        return;
      }
      const changedStart = d.curStart !== d.origStart || (d.mode === 'start' && d.noStart);
      const changedEnd = d.curEnd !== d.origEnd;
      if (!changedStart && !changedEnd) return;
      const patch: Partial<WorkTask> = { dueDate: dayToIso(d.curEnd) };
      // A milestone only gains a start date when its start handle is dragged.
      if (!d.noStart || d.mode === 'start') patch.startDate = dayToIso(d.curStart);
      updateField(tk, patch);
    };

    const sideStyle = (start: number): CSSProperties => (rtl ? { right: start } : { left: start });

    const renderBar = (tk: WorkTask) => {
      const due = isoToDay(tk.dueDate);
      if (due === null) return null;
      const editable = canEditFields(tk);
      const live = drag && drag.id === tk.id ? drag : null;
      const hasStart = !!tk.startDate && isoToDay(tk.startDate) !== null;
      const s0 = live ? live.curStart : hasStart ? (isoToDay(tk.startDate as string) as number) : due;
      const e0 = live ? live.curEnd : due;
      const meta = STATUS_META[tk.status] || STATUS_META.pending;
      const overdue = isOverdue(tk);
      const days = e0 - s0 + 1;
      const range = `${fmt(s0, { day: 'numeric', month: 'short' })} – ${fmt(e0, { day: 'numeric', month: 'short' })}`;

      if (!hasStart && !(live && live.mode === 'start')) {
        const left = pos(e0) + px / 2 - 8;
        return (
          <>
            <div
              className={`kb-gantt-milestone${editable ? ' kb-gantt-editable' : ''}`}
              style={{ ...sideStyle(left), background: meta.color, ...(overdue ? { boxShadow: '0 0 0 2px #fff, 0 0 0 4px #D83A52' } : {}) }}
              title={`${tk.code} · ${tk.title[lang]}\n${fmt(e0, { day: 'numeric', month: 'short', year: 'numeric' })}\n${t.noStart}`}
              onPointerDown={(e) => beginDrag(e, tk, 'end')}
            >
              {editable && (
                <span
                  className="kb-gantt-handle kb-gantt-handle-start kb-gantt-handle-ms"
                  onPointerDown={(e) => beginDrag(e, tk, 'start')}
                />
              )}
            </div>
            <span className="kb-gantt-outside" style={sideStyle(left + 24)}>
              {tk.title[lang]}
            </span>
          </>
        );
      }

      const width = Math.max(days * px - 4, 10);
      const inside = width >= 90;
      return (
        <>
          <div
            className={`kb-gantt-bar${editable ? ' kb-gantt-editable' : ''}${live ? ' kb-gantt-dragging' : ''}${meta.light ? ' kb-label-light' : ''}`}
            style={{ ...sideStyle(pos(s0) + 2), width, background: meta.color, ...(overdue ? { boxShadow: 'inset 0 0 0 2px #D83A52' } : {}) }}
            title={`${tk.code} · ${tk.title[lang]}\n${range} (${days} ${t.duration}) · ${meta[lang]}${editable ? `\n${t.dragHint}` : ''}`}
            onPointerDown={(e) => beginDrag(e, tk, 'move')}
          >
            {editable && <span className="kb-gantt-handle kb-gantt-handle-start" onPointerDown={(e) => beginDrag(e, tk, 'start')} />}
            {inside && <span className="kb-gantt-bar-label">{live ? range : tk.title[lang]}</span>}
            {editable && <span className="kb-gantt-handle kb-gantt-handle-end" onPointerDown={(e) => beginDrag(e, tk, 'end')} />}
          </div>
          {!inside && (
            <span className="kb-gantt-outside" style={sideStyle(pos(s0) + width + 10)}>
              {live ? range : tk.title[lang]}
            </span>
          )}
        </>
      );
    };

    return (
      <div className="kb-gantt-wrap">
        <div className="kb-gantt-controls">
          <div className="kb-seg" role="group" aria-label="Zoom">
            {(['day', 'week', 'month'] as GanttZoom[]).map((z) => (
              <button key={z} type="button" aria-pressed={ganttZoom === z} onClick={() => setGanttZoom(z)}>
                {z === 'day' ? t.zoomDay : z === 'week' ? t.zoomWeek : t.zoomMonth}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="kb-btn"
            style={{ border: '1px solid var(--kb-border-strong)' }}
            onClick={() => todayMarkRef.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })}
          >
            {t.today}
          </button>
          <div className="kb-legend" style={{ marginTop: 0, marginInlineStart: 'auto' }}>
            {STATUS_ORDER.map((st) => (
              <span key={st}>
                <span className="kb-dot" style={{ background: STATUS_META[st].color }} />
                {STATUS_META[st][lang]}
              </span>
            ))}
            <span>
              <span className="kb-gantt-milestone kb-gantt-legend-ms" />
              {t.noStart.split(' — ')[0]}
            </span>
          </div>
        </div>

        <div
          className={`kb-gantt${drag ? ' kb-gantt-is-dragging' : ''}`}
          ref={ganttScrollRef}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div className="kb-gantt-inner" style={{ width: labelW + timelineW }}>
            {/* Header */}
            <div className="kb-gantt-head">
              <div className="kb-gantt-label kb-gantt-label-head" style={{ width: labelW }}>
                {t.item}
              </div>
              <div className="kb-gantt-scale" style={{ width: timelineW }}>
                <div className="kb-gantt-scale-row">
                  {top.map((c) => (
                    <div key={c.key} className="kb-gantt-scale-cell kb-gantt-scale-top" style={{ width: c.days * px }}>
                      <span style={{ insetInlineStart: labelW + 8 }}>{c.label}</span>
                    </div>
                  ))}
                </div>
                <div className="kb-gantt-scale-row">
                  {bottom.map((c) => (
                    <div
                      key={c.key}
                      className={`kb-gantt-scale-cell${c.weekend ? ' kb-gantt-weekend' : ''}${c.today ? ' kb-gantt-today-cell' : ''}`}
                      style={{ width: c.days * px }}
                    >
                      {c.days * px >= 18 ? c.label : ''}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Rows */}
            <div className="kb-gantt-rows" style={{ position: 'relative' }}>
              <div ref={todayMarkRef} className="kb-gantt-today" style={sideStyle(labelW + pos(todayDay) + px / 2 - 1)} />
              {ganttGroups.map((g) => {
                const isCollapsed = !!collapsed[g.key];
                const rows = sortTasks(g.tasks);
                const spanDays = g.tasks.flatMap((tk) => [isoToDay(tk.startDate || tk.dueDate), isoToDay(tk.dueDate)]).filter((x): x is number => x !== null);
                const gs = spanDays.length ? Math.min(...spanDays) : null;
                const ge = spanDays.length ? Math.max(...spanDays) : null;
                return (
                  <div key={g.key}>
                    <div className="kb-gantt-row kb-gantt-group-row" style={{ height: GANTT_ROW_H }}>
                      <div className="kb-gantt-label" style={{ width: labelW, borderInlineStart: `6px solid ${g.color}` }}>
                        <button
                          type="button"
                          className="kb-group-toggle"
                          onClick={() => setCollapsed((c) => ({ ...c, [g.key]: !c[g.key] }))}
                          aria-expanded={!isCollapsed}
                          aria-label={isCollapsed ? t.expand : t.collapse}
                          style={{ color: g.color }}
                        >
                          <IconChevron style={isCollapsed ? { transform: rtl ? 'rotate(90deg)' : 'rotate(-90deg)' } : undefined} />
                        </button>
                        <span className="kb-gantt-group-title" style={{ color: g.color }} title={g.title}>
                          {g.title}
                        </span>
                        <span className="kb-group-count">{g.tasks.length}</span>
                      </div>
                      <div className="kb-gantt-track" style={{ width: timelineW, backgroundImage: gridBg }}>
                        {gs !== null && ge !== null && (
                          <div className="kb-gantt-span" style={{ ...sideStyle(pos(gs) + 2), width: Math.max((ge - gs + 1) * px - 4, 6), background: g.color }} />
                        )}
                      </div>
                    </div>
                    {!isCollapsed &&
                      rows.map((tk) => (
                        <div key={tk.id} className="kb-gantt-row" style={{ height: GANTT_ROW_H }}>
                          <div className="kb-gantt-label" style={{ width: labelW, borderInlineStart: `6px solid ${g.color}` }}>
                            <Avatar name={tk.assignee.en || ''} small />
                            <button type="button" className="kb-gantt-task" title={tk.title[lang]} onClick={() => onInspect({ type: 'task', data: tk })}>
                              {tk.title[lang]}
                            </button>
                            {!narrow && (
                              <span className="kb-mono" style={{ fontSize: 11 }}>
                                {tk.code}
                              </span>
                            )}
                          </div>
                          <div className="kb-gantt-track" style={{ width: timelineW, backgroundImage: gridBg }}>
                            {renderBar(tk)}
                          </div>
                        </div>
                      ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  /* ---------- kanban view ---------- */

  const renderKanban = () => (
    <div className="kb-kanban">
      {STATUS_ORDER.map((s) => {
        const list = sortTasks(filtered.filter((tk) => tk.status === s));
        const meta = STATUS_META[s];
        return (
          <div
            key={s}
            className={`kb-kcol${dragOver === s ? ' kb-drop-target' : ''}`}
            onDragOver={(e) => {
              if (!canManageTasks) return;
              e.preventDefault();
              if (dragOver !== s) setDragOver(s);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(null);
              const id = e.dataTransfer.getData('text/plain');
              const tk = tasks.find((x) => x.id === id);
              if (tk) setStatus(tk, s);
            }}
          >
            <div className="kb-kcol-head" style={{ background: meta.color, color: meta.light ? '#323338' : '#fff' }}>
              <span>{meta[lang]}</span>
              <span>{list.length}</span>
            </div>
            <div className="kb-kcol-body">
              {list.map((tk) => {
                const pm = PRIORITY_META[tk.priority] || PRIORITY_META.medium;
                const overdue = isOverdue(tk);
                return (
                  <button
                    key={tk.id}
                    type="button"
                    className="kb-card"
                    draggable={canManageTasks}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', tk.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onClick={() => onInspect({ type: 'task', data: tk })}
                  >
                    <div className="kb-card-title">{tk.title[lang]}</div>
                    <div className="kb-card-meta">
                      <span className="kb-pill" style={{ background: pm.color }}>
                        {pm[lang]}
                      </span>
                      <span className="kb-pill" style={{ background: DISCIPLINE_META[tk.discipline]?.color || '#9D99B9' }}>
                        {DISCIPLINE_META[tk.discipline]?.[lang]}
                      </span>
                      <span className="kb-mono">{tk.code}</span>
                    </div>
                    <div className="kb-card-meta" style={{ marginTop: 8, justifyContent: 'space-between' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                        <Avatar name={tk.assignee.en || ''} small />
                        <span className="kb-person-name">{tk.assignee[lang] || tk.assignee.en}</span>
                      </span>
                      <span className={overdue ? 'kb-date-overdue' : undefined} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <IconCalendar size={12} />
                        {formatShortDate(tk.dueDate, lang)}
                      </span>
                    </div>
                    {projects.length > 1 && (
                      <div className="kb-card-meta" style={{ marginTop: 6 }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {projectById.get(tk.projectId)?.name[lang]}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  /* ---------- calendar view ---------- */

  const renderCalendar = () => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const start = new Date(year, month, 1);
    start.setDate(start.getDate() - start.getDay()); // weeks start on Sunday
    const days: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push(d);
    }
    // Trim a trailing week that is entirely next month.
    const visible = days[35].getMonth() !== month ? days.slice(0, 35) : days;
    const byDay = new Map<string, WorkTask[]>();
    for (const tk of filtered) {
      if (!tk.dueDate) continue;
      byDay.set(tk.dueDate.slice(0, 10), [...(byDay.get(tk.dueDate.slice(0, 10)) || []), tk]);
    }
    const tIso = todayIso();
    const dow = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + i).toLocaleDateString(locale(lang), { weekday: 'short' }));
    const shift = (n: number) => setCalMonth(new Date(year, month + n, 1));
    return (
      <div>
        <div className="kb-cal-head">
          <button type="button" className="kb-btn" onClick={() => shift(-1)} aria-label="Previous month">
            {lang === 'ar' ? <IconRight /> : <IconLeft />}
          </button>
          <button type="button" className="kb-btn" onClick={() => shift(1)} aria-label="Next month">
            {lang === 'ar' ? <IconLeft /> : <IconRight />}
          </button>
          <span className="kb-cal-month">{calMonth.toLocaleDateString(locale(lang), { month: 'long', year: 'numeric' })}</span>
          <button
            type="button"
            className="kb-btn"
            style={{ border: '1px solid var(--kb-border-strong)' }}
            onClick={() => {
              const d = new Date();
              setCalMonth(new Date(d.getFullYear(), d.getMonth(), 1));
            }}
          >
            {t.today}
          </button>
        </div>
        <div className="kb-cal-grid">
          {dow.map((d) => (
            <div key={d} className="kb-cal-dow">
              {d}
            </div>
          ))}
          {visible.map((d) => {
            const iso = toIso(d);
            const list = byDay.get(iso) || [];
            const expanded = !!expandedDays[iso];
            const shown = expanded ? list : list.slice(0, 3);
            return (
              <div key={iso} className={`kb-cal-day${d.getMonth() !== month ? ' kb-cal-other' : ''}${iso === tIso ? ' kb-cal-today' : ''}`}>
                <span className="kb-cal-daynum">{d.getDate()}</span>
                {shown.map((tk) => {
                  const meta = STATUS_META[tk.status] || STATUS_META.pending;
                  return (
                    <button
                      key={tk.id}
                      type="button"
                      className={`kb-cal-event${meta.light ? ' kb-label-light' : ''}`}
                      style={{ background: meta.color }}
                      title={`${tk.code} · ${tk.title[lang]} · ${meta[lang]}`}
                      onClick={() => onInspect({ type: 'task', data: tk })}
                    >
                      {tk.title[lang]}
                    </button>
                  );
                })}
                {list.length > 3 && !expanded && (
                  <button type="button" className="kb-cal-more" onClick={() => setExpandedDays((x) => ({ ...x, [iso]: true }))}>
                    +{list.length - 3} {t.more}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  /* ---------- chart view ---------- */

  const renderChart = () => {
    const total = filtered.length;
    const done = filtered.filter((x) => x.status === 'completed').length;
    const working = filtered.filter((x) => x.status === 'in_progress').length;
    const stuck = filtered.filter((x) => x.status === 'blocked').length;
    const overdue = filtered.filter(isOverdue).length;

    const stackRow = (key: string, label: ReactNode, list: WorkTask[], max: number) => (
      <div key={key} className="kb-bar-row">
        <span className="kb-bar-label" title={typeof label === 'string' ? label : undefined}>
          {label}
        </span>
        <div className="kb-bar-track" style={{ width: `${max ? Math.max((list.length / max) * 100, list.length ? 4 : 0) : 0}%`, minWidth: list.length ? 8 : 0 }}>
          {STATUS_ORDER.map((s) => {
            const n = list.filter((x) => x.status === s).length;
            return n ? <span key={s} title={`${STATUS_META[s][lang]}: ${n}`} style={{ width: `${(n / list.length) * 100}%`, background: STATUS_META[s].color }} /> : null;
          })}
        </div>
        <span className="kb-bar-value">{list.length}</span>
      </div>
    );

    const groupRows = groups.filter((g) => g.tasks.length > 0);
    const groupMax = Math.max(0, ...groupRows.map((g) => g.tasks.length));
    const ownerMap = new Map<string, WorkTask[]>();
    filtered.forEach((tk) => ownerMap.set(ownerKey(tk), [...(ownerMap.get(ownerKey(tk)) || []), tk]));
    const ownerRows = [...ownerMap.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 10);
    const ownerMax = Math.max(0, ...ownerRows.map(([, l]) => l.length));

    const simpleBars = <K extends string>(order: K[], meta: Record<K, LabelMeta>, field: (tk: WorkTask) => K) => {
      const counts = order.map((k) => ({ k, n: filtered.filter((tk) => field(tk) === k).length }));
      const max = Math.max(0, ...counts.map((c) => c.n));
      return counts.map(({ k, n }) => (
        <div key={k} className="kb-bar-row">
          <span className="kb-bar-label">
            <span className="kb-dot" style={{ background: meta[k].color }} />
            {meta[k][lang]}
          </span>
          <div className="kb-bar-track" style={{ background: 'transparent' }}>
            <span style={{ width: `${max ? (n / max) * 100 : 0}%`, background: meta[k].color, borderRadius: 4 }} />
          </div>
          <span className="kb-bar-value">{n}</span>
        </div>
      ));
    };

    const legend = (
      <div className="kb-legend">
        {STATUS_ORDER.map((s) => (
          <span key={s}>
            <span className="kb-dot" style={{ background: STATUS_META[s].color }} />
            {STATUS_META[s][lang]}
          </span>
        ))}
      </div>
    );

    return (
      <div>
        <div className="kb-kpis">
          {[
            { label: t.total, value: total, color: '#6F358E' },
            { label: STATUS_META.completed[lang], value: done, color: STATUS_META.completed.color },
            { label: STATUS_META.in_progress[lang], value: working, color: STATUS_META.in_progress.color },
            { label: STATUS_META.blocked[lang], value: stuck, color: STATUS_META.blocked.color },
            { label: t.overdue, value: overdue, color: '#D83A52' },
          ].map((k) => (
            <div key={k.label} className="kb-kpi" style={{ borderTopColor: k.color }}>
              <div className="kb-kpi-value">{k.value}</div>
              <div className="kb-kpi-label">
                {k.label}
                {total > 0 && k.label !== t.total ? ` · ${Math.round((k.value / total) * 100)}%` : ''}
              </div>
            </div>
          ))}
        </div>
        <div className="kb-charts">
          <div className="kb-chart-card">
            <h3 className="kb-chart-title">
              {t.byGroup} ({t.groupByLabels[groupBy]})
            </h3>
            {groupRows.map((g) =>
              stackRow(
                g.key,
                <>
                  <span className="kb-dot" style={{ background: g.color }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.title}</span>
                </>,
                g.tasks,
                groupMax
              )
            )}
            {legend}
          </div>
          <div className="kb-chart-card">
            <h3 className="kb-chart-title">{t.workload}</h3>
            {ownerRows.map(([k, list]) =>
              stackRow(
                k || '_none',
                <>
                  <Avatar name={k ? list[0].assignee.en : ''} small />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{k ? list[0].assignee[lang] || list[0].assignee.en : t.unassigned}</span>
                </>,
                list,
                ownerMax
              )
            )}
            {legend}
          </div>
          <div className="kb-chart-card">
            <h3 className="kb-chart-title">{t.byPriority}</h3>
            {simpleBars(PRIORITY_ORDER, PRIORITY_META, (tk) => tk.priority)}
          </div>
          <div className="kb-chart-card">
            <h3 className="kb-chart-title">{t.byDiscipline}</h3>
            {simpleBars(DISCIPLINE_ORDER, DISCIPLINE_META, (tk) => tk.discipline)}
          </div>
        </div>
      </div>
    );
  };

  /* ---------- popover content ---------- */

  const renderPopover = () => {
    if (!popover) return null;
    const close = closePopover;
    let content: ReactNode = null;
    let width: number | undefined;

    switch (popover.kind) {
      case 'status':
        if (!popTask) return null;
        content = (
          <LabelPicker order={STATUS_ORDER} meta={STATUS_META} current={popTask.status} lang={lang} onPick={(s) => { setStatus(popTask, s); close(); }} />
        );
        break;
      case 'priority':
        if (!popTask) return null;
        content = (
          <LabelPicker order={PRIORITY_ORDER} meta={PRIORITY_META} current={popTask.priority} lang={lang} onPick={(p) => { updateField(popTask, { priority: p }); close(); }} />
        );
        break;
      case 'discipline':
        if (!popTask) return null;
        content = (
          <LabelPicker order={DISCIPLINE_ORDER} meta={DISCIPLINE_META} current={popTask.discipline} lang={lang} onPick={(d) => { updateField(popTask, { discipline: d }); close(); }} />
        );
        break;
      case 'person':
        if (!popTask) return null;
        width = 270;
        content = (
          <>
            <div className="kb-popover-heading">{t.assignTo}</div>
            <PersonPicker owners={owners} lang={lang} t={t} onPick={(o) => { assignOwner(popTask, o); close(); }} />
          </>
        );
        break;
      case 'bulkStatus':
        content = (
          <LabelPicker
            order={STATUS_ORDER}
            meta={STATUS_META}
            lang={lang}
            onPick={(s) => {
              selectedTasks.forEach((tk) => setStatus(tk, s));
              close();
            }}
          />
        );
        break;
      case 'bulkPriority':
        content = (
          <LabelPicker
            order={PRIORITY_ORDER}
            meta={PRIORITY_META}
            lang={lang}
            onPick={(p) => {
              selectedTasks.forEach((tk) => tk.priority !== p && updateField(tk, { priority: p }));
              close();
            }}
          />
        );
        break;
      case 'personFilter':
        width = 260;
        content = (
          <>
            <div className="kb-popover-heading">{t.person}</div>
            <div className="kb-popover-list">
              {boardOwners.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  className="kb-popover-item"
                  aria-pressed={personFilter === o.key}
                  style={personFilter === o.key ? { background: '#ECE3F2' } : undefined}
                  onClick={() => {
                    setPersonFilter(personFilter === o.key ? null : o.key);
                    close();
                  }}
                >
                  <Avatar name={o.nameEn} small />
                  <span>{lang === 'ar' ? o.nameAr : o.nameEn}</span>
                </button>
              ))}
            </div>
          </>
        );
        break;
      case 'filter':
        width = 320;
        content = (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="kb-popover-heading">{t.status}</div>
              {activeFilterCount > 0 && (
                <button type="button" className="kb-btn" style={{ height: 24, fontSize: 12 }} onClick={() => { setStatusFilter([]); setPriorityFilter([]); setDisciplineFilter([]); setHideDone(false); }}>
                  {t.clearFilters}
                </button>
              )}
            </div>
            <div className="kb-chip-row">
              {STATUS_ORDER.map((s) => (
                <button key={s} type="button" className="kb-chip" aria-pressed={statusFilter.includes(s)} onClick={() => setStatusFilter((l) => toggleIn(l, s))}>
                  <span className="kb-dot" style={{ background: STATUS_META[s].color }} />
                  {STATUS_META[s][lang]}
                </button>
              ))}
            </div>
            <div className="kb-popover-heading">{t.priority}</div>
            <div className="kb-chip-row">
              {PRIORITY_ORDER.map((p) => (
                <button key={p} type="button" className="kb-chip" aria-pressed={priorityFilter.includes(p)} onClick={() => setPriorityFilter((l) => toggleIn(l, p))}>
                  <span className="kb-dot" style={{ background: PRIORITY_META[p].color }} />
                  {PRIORITY_META[p][lang]}
                </button>
              ))}
            </div>
            <div className="kb-popover-heading">{t.discipline}</div>
            <div className="kb-chip-row">
              {DISCIPLINE_ORDER.map((d) => (
                <button key={d} type="button" className="kb-chip" aria-pressed={disciplineFilter.includes(d)} onClick={() => setDisciplineFilter((l) => toggleIn(l, d))}>
                  <span className="kb-dot" style={{ background: DISCIPLINE_META[d].color }} />
                  {DISCIPLINE_META[d][lang]}
                </button>
              ))}
            </div>
            <label className="kb-popover-item" style={{ cursor: 'pointer' }}>
              <input type="checkbox" className="kb-check" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} />
              {t.hideDone}
            </label>
          </>
        );
        break;
    }

    return (
      <Popover anchor={popover.rect} onClose={close} width={width}>
        {content}
      </Popover>
    );
  };

  /* ---------- render ---------- */

  const personFilterOwner = personFilter ? owners.find((o) => o.key === personFilter) : null;
  const tabs: { id: BoardViewMode; label: string; icon: ReactNode }[] = [
    { id: 'table', label: t.mainTable, icon: <IconTable size={15} /> },
    { id: 'gantt', label: t.gantt, icon: <IconGantt size={15} /> },
    { id: 'kanban', label: t.kanban, icon: <IconKanban size={15} /> },
    { id: 'calendar', label: t.calendar, icon: <IconCalendar size={15} /> },
    { id: 'chart', label: t.chart, icon: <IconChart size={15} /> },
  ];

  const headerOwners = boardOwners.slice(0, 5);
  const visibleGroups = groups;
  const noResults = isFiltering && filtered.length === 0;

  return (
    <div className="kb-root" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="kb-header">
        <div className="kb-title-row">
          <span style={{ color: 'var(--kb-primary)', display: 'inline-flex' }}>
            <IconBoard size={24} />
          </span>
          <div>
            <h1 className="kb-title">{activeProject ? `${activeProject.name[lang]}` : t.title}</h1>
            <p className="kb-subtitle">{activeProject ? `${t.title} · ${activeProject.code}` : t.subtitle}</p>
          </div>
          <div className="kb-title-meta">
            {!canManageTasks && (
              <span className="kb-readonly-note">
                <IconEye size={14} />
                {t.readOnly}
              </span>
            )}
            <div className="kb-avatars-stack" aria-hidden="true">
              {headerOwners.map((o) => (
                <Avatar key={o.key} name={o.nameEn} small />
              ))}
            </div>
            {boardOwners.length > headerOwners.length && <span className="kb-summary-text">+{boardOwners.length - headerOwners.length}</span>}
          </div>
        </div>

        <div className="kb-tabs" role="tablist">
          {tabs.map((tb) => (
            <button key={tb.id} type="button" role="tab" className="kb-tab" aria-selected={view === tb.id} onClick={() => setView(tb.id)}>
              {tb.icon}
              {tb.label}
            </button>
          ))}
        </div>
      </header>

      <div className="kb-toolbar">
        {canManageTasks && (
          <button
            type="button"
            className="kb-btn kb-btn-primary"
            disabled={!fallbackProjectId}
            onClick={() => {
              if (onOpenNewTaskForm) onOpenNewTaskForm();
              else createTask(null, t.newTask);
            }}
          >
            <IconPlus size={15} />
            {t.newTask}
          </button>
        )}
        <span className="kb-divider-v" />
        <label className="kb-search">
          <IconSearch size={15} style={{ color: 'var(--kb-muted)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.search} aria-label={t.search} />
          {search && (
            <button type="button" onClick={() => setSearch('')} aria-label={t.clear}>
              <IconClose size={13} />
            </button>
          )}
        </label>
        <button type="button" className="kb-btn" aria-pressed={!!personFilter} onClick={(e) => openPopover(e, 'personFilter')}>
          {personFilterOwner ? <Avatar name={personFilterOwner.nameEn} small /> : <IconUser size={15} />}
          {personFilterOwner ? (lang === 'ar' ? personFilterOwner.nameAr : personFilterOwner.nameEn) : t.person}
          {personFilter && (
            <span
              role="button"
              tabIndex={0}
              aria-label={t.clear}
              onClick={(e) => {
                e.stopPropagation();
                setPersonFilter(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.stopPropagation();
                  setPersonFilter(null);
                }
              }}
              style={{ display: 'inline-flex' }}
            >
              <IconClose size={13} />
            </span>
          )}
        </button>
        <button type="button" className="kb-btn" aria-pressed={activeFilterCount > 0} onClick={(e) => openPopover(e, 'filter')}>
          <IconFilter size={15} />
          {t.filter}
          {activeFilterCount > 0 && <span className="kb-btn-badge">{activeFilterCount}</span>}
        </button>
        <button
          type="button"
          className="kb-btn"
          aria-pressed={!!sort}
          onClick={() => (sort ? setSort(null) : setSort({ key: 'dueDate', dir: 1 }))}
          title={sort ? t.clear : t.due}
        >
          <IconSort size={15} />
          {t.sort}
          {sort && `: ${{ title: t.item, owner: t.owner, status: t.status, priority: t.priority, discipline: t.discipline, startDate: t.start, dueDate: t.due, code: t.code }[sort.key]}`}
        </button>
        {(view === 'table' || view === 'gantt' || view === 'chart') && (
          <label className="kb-btn" style={{ gap: 6 }}>
            <IconGroup size={15} />
            <span>{t.groupBy}</span>
            <select className="kb-select" value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)} aria-label={t.groupBy}>
              {(Object.keys(t.groupByLabels) as GroupBy[]).map((k) => (
                <option key={k} value={k}>
                  {t.groupByLabels[k]}
                </option>
              ))}
            </select>
          </label>
        )}
        {isFiltering && (
          <button type="button" className="kb-btn" onClick={clearFilters} style={{ color: 'var(--kb-muted)' }}>
            <IconClose size={13} />
            {t.clearFilters}
          </button>
        )}
      </div>

      <div className="kb-body">
        {projects.length === 0 ? (
          <div className="kb-empty">
            <IconBoard size={40} />
            <h3>{t.noProjects}</h3>
            <p>{t.noProjectsHint}</p>
          </div>
        ) : noResults ? (
          <div className="kb-empty">
            <IconSearch size={40} />
            <h3>{t.noResults}</h3>
            <p>{t.noResultsHint}</p>
            <button type="button" className="kb-btn" style={{ border: '1px solid var(--kb-border-strong)', marginTop: 8 }} onClick={clearFilters}>
              {t.clearFilters}
            </button>
          </div>
        ) : view === 'table' ? (
          visibleGroups.map(renderGroup)
        ) : view === 'gantt' ? (
          renderGantt()
        ) : view === 'kanban' ? (
          renderKanban()
        ) : view === 'calendar' ? (
          renderCalendar()
        ) : (
          renderChart()
        )}
      </div>

      {canManageTasks && selected.length > 0 && view === 'table' && (
        <div className="kb-bulk" role="toolbar" aria-label={`${selected.length} ${t.selected}`}>
          <span className="kb-bulk-count">{selected.length}</span>
          <span className="kb-bulk-label">
            {selected.length === 1 ? t.task : t.tasks} {t.selected}
          </span>
          <button type="button" className="kb-btn" onClick={(e) => openPopover(e, 'bulkStatus')}>
            <span className="kb-dot" style={{ background: STATUS_META.in_progress.color, width: 14, height: 14 }} />
            {t.setStatus}
          </button>
          <button type="button" className="kb-btn" onClick={(e) => openPopover(e, 'bulkPriority')}>
            <span className="kb-dot" style={{ background: PRIORITY_META.high.color, width: 14, height: 14 }} />
            {t.setPriority}
          </button>
          <span className="kb-divider-v" />
          <button type="button" className="kb-btn" onClick={() => setSelected([])}>
            <IconClose size={16} />
            {t.clear}
          </button>
        </div>
      )}

      {renderPopover()}
    </div>
  );
}

export default WorkBoardView;
