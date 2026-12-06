import { useState } from 'react';
import { Download, ExternalLink, FileText, Paperclip, Search } from 'lucide-react';
import { DocumentItem, Language, Project, RecordAttachment } from '../types';
import { translations } from '../i18n';
import { EmptyState } from './EmptyState';
import { InspectableRecord } from './DetailDrawer';
import { downloadAttachmentFile, isValidHttpsUrl } from '../utils/fileAttachment';

interface DocumentsViewProps {
  lang: Language;
  projects: Project[];
  documents: DocumentItem[];
  attachments?: RecordAttachment[];
  onInspect: (record: InspectableRecord) => void;
  onAddDocument?: () => void;
}

export function DocumentsView({
  lang,
  projects,
  documents,
  attachments = [],
  onInspect,
  onAddDocument,
}: DocumentsViewProps) {
  const t = translations[lang];
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DocumentItem['category']>('all');
  const [projectFilter, setProjectFilter] = useState('all');

  const filtered = documents.filter((doc) => {
    const matchesCat = categoryFilter === 'all' || doc.category === categoryFilter;
    const matchesProject = projectFilter === 'all' || doc.projectId === projectFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      doc.docNo.toLowerCase().includes(q) ||
      doc.title.en.toLowerCase().includes(q) ||
      doc.title.ar.toLowerCase().includes(q) ||
      doc.uploadedBy.en.toLowerCase().includes(q) ||
      doc.uploadedBy.ar.toLowerCase().includes(q);
    return matchesCat && matchesProject && matchesSearch;
  });

  const categories: ('all' | DocumentItem['category'])[] = [
    'all',
    'specification',
    'method_statement',
    'hse_plan',
    'contract',
    'manual',
  ];

  const isAr = lang === 'ar';

  return (
    <div className="space-y-5">
      {/* Monday Board Header */}
      <div className="bg-white border border-[#DFC9EC] rounded-lg px-6 pt-5 pb-0 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#231F20] tracking-tight">
              {t.documents.title}
            </h1>
            <p className="mt-1 text-sm text-[#5E466E]">{t.documents.subtitle}</p>
          </div>
          {onAddDocument && (
            <button
              type="button"
              onClick={onAddDocument}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors duration-150 ease-architectural shrink-0 whitespace-nowrap self-start sm:self-auto"
            >
              <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.actions.attachDocument}</span>
            </button>
          )}
        </div>

        {/* Underlined View Tab + Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-t border-[#DFC9EC] pt-2">
          <div className="flex items-center gap-4 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold text-[#0068B3] border-b-2 border-[#0068B3] whitespace-nowrap">
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAr ? 'الجدول الرئيسي' : 'Main Table'}</span>
            </span>

            <div className="flex items-center gap-1 py-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-[#E2F0FA]/70 text-[#0068B3]'
                      : 'text-[#5E466E] hover:bg-[#FAF6FD] hover:text-[#231F20]'
                  }`}
                >
                  {cat === 'all' ? t.common.allCategories : t.docCategories[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pb-2 xl:pb-1">
            {projects.length > 1 && (
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                aria-label={t.common.project}
                className="px-3 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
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
                className="w-full ps-9 pe-3 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          lang={lang}
          onReset={() => {
            setSearch('');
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
                    {t.documents.colDocNo}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                    {t.documents.colTitle}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.documents.colCategory}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.revision}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.documents.colUploader}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.documents.colUpdated}
                  </th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.documents.colFormat}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFC9EC] text-sm">
                {filtered.map((doc) => {
                  const prj = projects.find((p) => p.id === doc.projectId);
                  const matchedAtt = attachments.find(
                    (a) =>
                      (a.recordType === 'document' && a.recordId === doc.id) ||
                      (a.projectId === doc.projectId &&
                        a.recordType === 'document' &&
                        a.recordRef === doc.docNo)
                  );
                  const hasInlineDownload = Boolean(matchedAtt?.inlineData);
                  const fallbackExternalUrl =
                    matchedAtt?.externalUrl && isValidHttpsUrl(matchedAtt.externalUrl)
                      ? matchedAtt.externalUrl
                      : doc.externalUrl && isValidHttpsUrl(doc.externalUrl)
                      ? doc.externalUrl
                      : '';
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => onInspect({ type: 'document', data: doc })}
                      className="hover:bg-[#FAF6FD] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] font-mono-data text-xs font-semibold text-[#0068B3] whitespace-nowrap">
                        {doc.docNo}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] min-w-[260px]">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#0068B3] shrink-0" aria-hidden="true" />
                          <span className="font-semibold text-[#231F20]">{doc.title[lang]}</span>
                        </div>
                        <div className="text-xs text-[#5E466E] mt-0.5 ps-6 font-mono-data">
                          {prj?.code}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {t.docCategories[doc.category]}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {doc.revision}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs text-[#231F20] whitespace-nowrap">
                        {doc.uploadedBy[lang]}
                      </td>
                      <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        {doc.updatedDate}
                      </td>
                      <td className="py-2.5 px-4 text-end text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <span>
                            {doc.format} · {doc.fileSize}
                          </span>
                          {hasInlineDownload && matchedAtt ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void downloadAttachmentFile({
                                  fileName:
                                    matchedAtt.fileName ||
                                    `${doc.docNo}.${doc.format.toLowerCase()}`,
                                  mimeType: matchedAtt.mimeType,
                                  inlineData: matchedAtt.inlineData,
                                  externalUrl: matchedAtt.externalUrl || doc.externalUrl,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-sans font-semibold text-[#0068B3] bg-[#E2F0FA] hover:bg-[#CBE4F7] border border-[#0068B3]/25 rounded-[3px] transition-colors"
                            >
                              <Download className="w-3 h-3" aria-hidden="true" />
                              <span>{t.collaboration.downloadFile}</span>
                            </button>
                          ) : fallbackExternalUrl ? (
                            <a
                              href={fallbackExternalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-sans font-semibold text-[#0068B3] bg-[#E2F0FA] hover:bg-[#CBE4F7] border border-[#0068B3]/25 rounded-[3px] transition-colors"
                            >
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              <span>{t.collaboration.openExternalLink}</span>
                            </a>
                          ) : null}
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
