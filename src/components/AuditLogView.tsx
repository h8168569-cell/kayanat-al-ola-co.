import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  CheckCircle2,
  Download,
  FilePlus2,
  History,
  Landmark,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  UserCheck,
} from 'lucide-react';
import { AuditActionType, AuditEntityType, AuditLogEntry, Language } from '../types';
import { translations } from '../i18n';
import { EmptyState } from './EmptyState';

interface AuditLogViewProps {
  lang: Language;
  logs: AuditLogEntry[];
}

function getMillis(entry: AuditLogEntry): number {
  const created = entry.createdAt as { toMillis?: () => number } | undefined;
  if (created && typeof created.toMillis === 'function') {
    return created.toMillis();
  }
  const parsed = Date.parse(entry.timestampIso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatTimestamp(iso: string, millis: number, lang: Language): string {
  const dateObj = millis > 0 ? new Date(millis) : new Date(iso);
  if (Number.isNaN(dateObj.getTime())) return iso;
  return dateObj.toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function AuditLogView({ lang, logs }: AuditLogViewProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState<'all' | AuditEntityType>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const sortedAndFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...logs]
      .filter((entry) => {
        const matchesEntity = entityFilter === 'all' || entry.entityType === entityFilter;
        const matchesSearch =
          !q ||
          entry.entityRef.toLowerCase().includes(q) ||
          entry.actorName.toLowerCase().includes(q) ||
          entry.actorEmail.toLowerCase().includes(q) ||
          entry.summary.en.toLowerCase().includes(q) ||
          entry.summary.ar.toLowerCase().includes(q);
        return matchesEntity && matchesSearch;
      })
      .sort((a, b) => {
        const diff = getMillis(a) - getMillis(b);
        return sortOrder === 'desc' ? -diff : diff;
      });
  }, [logs, search, entityFilter, sortOrder]);

  const entityTabs: ('all' | AuditEntityType)[] = [
    'all',
    'project',
    'wir',
    'mir',
    'submittal',
    'drawing',
    'task',
    'accounts',
    'procurement',
    'document',
    'attachment',
    'note',
    'member',
    'user_access',
  ];

  const getActionVisual = (action: AuditActionType) => {
    switch (action) {
      case 'project_created':
      case 'wir_created':
      case 'mir_created':
      case 'task_created':
      case 'document_added':
        return {
          textClass: 'text-[#0068B3]',
          icon: <FilePlus2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'project_updated':
      case 'wir_updated':
      case 'mir_updated':
      case 'approval_updated':
      case 'task_updated':
        return {
          textClass: 'text-[#00854D]',
          icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'account_created':
      case 'account_updated':
        return {
          textClass: 'text-[#00854D]',
          icon: <Landmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'procurement_created':
      case 'procurement_updated':
        return {
          textClass: 'text-[#0068B3]',
          icon: <ShoppingCart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'attendance_logged':
      case 'attendance_updated':
        return {
          textClass: 'text-[#6F358E]',
          icon: <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'project_deleted':
      case 'wir_deleted':
      case 'mir_deleted':
      case 'task_deleted':
      case 'member_removed':
        return {
          textClass: 'text-[#D83A52]',
          icon: <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'attachment_added':
        return {
          textClass: 'text-[#6F358E]',
          icon: <Paperclip className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'note_posted':
        return {
          textClass: 'text-[#965400]',
          icon: <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'permission_updated':
        return {
          textClass: 'text-[#00528E]',
          icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'member_added':
      case 'member_updated':
      case 'member_toggled':
        return {
          textClass: 'text-[#0068B3]',
          icon: <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'workspace_initialized':
      default:
        return {
          textClass: 'text-[#5E466E]',
          icon: <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
    }
  };

  const handleExportCsv = () => {
    const headers = ['Timestamp', 'User', 'Email', 'Action', 'Module', 'Reference', 'Details'];
    const lines = [
      headers.join(','),
      ...sortedAndFiltered.map((entry) =>
        [
          `"${formatTimestamp(entry.timestampIso, getMillis(entry), lang)}"`,
          `"${entry.actorName.replace(/"/g, '""')}"`,
          `"${entry.actorEmail.replace(/"/g, '""')}"`,
          `"${t.auditLog.actions[entry.action]}"`,
          `"${t.auditLog.entities[entry.entityType]}"`,
          `"${entry.entityRef.replace(/"/g, '""')}"`,
          `"${entry.summary[lang].replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kayanat-activity-log-${lang}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const engineeringEventsCount = logs.filter((l) =>
    ['project', 'wir', 'mir', 'submittal', 'drawing', 'task'].includes(l.entityType)
  ).length;
  const financeProcurementEventsCount = logs.filter((l) =>
    ['accounts', 'procurement'].includes(l.entityType)
  ).length;
  const teamGovernanceEventsCount = logs.filter((l) =>
    ['member', 'user_access', 'document', 'attachment', 'note'].includes(l.entityType)
  ).length;

  return (
    <div className="space-y-5">
      {/* Monday Board Header */}
      <div className="bg-white border border-[#DFC9EC] rounded-lg px-6 pt-5 pb-0 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <div className="text-xs font-semibold text-[#0068B3] mb-1">
              {isAr ? 'صلاحية حصرية: مدير المشاريع والرئيس التنفيذي' : 'Executive Oversight · Projects Manager & CEO'}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#231F20] tracking-tight">
              {t.auditLog.title}
            </h1>
            <p className="mt-1 text-sm text-[#5E466E]">{t.auditLog.subtitle}</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] transition-colors whitespace-nowrap"
            >
              <ArrowDownUp className="w-3.5 h-3.5 text-[#5E466E]" aria-hidden="true" />
              <span>{sortOrder === 'desc' ? t.auditLog.newestFirst : t.auditLog.oldestFirst}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={sortedAndFiltered.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-50 rounded-[4px] transition-colors duration-150 ease-architectural whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.actions.exportCsv}</span>
            </button>
          </div>
        </div>

        {/* Underlined Board View Tab + Entity Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-t border-[#DFC9EC] pt-2">
          <div className="flex items-center gap-4 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold text-[#0068B3] border-b-2 border-[#0068B3] whitespace-nowrap">
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {sortedAndFiltered.length} {t.auditLog.totalEvents}
              </span>
            </span>

            <div className="flex items-center gap-1 py-1">
              {entityTabs.map((ent) => (
                <button
                  key={ent}
                  type="button"
                  onClick={() => setEntityFilter(ent)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap ${
                    entityFilter === ent
                      ? 'bg-[#E2F0FA]/70 text-[#0068B3]'
                      : 'text-[#5E466E] hover:bg-[#FAF6FD] hover:text-[#231F20]'
                  }`}
                >
                  {ent === 'all' ? t.auditLog.allEvents : t.auditLog.entities[ent]}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full xl:w-72 pb-2 xl:pb-1">
            <Search
              className="w-4 h-4 text-[#5E466E] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              className="w-full ps-9 pe-3 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
            />
          </div>
        </div>
      </div>

      {/* PM & CEO Governance Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">
            {isAr ? 'إجمالي أحداث الحوكمة' : 'Total Governance Events'}
          </div>
          <div className="mt-2 text-2xl font-bold text-[#231F20] font-mono-data tabular-nums">
            {logs.length}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">
            {isAr ? 'المشاريع والاعتمادات الهندسية' : 'Projects & Engineering QA'}
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0068B3] font-mono-data tabular-nums">
            {engineeringEventsCount}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">
            {isAr ? 'الحسابات والمشتريات' : 'Accounts & Procurement'}
          </div>
          <div className="mt-2 text-2xl font-bold text-[#00854D] font-mono-data tabular-nums">
            {financeProcurementEventsCount}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">
            {isAr ? 'الفريق، الوثائق والصلاحيات' : 'Team, Docs & Governance'}
          </div>
          <div className="mt-2 text-2xl font-bold text-[#6F358E] font-mono-data tabular-nums">
            {teamGovernanceEventsCount}
          </div>
        </div>
      </div>

      {/* Chronological Table */}
      {sortedAndFiltered.length === 0 ? (
        <EmptyState
          lang={lang}
          onReset={() => {
            setSearch('');
            setEntityFilter('all');
          }}
        />
      ) : (
        <div className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.auditLog.colTimestamp}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.auditLog.colActor}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.auditLog.colAction}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.auditLog.colEntity}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.auditLog.colReference}
                  </th>
                  <th className="py-2.5 px-4 text-start">{t.auditLog.colSummary}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFC9EC] text-sm">
                {sortedAndFiltered.map((entry) => {
                  const millis = getMillis(entry);
                  const visual = getActionVisual(entry.action);
                  return (
                    <tr key={entry.id} className="hover:bg-[#FAF6FD] transition-colors">
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] font-mono-data text-xs text-[#5E466E] whitespace-nowrap">
                        {formatTimestamp(entry.timestampIso, millis, lang)}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] min-w-[180px]">
                        <div className="text-xs font-semibold text-[#231F20]">
                          {entry.actorName}
                        </div>
                        <div className="text-[11px] font-mono-data text-[#5E466E]">
                          {entry.actorEmail}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${visual.textClass}`}
                        >
                          {visual.icon}
                          <span>{t.auditLog.actions[entry.action]}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {t.auditLog.entities[entry.entityType]}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                        {entry.entityRef}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#231F20] min-w-[260px]">
                        {entry.summary[lang]}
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
