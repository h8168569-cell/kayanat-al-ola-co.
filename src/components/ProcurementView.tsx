import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  Plus,
  Search,
  ShoppingCart,
  Truck,
  X,
} from 'lucide-react';
import {
  Language,
  ProcurementCategory,
  ProcurementOrder,
  ProcurementStatus,
  Project,
} from '../types';
import { translations } from '../i18n';
import { EmptyState } from './EmptyState';

interface ProcurementViewProps {
  lang: Language;
  projects: Project[];
  orders: ProcurementOrder[];
  canManageProcurement: boolean;
  onCreateOrder: (order: ProcurementOrder) => Promise<void> | void;
  onUpdateStatus: (
    order: ProcurementOrder,
    status: ProcurementStatus
  ) => Promise<void> | void;
}

const STAGE_ORDER: ProcurementStatus[] = [
  'requested',
  'rfq_sent',
  'po_issued',
  'in_transit',
  'delivered',
];

export function ProcurementView({
  lang,
  projects,
  orders,
  canManageProcurement,
  onCreateOrder,
  onUpdateStatus,
}: ProcurementViewProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProcurementStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProcurementCategory>('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [projectId, setProjectId] = useState(projects[0]?.id || 'company_hq');
  const [poNo, setPoNo] = useState('');
  const [itemEn, setItemEn] = useState('');
  const [itemAr, setItemAr] = useState('');
  const [vendorEn, setVendorEn] = useState('');
  const [vendorAr, setVendorAr] = useState('');
  const [category, setCategory] = useState<ProcurementCategory>('materials');
  const [amountSar, setAmountSar] = useState('');
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expectedDelivery, setExpectedDelivery] = useState(() =>
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<ProcurementStatus>('requested');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesProject = projectFilter === 'all' || item.projectId === projectFilter;
      const matchesSearch =
        !q ||
        item.poNo.toLowerCase().includes(q) ||
        item.itemTitle.en.toLowerCase().includes(q) ||
        item.itemTitle.ar.toLowerCase().includes(q) ||
        item.vendor.en.toLowerCase().includes(q) ||
        item.vendor.ar.toLowerCase().includes(q);
      return matchesStatus && matchesCat && matchesProject && matchesSearch;
    });
  }, [orders, search, statusFilter, categoryFilter, projectFilter]);

  const totalCommitted = orders.reduce((s, o) => s + (Number(o.amountSar) || 0), 0);
  const activeRfqs = orders.filter(
    (o) => o.status === 'requested' || o.status === 'rfq_sent'
  ).length;
  const inTransitCount = orders.filter(
    (o) => o.status === 'po_issued' || o.status === 'in_transit'
  ).length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  const formatSar = (val: number) =>
    `${new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US').format(Math.round(val))} ${t.common.sarCurrency}`;

  const getStatusClass = (st: ProcurementStatus) => {
    switch (st) {
      case 'delivered':
        return 'bg-[#00854D] text-white';
      case 'in_transit':
        return 'bg-[#6F358E] text-white';
      case 'po_issued':
        return 'bg-[#0068B3] text-white';
      case 'rfq_sent':
        return 'bg-[#F29B1E] text-[#2E143D]';
      case 'requested':
        return 'bg-[#5E466E] text-white';
    }
  };

  const handleStageUpdate = async (
    order: ProcurementOrder,
    nextStatus: ProcurementStatus
  ) => {
    if (!canManageProcurement || updatingId) return;
    setUpdatingId(order.id);
    try {
      await onUpdateStatus(order, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = ['PO Ref', 'Project', 'Category', 'Item', 'Vendor', 'Amount SAR', 'Order Date', 'Expected', 'Status'];
    const lines = [
      headers.join(','),
      ...filtered.map((item) => {
        const prj = projectMap.get(item.projectId);
        return [
          `"${item.poNo}"`,
          `"${prj ? prj.code : item.projectId}"`,
          `"${t.procurement.categories[item.category]}"`,
          `"${item.itemTitle[lang].replace(/"/g, '""')}"`,
          `"${item.vendor[lang].replace(/"/g, '""')}"`,
          item.amountSar,
          `"${item.orderDate}"`,
          `"${item.expectedDelivery}"`,
          `"${t.procurement.statuses[item.status]}"`,
        ].join(',');
      }),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kayanat-procurement-${lang}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemEn.trim() || !vendorEn.trim() || submitting) return;
    setSubmitting(true);
    const effectiveProjectId =
      projects.length === 1
        ? projects[0].id
        : projectId || projects[0]?.id || 'company_hq';
    const order: ProcurementOrder = {
      id: `po_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      projectId: effectiveProjectId,
      poNo: poNo.trim() || `PO-KYN-${String(orders.length + 201)}`,
      itemTitle: {
        en: itemEn.trim(),
        ar: itemAr.trim() || itemEn.trim(),
      },
      vendor: {
        en: vendorEn.trim(),
        ar: vendorAr.trim() || vendorEn.trim(),
      },
      category,
      amountSar: Math.max(0, Number(amountSar) || 0),
      orderDate,
      expectedDelivery,
      status,
      remarks: {
        en: remarks.trim() || 'Logged via Kayanat Procurement Portal.',
        ar: remarks.trim() || 'مسجل عبر بوابة المشتريات والتوريد في كيانات.',
      },
    };
    try {
      await onCreateOrder(order);
      setModalOpen(false);
      setPoNo('');
      setItemEn('');
      setItemAr('');
      setVendorEn('');
      setVendorAr('');
      setAmountSar('');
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
              {t.procurement.title}
            </h1>
            <p className="mt-1 text-sm text-[#5E466E]">{t.procurement.subtitle}</p>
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

            {canManageProcurement && (
              <button
                type="button"
                onClick={() => {
                  setProjectId(projects[0]?.id || 'company_hq');
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors duration-150 ease-architectural whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.procurement.newOrder}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-t border-[#DFC9EC] pt-2">
          <div className="flex items-center gap-5 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold text-[#0068B3] border-b-2 border-[#0068B3] whitespace-nowrap">
              <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAr ? 'سجل أوامر الشراء' : 'Purchase Orders Board'}</span>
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
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'all' | ProcurementCategory)
              }
              aria-label={t.procurement.colCategory}
              className="px-2.5 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
            >
              <option value="all">{t.common.allCategories}</option>
              <option value="materials">{t.procurement.categories.materials}</option>
              <option value="equipment">{t.procurement.categories.equipment}</option>
              <option value="subcontract">{t.procurement.categories.subcontract}</option>
              <option value="services">{t.procurement.categories.services}</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ProcurementStatus)}
              aria-label={t.common.status}
              className="px-2.5 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
            >
              <option value="all">{t.common.allStatuses}</option>
              {STAGE_ORDER.map((st) => (
                <option key={st} value={st}>
                  {t.procurement.statuses[st]}
                </option>
              ))}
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

      {!canManageProcurement && (
        <div className="bg-white border border-[#DFC9EC] rounded-lg px-4 py-2.5 text-xs text-[#5E466E] flex items-center gap-2">
          <Truck className="w-4 h-4 text-[#0068B3] shrink-0" aria-hidden="true" />
          <span>{t.procurement.readOnlyNote}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">{t.procurement.kpiTotalValue}</div>
          <div className="mt-2 text-xl font-bold text-[#231F20] font-mono-data tabular-nums">
            {formatSar(totalCommitted)}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">{t.procurement.kpiActiveRfqs}</div>
          <div className="mt-2 text-xl font-bold text-[#965400] font-mono-data tabular-nums">
            {activeRfqs}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">{t.procurement.kpiInTransit}</div>
          <div className="mt-2 text-xl font-bold text-[#0068B3] font-mono-data tabular-nums">
            {inTransitCount}
          </div>
        </div>
        <div className="bg-white border border-[#DFC9EC] rounded-lg p-4 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
          <div className="text-xs font-medium text-[#5E466E]">{t.procurement.kpiDelivered}</div>
          <div className="mt-2 text-xl font-bold text-[#00854D] font-mono-data tabular-nums">
            {deliveredCount}
          </div>
        </div>
      </div>

      {/* Procurement Orders Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          lang={lang}
          onReset={() => {
            setSearch('');
            setStatusFilter('all');
            setCategoryFilter('all');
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
                    {t.procurement.colPoNo}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                    {t.procurement.colItem}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.project}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.procurement.colCategory}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                    {t.procurement.colVendor}
                  </th>
                  <th className="py-2.5 px-4 text-end border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.procurement.colAmount}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.procurement.colExpected}
                  </th>
                  <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.status}
                  </th>
                  {canManageProcurement && (
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.common.actions}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFC9EC] text-sm">
                {filtered.map((order) => {
                  const prj = projectMap.get(order.projectId);
                  const isBusy = updatingId === order.id;
                  const stageIdx = STAGE_ORDER.indexOf(order.status);
                  const nextStage =
                    stageIdx >= 0 && stageIdx < STAGE_ORDER.length - 1
                      ? STAGE_ORDER[stageIdx + 1]
                      : null;

                  return (
                    <tr key={order.id} className="hover:bg-[#FAF6FD] transition-colors">
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                        {order.poNo}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] min-w-[210px]">
                        <div className="font-semibold text-[#231F20] text-xs">
                          {order.itemTitle[lang]}
                        </div>
                        <div className="text-[11px] text-[#5E466E] line-clamp-1 mt-0.5">
                          {order.remarks[lang]}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] font-mono-data text-xs text-[#5E466E] whitespace-nowrap">
                        {prj ? prj.code : 'HQ'}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {t.procurement.categories[order.category]}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] min-w-[160px]">
                        {order.vendor[lang]}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-end font-mono-data tabular-nums text-xs font-semibold text-[#231F20] whitespace-nowrap">
                        {new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US').format(order.amountSar)}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] font-mono-data text-xs text-[#5E466E] whitespace-nowrap">
                        {order.expectedDelivery}
                      </td>
                      <td className="p-1 border-e border-[#DFC9EC] min-w-[136px] whitespace-nowrap">
                        {canManageProcurement ? (
                          <select
                            disabled={isBusy}
                            value={order.status}
                            aria-label={t.common.status}
                            onChange={(e) =>
                              void handleStageUpdate(order, e.target.value as ProcurementStatus)
                            }
                            className={`w-full h-8 px-2 text-xs font-medium rounded-[3px] text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0068B3] ${getStatusClass(
                              order.status
                            )}`}
                          >
                            {STAGE_ORDER.map((st) => (
                              <option key={st} value={st} className="bg-white text-[#231F20]">
                                {t.procurement.statuses[st]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div
                            className={`w-full h-8 px-2.5 flex items-center justify-center text-xs font-medium rounded-[3px] ${getStatusClass(
                              order.status
                            )}`}
                          >
                            {t.procurement.statuses[order.status]}
                          </div>
                        )}
                      </td>
                      {canManageProcurement && (
                        <td className="py-2.5 px-4 text-end whitespace-nowrap">
                          {nextStage && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleStageUpdate(order, nextStage)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0068B3] bg-[#E2F0FA]/50 hover:bg-[#E2F0FA] rounded-[4px] transition-colors"
                            >
                              <span>{t.procurement.statuses[nextStage]}</span>
                              <ArrowRight className="w-3 h-3" aria-hidden="true" />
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

      {/* Create PO / RFQ Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E143D]/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="procurement-modal-title"
        >
          <div className="w-full max-w-xl bg-white border border-[#DFC9EC] rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DFC9EC]">
              <div>
                <h2 id="procurement-modal-title" className="text-base font-bold text-[#231F20]">
                  {t.procurement.modalTitle}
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
                    {t.procurement.fieldPoNo}
                  </label>
                  <input
                    type="text"
                    placeholder="PO-KYN-206"
                    value={poNo}
                    onChange={(e) => setPoNo(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.procurement.colCategory}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProcurementCategory)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  >
                    <option value="materials">{t.procurement.categories.materials}</option>
                    <option value="equipment">{t.procurement.categories.equipment}</option>
                    <option value="subcontract">{t.procurement.categories.subcontract}</option>
                    <option value="services">{t.procurement.categories.services}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.procurement.fieldItemEn} *
                  </label>
                  <input
                    type="text"
                    required
                    value={itemEn}
                    onChange={(e) => setItemEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.procurement.fieldItemAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={itemAr}
                    onChange={(e) => setItemAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.procurement.fieldVendorEn} *
                  </label>
                  <input
                    type="text"
                    required
                    value={vendorEn}
                    onChange={(e) => setVendorEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.procurement.fieldVendorAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={vendorAr}
                    onChange={(e) => setVendorAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.procurement.fieldAmount} *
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
                    {t.procurement.fieldOrderDate}
                  </label>
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.procurement.fieldExpectedDate}
                  </label>
                  <input
                    type="date"
                    value={expectedDelivery}
                    onChange={(e) => setExpectedDelivery(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.common.status}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProcurementStatus)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                  >
                    {STAGE_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {t.procurement.statuses[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.procurement.fieldRemarks}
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
