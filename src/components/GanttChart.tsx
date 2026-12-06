import { useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Layers } from 'lucide-react';
import { Language, Project, ScheduleMilestone } from '../types';
import { translations } from '../i18n';
import { StatusIndicator } from './StatusIndicator';
import { InspectableRecord } from './DetailDrawer';

interface GanttChartProps {
  lang: Language;
  projects: Project[];
  milestones: ScheduleMilestone[];
  onInspect?: (record: InspectableRecord) => void;
  compact?: boolean;
}

const REFERENCE_TODAY = '2026-11-26';

function parseUtcDate(dateStr: string): number {
  const parsed = Date.parse(`${dateStr}T00:00:00Z`);
  return Number.isNaN(parsed) ? Date.parse(`${REFERENCE_TODAY}T00:00:00Z`) : parsed;
}

function diffDays(startMs: number, endMs: number): number {
  return Math.max(1, Math.round((endMs - startMs) / 86_400_000));
}

function getMonthTicks(minMs: number, maxMs: number, lang: Language) {
  const ticks: { label: string; pct: number; key: string }[] = [];
  const start = new Date(minMs);
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  const totalSpan = Math.max(1, maxMs - minMs);

  while (cursor.getTime() <= maxMs) {
    const ms = cursor.getTime();
    if (ms >= minMs) {
      const pct = ((ms - minMs) / totalSpan) * 100;
      const label = cursor.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
        month: 'short',
        year: '2-digit',
        timeZone: 'UTC',
      });
      ticks.push({
        label,
        pct,
        key: `${cursor.getUTCFullYear()}-${cursor.getUTCMonth()}`,
      });
    }
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return ticks;
}

