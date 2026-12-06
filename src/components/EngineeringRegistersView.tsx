import { useMemo, useState } from 'react';
import {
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
  ApprovalStatus,
  DrawingItem,
  Language,
  MIRItem,
  Project,
  RecordAttachment,
  RecordKind,
  RecordNote,
  SubmittalItem,
  WIRItem,
} from '../types';
import { translations } from '../i18n';
import { StatusIndicator } from './StatusIndicator';
import { EmptyState } from './EmptyState';
import { InspectableRecord, InspectOptions } from './DetailDrawer';

interface EngineeringRegistersViewProps {
  mode: 'wir' | 'mir' | 'submittals' | 'drawings';
  lang: Language;
  projects: Project[];
  activeProject?: Project | null;
  wirs: WIRItem[];
  mirs: MIRItem[];
  submittals: SubmittalItem[];
  drawings: DrawingItem[];
  attachments: RecordAttachment[];
  recordNotes: RecordNote[];
  isAdmin?: boolean;
  onInspect: (record: InspectableRecord, options?: InspectOptions) => void;
  onAddNew?: () => void;
  onEditWir?: (wir: WIRItem) => void;
  onEditMir?: (mir: MIRItem) => void;
  onDeleteWir?: (wir: WIRItem) => void;
  onDeleteMir?: (mir: MIRItem) => void;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Eng\.|م\.)\s*/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return ((parts[0]?.[0] || '') + (parts[parts.length - 1]?.[0] || '')).toUpperCase();
}

