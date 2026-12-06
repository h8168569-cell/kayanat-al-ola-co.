import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FolderKanban,
  GanttChartSquare,
  Landmark,
  LayoutGrid,
  ListChecks,
  Plus,
  ScrollText,
  ShoppingCart,
  Table2,
  TrendingUp,
} from 'lucide-react';
import {
  DrawingItem,
  Language,
  MIRItem,
  NavSection,
  Project,
  ScheduleMilestone,
  SubmittalItem,
  UserMember,
  WIRItem,
  WorkTask,
} from '../types';
import { translations } from '../i18n';
import { StatusIndicator } from './StatusIndicator';
import { InspectableRecord } from './DetailDrawer';
import { GanttChart } from './GanttChart';
import { KayanatLogo } from './KayanatLogo';

interface DashboardViewProps {
  lang: Language;
  projects: Project[];
  tasks?: WorkTask[];
  wirs: WIRItem[];
  mirs: MIRItem[];
  submittals: SubmittalItem[];
  drawings: DrawingItem[];
  milestones: ScheduleMilestone[];
  accountEntriesCount?: number;
  procurementOrdersCount?: number;
  canAccessAccounts?: boolean;
  canAccessProcurement?: boolean;
  canViewActivityLog?: boolean;
  canManageTasks?: boolean;
  engineerName?: string;
  engineerRole?: UserMember['role'];
  currentUserEmail?: string;
  notificationEmail?: string;
  unreadNotificationsCount?: number;
  onNavigate: (section: NavSection) => void;
  onInspect: (record: InspectableRecord) => void;
  onOpenNotifications?: () => void;
  onNewTask?: () => void;
  activeWorkspaceProject?: Project | null;
  allProjectsCount?: number;
  onSelectWorkspace?: (workspaceId: string) => void;
}

