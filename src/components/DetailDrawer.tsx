import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  Paperclip,
  Pencil,
  Send,
  StickyNote,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ApprovalStatus,
  DocumentItem,
  DrawingItem,
  Language,
  MIRItem,
  Project,
  RecordAttachment,
  RecordKind,
  RecordNote,
  SubmittalItem,
  WIRItem,
  WorkTask,
} from '../types';
import { translations } from '../i18n';
import { PriorityIndicator, StatusIndicator } from './StatusIndicator';
import {
  downloadAttachmentFile,
  formatFileSize,
  isSafePreviewImage,
  isValidHttpsUrl,
  readFileForFirestore,
} from '../utils/fileAttachment';

export type InspectableRecord =
  | { type: 'project'; data: Project }
  | { type: 'wir'; data: WIRItem }
  | { type: 'mir'; data: MIRItem }
  | { type: 'submittal'; data: SubmittalItem }
  | { type: 'drawing'; data: DrawingItem }
  | { type: 'task'; data: WorkTask }
  | { type: 'document'; data: DocumentItem };

export interface NewAttachmentInput {
  projectId: string;
  recordType: RecordKind;
  recordId: string;
  recordRef: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  inlineData: string;
  externalUrl?: string;
}

export interface NewNoteInput {
  projectId: string;
  recordType: RecordKind;
  recordId: string;
  recordRef: string;
  entryKind: 'chat' | 'note';
  message: string;
  attachmentName: string;
}

export type DrawerTab = 'details' | 'attachments' | 'notes';

export interface InspectOptions {
  tab?: DrawerTab;
  noteKind?: 'chat' | 'note';
}

interface DetailDrawerProps {
  lang: Language;
  record: InspectableRecord | null;
  initialTab?: DrawerTab;
  initialNoteKind?: 'chat' | 'note';
  focusToken?: number;
  projects: Project[];
  attachments: RecordAttachment[];
  notes: RecordNote[];
  isAdmin?: boolean;
  canCreateProjects?: boolean;
  canApproveRegisters?: boolean;
  canManageTasks?: boolean;
  canUploadDocuments?: boolean;
  canPostNotes?: boolean;
  onClose: () => void;
  onEditProject?: (project: Project) => void;
  onDeleteProject?: (project: Project) => void;
  onEditWir?: (wir: WIRItem) => void;
  onDeleteWir?: (wir: WIRItem) => void;
  onEditMir?: (mir: MIRItem) => void;
  onDeleteMir?: (mir: MIRItem) => void;
  onEditTask?: (task: WorkTask) => void;
  onDeleteTask?: (task: WorkTask) => void;
  onUpdateApprovalStatus?: (
    type: 'wir' | 'mir' | 'submittal' | 'drawing',
    id: string,
    status: ApprovalStatus
  ) => void;
  onToggleTaskStatus?: (id: string) => void;
  onAddAttachment: (input: NewAttachmentInput) => Promise<void>;
  onDeleteAttachment: (id: string) => Promise<void>;
  onPostNote: (input: NewNoteInput) => Promise<void>;
}

