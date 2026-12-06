import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Landmark,
  Plus,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import {
  AccountEntry,
  AccountEntryStatus,
  AccountEntryType,
  Language,
  Project,
} from '../types';
import { translations } from '../i18n';
import { EmptyState } from './EmptyState';

interface AccountsViewProps {
  lang: Language;
  projects: Project[];
  entries: AccountEntry[];
  canManageAccounts: boolean;
  onCreateEntry: (entry: AccountEntry) => Promise<void> | void;
  onUpdateStatus: (
    entry: AccountEntry,
    status: AccountEntryStatus,
    paidSar?: number
  ) => Promise<void> | void;
}

export function AccountsView({
  lang,
  projects,
  entries,
  canManageAccounts,
  onCreateEntry,
  onUpdateStatus,
}: AccountsViewProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountEntryStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | AccountEntryType>('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [projectId, setProjectId] = useState(projects[0]?.id || 'company_hq');
  const [refNo, setRefNo] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [entryType, setEntryType] = useState<AccountEntryType>('ipc');
  const [partyEn, setPartyEn] = useState('');
  const [partyAr, setPartyAr] = useState('');
  const [amountSar, setAmountSar] = useState('');
  const [paidSar, setPaidSar] = useState('0');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<AccountEntryStatus>('pending');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesType = typeFilter === 'all' || item.entryType === typeFilter;
      const matchesProject = projectFilter === 'all' || item.projectId === projectFilter;
      const matchesSearch =
        !q ||
        item.refNo.toLowerCase().includes(q) ||
        item.title.en.toLowerCase().includes(q) ||
        item.title.ar.toLowerCase().includes(q) ||
        item.party.en.toLowerCase().includes(q) ||
        item.party.ar.toLowerCase().includes(q);
      return matchesStatus && matchesType && matchesProject && matchesSearch;
    });
  }, [entries, search, statusFilter, typeFilter, projectFilter]);

  const totalAmount = entries.reduce((sum, e) => sum + (Number(e.amountSar) || 0), 0);
  const totalPaid = entries.reduce((sum, e) => sum + (Number(e.paidSar) || 0), 0);
  const totalPending = Math.max(0, totalAmount - totalPaid);
  const overdueCount = entries.filter((e) => e.status === 'overdue').length;

  const formatSar = (val: number) =>
    `${new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US').format(Math.round(val))} ${t.common.sarCurrency}`;

  const getStatusClass = (st: AccountEntryStatus) => {
    switch (st) {
      case 'paid':
        return 'bg-[#00854D] text-white';
      case 'approved':
        return 'bg-[#0068B3] text-white';
      case 'pending':
        return 'bg-[#F29B1E] text-[#2E143D]';
      case 'overdue':
        return 'bg-[#D83A52] text-white';
    }
  };

  const handleStatusChange = async (
    entry: AccountEntry,
    nextStatus: AccountEntryStatus
  ) => {
    if (!canManageAccounts || updatingId) return;
    setUpdatingId(entry.id);
    try {
      await onUpdateStatus(
        entry,
        nextStatus,
        nextStatus === 'paid' ? entry.amountSar : entry.paidSar
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Ref', 'Project', 'Type', 'Title', 'Party', 'Amount SAR', 'Paid SAR', 'Due Date', 'Status'];
    const lines = [
      headers.join(','),
      ...filtered.map((item) => {
        const prj = projectMap.get(item.projectId);
        return [
          `"${item.refNo}"`,
          `"${prj ? prj.code : item.projectId}"`,
          `"${t.accounts.types[item.entryType]}"`,
          `"${item.title[lang].replace(/"/g, '""')}"`,
          `"${item.party[lang].replace(/"/g, '""')}"`,
          item.amountSar,
          item.paidSar,
          `"${item.dueDate}"`,
          `"${t.accounts.statuses[item.status]}"`,
        ].join(',');
      }),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kayanat-accounts-${lang}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !partyEn.trim() || submitting) return;
    setSubmitting(true);
    const numericAmount = Math.max(0, Number(amountSar) || 0);
    const numericPaid =
      status === 'paid'
        ? numericAmount
        : Math.min(numericAmount, Math.max(0, Number(paidSar) || 0));
    const effectiveProjectId =
      projects.length === 1
        ? projects[0].id
        : projectId || projects[0]?.id || 'company_hq';
    const entry: AccountEntry = {
      id: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      projectId: effectiveProjectId,
      refNo: refNo.trim() || `ACC-${String(entries.length + 101)}`,
      title: {
        en: titleEn.trim(),
        ar: titleAr.trim() || titleEn.trim(),
      },
      entryType,
      party: {
        en: partyEn.trim(),
        ar: partyAr.trim() || partyEn.trim(),
      },
      amountSar: numericAmount,
      paidSar: numericPaid,
      dueDate,
      status,
      remarks: {
        en: remarks.trim() || 'Recorded via Kayanat Accounts Portal.',
        ar: remarks.trim() || 'مسجل عبر بوابة الحسابات والمالية في كيانات.',
      },
    };
    try {
      await onCreateEntry(entry);
      setModalOpen(false);
      setRefNo('');
      setTitleEn('');
      setTitleAr('');
      setPartyEn('');
      setPartyAr('');
      setAmountSar('');
      setPaidSar('0');
      setRemarks('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Monday Board Header */}
      <div className="bg-white border border-[#DFC9EC] rounded-lg px-6 pt-5 pb-0 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#231F20] tracking-tight">
              {t.accounts.title}
            </h1>
            <p className="mt-1 text-sm text-[#5E466E]">{t.accounts.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] disabled:opacity-50 rounded-[4px] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#5E466E]" aria-hidden="true" />
              <span>{t.actions.exportCsv}</span>
            </button>

            {canManageAccounts && (
              <button
                type="button"
                onClick={() => {
                  setProjectId(projects[0]?.id || 'company_hq');
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors duration-150 ease-architectural whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.accounts.newEntry}</span>
              </button>
            )}
          </div>
        </div>

        {/* Underlined View Tab + Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-t border-[#DFC9EC] pt-2">
          <div className="flex items-center gap-5 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold text-[#0068B3] border-b-2 border-[#0068B3] whitespace-nowrap">
              <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAr ? 'دفتر الحسابات والمستخلصات' : 'Financial Ledger'}</span>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 pb-2 xl:pb-1">
            {projects.length > 1 && (
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                aria-label={t.common.project}
                className="px-2.5 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
              >
                <option value="all">{t.common.allProjects}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name[lang]}
                  </option>
                ))}
              </select>
            )}

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | AccountEntryType)}
              aria-label={t.accounts.colType}
              className="px-2.5 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
            >
              <option value="all">{t.common.allCategories}</option>
              <option value="ipc">{t.accounts.types.ipc}</option>
              <option value="invoice">{t.accounts.types.invoice}</option>
              <option value="expense">{t.accounts.types.expense}</option>
              <option value="budget">{t.accounts.types.budget}</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | AccountEntryStatus)}
              aria-label={t.common.status}
              className="px-2.5 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
            >
              <option value="all">{t.common.allStatuses}</option>
              <option value="paid">{t.accounts.statuses.paid}</option>
              <option value="approved">{t.accounts.statuses.approved}</option>
              <option value="pending">{t.accounts.statuses.pending}</option>
              <option value="overdue">{t.accounts.statuses.overdue}</option>
            </select>

            <div className="relative sm:w-60">
              <Search
                className="w-4 h-4 text-[#5E466E] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.common.searchPlaceholder}
                className="w-full ps-9 pe-3 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
              />
            </div>
          </div>
        </div>
      </div>

      {!canManageAccounts && (
        <div className="bg-white border border-[#DFC9EC] rounded-lg px-4 py-2.5 text-xs text-[#5E466E] flex items-center gap-2">
          <Wallet className="w-4 h-4 text-[#0068B3] shrink-0" aria-hidden="true" />
          <span>{t.accounts.readOnlyNote}</span>
        </div>
      )}

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">{t.accounts.kpiTotalValue}</div>
          <div className="mt-2 text-xl font-bold text-[#231F20] font-mono-data tabular-nums">
            {formatSar(totalAmount)}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">{t.accounts.kpiPaidValue}</div>
          <div className="mt-2 text-xl font-bold text-[#00854D] font-mono-data tabular-nums">
            {formatSar(totalPaid)}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">{t.accounts.kpiPendingValue}</div>
          <div className="mt-2 text-xl font-bold text-[#0068B3] font-mono-data tabular-nums">
            {formatSar(totalPending)}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">{t.accounts.kpiOverdueCount}</div>
          <div className="mt-2 text-xl font-bold text-[#D83A52] font-mono-data tabular-nums">
            {overdueCount}
          </div>
        </div>
      </div>

      {/* Accounts Table */}
      {filtered.length === 0 ? (
        <EmptyState
          lang={lang}
          onReset={() => {
            setSearch('');
            setStatusFilter('all');
            setTypeFilter('all');
            setProjectFilter('all');
          }}
        />
      ) : (
        <div className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.accounts.colRef}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                    {t.accounts.colTitle}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.project}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.accounts.colType}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                    {t.accounts.colParty}
                  </th>
                  <th className="py-2.5 px-4 text-end border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.accounts.colAmount}
                  </th>
                  <th className="py-2.5 px-4 text-end border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.accounts.colPaid}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.accounts.colDueDate}
                  </th>
                  <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.status}
                  </th>
                  {canManageAccounts && (
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.common.actions}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFC9EC] text-sm">
                {filtered.map((entry) => {
                  const prj = projectMap.get(entry.projectId);
                  const isBusy = updatingId === entry.id;
                  return (
                    <tr key={entry.id} className="hover:bg-[#FAF6FD] transition-colors">
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                        {entry.refNo}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] min-w-[210px]">
                        <div className="font-semibold text-[#231F20] text-xs">
                          {entry.title[lang]}
                        </div>
                        <div className="text-[11px] text-[#5E466E] line-clamp-1 mt-0.5">
                          {entry.remarks[lang]}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] font-mono-data text-xs text-[#5E466E] whitespace-nowrap">
                        {prj ? prj.code : 'HQ'}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {t.accounts.types[entry.entryType]}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] min-w-[160px]">
                        {entry.party[lang]}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-end font-mono-data tabular-nums text-xs font-semibold text-[#231F20] whitespace-nowrap">
                        {new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US').format(entry.amountSar)}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-end font-mono-data tabular-nums text-xs text-[#00854D] font-medium whitespace-nowrap">
                        {new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US').format(entry.paidSar)}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] font-mono-data text-xs text-[#5E466E] whitespace-nowrap">
                        {entry.dueDate}
                      </td>
                      <td className="p-1 border-e border-[#DFC9EC] min-w-[130px] whitespace-nowrap">
                        {canManageAccounts ? (
                          <select
                            disabled={isBusy}
                            value={entry.status}
                            aria-label={t.common.status}
                            onChange={(e) =>
                              void handleStatusChange(entry, e.target.value as AccountEntryStatus)
                            }
                            className={`w-full h-8 px-2 text-xs font-medium rounded-[3px] text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0068B3] ${getStatusClass(
                              entry.status
                            )}`}
                          >
                            <option value="paid" className="bg-white text-[#231F20]">
                              {t.accounts.statuses.paid}
                            </option>
                            <option value="approved" className="bg-white text-[#231F20]">
                              {t.accounts.statuses.approved}
                            </option>
                            <option value="pending" className="bg-white text-[#231F20]">
                              {t.accounts.statuses.pending}
                            </option>
                            <option value="overdue" className="bg-white text-[#231F20]">
                              {t.accounts.statuses.overdue}
                            </option>
                          </select>
                        ) : (
                          <div
                            className={`w-full h-8 px-2.5 flex items-center justify-center text-xs font-medium rounded-[3px] ${getStatusClass(
                              entry.status
                            )}`}
                          >
                            {t.accounts.statuses[entry.status]}
                          </div>
                        )}
                      </td>
                      {canManageAccounts && (
                        <td className="py-2.5 px-4 text-end whitespace-nowrap">
                          {entry.status !== 'paid' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleStatusChange(entry, 'paid')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#00854D] bg-[#D5F5E3] hover:bg-[#BCEAD0] rounded-[4px] transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.accounts.markPaid}</span>
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal for Creating Financial Entry */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E143D]/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="accounts-modal-title"
        >
          <div className="w-full max-w-xl bg-white border border-[#DFC9EC] rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DFC9EC]">
              <div>
                <h2 id="accounts-modal-title" className="text-base font-bold text-[#231F20]">
                  {t.accounts.modalTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#5E466E]">{t.common.prototypeMemoryNote}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t.actions.close}
                className="p-1.5 text-[#5E466E] hover:text-[#231F20] hover:bg-[#FAF6FD] rounded-[4px]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.common.project}
                  </label>
                  <select
                    value={projects.length === 1 ? projects[0].id : projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  >
                    {projects.length !== 1 && <option value="company_hq">KYN-HQ</option>}
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.accounts.fieldRefNo}
                  </label>
                  <input
                    type="text"
                    placeholder="IPC-KYN-009"
                    value={refNo}
                    onChange={(e) => setRefNo(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.accounts.colType}
                  </label>
                  <select
                    value={entryType}
                    onChange={(e) => setEntryType(e.target.value as AccountEntryType)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  >
                    <option value="ipc">{t.accounts.types.ipc}</option>
                    <option value="invoice">{t.accounts.types.invoice}</option>
                    <option value="expense">{t.accounts.types.expense}</option>
                    <option value="budget">{t.accounts.types.budget}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.accounts.fieldTitleEn} *
                  </label>
                  <input
                    type="text"
                    required
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.accounts.fieldTitleAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.accounts.fieldPartyEn} *
                  </label>
                  <input
                    type="text"
                    required
                    value={partyEn}
                    onChange={(e) => setPartyEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.accounts.fieldPartyAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={partyAr}
                    onChange={(e) => setPartyAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.accounts.fieldAmount} *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={amountSar}
                    onChange={(e) => setAmountSar(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.accounts.fieldPaid}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={paidSar}
                    onChange={(e) => setPaidSar(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.accounts.fieldDueDate}
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.common.status}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AccountEntryStatus)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  >
                    <option value="pending">{t.accounts.statuses.pending}</option>
                    <option value="approved">{t.accounts.statuses.approved}</option>
                    <option value="paid">{t.accounts.statuses.paid}</option>
                    <option value="overdue">{t.accounts.statuses.overdue}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.accounts.fieldRemarks}
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#DFC9EC]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px]"
                >
                  {t.actions.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-60 rounded-[4px]"
                >
                  {t.actions.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
