import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  Discipline,
  DrawingItem,
  Language,
  MIRItem,
  Project,
  SubmittalItem,
  WIRItem,
} from '../types';
import { translations } from '../i18n';
import { StatusIndicator } from './StatusIndicator';

interface ReportsViewProps {
  lang: Language;
  projects: Project[];
  wirs: WIRItem[];
  mirs: MIRItem[];
  submittals: SubmittalItem[];
  drawings: DrawingItem[];
}

export function ReportsView({
  lang,
  projects,
  wirs,
  mirs,
  submittals,
  drawings,
}: ReportsViewProps) {
  const t = translations[lang];
  const [exportNote, setExportNote] = useState(false);

  const countStats = <T extends { status: string }>(items: T[]) => {
    const approved = items.filter(
      (i) => i.status === 'approved' || i.status === 'approved_comments'
    ).length;
    const pending = items.filter((i) => i.status === 'under_review').length;
    const revision = items.filter(
      (i) => i.status === 'revise_resubmit' || i.status === 'rejected'
    ).length;
    const rate = items.length > 0 ? Math.round((approved / items.length) * 100) : 0;
    return { total: items.length, approved, pending, revision, rate };
  };

  const summaryRows = [
    { label: t.reports.totalWirs, ...countStats(wirs) },
    { label: t.reports.totalMirs, ...countStats(mirs) },
    { label: t.reports.totalSubmittals, ...countStats(submittals) },
    { label: t.reports.totalDrawings, ...countStats(drawings) },
  ];

  const disciplines: Discipline[] = ['structural', 'mep', 'architectural', 'civil', 'hse'];

  const disciplineStats = disciplines.map((disc) => {
    const items = [
      ...wirs.filter((w) => w.discipline === disc),
      ...drawings.filter((d) => d.discipline === disc),
    ];
    const approved = items.filter(
      (i) => i.status === 'approved' || i.status === 'approved_comments'
    ).length;
    const pct = items.length > 0 ? Math.round((approved / items.length) * 100) : 0;
    return { disc, total: items.length, approved, pct };
  });

  const handleExportCsv = () => {
    const headers = ['Project Code', 'Project Name', 'Location', 'Status', 'Progress (%)'];
    const lines = [
      headers.join(','),
      ...projects.map((p) =>
        [
          `"${p.code}"`,
          `"${p.name[lang].replace(/"/g, '""')}"`,
          `"${p.location[lang].replace(/"/g, '""')}"`,
          `"${t.statuses[p.status]}"`,
          p.progress,
        ].join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kayanat-pms-summary-${lang}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportNote(true);
    setTimeout(() => setExportNote(false), 3500);
  };

  const isAr = lang === 'ar';

  return (
    <div className="space-y-5">
      {/* Monday Board Header */}
      <div className="bg-white border border-[#DFC9EC] rounded-lg px-6 pt-5 pb-0 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#231F20] tracking-tight">
              {t.reports.title}
            </h1>
            <p className="mt-1 text-sm text-[#5E466E]">{t.reports.subtitle}</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[#5E466E]" aria-hidden="true" />
              <span>{t.actions.printSummary}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors duration-150 ease-architectural whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.actions.exportCsv}</span>
            </button>
          </div>
        </div>

        <div className="border-t border-[#DFC9EC] pt-1 flex items-center gap-5">
          <span className="inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold text-[#0068B3] border-b-2 border-[#0068B3]">
            {isAr ? 'لوحة التقارير والمؤشرات' : 'Executive Summary Board'}
          </span>
        </div>
      </div>

      {exportNote && (
        <div className="px-4 py-2.5 text-xs font-medium text-[#00854D] bg-[#E6F5EE] border border-[#00854D]/30 rounded-[4px]">
          {t.reports.exportSuccess}
        </div>
      )}

      {/* QA & Technical Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#DFC9EC] bg-white">
            <h2 className="text-sm font-bold text-[#231F20]">{t.reports.qaSummaryTitle}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                  <th className="py-2.5 px-5 text-start border-e border-[#DFC9EC]">
                    {t.common.discipline}
                  </th>
                  <th className="py-2.5 px-4 text-end border-e border-[#DFC9EC]">
                    {t.reports.approvedCount}
                  </th>
                  <th className="py-2.5 px-4 text-end border-e border-[#DFC9EC]">
                    {t.reports.pendingCount}
                  </th>
                  <th className="py-2.5 px-4 text-end border-e border-[#DFC9EC]">
                    {t.reports.revisionCount}
                  </th>
                  <th className="py-2.5 px-5 text-end">{t.reports.approvalRate}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFC9EC] text-sm">
                {summaryRows.map((row) => (
                  <tr key={row.label} className="hover:bg-[#FAF6FD] transition-colors">
                    <td className="py-3 px-5 border-e border-[#DFC9EC] font-semibold text-[#231F20]">
                      {row.label}
                    </td>
                    <td className="py-3 px-4 border-e border-[#DFC9EC] text-end font-mono-data tabular-nums text-xs font-semibold text-[#00854D]">
                      {row.approved}
                    </td>
                    <td className="py-3 px-4 border-e border-[#DFC9EC] text-end font-mono-data tabular-nums text-xs font-semibold text-[#0068B3]">
                      {row.pending}
                    </td>
                    <td className="py-3 px-4 border-e border-[#DFC9EC] text-end font-mono-data tabular-nums text-xs font-semibold text-[#6F358E]">
                      {row.revision}
                    </td>
                    <td className="py-3 px-5 text-end font-mono-data tabular-nums text-xs font-bold text-[#231F20]">
                      {row.rate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Discipline Compliance Breakdown */}
        <section className="lg:col-span-5 bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg p-5">
          <h2 className="text-sm font-bold text-[#231F20] mb-4">
            {t.reports.disciplineMatrixTitle}
          </h2>
          <div className="space-y-4">
            {disciplineStats.map((item) => (
              <div key={item.disc}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#231F20]">{t.disciplines[item.disc]}</span>
                  <span className="font-mono-data tabular-nums text-[#5E466E]">
                    {item.approved}/{item.total} ({item.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full bg-[#E6D6F0] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-[#0068B3] rounded-[2px] transition-all duration-200"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Contract Health Register */}
      <section className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#DFC9EC]">
          <h2 className="text-sm font-bold text-[#231F20]">{t.reports.projectHealthTitle}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                <th className="py-2.5 px-5 text-start border-e border-[#DFC9EC]">
                  {t.projects.colCode}
                </th>
                <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                  {t.projects.colName}
                </th>
                <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC]">
                  {t.common.status}
                </th>
                <th className="py-2.5 px-5 text-end">{t.projects.colProgress}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFC9EC] text-sm">
              {projects.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF6FD] transition-colors">
                  <td className="py-2.5 px-5 border-e border-[#DFC9EC] font-mono-data text-xs text-[#0068B3] font-semibold whitespace-nowrap">
                    {p.code}
                  </td>
                  <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-[#231F20] font-semibold">
                    {p.name[lang]}
                  </td>
                  <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                    <StatusIndicator status={p.status} lang={lang} variant="cell" />
                  </td>
                  <td className="py-2.5 px-5 text-end font-mono-data tabular-nums text-xs font-bold text-[#231F20] whitespace-nowrap">
                    {p.progress}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