export function GanttChart({
  lang,
  projects,
  milestones,
  onInspect,
  compact = false,
}: GanttChartProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';

  const [groupByProject, setGroupByProject] = useState(true);
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visibleMilestones = useMemo(() => {
    const list = criticalOnly ? milestones.filter((m) => m.isCritical) : milestones;
    return [...list].sort((a, b) => parseUtcDate(a.startDate) - parseUtcDate(b.startDate));
  }, [milestones, criticalOnly]);

  const { minMs, maxMs, ticks, todayPct } = useMemo(() => {
    const allDates = visibleMilestones.flatMap((m) => [
      parseUtcDate(m.startDate),
      parseUtcDate(m.endDate),
    ]);
    const todayMs = parseUtcDate(REFERENCE_TODAY);
    if (allDates.length === 0) {
      const fallbackStart = Date.UTC(2026, 5, 1);
      const fallbackEnd = Date.UTC(2027, 2, 1);
      return {
        minMs: fallbackStart,
        maxMs: fallbackEnd,
        ticks: getMonthTicks(fallbackStart, fallbackEnd, lang),
        todayPct: ((todayMs - fallbackStart) / (fallbackEnd - fallbackStart)) * 100,
      };
    }

    const rawMin = Math.min(...allDates);
    const rawMax = Math.max(...allDates);

    const minDate = new Date(rawMin);
    const paddedMin = Date.UTC(minDate.getUTCFullYear(), minDate.getUTCMonth(), 1);

    const maxDate = new Date(rawMax);
    const paddedMax = Date.UTC(maxDate.getUTCFullYear(), maxDate.getUTCMonth() + 1, 15);

    const span = Math.max(86_400_000 * 30, paddedMax - paddedMin);
    const computedTodayPct = ((todayMs - paddedMin) / span) * 100;

    return {
      minMs: paddedMin,
      maxMs: paddedMin + span,
      ticks: getMonthTicks(paddedMin, paddedMin + span, lang),
      todayPct: computedTodayPct,
    };
  }, [visibleMilestones, lang]);

  const totalSpan = Math.max(1, maxMs - minMs);

  const groupedRows = useMemo(() => {
    if (!groupByProject) {
      return visibleMilestones.map((ms) => ({
        kind: 'milestone' as const,
        milestone: ms,
        project: projects.find((p) => p.id === ms.projectId),
      }));
    }

    const rows: Array<
      | {
          kind: 'project';
          project: Project;
          startMs: number;
          endMs: number;
          avgProgress: number;
          count: number;
        }
      | {
          kind: 'milestone';
          milestone: ScheduleMilestone;
          project?: Project;
        }
    > = [];

    for (const prj of projects) {
      const prjMilestones = visibleMilestones.filter((m) => m.projectId === prj.id);
      if (prjMilestones.length === 0) continue;

      const startMs = Math.min(...prjMilestones.map((m) => parseUtcDate(m.startDate)));
      const endMs = Math.max(...prjMilestones.map((m) => parseUtcDate(m.endDate)));
      const avgProgress = Math.round(
        prjMilestones.reduce((acc, m) => acc + m.progress, 0) / prjMilestones.length
      );

      rows.push({
        kind: 'project',
        project: prj,
        startMs,
        endMs,
        avgProgress,
        count: prjMilestones.length,
      });

      for (const ms of prjMilestones) {
        rows.push({
          kind: 'milestone',
          milestone: ms,
          project: prj,
        });
      }
    }

    const coveredIds = new Set(
      rows
        .filter(
          (r): r is { kind: 'milestone'; milestone: ScheduleMilestone; project?: Project } =>
            r.kind === 'milestone'
        )
        .map((r) => r.milestone.id)
    );
    for (const ms of visibleMilestones) {
      if (!coveredIds.has(ms.id)) {
        rows.push({ kind: 'milestone', milestone: ms });
      }
    }

    return rows;
  }, [groupByProject, visibleMilestones, projects]);

  const hoveredMilestone = visibleMilestones.find((m) => m.id === hoveredId) ?? null;

  const getBarPalette = (ms: ScheduleMilestone) => {
    if (ms.status === 'delayed') {
      return {
        track: 'bg-[#F4ECF8] border border-[#6F358E]/40',
        fill: 'bg-[#6F358E]',
      };
    }
    if (ms.status === 'completed') {
      return {
        track: 'bg-[#D5F5E3] border border-[#00854D]/40',
        fill: 'bg-[#00854D]',
      };
    }
    if (ms.isCritical) {
      return {
        track: 'bg-[#FFEAEF] border border-[#D83A52]/40',
        fill: 'bg-[#0068B3]',
      };
    }
    if (ms.status === 'upcoming') {
      return {
        track: 'bg-[#E6D6F0] border border-[#9B74B5]',
        fill: 'bg-[#5E466E]',
      };
    }
    return {
      track: 'bg-[#E2F0FA] border border-[#0068B3]/40',
      fill: 'bg-[#0068B3]',
    };
  };

  return (
    <div className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="px-5 py-3 border-b border-[#DFC9EC] flex flex-wrap items-center justify-between gap-3 bg-[#FAF6FD]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5E466E]">
          <div className="inline-flex items-center gap-2">
            <span className="w-3 h-2.5 rounded-[2px] bg-[#0068B3] shrink-0" aria-hidden="true" />
            <span>{t.statuses.in_progress}</span>
          </div>
          <div className="inline-flex items-center gap-2">
            <span className="w-3 h-2.5 rounded-[2px] bg-[#00854D] shrink-0" aria-hidden="true" />
            <span>{t.statuses.completed}</span>
          </div>
          <div className="inline-flex items-center gap-2">
            <span className="w-3 h-2.5 rounded-[2px] bg-[#6F358E] shrink-0" aria-hidden="true" />
            <span>{t.statuses.delayed}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[#D83A52] font-medium">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.common.criticalPath}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[#5E466E]">
            <span className="w-0.5 h-3.5 bg-[#D83A52] inline-block" aria-hidden="true" />
            <span className="font-mono-data">
              {t.schedule.todayLabel}: {REFERENCE_TODAY}
            </span>
          </div>
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGroupByProject((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors whitespace-nowrap ${
                groupByProject
                  ? 'bg-[#E2F0FA]/70 border-[#0068B3]/40 text-[#0068B3]'
                  : 'bg-white border-[#C7A6DC] text-[#5E466E] hover:text-[#231F20]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.schedule.groupByProject}</span>
            </button>

            <button
              type="button"
              onClick={() => setCriticalOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors whitespace-nowrap ${
                criticalOnly
                  ? 'bg-[#FFEAEF] border-[#D83A52]/40 text-[#D83A52]'
                  : 'bg-white border-[#C7A6DC] text-[#5E466E] hover:text-[#231F20]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.schedule.criticalOnly}</span>
            </button>
          </div>
        )}
      </div>

      {/* Gantt Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[880px]">
          {/* Header Row */}
          <div className="grid grid-cols-[300px_1fr] border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
            <div className="py-2.5 px-4 border-e border-[#DFC9EC] flex items-center justify-between">
              <span>{t.schedule.colActivity}</span>
              <span className="font-mono-data">{t.schedule.colProgress}</span>
            </div>
            <div className="relative h-9 select-none">
              {ticks.map((tick) => (
                <div
                  key={tick.key}
                  style={{ insetInlineStart: `${tick.pct}%` }}
                  className="absolute top-0 bottom-0 border-s border-[#DFC9EC] ps-1.5 flex items-center text-[11px] font-mono-data text-[#5E466E] whitespace-nowrap"
                >
                  {tick.label}
                </div>
              ))}
              {todayPct >= 0 && todayPct <= 100 && (
                <div
                  style={{ insetInlineStart: `${todayPct}%` }}
                  className="absolute top-0 bottom-0 z-10 pointer-events-none"
                >
                  <div className="h-full border-s-2 border-[#D83A52]" />
                </div>
              )}
            </div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-[#DFC9EC]">
            {groupedRows.map((row) => {
              if (row.kind === 'project') {
                const startPct = Math.max(0, ((row.startMs - minMs) / totalSpan) * 100);
                const widthPct = Math.max(
                  2.5,
                  ((row.endMs - row.startMs) / totalSpan) * 100
                );
                return (
                  <div
                    key={`prj-${row.project.id}`}
                    onClick={() =>
                      onInspect && onInspect({ type: 'project', data: row.project })
                    }
                    className={`grid grid-cols-[300px_1fr] bg-[#E6D6F0]/60 ${
                      onInspect ? 'cursor-pointer hover:bg-[#E2F0FA]/30' : ''
                    } transition-colors`}
                  >
                    <div className="py-2.5 px-4 border-e border-[#DFC9EC] flex items-center justify-between gap-2 min-w-0">
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono-data font-semibold text-[#0068B3]">
                          {row.project.code}
                        </div>
                        <div className="text-xs font-bold text-[#231F20] truncate">
                          {row.project.name[lang]}
                        </div>
                      </div>
                      <span className="font-mono-data tabular-nums text-xs font-bold text-[#231F20] shrink-0">
                        {row.avgProgress}%
                      </span>
                    </div>

                    <div className="relative py-2.5 flex items-center">
                      {ticks.map((tick) => (
                        <div
                          key={tick.key}
                          style={{ insetInlineStart: `${tick.pct}%` }}
                          className="absolute top-0 bottom-0 border-s border-[#DFC9EC]/60 pointer-events-none"
                        />
                      ))}
                      {todayPct >= 0 && todayPct <= 100 && (
                        <div
                          style={{ insetInlineStart: `${todayPct}%` }}
                          className="absolute top-0 bottom-0 border-s border-[#D83A52]/75 z-10 pointer-events-none"
                        />
                      )}

                      <div
                        style={{
                          insetInlineStart: `${startPct}%`,
                          width: `${Math.min(100 - startPct, widthPct)}%`,
                        }}
                        className="relative h-3 rounded-full bg-[#231F20]/20 overflow-hidden"
                      >
                        <div
                          className="h-full bg-[#0068B3] rounded-full"
                          style={{ width: `${row.avgProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              }

              const ms = row.milestone;
              const startMs = parseUtcDate(ms.startDate);
              const endMs = parseUtcDate(ms.endDate);
              const startPct = Math.max(0, ((startMs - minMs) / totalSpan) * 100);
              const widthPct = Math.max(3, ((endMs - startMs) / totalSpan) * 100);
              const duration = diffDays(startMs, endMs);
              const palette = getBarPalette(ms);
              const isHovered = hoveredId === ms.id;

              return (
                <div
                  key={ms.id}
                  onMouseEnter={() => setHoveredId(ms.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`grid grid-cols-[300px_1fr] transition-colors ${
                    isHovered ? 'bg-[#FAF6FD]' : 'hover:bg-[#FAF6FD]'
                  }`}
                >
                  <div className="py-2.5 px-4 border-e border-[#DFC9EC] flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#5E466E]">
                        <span className="font-mono-data text-[#231F20] font-medium">
                          {ms.wbsCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{ms.phase[lang]}</span>
                        {ms.isCritical && (
                          <AlertTriangle
                            className="w-3 h-3 text-[#D83A52] shrink-0"
                            aria-label={t.common.criticalPath}
                          />
                        )}
                      </div>
                      <div className="text-xs font-medium text-[#231F20] truncate mt-0.5">
                        {ms.title[lang]}
                      </div>
                    </div>
                    <span className="font-mono-data tabular-nums text-xs font-semibold text-[#231F20] shrink-0">
                      {ms.progress}%
                    </span>
                  </div>

                  <div className="relative py-2.5 flex items-center">
                    {ticks.map((tick) => (
                      <div
                        key={tick.key}
                        style={{ insetInlineStart: `${tick.pct}%` }}
                        className="absolute top-0 bottom-0 border-s border-[#DFC9EC]/60 pointer-events-none"
                      />
                    ))}
                    {todayPct >= 0 && todayPct <= 100 && (
                      <div
                        style={{ insetInlineStart: `${todayPct}%` }}
                        className="absolute top-0 bottom-0 border-s border-[#D83A52]/75 z-10 pointer-events-none"
                      />
                    )}

                    <div
                      style={{
                        insetInlineStart: `${startPct}%`,
                        width: `${Math.min(100 - startPct, widthPct)}%`,
                      }}
                      title={`${ms.wbsCode} · ${ms.title[lang]} (${ms.startDate} → ${ms.endDate}, ${ms.progress}%)`}
                      className={`relative h-5 rounded-[3px] overflow-hidden ${palette.track} transition-transform duration-150`}
                    >
                      <div
                        className={`h-full ${palette.fill}`}
                        style={{ width: `${ms.progress}%` }}
                      />
                      <span
                        className={`absolute inset-y-0 start-1.5 flex items-center text-[10px] font-mono-data font-medium whitespace-nowrap ${
                          ms.progress > 38 ? 'text-white' : 'text-[#231F20]'
                        }`}
                      >
                        {duration}
                        {t.schedule.daysUnit}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Hover Detail Footer */}
      <div className="px-5 py-2.5 border-t border-[#DFC9EC] bg-[#FAF6FD] flex flex-wrap items-center justify-between gap-3 text-xs min-h-[40px]">
        {hoveredMilestone ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-mono-data font-semibold text-[#0068B3]">
              {hoveredMilestone.wbsCode}
            </span>
            <span className="font-medium text-[#231F20]">
              {hoveredMilestone.title[lang]}
            </span>
            <span className="font-mono-data text-[#5E466E] inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#5E466E]" aria-hidden="true" />
              {hoveredMilestone.startDate} → {hoveredMilestone.endDate}
            </span>
            <StatusIndicator status={hoveredMilestone.status} lang={lang} />
          </div>
        ) : (
          <span className="text-[#5E466E]">
            {isAr
              ? 'مرر المؤشر فوق أي شريط في المخطط لمعاينة تفاصيل المعلم الزمني.'
              : 'Hover over any timeline bar to inspect baseline dates, duration, and milestone status.'}
          </span>
        )}
        <span className="font-mono-data text-[#5E466E] tabular-nums">
          {visibleMilestones.length} {t.schedule.summaryTotal}
        </span>
      </div>
    </div>
  );
}