export function EngineeringRegistersView({
  mode,
  lang,
  projects,
  activeProject = null,
  wirs,
  mirs,
  submittals,
  drawings,
  attachments,
  recordNotes,
  isAdmin = false,
  onInspect,
  onAddNew,
  onEditWir,
  onEditMir,
  onDeleteWir,
  onDeleteMir,
}: EngineeringRegistersViewProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [projectFilter, setProjectFilter] = useState('all');

  const collabCounts = useMemo(() => {
    const map = new Map<string, { files: number; chats: number; notes: number }>();
    const ensure = (recordType: RecordKind, recordId: string) => {
      const key = `${recordType}:${recordId}`;
      let entry = map.get(key);
      if (!entry) {
        entry = { files: 0, chats: 0, notes: 0 };
        map.set(key, entry);
      }
      return entry;
    };
    for (const att of attachments) {
      ensure(att.recordType, att.recordId).files += 1;
    }
    for (const n of recordNotes) {
      const entry = ensure(n.recordType, n.recordId);
      if (n.entryKind === 'note') entry.notes += 1;
      else entry.chats += 1;
    }
    return map;
  }, [attachments, recordNotes]);

  const getCounts = (recordType: RecordKind, recordId: string) =>
    collabCounts.get(`${recordType}:${recordId}`) || { files: 0, chats: 0, notes: 0 };

  const renderQuickCollabButtons = (record: InspectableRecord) => {
    const counts = getCounts(record.type, record.data.id);
    return (
      <>
        <button
          type="button"
          title={t.collaboration.attachFileBtn}
          onClick={(e) => {
            e.stopPropagation();
            onInspect(record, { tab: 'attachments' });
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
            onInspect(record, { tab: 'notes', noteKind: 'chat' });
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
            onInspect(record, { tab: 'notes', noteKind: 'note' });
          }}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#965400] bg-[#FFF8EB]/70 hover:bg-[#FFF3DD] border border-[#F29B1E]/40 rounded-[4px] transition-colors"
        >
          <StickyNote className="w-3 h-3" aria-hidden="true" />
          <span>{t.collaboration.quickNote}</span>
          {counts.notes > 0 && (
            <span className="font-mono-data tabular-nums">({counts.notes})</span>
          )}
        </button>
      </>
    );
  };

  const headerTitle =
    mode === 'wir'
      ? t.wir.title
      : mode === 'mir'
      ? t.mir.title
      : mode === 'submittals'
      ? t.submittals.title
      : t.drawings.title;

  const headerSubtitle =
    mode === 'wir'
      ? t.wir.subtitle
      : mode === 'mir'
      ? t.mir.subtitle
      : mode === 'submittals'
      ? t.submittals.subtitle
      : t.drawings.subtitle;

  const q = search.trim().toLowerCase();

  const matchesCommon = (projectId: string, status: ApprovalStatus, fields: string[]) => {
    const okProject = projectFilter === 'all' || projectId === projectFilter;
    const okStatus = statusFilter === 'all' || status === statusFilter;
    const okSearch = !q || fields.some((f) => f.toLowerCase().includes(q));
    return okProject && okStatus && okSearch;
  };

  const filteredWirs =
    mode === 'wir'
      ? wirs.filter((w) =>
          matchesCommon(w.projectId, w.status, [
            w.refNo,
            w.title.en,
            w.title.ar,
            w.zone.en,
            w.zone.ar,
            w.inspector.en,
            w.inspector.ar,
          ])
        )
      : [];

  const filteredMirs =
    mode === 'mir'
      ? mirs.filter((m) =>
          matchesCommon(m.projectId, m.status, [
            m.refNo,
            m.material.en,
            m.material.ar,
            m.supplier.en,
            m.supplier.ar,
            m.batchNo,
          ])
        )
      : [];

  const filteredSubmittals =
    mode === 'submittals'
      ? submittals.filter((s) =>
          matchesCommon(s.projectId, s.status, [
            s.refNo,
            s.title.en,
            s.title.ar,
            s.manufacturer.en,
            s.manufacturer.ar,
            s.csiDivision,
          ])
        )
      : [];

  const filteredDrawings =
    mode === 'drawings'
      ? drawings.filter((d) =>
          matchesCommon(d.projectId, d.status, [
            d.drawingNo,
            d.title.en,
            d.title.ar,
            d.stage,
            d.reviewer.en,
            d.reviewer.ar,
          ])
        )
      : [];

  const activeCount =
    mode === 'wir'
      ? filteredWirs.length
      : mode === 'mir'
      ? filteredMirs.length
      : mode === 'submittals'
      ? filteredSubmittals.length
      : filteredDrawings.length;

  const statusTabs: ('all' | ApprovalStatus)[] = [
    'all',
    'approved',
    'approved_comments',
    'under_review',
    'revise_resubmit',
    'rejected',
  ];

  const getProjectCode = (projectId: string) =>
    projects.find((p) => p.id === projectId)?.code ?? projectId;

  return (
    <div className="space-y-5">
      {/* Monday Board Header */}
      <div className="bg-white border border-[#DFC9EC] rounded-lg px-6 pt-5 pb-0 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#231F20] tracking-tight">
              {activeProject ? `${activeProject.code} — ${headerTitle}` : headerTitle}
            </h1>
            <p className="mt-1 text-sm text-[#5E466E]">
              {activeProject
                ? `${activeProject.name[lang]} · ${headerSubtitle}`
                : headerSubtitle}
            </p>
          </div>

          {(mode === 'wir' || mode === 'mir') && onAddNew && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors duration-150 ease-architectural whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{mode === 'wir' ? t.actions.newWir : t.actions.newMir}</span>
            </button>
          )}
        </div>

        {/* Board View Tab + Filter Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-t border-[#DFC9EC] pt-2 pb-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 py-2 text-xs font-semibold text-[#0068B3] border-b-2 border-[#0068B3] whitespace-nowrap">
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAr ? 'الجدول الرئيسي' : 'Main Table'}</span>
            </span>

            <div className="flex flex-wrap items-center gap-1">
              {statusTabs.map((st) => (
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

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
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

      {/* Register Monday Main Table */}
      {activeCount === 0 ? (
        <EmptyState
          lang={lang}
          onReset={() => {
            setSearch('');
            setStatusFilter('all');
            setProjectFilter('all');
          }}
        />
      ) : (
        <div className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            {mode === 'wir' && (
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.wir.colRef}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                      {t.wir.colDescription}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.discipline}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.wir.colZone}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.wir.colInspectionDate}
                    </th>
                    <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.status}
                    </th>
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFC9EC] text-sm">
                  {filteredWirs.map((w) => (
                    <tr
                      key={w.id}
                      onClick={() => onInspect({ type: 'wir', data: w })}
                      className="hover:bg-[#FAF6FD] transition-colors cursor-pointer"
                    >
                      <td className="py-2 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                        {w.refNo}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] min-w-[250px]">
                        <div className="font-semibold text-[#231F20]">{w.title[lang]}</div>
                        <div className="flex items-center gap-1.5 text-xs text-[#5E466E] mt-0.5">
                          <span className="font-mono-data">{getProjectCode(w.projectId)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-4 h-4 rounded-full bg-[#0068B3]/15 text-[#0068B3] text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                              {getInitials(w.inspector[lang])}
                            </span>
                            <span>{w.inspector[lang]}</span>
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {t.disciplines[w.discipline]}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#5E466E] whitespace-nowrap">
                        {w.zone[lang]}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {w.inspectionDate}
                      </td>
                      <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                        <StatusIndicator status={w.status} lang={lang} variant="cell" />
                      </td>
                      <td className="py-2 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {renderQuickCollabButtons({ type: 'wir', data: w })}
                          {onEditWir && (
                            <button
                              type="button"
                              disabled={w.status === 'rejected' && !isAdmin}
                              title={
                                w.status === 'rejected' && !isAdmin
                                  ? t.wir.rejectedLocked
                                  : t.actions.editDetails
                              }
                              aria-label={t.actions.editDetails}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditWir(w);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#231F20] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#C7A6DC] rounded-[4px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>{t.actions.editDetails}</span>
                            </button>
                          )}
                          {onDeleteWir && (
                            <button
                              type="button"
                              title={t.actions.deleteRecord}
                              aria-label={`${t.actions.deleteRecord} (${w.refNo})`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteWir(w);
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
                              onInspect({ type: 'wir', data: w });
                            }}
                            className="ms-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E]"
                          >
                            {t.actions.viewDetails}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {mode === 'mir' && (
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.mir.colRef}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                      {t.mir.colMaterial}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.mir.colSupplier}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.mir.colBatch}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.mir.colQuantity}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.mir.colReceived}
                    </th>
                    <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.status}
                    </th>
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFC9EC] text-sm">
                  {filteredMirs.map((m) => (
                    <tr
                      key={m.id}
                      onClick={() => onInspect({ type: 'mir', data: m })}
                      className="hover:bg-[#FAF6FD] transition-colors cursor-pointer"
                    >
                      <td className="py-2 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                        {m.refNo}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] min-w-[230px]">
                        <div className="font-semibold text-[#231F20]">{m.material[lang]}</div>
                        <div className="text-xs text-[#5E466E] mt-0.5 font-mono-data">
                          {getProjectCode(m.projectId)}
                        </div>
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {m.supplier[lang]}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {m.batchNo}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#231F20] whitespace-nowrap">
                        {m.quantity[lang]}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {m.receivedDate}
                      </td>
                      <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                        <StatusIndicator status={m.status} lang={lang} variant="cell" />
                      </td>
                      <td className="py-2 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {renderQuickCollabButtons({ type: 'mir', data: m })}
                          {onEditMir && (
                            <button
                              type="button"
                              disabled={m.status === 'rejected' && !isAdmin}
                              title={
                                m.status === 'rejected' && !isAdmin
                                  ? t.mir.rejectedLocked
                                  : t.actions.editDetails
                              }
                              aria-label={t.actions.editDetails}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditMir(m);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#231F20] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#C7A6DC] rounded-[4px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>{t.actions.editDetails}</span>
                            </button>
                          )}
                          {onDeleteMir && (
                            <button
                              type="button"
                              title={t.actions.deleteRecord}
                              aria-label={`${t.actions.deleteRecord} (${m.refNo})`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteMir(m);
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
                              onInspect({ type: 'mir', data: m });
                            }}
                            className="ms-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E]"
                          >
                            {t.actions.viewDetails}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {mode === 'submittals' && (
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.submittals.colRef}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                      {t.submittals.colTitle}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.submittals.colDivision}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.submittals.colManufacturer}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.revision}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.submitted}
                    </th>
                    <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.status}
                    </th>
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFC9EC] text-sm">
                  {filteredSubmittals.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => onInspect({ type: 'submittal', data: s })}
                      className="hover:bg-[#FAF6FD] transition-colors cursor-pointer"
                    >
                      <td className="py-2 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                        {s.refNo}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] min-w-[240px]">
                        <div className="font-semibold text-[#231F20]">{s.title[lang]}</div>
                        <div className="text-xs text-[#5E466E] mt-0.5 font-mono-data">
                          {getProjectCode(s.projectId)}
                        </div>
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {s.csiDivision}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {s.manufacturer[lang]}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {s.revision}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {s.submittedDate}
                      </td>
                      <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                        <StatusIndicator status={s.status} lang={lang} variant="cell" />
                      </td>
                      <td className="py-2 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {renderQuickCollabButtons({ type: 'submittal', data: s })}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspect({ type: 'submittal', data: s });
                            }}
                            className="ms-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E]"
                          >
                            {t.actions.viewDetails}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {mode === 'drawings' && (
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.drawings.colNo}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                      {t.drawings.colTitle}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.discipline}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.drawings.colStage}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.revision}
                    </th>
                    <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.submitted}
                    </th>
                    <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                      {t.common.status}
                    </th>
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFC9EC] text-sm">
                  {filteredDrawings.map((d) => (
                    <tr
                      key={d.id}
                      onClick={() => onInspect({ type: 'drawing', data: d })}
                      className="hover:bg-[#FAF6FD] transition-colors cursor-pointer"
                    >
                      <td className="py-2 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                        {d.drawingNo}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] min-w-[240px]">
                        <div className="font-semibold text-[#231F20]">{d.title[lang]}</div>
                        <div className="text-xs text-[#5E466E] mt-0.5 font-mono-data">
                          {getProjectCode(d.projectId)}
                        </div>
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {t.disciplines[d.discipline]}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {d.stage}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {d.revision}
                      </td>
                      <td className="py-2 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {d.submittedDate}
                      </td>
                      <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                        <StatusIndicator status={d.status} lang={lang} variant="cell" />
                      </td>
                      <td className="py-2 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {renderQuickCollabButtons({ type: 'drawing', data: d })}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspect({ type: 'drawing', data: d });
                            }}
                            className="ms-1 text-xs font-medium text-[#0068B3] hover:text-[#00528E]"
                          >
                            {t.actions.viewDetails}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