function getTimeMillis(
  createdAt: unknown,
  isoFallback: string
): number {
  const c = createdAt as { toMillis?: () => number } | undefined;
  if (c && typeof c.toMillis === 'function') return c.toMillis();
  const parsed = Date.parse(isoFallback);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatShortTime(iso: string, createdAt: unknown, lang: Language): string {
  const millis = getTimeMillis(createdAt, iso);
  const d = millis > 0 ? new Date(millis) : new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-GB', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function DetailDrawer({
  lang,
  record,
  initialTab = 'details',
  initialNoteKind = 'chat',
  focusToken = 0,
  projects,
  attachments,
  notes,
  isAdmin = false,
  canCreateProjects = true,
  canApproveRegisters = true,
  canManageTasks = true,
  canUploadDocuments = true,
  canPostNotes = true,
  onClose,
  onEditProject,
  onDeleteProject,
  onEditWir,
  onDeleteWir,
  onEditMir,
  onDeleteMir,
  onEditTask,
  onDeleteTask,
  onUpdateApprovalStatus,
  onToggleTaskStatus,
  onAddAttachment,
  onDeleteAttachment,
  onPostNote,
}: DetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>(initialTab);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [noteKind, setNoteKind] = useState<'chat' | 'note'>(initialNoteKind);
  const [noteFilter, setNoteFilter] = useState<'all' | 'chat' | 'note'>('all');
  const [messageText, setMessageText] = useState('');
  const [composerFile, setComposerFile] = useState<File | null>(null);
  const [sendingNote, setSendingNote] = useState(false);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const composerInputRef = useRef<HTMLTextAreaElement | null>(null);

  const recordKey = record ? `${record.type}:${record.data.id}` : '';

  useEffect(() => {
    if (!recordKey) return;
    setActiveTab(initialTab);
    setNoteKind(initialNoteKind);
    setNoteFilter('all');
    setMessageText('');
    setComposerFile(null);
    setUploadError('');
  }, [recordKey, initialTab, initialNoteKind, focusToken]);

  useEffect(() => {
    if (activeTab === 'notes' && composerInputRef.current) {
      const timer = window.setTimeout(() => {
        composerInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [activeTab, noteKind, recordKey, focusToken]);

  const recordAttachments = useMemo(() => {
    if (!record) return [];
    return [...attachments]
      .filter((a) => a.recordType === record.type && a.recordId === record.data.id)
      .sort(
        (a, b) =>
          getTimeMillis(b.createdAt, b.uploadedIso) -
          getTimeMillis(a.createdAt, a.uploadedIso)
      );
  }, [attachments, record]);

  const recordNotes = useMemo(() => {
    if (!record) return [];
    return [...notes]
      .filter((n) => n.recordType === record.type && n.recordId === record.data.id)
      .sort(
        (a, b) =>
          getTimeMillis(a.createdAt, a.timestampIso) -
          getTimeMillis(b.createdAt, b.timestampIso)
      );
  }, [notes, record]);

  useEffect(() => {
    if (activeTab === 'notes' && threadEndRef.current) {
      threadEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeTab, recordNotes.length]);

  if (!record) return null;

  const t = translations[lang];

  const getProjectName = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    return found ? `${found.code} · ${found.name[lang]}` : projectId;
  };

  const renderField = (label: string, value: React.ReactNode, mono = false) => (
    <div className="py-3 border-b border-[#DFC9EC] last:border-b-0">
      <div className="text-[11px] font-medium text-[#5E466E] mb-1">{label}</div>
      <div className={`text-sm text-[#231F20] ${mono ? 'font-mono-data' : ''}`}>{value}</div>
    </div>
  );

  let title = '';
  let refCode = '';
  const projectId =
    record.type === 'project' ? record.data.id : record.data.projectId;

  if (record.type === 'project') {
    title = record.data.name[lang];
    refCode = record.data.code;
  } else if (record.type === 'wir') {
    title = record.data.title[lang];
    refCode = record.data.refNo;
  } else if (record.type === 'mir') {
    title = record.data.material[lang];
    refCode = record.data.refNo;
  } else if (record.type === 'submittal') {
    title = record.data.title[lang];
    refCode = record.data.refNo;
  } else if (record.type === 'drawing') {
    title = record.data.title[lang];
    refCode = record.data.drawingNo;
  } else if (record.type === 'task') {
    title = record.data.title[lang];
    refCode = record.data.code;
  } else if (record.type === 'document') {
    title = record.data.title[lang];
    refCode = record.data.docNo;
  }

  const isApprovalType =
    record.type === 'wir' ||
    record.type === 'mir' ||
    record.type === 'submittal' ||
    record.type === 'drawing';

  const isApprovalLocked =
    isApprovalType && record.data.status === 'rejected' && !isAdmin;
  const isTaskLocked =
    record.type === 'task' && record.data.status === 'completed' && !isAdmin;

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || uploading) return;
    setUploading(true);
    setUploadError('');
    try {
      for (const file of Array.from(files)) {
        const parsed = await readFileForFirestore(file);
        await onAddAttachment({
          projectId,
          recordType: record.type,
          recordId: record.data.id,
          recordRef: refCode,
          ...parsed,
        });
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload attachment.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSendNote = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = messageText.trim();
    if ((!trimmed && !composerFile) || sendingNote) return;

    setSendingNote(true);
    try {
      let attachedName = '';
      if (composerFile) {
        const parsed = await readFileForFirestore(composerFile);
        attachedName = parsed.fileName;
        await onAddAttachment({
          projectId,
          recordType: record.type,
          recordId: record.data.id,
          recordRef: refCode,
          ...parsed,
        });
      }

      const finalMessage =
        trimmed ||
        (lang === 'ar'
          ? `تم إرفاق الملف: ${attachedName}`
          : `Attached file: ${attachedName}`);

      await onPostNote({
        projectId,
        recordType: record.type,
        recordId: record.data.id,
        recordRef: refCode,
        entryKind: noteKind,
        message: finalMessage,
        attachmentName: attachedName,
      });

      setMessageText('');
      setComposerFile(null);
    } finally {
      setSendingNote(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#2E143D]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-xl bg-white h-full border-s border-[#DFC9EC] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#DFC9EC] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-mono-data text-[#0068B3] font-semibold">{refCode}</div>
            <h2 className="mt-1 text-base font-bold text-[#231F20] leading-snug">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.actions.close}
            className="p-1.5 text-[#5E466E] hover:text-[#231F20] hover:bg-[#FAF6FD] rounded-[4px] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Monday Underlined Item View Tabs */}
        <div className="px-6 border-b border-[#DFC9EC] bg-[#FAF6FD]/60">
          <div className="flex items-center gap-6 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className={`inline-flex items-center gap-1.5 py-3 text-xs transition-colors whitespace-nowrap border-b-2 ${
                activeTab === 'details'
                  ? 'border-[#0068B3] text-[#0068B3] font-semibold'
                  : 'border-transparent text-[#5E466E] hover:text-[#231F20] font-medium'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.collaboration.tabDetails}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('attachments')}
              className={`inline-flex items-center gap-1.5 py-3 text-xs transition-colors whitespace-nowrap border-b-2 ${
                activeTab === 'attachments'
                  ? 'border-[#0068B3] text-[#0068B3] font-semibold'
                  : 'border-transparent text-[#5E466E] hover:text-[#231F20] font-medium'
              }`}
            >
              <Paperclip className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.collaboration.tabAttachments}</span>
              <span className="font-mono-data tabular-nums text-[11px] text-[#0068B3]">
                ({recordAttachments.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`inline-flex items-center gap-1.5 py-3 text-xs transition-colors whitespace-nowrap border-b-2 ${
                activeTab === 'notes'
                  ? 'border-[#0068B3] text-[#0068B3] font-semibold'
                  : 'border-transparent text-[#5E466E] hover:text-[#231F20] font-medium'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.collaboration.tabNotesChat}</span>
              <span className="font-mono-data tabular-nums text-[11px] text-[#0068B3]">
                ({recordNotes.length})
              </span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        {activeTab === 'details' && (
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {record.type === 'project' && (
              <>
                {renderField(t.common.status, <StatusIndicator status={record.data.status} lang={lang} />)}
                {renderField(t.projects.colClient, record.data.client[lang])}
                {renderField(t.projects.colLocation, record.data.location[lang])}
                {renderField(t.projects.colManager, record.data.manager[lang])}
                {renderField(
                  t.projects.colTimeline,
                  `${record.data.startDate} → ${record.data.endDate}`,
                  true
                )}
                {renderField(t.projects.colProgress, `${record.data.progress}%`, true)}
                {renderField(t.projects.fieldActiveWirs, record.data.activeWirs, true)}
                {renderField(t.projects.fieldOpenSubmittals, record.data.openSubmittals, true)}

                {(canCreateProjects || isAdmin) && (onEditProject || onDeleteProject) && (
                  <div className="mt-6 pt-5 border-t border-[#DFC9EC] flex flex-wrap items-center gap-2.5">
                    {onEditProject && (
                      <button
                        type="button"
                        disabled={record.data.status === 'completed' && !isAdmin}
                        onClick={() => onEditProject(record.data)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-50 rounded-[4px] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.actions.editDetails}</span>
                      </button>
                    )}
                    {onDeleteProject && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(record.data)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] hover:bg-[#FFD6DF] border border-[#D83A52]/25 rounded-[4px] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.actions.removeProject}</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {record.type === 'wir' && (
              <>
                {renderField(t.common.status, <StatusIndicator status={record.data.status} lang={lang} />)}
                {renderField(t.common.project, getProjectName(record.data.projectId))}
                {renderField(t.common.discipline, t.disciplines[record.data.discipline])}
                {renderField(t.wir.colZone, record.data.zone[lang])}
                {renderField(t.common.inspector, record.data.inspector[lang])}
                {renderField(t.common.submitted, record.data.submittedDate, true)}
                {renderField(t.wir.colInspectionDate, record.data.inspectionDate, true)}
                {renderField(t.common.remarks, record.data.remarks[lang])}

                {(onEditWir || onDeleteWir) && (
                  <div className="mt-5 pt-4 border-t border-[#DFC9EC] flex flex-wrap items-center gap-2.5">
                    {onEditWir && (
                      <button
                        type="button"
                        disabled={isApprovalLocked}
                        title={isApprovalLocked ? t.wir.rejectedLocked : t.actions.editDetails}
                        onClick={() => onEditWir(record.data)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0068B3] bg-[#E2F0FA]/50 hover:bg-[#E2F0FA] border border-[#0068B3]/25 disabled:opacity-50 rounded-[4px] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.actions.editDetails}</span>
                      </button>
                    )}
                    {onDeleteWir && (
                      <button
                        type="button"
                        onClick={() => onDeleteWir(record.data)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] hover:bg-[#FFD6DF] border border-[#D83A52]/25 rounded-[4px] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.actions.deleteRecord}</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {record.type === 'mir' && (
              <>
                {renderField(t.common.status, <StatusIndicator status={record.data.status} lang={lang} />)}
                {renderField(t.common.project, getProjectName(record.data.projectId))}
                {renderField(t.mir.colSupplier, record.data.supplier[lang])}
                {renderField(t.mir.colBatch, record.data.batchNo, true)}
                {renderField(t.mir.colQuantity, record.data.quantity[lang], true)}
                {renderField(t.mir.colReceived, record.data.receivedDate, true)}
                {renderField(t.common.inspector, record.data.inspector[lang])}
                {renderField(t.common.remarks, record.data.remarks[lang])}

                {(onEditMir || onDeleteMir) && (
                  <div className="mt-5 pt-4 border-t border-[#DFC9EC] flex flex-wrap items-center gap-2.5">
                    {onEditMir && (
                      <button
                        type="button"
                        disabled={isApprovalLocked}
                        title={isApprovalLocked ? t.mir.rejectedLocked : t.actions.editDetails}
                        onClick={() => onEditMir(record.data)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0068B3] bg-[#E2F0FA]/50 hover:bg-[#E2F0FA] border border-[#0068B3]/25 disabled:opacity-50 rounded-[4px] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.actions.editDetails}</span>
                      </button>
                    )}
                    {onDeleteMir && (
                      <button
                        type="button"
                        onClick={() => onDeleteMir(record.data)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] hover:bg-[#FFD6DF] border border-[#D83A52]/25 rounded-[4px] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.actions.deleteRecord}</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {record.type === 'submittal' && (
              <>
                {renderField(t.common.status, <StatusIndicator status={record.data.status} lang={lang} />)}
                {renderField(t.common.project, getProjectName(record.data.projectId))}
                {renderField(t.submittals.colDivision, record.data.csiDivision, true)}
                {renderField(t.submittals.colManufacturer, record.data.manufacturer[lang])}
                {renderField(t.common.revision, record.data.revision, true)}
                {renderField(t.common.reviewer, record.data.reviewer[lang])}
                {renderField(t.common.submitted, record.data.submittedDate, true)}
                {renderField(t.common.remarks, record.data.remarks[lang])}
              </>
            )}

            {record.type === 'drawing' && (
              <>
                {renderField(t.common.status, <StatusIndicator status={record.data.status} lang={lang} />)}
                {renderField(t.common.project, getProjectName(record.data.projectId))}
                {renderField(t.common.discipline, t.disciplines[record.data.discipline])}
                {renderField(t.drawings.colStage, record.data.stage)}
                {renderField(t.common.revision, record.data.revision, true)}
                {renderField(t.common.reviewer, record.data.reviewer[lang])}
                {renderField(t.common.submitted, record.data.submittedDate, true)}
                {renderField(t.common.remarks, record.data.remarks[lang])}
              </>
            )}

            {record.type === 'task' && (
              <>
                {renderField(t.common.status, <StatusIndicator status={record.data.status} lang={lang} />)}
                {renderField(t.tasks.colPriority, <PriorityIndicator priority={record.data.priority} lang={lang} />)}
                {renderField(t.common.project, getProjectName(record.data.projectId))}
                {renderField(t.common.discipline, t.disciplines[record.data.discipline])}
                {renderField(t.tasks.colAssignee, record.data.assignee[lang])}
                {renderField(t.tasks.colDueDate, record.data.dueDate, true)}

                {(canManageTasks || isAdmin) && (onEditTask || onDeleteTask) && (
                  <div className="mt-5 pt-4 border-t border-[#DFC9EC] flex flex-wrap items-center gap-2.5">
                    {onEditTask && (
                      <button
                        type="button"
                        disabled={isTaskLocked}
                        title={isTaskLocked ? t.tasks.completedLocked : t.actions.editDetails}
                        onClick={() => onEditTask(record.data)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0068B3] bg-[#E2F0FA]/50 hover:bg-[#E2F0FA] border border-[#0068B3]/25 disabled:opacity-50 rounded-[4px] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.actions.editDetails}</span>
                      </button>
                    )}
                    {onDeleteTask && (
                      <button
                        type="button"
                        onClick={() => onDeleteTask(record.data)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] hover:bg-[#FFD6DF] border border-[#D83A52]/25 rounded-[4px] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.actions.deleteRecord}</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {record.type === 'document' && (
              <>
                {renderField(t.common.project, getProjectName(record.data.projectId))}
                {renderField(t.documents.colCategory, t.docCategories[record.data.category])}
                {renderField(t.common.revision, record.data.revision, true)}
                {renderField(t.documents.colUploader, record.data.uploadedBy[lang])}
                {renderField(t.documents.colUpdated, record.data.updatedDate, true)}
                {renderField(t.documents.colFormat, `${record.data.format} · ${record.data.fileSize}`, true)}
                {record.data.externalUrl && isValidHttpsUrl(record.data.externalUrl) && (
                  renderField(
                    t.documents.fieldOneDriveUrl,
                    <a
                      href={record.data.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0068B3] bg-[#F3F8FC] hover:bg-[#E2F0FA] border border-[#0068B3]/30 rounded-[4px] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.collaboration.openExternalLink}</span>
                    </a>
                  )
                )}
              </>
            )}

            {isApprovalType && onUpdateApprovalStatus && (
              <div className="mt-6 pt-5 border-t border-[#DFC9EC]">
                <div className="text-xs font-semibold text-[#231F20] mb-2.5">
                  {lang === 'en' ? 'Review Decision' : 'قرار المراجعة'}
                </div>
                {!canApproveRegisters ? (
                  <p className="text-xs text-[#5E466E]">
                    {t.permissions.noPermissionApprove}
                  </p>
                ) : isApprovalLocked ? (
                  <p className="text-xs text-[#5E466E]">
                    {lang === 'en'
                      ? 'Rejected records are locked. Only a workspace administrator can modify them.'
                      : 'السجلات المرفوضة مغلقة ولا يمكن تعديلها إلا من قبل مسؤول النظام.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateApprovalStatus(
                          record.type as 'wir' | 'mir' | 'submittal' | 'drawing',
                          record.data.id,
                          'approved'
                        )
                      }
                      className="px-3 py-2 text-xs font-medium text-white bg-[#00854D] hover:opacity-90 rounded-[4px] transition-opacity"
                    >
                      {t.actions.approve}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateApprovalStatus(
                          record.type as 'wir' | 'mir' | 'submittal' | 'drawing',
                          record.data.id,
                          'approved_comments'
                        )
                      }
                      className="px-3 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors"
                    >
                      {t.actions.approveWithComments}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateApprovalStatus(
                          record.type as 'wir' | 'mir' | 'submittal' | 'drawing',
                          record.data.id,
                          'revise_resubmit'
                        )
                      }
                      className="px-3 py-2 text-xs font-medium text-white bg-[#6F358E] hover:opacity-90 rounded-[4px] transition-opacity"
                    >
                      {t.actions.requestRevision}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateApprovalStatus(
                          record.type as 'wir' | 'mir' | 'submittal' | 'drawing',
                          record.data.id,
                          'rejected'
                        )
                      }
                      className="px-3 py-2 text-xs font-medium text-white bg-[#D83A52] hover:opacity-90 rounded-[4px] transition-opacity"
                    >
                      {t.actions.reject}
                    </button>
                  </div>
                )}
              </div>
            )}

            {record.type === 'task' && onToggleTaskStatus && (
              <div className="mt-6 pt-5 border-t border-[#DFC9EC]">
                {!canManageTasks ? (
                  <p className="text-xs text-[#5E466E]">
                    {t.permissions.noPermissionTasks}
                  </p>
                ) : isTaskLocked ? (
                  <p className="text-xs text-[#5E466E]">
                    {lang === 'en'
                      ? 'Completed tasks are locked. Only a workspace administrator can reopen them.'
                      : 'المهام المكتملة مغلقة ولا يمكن إعادة فتحها إلا من قبل مسؤول النظام.'}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleTaskStatus(record.data.id)}
                    className="w-full px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors"
                  >
                    {record.data.status === 'completed'
                      ? t.actions.reopen
                      : t.actions.markCompleted}
                  </button>
                )}
              </div>
            )}

            {recordAttachments.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#DFC9EC]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-semibold text-[#231F20]">
                    {t.collaboration.attachedFilesSummary}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('attachments')}
                    className="text-[11px] font-medium text-[#0068B3] hover:underline"
                  >
                    {t.collaboration.tabAttachments} ({recordAttachments.length})
                  </button>
                </div>
                <div className="space-y-2">
                  {recordAttachments.map((att) => {
                    const hasValidExternal =
                      Boolean(att.externalUrl) && isValidHttpsUrl(att.externalUrl || '');
                    return (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-[4px] border border-[#DFC9EC] bg-[#FAF6FD]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {hasValidExternal ? (
                            <Link2
                              className="w-3.5 h-3.5 text-[#0068B3] shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Paperclip
                              className="w-3.5 h-3.5 text-[#5E466E] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="text-xs font-medium text-[#231F20] truncate">
                            {att.fileName}
                          </span>
                        </div>
                        {att.inlineData ? (
                          <button
                            type="button"
                            onClick={() => void downloadAttachmentFile(att)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#0068B3] bg-white hover:bg-[#E2F0FA] border border-[#DFC9EC] rounded-[4px] shrink-0 transition-colors"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            <span>{t.collaboration.downloadFile}</span>
                          </button>
                        ) : hasValidExternal ? (
                          <a
                            href={att.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#0068B3] bg-white hover:bg-[#E2F0FA] border border-[#0068B3]/30 rounded-[4px] shrink-0 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            <span>{t.collaboration.openExternalLink}</span>
                          </a>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Collaboration Jump Bar */}
            <div className="mt-6 pt-5 border-t border-[#DFC9EC]">
              <div className="text-xs font-semibold text-[#231F20] mb-2.5">
                {lang === 'en' ? 'Files, Chat & Notes' : 'الملفات والمحادثة والملاحظات'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('attachments')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#231F20] bg-[#F4ECF8] hover:bg-[#E2F0FA]/50 hover:text-[#0068B3] border border-[#C7A6DC] rounded-[4px] transition-colors"
                >
                  <Paperclip className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.collaboration.attachFileBtn}</span>
                  <span className="font-mono-data tabular-nums text-[11px] text-[#0068B3]">
                    ({recordAttachments.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNoteKind('chat');
                    setActiveTab('notes');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#231F20] bg-[#F4ECF8] hover:bg-[#E2F0FA]/50 hover:text-[#0068B3] border border-[#C7A6DC] rounded-[4px] transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.collaboration.noteKindChat}</span>
                  <span className="font-mono-data tabular-nums text-[11px] text-[#0068B3]">
                    ({recordNotes.filter((n) => n.entryKind !== 'note').length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNoteKind('note');
                    setActiveTab('notes');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#231F20] bg-[#FFF8EB]/70 hover:bg-[#FFF3DD] hover:text-[#965400] border border-[#F29B1E]/50 rounded-[4px] transition-colors"
                >
                  <StickyNote className="w-3.5 h-3.5 shrink-0 text-[#965400]" aria-hidden="true" />
                  <span>{t.collaboration.quickNote}</span>
                  <span className="font-mono-data tabular-nums text-[11px] text-[#965400]">
                    ({recordNotes.filter((n) => n.entryKind === 'note').length})
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'attachments' && (
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {/* Upload Dropzone */}
            {canUploadDocuments ? (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void handleUploadFiles(e.dataTransfer.files);
                }}
                className={`block border border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-[#0068B3] bg-[#E2F0FA]/40'
                    : 'border-[#C7A6DC] bg-[#F4ECF8] hover:bg-[#E6D6F0]/70'
                }`}
              >
                <Upload
                  className="w-5 h-5 text-[#0068B3] mx-auto mb-2"
                  aria-hidden="true"
                />
                <div className="text-xs font-semibold text-[#231F20]">
                  {uploading ? t.collaboration.uploading : t.collaboration.dropzoneHint}
                </div>
                <div className="mt-1 text-[11px] text-[#5E466E]">
                  {t.collaboration.sizeNote}
                </div>
                <input
                  type="file"
                  multiple
                  disabled={uploading}
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt,.dwg,.dxf"
                  onChange={(e) => {
                    void handleUploadFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="px-4 py-3 text-xs text-[#5E466E] border border-[#DFC9EC] rounded-lg bg-[#F4ECF8]">
                {t.permissions.noPermissionUpload}
              </div>
            )}

            {uploadError && (
              <div className="px-3.5 py-2.5 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] border border-[#D83A52]/25 rounded-[4px]">
                {uploadError}
              </div>
            )}

            {/* Attachment List */}
            {recordAttachments.length === 0 ? (
              <div className="py-10 text-center border border-[#DFC9EC] rounded-lg bg-[#F4ECF8]/70">
                <Paperclip className="w-6 h-6 text-[#C7A6DC] mx-auto mb-2" aria-hidden="true" />
                <p className="text-xs text-[#5E466E]">{t.collaboration.noAttachments}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recordAttachments.map((att) => {
                  const previewable = isSafePreviewImage(att.mimeType, att.inlineData);
                  const hasValidExternalUrl =
                    Boolean(att.externalUrl) && isValidHttpsUrl(att.externalUrl || '');
                  return (
                    <div
                      key={att.id}
                      className="border border-[#DFC9EC] rounded-lg bg-white p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {hasValidExternalUrl ? (
                            <Link2
                              className="w-4 h-4 text-[#0068B3] mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                          ) : att.mimeType.startsWith('image/') ? (
                            <ImageIcon
                              className="w-4 h-4 text-[#0068B3] mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <FileText
                              className="w-4 h-4 text-[#5E466E] mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-semibold text-[#231F20] truncate">
                                {att.fileName}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#5E466E] font-mono-data tabular-nums">
                              {att.fileSizeBytes > 0 ? `${formatFileSize(att.fileSizeBytes)} · ` : ''}
                              {att.uploadedByName} ·{' '}
                              {formatShortTime(att.uploadedIso, att.createdAt, lang)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {att.inlineData && (
                            <button
                              type="button"
                              onClick={() => void downloadAttachmentFile(att)}
                              title={t.collaboration.downloadFile}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#DFC9EC] rounded-[4px] transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.collaboration.downloadFile}</span>
                            </button>
                          )}
                          {hasValidExternalUrl && (
                            <a
                              href={att.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={t.collaboration.openExternalLink}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#0068B3] bg-[#F3F8FC] hover:bg-[#E2F0FA] border border-[#0068B3]/30 rounded-[4px] transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.collaboration.openExternalLink}</span>
                            </a>
                          )}
                          {canUploadDocuments && (
                            <button
                              type="button"
                              onClick={() => void onDeleteAttachment(att.id)}
                              title={t.collaboration.removeFile}
                              aria-label={t.collaboration.removeFile}
                              className="p-1.5 text-[#5E466E] hover:text-[#D83A52] hover:bg-[#FFEAEF] rounded-[4px] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      {previewable && (
                        <div className="border border-[#DFC9EC] rounded overflow-hidden bg-[#F4ECF8]">
                          <img
                            src={att.inlineData}
                            alt={att.fileName}
                            referrerPolicy="no-referrer"
                            className="max-h-44 w-full object-contain"
                          />
                        </div>
                      )}

                      {!att.inlineData && !hasValidExternalUrl && (
                        <div className="text-[11px] text-[#965400]">
                          {t.collaboration.metadataOnlyNotice}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Thread Filter Bar */}
            <div className="px-6 py-2 border-b border-[#DFC9EC] bg-white flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1">
                {(['all', 'chat', 'note'] as const).map((kind) => {
                  const count =
                    kind === 'all'
                      ? recordNotes.length
                      : kind === 'chat'
                      ? recordNotes.filter((n) => n.entryKind !== 'note').length
                      : recordNotes.filter((n) => n.entryKind === 'note').length;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setNoteFilter(kind)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-[4px] transition-colors whitespace-nowrap ${
                        noteFilter === kind
                          ? 'bg-[#E2F0FA]/70 text-[#0068B3] font-semibold'
                          : 'text-[#5E466E] hover:bg-[#FAF6FD] hover:text-[#231F20]'
                      }`}
                    >
                      {kind === 'all'
                        ? lang === 'ar'
                          ? 'الكل'
                          : 'All'
                        : kind === 'chat'
                        ? t.collaboration.noteKindChat
                        : t.collaboration.noteKindNote}{' '}
                      <span className="font-mono-data tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>
              {canUploadDocuments && (
                <button
                  type="button"
                  onClick={() => setActiveTab('attachments')}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0068B3] hover:underline whitespace-nowrap"
                >
                  <Paperclip className="w-3 h-3" aria-hidden="true" />
                  <span>
                    {t.collaboration.tabAttachments} ({recordAttachments.length})
                  </span>
                </button>
              )}
            </div>

            {/* Thread */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 bg-[#F4ECF8]/50">
              {(() => {
                const visibleNotes =
                  noteFilter === 'all'
                    ? recordNotes
                    : recordNotes.filter((n) =>
                        noteFilter === 'note'
                          ? n.entryKind === 'note'
                          : n.entryKind !== 'note'
                      );
                if (visibleNotes.length === 0) {
                  return (
                    <div className="py-12 text-center border border-[#DFC9EC] rounded-lg bg-white">
                      <MessageSquare
                        className="w-6 h-6 text-[#C7A6DC] mx-auto mb-2"
                        aria-hidden="true"
                      />
                      <p className="text-xs text-[#5E466E] px-4">{t.collaboration.noNotes}</p>
                    </div>
                  );
                }
                return visibleNotes.map((entry) => {
                  const isFormalNote = entry.entryKind === 'note';
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-lg border p-3.5 ${
                        isFormalNote
                          ? 'border-[#F29B1E]/50 bg-[#FFF8EB]/60'
                          : 'border-[#DFC9EC] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {isFormalNote ? (
                            <StickyNote
                              className="w-3.5 h-3.5 text-[#965400] shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <MessageSquare
                              className="w-3.5 h-3.5 text-[#0068B3] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="font-semibold text-[#231F20] truncate">
                            {entry.authorName}
                          </span>
                          <span className="text-[#C7A6DC]">·</span>
                          <span
                            className={`font-medium ${
                              isFormalNote ? 'text-[#965400]' : 'text-[#0068B3]'
                            }`}
                          >
                            {isFormalNote
                              ? t.collaboration.noteKindNote
                              : t.collaboration.noteKindChat}
                          </span>
                        </div>
                        <span className="font-mono-data tabular-nums text-[#5E466E] shrink-0">
                          {formatShortTime(entry.timestampIso, entry.createdAt, lang)}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-[#231F20] whitespace-pre-wrap leading-relaxed">
                        {entry.message}
                      </p>

                      {entry.attachmentName && (() => {
                        const matchedAtt = recordAttachments.find(
                          (att) => att.fileName === entry.attachmentName
                        );
                        const matchedUrl =
                          matchedAtt?.externalUrl && isValidHttpsUrl(matchedAtt.externalUrl)
                            ? matchedAtt.externalUrl
                            : '';
                        return (
                          <div className="mt-2 pt-2 border-t border-[#DFC9EC] flex items-center justify-between gap-2 text-[11px] text-[#0068B3] font-mono-data">
                            {matchedAtt?.inlineData ? (
                              <button
                                type="button"
                                onClick={() => void downloadAttachmentFile(matchedAtt)}
                                className="inline-flex items-center gap-1.5 hover:underline truncate text-start"
                              >
                                <Download className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{entry.attachmentName}</span>
                              </button>
                            ) : matchedUrl ? (
                              <a
                                href={matchedUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 hover:underline truncate"
                              >
                                <Link2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{entry.attachmentName}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setActiveTab('attachments')}
                                className="inline-flex items-center gap-1.5 hover:underline truncate text-start"
                              >
                                <Paperclip className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{entry.attachmentName}</span>
                              </button>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  );
                });
              })()}
              <div ref={threadEndRef} />
            </div>

            {/* Composer */}
            {canPostNotes ? (
              <form
                onSubmit={(e) => void handleSendNote(e)}
                className="px-6 py-3.5 border-t border-[#DFC9EC] bg-white space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 p-0.5 bg-[#E6D6F0] rounded-[4px]">
                    <button
                      type="button"
                      onClick={() => setNoteKind('chat')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-[3px] transition-colors ${
                        noteKind === 'chat'
                          ? 'bg-white text-[#0068B3] font-semibold shadow-xs'
                          : 'text-[#5E466E] hover:text-[#231F20]'
                      }`}
                    >
                      {t.collaboration.noteKindChat}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNoteKind('note')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-[3px] transition-colors ${
                        noteKind === 'note'
                          ? 'bg-white text-[#0068B3] font-semibold shadow-xs'
                          : 'text-[#5E466E] hover:text-[#231F20]'
                      }`}
                    >
                      {t.collaboration.noteKindNote}
                    </button>
                  </div>

                  {composerFile && (
                    <div className="flex items-center gap-1.5 text-[11px] text-[#0068B3] font-mono-data min-w-0">
                      <Paperclip className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate max-w-[160px]">{composerFile.name}</span>
                      <button
                        type="button"
                        onClick={() => setComposerFile(null)}
                        aria-label={t.actions.close}
                        className="text-[#5E466E] hover:text-[#D83A52]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-end gap-2">
                  {canUploadDocuments && (
                    <label
                      title={t.collaboration.attachAndMention}
                      className="p-2.5 text-[#5E466E] hover:text-[#0068B3] bg-white border border-[#C7A6DC] hover:border-[#0068B3] rounded-[4px] cursor-pointer transition-colors shrink-0"
                    >
                      <Paperclip className="w-4 h-4" aria-hidden="true" />
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt,.dwg,.dxf"
                        onChange={(e) => {
                          const picked = e.target.files?.[0] || null;
                          setComposerFile(picked);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                    </label>
                  )}

                  <textarea
                    ref={composerInputRef}
                    rows={2}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendNote();
                      }
                    }}
                    placeholder={
                      noteKind === 'note'
                        ? t.collaboration.notePlaceholder
                        : t.collaboration.messagePlaceholder
                    }
                    className="flex-1 px-3 py-2 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] resize-none focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                  />

                  <button
                    type="submit"
                    disabled={sendingNote || (!messageText.trim() && !composerFile)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-50 rounded-[4px] transition-colors shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.collaboration.sendMessage}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="px-6 py-3.5 border-t border-[#DFC9EC] bg-[#FAF6FD] text-xs text-[#5E466E]">
                {t.permissions.noPermissionNotes}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#DFC9EC] bg-[#FAF6FD] flex items-center justify-between gap-4">
          <span className="text-[11px] text-[#5E466E]">{t.common.prototypeMemoryNote}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] shrink-0"
          >
            {t.actions.close}
          </button>
        </div>
      </aside>
    </div>
  );
}