export function DashboardView({
  lang,
  projects,
  tasks = [],
  wirs,
  mirs,
  submittals,
  drawings,
  milestones,
  accountEntriesCount = 0,
  procurementOrdersCount = 0,
  canAccessAccounts = false,
  canAccessProcurement = false,
  canViewActivityLog = false,
  canManageTasks = true,
  engineerName,
  engineerRole,
  currentUserEmail = '',
  notificationEmail = '',
  unreadNotificationsCount = 0,
  onNavigate,
  onInspect,
  onOpenNotifications,
  onNewTask,
  activeWorkspaceProject = null,
  allProjectsCount,
  onSelectWorkspace,
}: DashboardViewProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const [scheduleMode, setScheduleMode] = useState<'gantt' | 'table'>('gantt');

  const hour = new Date().getHours();
  const timeGreeting = isAr
    ? hour < 12
      ? 'صباح الخير'
      : 'مساء الخير'
    : hour < 12
    ? 'Good morning'
    : hour < 18
    ? 'Good afternoon'
    : 'Good evening';

  const rawName = (engineerName || '').trim();
  const cleanName = rawName.includes('@') ? rawName.split('@')[0] : rawName;
  const hasEngPrefix = /^(eng\.?|م\.?|مهندس)\s+/i.test(cleanName);
  const formattedEngineerName = cleanName
    ? hasEngPrefix
      ? cleanName
      : isAr
      ? `م. ${cleanName}`
      : `Eng. ${cleanName}`
    : isAr
    ? 'مهندس المشروع'
    : 'Engineer';

  const activeProjectsCount = projects.filter(
    (p) => p.status === 'active' || p.status === 'at_risk'
  ).length;

  const avgProgress =
    projects.length > 0
      ? Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / projects.length)
      : 0;

  const approvedWirs = wirs.filter(
    (w) => w.status === 'approved' || w.status === 'approved_comments'
  ).length;
  const wirApprovalRate =
    wirs.length > 0 ? Math.round((approvedWirs / wirs.length) * 100) : 0;

  const pendingReviewsCount =
    wirs.filter((w) => w.status === 'under_review').length +
    mirs.filter((m) => m.status === 'under_review').length +
    submittals.filter(
      (s) => s.status === 'under_review' || s.status === 'revise_resubmit'
    ).length +
    drawings.filter(
      (d) => d.status === 'under_review' || d.status === 'revise_resubmit'
    ).length;

  // Assigned tasks for current user (matching email or name) with fallback to open tasks
  const { personalOpenTasks, displayedTasks } = useMemo(() => {
    const emailTokens = [
      currentUserEmail.trim().toLowerCase(),
      notificationEmail.trim().toLowerCase(),
    ].filter(Boolean);
    const cleanPersonToken = cleanName
      .replace(/^(eng\.?|م\.?|مهندس)\s+/i, '')
      .trim()
      .toLowerCase();

    const openTasks = tasks.filter((tk) => tk.status !== 'completed');
    const matchedMine = openTasks.filter((tk) => {
      const taskEmail = (tk.assigneeEmail || '').trim().toLowerCase();
      if (taskEmail && emailTokens.includes(taskEmail)) return true;
      const assigneeText = `${tk.assignee.en} ${tk.assignee.ar}`.toLowerCase();
      if (cleanPersonToken && assigneeText.includes(cleanPersonToken)) return true;
      return false;
    });

    const priorityRank: Record<WorkTask['priority'], number> = {
      high: 0,
      medium: 1,
      low: 2,
    };

    const sortedList = [...(matchedMine.length > 0 ? matchedMine : openTasks)].sort(
      (a, b) => {
        const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
        if (pDiff !== 0) return pDiff;
        return a.dueDate.localeCompare(b.dueDate);
      }
    );

    return {
      personalOpenTasks: matchedMine,
      displayedTasks: sortedList.slice(0, 5),
    };
  }, [tasks, currentUserEmail, notificationEmail, cleanName]);

  const myOpenTasksCount =
    personalOpenTasks.length > 0
      ? personalOpenTasks.length
      : tasks.filter((tk) => tk.status !== 'completed').length;

  const allEngineeringRecords = [...wirs, ...mirs, ...submittals, ...drawings];
  const totalEng = allEngineeringRecords.length;
  const engApproved = allEngineeringRecords.filter((r) => r.status === 'approved').length;
  const engApprovedComments = allEngineeringRecords.filter(
    (r) => r.status === 'approved_comments'
  ).length;
  const engUnderReview = allEngineeringRecords.filter((r) => r.status === 'under_review').length;
  const engActionRequired = allEngineeringRecords.filter(
    (r) => r.status === 'revise_resubmit' || r.status === 'rejected'
  ).length;
  const clearedRatePct =
    totalEng > 0
      ? Math.round(((engApproved + engApprovedComments) / totalEng) * 100)
      : 0;

  const complianceSegments = [
    {
      label: t.statuses.approved,
      count: engApproved,
      pct: totalEng > 0 ? (engApproved / totalEng) * 100 : 0,
      color: '#00854D',
      barClass: 'bg-[#00854D]',
      dotClass: 'bg-[#00854D]',
    },
    {
      label: t.statuses.approved_comments,
      count: engApprovedComments,
      pct: totalEng > 0 ? (engApprovedComments / totalEng) * 100 : 0,
      color: '#007A78',
      barClass: 'bg-[#007A78]',
      dotClass: 'bg-[#007A78]',
    },
    {
      label: t.statuses.under_review,
      count: engUnderReview,
      pct: totalEng > 0 ? (engUnderReview / totalEng) * 100 : 0,
      color: '#F29B1E',
      barClass: 'bg-[#F29B1E]',
      dotClass: 'bg-[#F29B1E]',
    },
    {
      label: isAr ? 'تعديل / مرفوض' : 'Revise / Rejected',
      count: engActionRequired,
      pct: totalEng > 0 ? (engActionRequired / totalEng) * 100 : 0,
      color: '#D83A52',
      barClass: 'bg-[#D83A52]',
      dotClass: 'bg-[#D83A52]',
    },
  ];

  // Build SVG donut geometry
  const donutRadius = 52;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let cumulativePct = 0;
  const donutArcs = complianceSegments.map((seg) => {
    const dashLen = (seg.pct / 100) * donutCircumference;
    const dashOffset = -(cumulativePct / 100) * donutCircumference;
    cumulativePct += seg.pct;
    return {
      ...seg,
      dashArray: `${dashLen} ${donutCircumference}`,
      dashOffset,
    };
  });

  const kpis = [
    {
      label: t.dashboard.kpiActiveProjects,
      value: String(activeProjectsCount),
      context: isAr
        ? `${projects.length} إجمالي العقود`
        : `${projects.length} total contracts`,
      icon: FolderKanban,
      topAccent: 'border-t-2 border-t-[#0068B3]',
      accentBg: 'bg-[#E2F0FA] text-[#0068B3]',
      progressPct:
        projects.length > 0
          ? Math.round((activeProjectsCount / projects.length) * 100)
          : 0,
      progressColor: 'bg-[#0068B3]',
      onClick: () => onNavigate('projects'),
    },
    {
      label: t.dashboard.kpiPortfolioProgress,
      value: `${avgProgress}%`,
      context: isAr
        ? 'عبر المواقع النشطة والمخطط لها'
        : 'Across active & planned sites',
      icon: TrendingUp,
      topAccent: 'border-t-2 border-t-[#00854D]',
      accentBg: 'bg-[#D5F5E3] text-[#00854D]',
      progressPct: avgProgress,
      progressColor: 'bg-[#00854D]',
      onClick: () => onNavigate('schedule'),
    },
    {
      label: t.dashboard.kpiWirApprovalRate,
      value: `${wirApprovalRate}%`,
      context: isAr
        ? `${approvedWirs} من أصل ${wirs.length} طلب فحص`
        : `${approvedWirs} of ${wirs.length} WIRs cleared`,
      icon: ClipboardCheck,
      topAccent: 'border-t-2 border-t-[#6F358E]',
      accentBg: 'bg-[#F4ECF8] text-[#6F358E]',
      progressPct: wirApprovalRate,
      progressColor: 'bg-[#6F358E]',
      onClick: () => onNavigate('wir'),
    },
    {
      label: t.dashboard.kpiOpenSubmittals,
      value: String(pendingReviewsCount),
      context: isAr
        ? 'فحوصات واعتمادات ومخططات'
        : 'WIR, MIR, submittals & drawings',
      icon: Clock,
      topAccent: 'border-t-2 border-t-[#F29B1E]',
      accentBg: 'bg-[#FFF3DD] text-[#965400]',
      progressPct:
        totalEng > 0
          ? Math.min(100, Math.round((pendingReviewsCount / totalEng) * 100))
          : 0,
      progressColor: 'bg-[#F29B1E]',
      onClick: () => onNavigate('submittals'),
    },
  ];

  const recentInspections = [
    ...wirs.slice(0, 3).map((w) => ({
      id: w.id,
      ref: w.refNo,
      title: w.title[lang],
      meta: `${t.disciplines[w.discipline]} · ${w.inspectionDate}`,
      status: w.status,
      record: { type: 'wir', data: w } as InspectableRecord,
    })),
    ...mirs.slice(0, 2).map((m) => ({
      id: m.id,
      ref: m.refNo,
      title: m.material[lang],
      meta: `${m.supplier[lang]} · ${m.receivedDate}`,
      status: m.status,
      record: { type: 'mir', data: m } as InspectableRecord,
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Executive Dark Hero Banner with Kayanat 3-Color Arch Horizon Stripe */}
      <section className="rounded-lg overflow-hidden border border-[#47205E] bg-gradient-to-br from-[#2E143D] via-[#47205E] to-[#6F358E] text-white shadow-[0_2px_10px_rgba(111,53,142,0.18)]">
        <div className="h-1.5 w-full grid grid-cols-3" aria-hidden="true">
          <div className="bg-[#6F358E]" />
          <div className="bg-[#F29B1E]" />
          <div className="bg-[#0068B3]" />
        </div>

        <div className="px-6 py-6 sm:px-7 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0 max-w-2xl">
            <div className="shrink-0 bg-white rounded-lg border border-white/15 px-3.5 py-2.5 self-start sm:self-center shadow-sm">
              <KayanatLogo className="h-16 sm:h-20 w-auto object-contain" />
            </div>

            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#F29B1E]">
                {timeGreeting}
                {isAr ? '، ' : ', '}
                {formattedEngineerName}
                {engineerRole && (
                  <span className="font-normal text-white/75">
                    {' '}
                    · {t.roles[engineerRole]}
                  </span>
                )}
                {activeWorkspaceProject && (
                  <span className="font-mono-data text-white/85">
                    {' '}
                    · {activeWorkspaceProject.code}
                  </span>
                )}
              </div>
              <h1 className="mt-1 text-xl sm:text-2xl font-bold text-white tracking-tight">
                {activeWorkspaceProject
                  ? activeWorkspaceProject.name[lang]
                  : t.dashboard.title}
              </h1>
              <p className="mt-1 text-sm text-white/75 leading-relaxed">
                {activeWorkspaceProject
                  ? `${t.workspaces.isolatedNotice} · ${activeWorkspaceProject.client[lang]} · ${activeWorkspaceProject.location[lang]} · ${activeWorkspaceProject.manager[lang]}`
                  : t.dashboard.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {activeWorkspaceProject && onSelectWorkspace && (allProjectsCount ?? projects.length) > 1 && (
              <button
                type="button"
                onClick={() => onSelectWorkspace('all')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-[4px] transition-colors whitespace-nowrap"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-[#F29B1E]" aria-hidden="true" />
                <span>{t.workspaces.backToAll}</span>
              </button>
            )}

            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-[4px] transition-colors whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5 text-[#F29B1E]" aria-hidden="true" />
                <span>{t.dashboard.alertsBtn}</span>
                {unreadNotificationsCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[11px] font-mono-data font-bold tabular-nums rounded-[3px] bg-[#D83A52] text-white leading-none">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
            )}

            {canManageTasks && onNewTask && (
              <button
                type="button"
                onClick={onNewTask}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0068B3] hover:bg-[#007AD1] border border-white/25 rounded-[4px] transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.dashboard.newTaskBtn}</span>
              </button>
            )}
          </div>
        </div>

        {/* 3-Metric Bottom Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-white/10 bg-white/[0.03] divide-y sm:divide-y-0 divide-x divide-x-reverse sm:divide-x border-white/10">
          <div className="px-6 py-3.5 border-white/10">
            <div className="text-[11px] font-medium text-white/65">
              {t.dashboard.kpiActiveProjects}
            </div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-white font-mono-data tabular-nums">
              {activeProjectsCount} / {projects.length}
            </div>
          </div>

          <div className="px-6 py-3.5 border-white/10">
            <div className="text-[11px] font-medium text-white/65">
              {t.dashboard.kpiPortfolioProgress}
            </div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-[#68B4ED] font-mono-data tabular-nums">
              {avgProgress}%
            </div>
          </div>

          <div className="px-6 py-3.5 border-white/10">
            <div className="text-[11px] font-medium text-white/65">
              {t.dashboard.myAssignedMetric}
            </div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-[#F29B1E] font-mono-data tabular-nums">
              {myOpenTasksCount}
            </div>
          </div>
        </div>
      </section>

      {/* Top-Accented KPI Cards Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className={`group text-start bg-white border border-[#DFC9EC] ${kpi.topAccent} hover:border-[#0068B3] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg p-5 transition-colors duration-150 ease-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#5E466E]">{kpi.label}</span>
                <span
                  className={`w-8 h-8 rounded-md ${kpi.accentBg} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-2.5 text-3xl font-bold text-[#231F20] font-mono-data tabular-nums tracking-tight">
                {kpi.value}
              </div>
              <div className="mt-2.5 h-1.5 w-full bg-[#E6D6F0] rounded-[2px] overflow-hidden">
                <div
                  className={`h-full rounded-[2px] ${kpi.progressColor} transition-all duration-300`}
                  style={{ width: `${Math.min(100, Math.max(4, kpi.progressPct))}%` }}
                />
              </div>
              <div className="mt-2 text-xs text-[#5E466E]">{kpi.context}</div>
            </button>
          );
        })}
      </section>

      {/* Visual Analytics Split: Active Portfolio Progress & Budget (7) + QA/QC Donut Ring (5) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-7 bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#DFC9EC] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[#231F20]">
                {t.dashboard.portfolioTitle}
              </h2>
              <p className="text-xs text-[#5E466E] mt-0.5">
                {t.dashboard.portfolioSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E] whitespace-nowrap shrink-0"
            >
              <span>{t.dashboard.viewAllProjects}</span>
              <ArrowIcon className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-[#DFC9EC] flex-1">
            {projects.length === 0 ? (
              <div className="px-5 py-10 text-center space-y-2.5">
                <FolderKanban className="w-8 h-8 text-[#8C857B] mx-auto" aria-hidden="true" />
                <p className="text-xs text-[#5E466E] max-w-sm mx-auto leading-relaxed">
                  {t.permissions.noProjectsAssignedEmpty}
                </p>
              </div>
            ) : (
              projects.slice(0, 5).map((project) => {
              const openProjectWorkspace = () => {
                if (onSelectWorkspace) {
                  onSelectWorkspace(project.id);
                } else {
                  onNavigate('projects');
                }
              };
              return (
                <div
                  key={project.id}
                  role="button"
                  tabIndex={0}
                  onClick={openProjectWorkspace}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openProjectWorkspace();
                    }
                  }}
                  className="w-full text-start px-5 py-3.5 hover:bg-[#FAF6FD] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E466E]">
                      <span className="font-mono-data text-[#0068B3] font-semibold">
                        {project.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{project.location[lang]}</span>
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-[#231F20] truncate">
                      {project.name[lang]}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1 flex-1 max-w-[180px] bg-[#E6D6F0] rounded-[2px] overflow-hidden">
                        <div
                          className="h-full bg-[#0068B3] rounded-[2px]"
                          style={{ width: `${Math.max(4, project.progress)}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono-data tabular-nums text-[#231F20] font-semibold">
                        {project.progress}%
                      </span>
                      <span className="text-[11px] font-mono-data tabular-nums text-[#5E466E]">
                        · {project.activeWirs} WIR · {project.openSubmittals}{' '}
                        {isAr ? 'اعتماد' : 'Sub'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspect({ type: 'project', data: project });
                      }}
                      title={t.actions.viewDetails}
                      aria-label={`${t.actions.viewDetails} ${project.code}`}
                      className="p-1.5 text-[#5E466E] hover:text-[#0068B3] hover:bg-[#E2F0FA]/60 border border-[#DFC9EC] rounded-[4px] transition-colors shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    {onSelectWorkspace && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectWorkspace(project.id);
                        }}
                        title={t.workspaces.openWorkspace}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0068B3] bg-[#E2F0FA]/60 hover:bg-[#0068B3] hover:text-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        <span>{isAr ? 'فتح المشروع' : 'Open Project'}</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    <div className="w-32">
                      <StatusIndicator status={project.status} lang={lang} variant="cell" />
                    </div>
                    <div className="w-24">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#5E466E]">{t.projects.colProgress}</span>
                        <span className="font-mono-data tabular-nums font-semibold text-[#231F20]">
                          {project.progress}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#E6D6F0] rounded-[2px] overflow-hidden">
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
                    </div>
                  </div>
                </div>
              );
              })
            )}
          </div>
        </section>

        {/* QA/QC Compliance SVG Donut + Segmented Battery */}
        <section className="xl:col-span-5 bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#231F20]">
                {t.dashboard.complianceDonutTitle}
              </h2>
              <p className="text-xs text-[#5E466E] mt-0.5">
                {t.dashboard.complianceDonutSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E] whitespace-nowrap shrink-0"
            >
              <span>{isAr ? 'التقارير' : 'Reports'}</span>
              <ArrowIcon className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            {/* Crisp SVG Donut Chart */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg
                viewBox="0 0 132 132"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label={t.dashboard.complianceDonutTitle}
              >
                <circle
                  cx="66"
                  cy="66"
                  r={donutRadius}
                  fill="none"
                  stroke="#E6D6F0"
                  strokeWidth="14"
                />
                {totalEng > 0 &&
                  donutArcs.map(
                    (arc) =>
                      arc.pct > 0 && (
                        <circle
                          key={arc.label}
                          cx="66"
                          cy="66"
                          r={donutRadius}
                          fill="none"
                          stroke={arc.color}
                          strokeWidth="14"
                          strokeDasharray={arc.dashArray}
                          strokeDashoffset={arc.dashOffset}
                          strokeLinecap="butt"
                        />
                      )
                  )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-2xl font-bold text-[#231F20] font-mono-data tabular-nums leading-none">
                  {clearedRatePct}%
                </span>
                <span className="mt-1 text-[11px] font-medium text-[#5E466E]">
                  {t.dashboard.approvalRateLabel}
                </span>
              </div>
            </div>

            {/* Segment Breakdown */}
            <div className="flex-1 w-full space-y-2.5">
              {complianceSegments.map((seg) => (
                <div
                  key={seg.label}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-[2px] ${seg.dotClass} shrink-0`}
                      aria-hidden="true"
                    />
                    <span className="text-[#231F20] font-medium truncate">
                      {seg.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono-data tabular-nums">
                    <span className="font-bold text-[#231F20]">{seg.count}</span>
                    <span className="text-[#5E466E] w-10 text-end">
                      {Math.round(seg.pct)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Segmented Battery Bar */}
          <div className="pt-2 border-t border-[#DFC9EC]">
            <div className="h-3 w-full bg-[#FAF6FD] rounded-[4px] overflow-hidden flex gap-0.5 p-0.5 border border-[#DFC9EC]">
              {complianceSegments.map(
                (seg) =>
                  seg.pct > 0 && (
                    <div
                      key={seg.label}
                      className={`h-full rounded-[2px] ${seg.barClass} transition-all duration-300`}
                      style={{ width: `${seg.pct}%` }}
                      title={`${seg.label}: ${seg.count}`}
                    />
                  )
              )}
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#5E466E]">
              <span>
                {isAr
                  ? `إجمالي السجلات الهندسية: ${totalEng}`
                  : `Total engineering items: ${totalEng}`}
              </span>
              <span className="font-mono-data tabular-nums font-medium text-[#231F20]">
                {engApproved + engApprovedComments} / {totalEng}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Operations Split: My Assigned Tasks & Field Actions (6) + Recent WIR/MIR Inspections (6) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-6 bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DFC9EC] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[#E2F0FA] text-[#0068B3] flex items-center justify-center shrink-0">
                <ListChecks className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#231F20] truncate">
                  {t.dashboard.myTasksTitle}
                </h2>
                <p className="text-xs text-[#5E466E] mt-0.5 truncate">
                  {t.dashboard.myTasksSubtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E] whitespace-nowrap shrink-0"
            >
              <span>{t.dashboard.viewAllTasks}</span>
              <ArrowIcon className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {displayedTasks.length === 0 ? (
            <div className="px-5 py-10 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-[#00854D] mx-auto" aria-hidden="true" />
              <p className="text-xs text-[#5E466E] max-w-sm mx-auto">
                {t.dashboard.noAssignedTasks}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#DFC9EC]">
              {displayedTasks.map((task) => {
                const prj = projects.find((p) => p.id === task.projectId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onInspect({ type: 'task', data: task })}
                    className="w-full text-start px-5 py-3.5 hover:bg-[#FAF6FD] transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono-data font-semibold text-[#0068B3]">
                          {task.code}
                        </span>
                        {prj && (
                          <>
                            <span className="text-[#9B74B5]">·</span>
                            <span className="font-mono-data text-[#5E466E]">
                              {prj.code}
                            </span>
                          </>
                        )}
                        <span className="text-[#9B74B5]">·</span>
                        <span className="font-mono-data tabular-nums text-[#5E466E]">
                          {task.dueDate}
                        </span>
                      </div>
                      <div className="mt-0.5 text-sm font-medium text-[#231F20] line-clamp-1">
                        {task.title[lang]}
                      </div>
                      <div className="mt-0.5 text-xs text-[#5E466E] truncate">
                        {task.assignee[lang]} · {t.disciplines[task.discipline]}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-1 text-[11px] font-semibold rounded-[3px] ${
                          task.priority === 'high'
                            ? 'bg-[#FFEAEF] text-[#B3263E]'
                            : task.priority === 'low'
                            ? 'bg-[#FAF6FD] text-[#5E466E]'
                            : 'bg-[#FFF3DD] text-[#965400]'
                        }`}
                      >
                        {t.priorities[task.priority]}
                      </span>
                      <div className="w-28">
                        <StatusIndicator status={task.status} lang={lang} variant="cell" />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="xl:col-span-6 bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DFC9EC] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[#231F20]">
                {t.dashboard.recentInspectionsTitle}
              </h2>
              <p className="text-xs text-[#5E466E] mt-0.5">
                {t.dashboard.recentInspectionsSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('wir')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E] whitespace-nowrap shrink-0"
            >
              <span>{t.dashboard.viewAllWir}</span>
              <ArrowIcon className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-[#DFC9EC]">
            {recentInspections.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onInspect(item.record)}
                className="w-full text-start px-5 py-3.5 hover:bg-[#FAF6FD] transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-mono-data font-semibold text-[#0068B3]">
                    {item.ref}
                  </div>
                  <div className="mt-0.5 text-sm text-[#231F20] font-medium line-clamp-1">
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-xs text-[#5E466E]">{item.meta}</div>
                </div>
                <div className="shrink-0 w-36">
                  <StatusIndicator status={item.status} lang={lang} variant="cell" />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Department Modules Quick Access */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {canAccessAccounts && (
          <button
            type="button"
            onClick={() => onNavigate('accounts')}
            className="text-start bg-white border border-[#DFC9EC] hover:border-[#0068B3] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)] transition-colors flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#231F20] truncate">
                {t.nav.accounts}
              </div>
              <div className="mt-1 text-xs text-[#5E466E] font-mono-data tabular-nums">
                {accountEntriesCount} {isAr ? 'قيد مالي' : 'ledger entries'}
              </div>
            </div>
            <span className="w-9 h-9 rounded-md bg-[#D5F5E3] text-[#00854D] flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" aria-hidden="true" />
            </span>
          </button>
        )}

        {canAccessProcurement && (
          <button
            type="button"
            onClick={() => onNavigate('procurement')}
            className="text-start bg-white border border-[#DFC9EC] hover:border-[#0068B3] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)] transition-colors flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#231F20] truncate">
                {t.nav.procurement}
              </div>
              <div className="mt-1 text-xs text-[#5E466E] font-mono-data tabular-nums">
                {procurementOrdersCount} {isAr ? 'أمر شراء / RFQ' : 'POs & RFQs'}
              </div>
            </div>
            <span className="w-9 h-9 rounded-md bg-[#E2F0FA] text-[#0068B3] flex items-center justify-center shrink-0">
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate(canViewActivityLog ? 'audit' : 'projects')}
          className="text-start bg-white border border-[#DFC9EC] hover:border-[#0068B3] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)] transition-colors flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#231F20] truncate">
              {canViewActivityLog ? t.nav.audit : t.nav.projects}
            </div>
            <div className="mt-1 text-xs text-[#5E466E] truncate">
              {canViewActivityLog
                ? isAr
                  ? 'متابعة مدير المشاريع والرئيس التنفيذي'
                  : 'PM & CEO governance log'
                : isAr
                ? 'عرض كافة العقود والمشاريع'
                : 'Open project management board'}
            </div>
          </div>
          <span className="w-9 h-9 rounded-md bg-[#FFF3DD] text-[#965400] flex items-center justify-center shrink-0">
            <ScrollText className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>
      </section>

      {/* Master Schedule Timeline / Table View */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFC9EC] pb-2">
          <div>
            <h2 className="text-sm font-semibold text-[#231F20]">
              {t.dashboard.ganttPreviewTitle}
            </h2>
            <p className="text-xs text-[#5E466E] mt-0.5">
              {t.dashboard.ganttPreviewSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setScheduleMode('gantt')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                  scheduleMode === 'gantt'
                    ? 'border-[#0068B3] text-[#0068B3]'
                    : 'border-transparent text-[#5E466E] hover:text-[#231F20]'
                }`}
              >
                <GanttChartSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.schedule.viewGantt}</span>
              </button>
              <button
                type="button"
                onClick={() => setScheduleMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                  scheduleMode === 'table'
                    ? 'border-[#0068B3] text-[#0068B3]'
                    : 'border-transparent text-[#5E466E] hover:text-[#231F20]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.schedule.viewTable}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E] whitespace-nowrap shrink-0"
            >
              <span>{t.dashboard.viewSchedule}</span>
              <ArrowIcon className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {scheduleMode === 'gantt' ? (
          <GanttChart
            lang={lang}
            projects={projects}
            milestones={milestones}
            onInspect={onInspect}
            compact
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
                      {t.common.project}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.schedule.colDates}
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
                  {milestones.slice(0, 4).map((ms) => {
                    const prj = projects.find((p) => p.id === ms.projectId);
                    return (
                      <tr key={ms.id} className="hover:bg-[#FAF6FD] transition-colors">
                        <td className="py-2 px-4 border-e border-[#DFC9EC] font-mono-data text-xs text-[#5E466E] whitespace-nowrap">
                          {ms.wbsCode}
                        </td>
                        <td className="py-2 px-4 border-e border-[#DFC9EC] text-[#231F20] font-medium min-w-[240px]">
                          {ms.title[lang]}
                        </td>
                        <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#0068B3] whitespace-nowrap">
                          {prj?.code}
                        </td>
                        <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                          {ms.startDate} → {ms.endDate}
                        </td>
                        <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                          <StatusIndicator status={ms.status} lang={lang} variant="cell" />
                        </td>
                        <td className="py-2 px-4 text-end font-mono-data tabular-nums text-xs font-semibold text-[#231F20] whitespace-nowrap">
                          {ms.progress}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
