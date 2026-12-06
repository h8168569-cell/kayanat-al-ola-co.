import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Paperclip, X } from 'lucide-react';
import {
  Discipline,
  DocumentItem,
  Language,
  MIRItem,
  Project,
  TaskPriority,
  UserMember,
  UserProfile,
  WIRItem,
  WorkTask,
} from '../types';
import { translations } from '../i18n';
import {
  formatFileSize,
  inferFormatFromUrlOrFile,
  readFileForFirestore,
} from '../utils/fileAttachment';

export type QuickEntryMode = 'wir' | 'mir' | 'task' | 'user' | 'document' | null;

export interface DocumentUploadPayload {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  inlineData: string;
  externalUrl?: string;
}

export interface QuickEntryExtras {
  filePayload?: DocumentUploadPayload;
  initialNote?: string;
  notifyWhatsapp?: boolean;
}

interface QuickEntryModalProps {
  lang: Language;
  mode: QuickEntryMode;
  projects: Project[];
  defaultProjectId?: string;
  isAdmin?: boolean;
  teamMembers?: UserMember[];
  registeredUsers?: UserProfile[];
  onClose: () => void;
  onAddWir: (item: WIRItem, extras?: QuickEntryExtras) => Promise<void> | void;
  onAddMir: (item: MIRItem, extras?: QuickEntryExtras) => Promise<void> | void;
  onAddTask: (item: WorkTask, extras?: QuickEntryExtras) => Promise<void> | void;
  onAddUser: (item: UserMember) => Promise<void> | void;
  onAddDocument: (item: DocumentItem, filePayload?: DocumentUploadPayload) => Promise<void> | void;
}

export function QuickEntryModal({
  lang,
  mode,
  projects,
  defaultProjectId,
  isAdmin = false,
  teamMembers = [],
  registeredUsers = [],
  onClose,
  onAddWir,
  onAddMir,
  onAddTask,
  onAddUser,
  onAddDocument,
}: QuickEntryModalProps) {
  const t = translations[lang];

  const [projectId, setProjectId] = useState(defaultProjectId || projects[0]?.id || '');
  useEffect(() => {
    if (mode) {
      setProjectId(defaultProjectId || projects[0]?.id || '');
    }
  }, [mode, defaultProjectId, projects]);
  const activeProjectId = projects.some((p) => p.id === projectId)
    ? projectId
    : projects[0]?.id || '';
  const [title, setTitle] = useState('');
  const [secondary, setSecondary] = useState('');
  const [tertiary, setTertiary] = useState('');
  const [fourth, setFourth] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('custom');
  const [assigneeWhatsapp, setAssigneeWhatsapp] = useState('');
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(true);
  const [userWhatsapp, setUserWhatsapp] = useState('');
  const [discipline, setDiscipline] = useState<Discipline>('civil');
  const [docCategory, setDocCategory] = useState<DocumentItem['category']>('specification');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [role, setRole] = useState<UserMember['role']>('site_engineer');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [initialNote, setInitialNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const assignableMembers = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      id: string;
      nameEn: string;
      nameAr: string;
      email: string;
      whatsappPhone: string;
      role: UserMember['role'];
      active: boolean;
      isPending?: boolean;
    }> = [];
    for (const m of teamMembers) {
      const key = (m.email || '').trim().toLowerCase();
      if (key) seen.add(key);
      list.push({
        id: m.id,
        nameEn: m.name.en,
        nameAr: m.name.ar,
        email: m.email,
        whatsappPhone: m.whatsappPhone || '',
        role: m.role,
        active: m.active !== false,
      });
    }
    for (const u of registeredUsers) {
      const allowPending = isAdmin && u.accessStatus === 'pending';
      if (u.accessStatus !== 'approved' && !allowPending) continue;
      const key = (u.email || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push({
        id: `acc_${u.uid}`,
        nameEn: u.displayName || u.email,
        nameAr: u.displayName || u.email,
        email: u.notificationPrefs?.notificationEmail || u.email,
        whatsappPhone: u.notificationPrefs?.whatsappNumber || '',
        role: u.pmsRole,
        active: true,
        isPending: allowPending,
      });
    }
    return list;
  }, [teamMembers, registeredUsers, isAdmin]);

  if (!mode) return null;

  const resetAndClose = () => {
    setTitle('');
    setSecondary('');
    setTertiary('');
    setFourth('');
    setSelectedMemberId('custom');
    setAssigneeWhatsapp('');
    setNotifyWhatsapp(true);
    setUserWhatsapp('');
    setPickedFile(null);
    setSubmitError('');
    setInitialNote('');
    setSubmitting(false);
    onClose();
  };

  const handleSelectTeamMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    if (memberId === 'custom') return;
    const found = assignableMembers.find((m) => m.id === memberId);
    if (found) {
      setSecondary(lang === 'ar' ? found.nameAr : found.nameEn);
      setAssigneeWhatsapp(found.whatsappPhone || '');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPickedFile(file);
    if (file && !title.trim()) {
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      setTitle(baseName);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitError('');

    const idSuffix = String(Math.floor(400 + Math.random() * 500));
    const todayIso = new Date().toISOString().slice(0, 10);

    setSubmitting(true);
    try {
      const filePayload: DocumentUploadPayload | undefined = pickedFile
        ? await readFileForFirestore(pickedFile)
        : undefined;

      if (mode === 'wir') {
        if (!activeProjectId) return;
        await onAddWir(
          {
            id: `wir_${Date.now()}`,
            refNo: `WIR-KYN-0${idSuffix}`,
            projectId: activeProjectId,
            title: { en: title.trim(), ar: title.trim() },
            discipline,
            zone: {
              en: secondary.trim() || 'Zone A · Level 01',
              ar: secondary.trim() || 'المنطقة أ · الدور 01',
            },
            inspector: {
              en: tertiary.trim() || 'Eng. Maha Al-Rashid',
              ar: tertiary.trim() || 'م. مها الراشد',
            },
            submittedDate: todayIso,
            inspectionDate: date,
            status: 'under_review',
            remarks: {
              en: 'Logged in cloud workspace; pending site walkdown.',
              ar: 'تم التسجيل في مساحة العمل السحابية؛ بانتظار المعاينة الميدانية.',
            },
          },
          { filePayload, initialNote: initialNote.trim() || undefined }
        );
      } else if (mode === 'mir') {
        if (!activeProjectId) return;
        await onAddMir(
          {
            id: `mir_${Date.now()}`,
            refNo: `MIR-KYN-0${idSuffix}`,
            projectId: activeProjectId,
            material: { en: title.trim(), ar: title.trim() },
            supplier: {
              en: secondary.trim() || 'Approved Local Vendor',
              ar: secondary.trim() || 'مورد محلي معتمد',
            },
            batchNo: tertiary.trim() || `BN-${idSuffix}`,
            quantity: {
              en: fourth.trim() || '25 Units',
              ar: fourth.trim() || '25 وحدة',
            },
            receivedDate: date,
            inspector: { en: 'Eng. Hassan Al-Mutairi', ar: 'م. حسن المطيري' },
            status: 'under_review',
            remarks: {
              en: 'Awaiting delivery note & compliance check.',
              ar: 'بانتظار مطابقة إشعار التسليم والشهادات.',
            },
          },
          { filePayload, initialNote: initialNote.trim() || undefined }
        );
      } else if (mode === 'task') {
        if (!activeProjectId) return;
        const matchedMember =
          selectedMemberId !== 'custom'
            ? assignableMembers.find((m) => m.id === selectedMemberId)
            : undefined;
        const cleanAssigneeName =
          secondary.trim() ||
          (matchedMember ? (lang === 'ar' ? matchedMember.nameAr : matchedMember.nameEn) : '') ||
          'Eng. Omar Al-Zahrani';
        const cleanAssigneeEmail = matchedMember?.email || '';
        const cleanAssigneeWhatsapp =
          assigneeWhatsapp.trim() || matchedMember?.whatsappPhone || '';

        await onAddTask(
          {
            id: `tsk_${Date.now()}`,
            code: `TSK-${idSuffix}`,
            projectId: activeProjectId,
            title: { en: title.trim(), ar: title.trim() },
            discipline,
            assignee: {
              en: matchedMember?.nameEn || cleanAssigneeName,
              ar: matchedMember?.nameAr || cleanAssigneeName,
            },
            ...(cleanAssigneeEmail ? { assigneeEmail: cleanAssigneeEmail } : {}),
            ...(cleanAssigneeWhatsapp ? { assigneeWhatsapp: cleanAssigneeWhatsapp } : {}),
            dueDate: date,
            priority,
            status: 'pending',
          },
          {
            filePayload,
            initialNote: initialNote.trim() || undefined,
            notifyWhatsapp,
          }
        );
      } else if (mode === 'user') {
        const cleanWa = userWhatsapp.trim();
        await onAddUser({
          id: `usr-${Date.now()}`,
          name: { en: title.trim(), ar: title.trim() },
          email: secondary.trim() || 'member@kayanatalola.sa',
          ...(cleanWa ? { whatsappPhone: cleanWa } : {}),
          role,
          department: {
            en: tertiary.trim() || 'Project Operations',
            ar: tertiary.trim() || 'عمليات المشاريع',
          },
          assignedProjects: 0,
          assignedProjectIds: [],
          active: true,
          lastActive: todayIso,
        });
      } else if (mode === 'document') {
        if (!activeProjectId) return;
        const docId = `doc_${Date.now()}`;
        const docItem: DocumentItem = {
          id: docId,
          docNo: `DOC-KYN-${idSuffix}`,
          projectId: activeProjectId,
          title: { en: title.trim(), ar: title.trim() },
          category: docCategory,
          revision: secondary.trim() || 'Rev 00',
          uploadedBy: {
            en: tertiary.trim() || 'Document Control Team',
            ar: tertiary.trim() || 'فريق مراقبة الوثائق',
          },
          updatedDate: todayIso,
          fileSize: pickedFile ? formatFileSize(pickedFile.size) : '120 KB',
          format: inferFormatFromUrlOrFile(pickedFile),
        };
        await onAddDocument(docItem, filePayload);
      }

      resetAndClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
          ? 'تعذر حفظ السجل. يرجى المحاولة مرة أخرى.'
          : 'Failed to save entry. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle =
    mode === 'wir'
      ? t.wir.modalTitle
      : mode === 'mir'
      ? t.mir.modalTitle
      : mode === 'task'
      ? t.tasks.modalTitle
      : mode === 'document'
      ? t.documents.modalTitle
      : t.users.modalTitle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E143D]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-white border border-[#DFC9EC] rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DFC9EC] shrink-0">
          <h2 className="text-base font-bold text-[#231F20]">{modalTitle}</h2>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label={t.actions.close}
            className="p-1.5 text-[#5E466E] hover:text-[#231F20] hover:bg-[#FAF6FD] rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {mode !== 'user' && (
            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.common.project}
              </label>
              <select
                value={activeProjectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name[lang]}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
              {mode === 'wir'
                ? t.wir.fieldDescription
                : mode === 'mir'
                ? t.mir.fieldMaterial
                : mode === 'task'
                ? t.tasks.fieldTitle
                : mode === 'document'
                ? t.documents.fieldTitle
                : t.users.fieldName}{' '}
              *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
            />
          </div>

          {mode === 'document' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.documents.fieldCategory}
                  </label>
                  <select
                    value={docCategory}
                    onChange={(e) =>
                      setDocCategory(e.target.value as DocumentItem['category'])
                    }
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                  >
                    <option value="specification">{t.docCategories.specification}</option>
                    <option value="method_statement">{t.docCategories.method_statement}</option>
                    <option value="hse_plan">{t.docCategories.hse_plan}</option>
                    <option value="contract">{t.docCategories.contract}</option>
                    <option value="manual">{t.docCategories.manual}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.documents.fieldRevision}
                  </label>
                  <input
                    type="text"
                    value={secondary}
                    onChange={(e) => setSecondary(e.target.value)}
                    placeholder="Rev 00"
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.documents.colUploader}
                </label>
                <input
                  type="text"
                  value={tertiary}
                  onChange={(e) => setTertiary(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.documents.fieldFile}
                </label>
                <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 border border-dashed border-[#C7A6DC] rounded-[4px] bg-[#F4ECF8] hover:bg-[#E6D6F0]/70 cursor-pointer transition-colors">
                  <div className="flex items-center gap-2 min-w-0">
                    <Paperclip className="w-4 h-4 text-[#0068B3] shrink-0" aria-hidden="true" />
                    <span className="text-xs text-[#231F20] truncate">
                      {pickedFile
                        ? `${pickedFile.name} · ${formatFileSize(pickedFile.size)}`
                        : t.collaboration.dropzoneHint}
                    </span>
                  </div>
                  {pickedFile && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setPickedFile(null);
                      }}
                      aria-label={t.actions.close}
                      className="text-[#5E466E] hover:text-[#D83A52]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <input
                    type="file"
                    onChange={handleFileChange}
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt"
                    className="sr-only"
                  />
                </label>
                <p className="mt-1 text-[11px] text-[#5E466E]">{t.collaboration.sizeNote}</p>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {mode === 'wir'
                    ? t.wir.fieldZone
                    : mode === 'mir'
                    ? t.mir.fieldSupplier
                    : mode === 'task'
                    ? t.tasks.fieldAssignee
                    : t.users.fieldEmail}
                </label>
                <input
                  type={mode === 'user' ? 'email' : 'text'}
                  value={secondary}
                  onChange={(e) => setSecondary(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>

              {(mode === 'wir' || mode === 'task') && (
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.common.discipline}
                  </label>
                  <select
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value as Discipline)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                  >
                    <option value="civil">{t.disciplines.civil}</option>
                    <option value="structural">{t.disciplines.structural}</option>
                    <option value="mep">{t.disciplines.mep}</option>
                    <option value="architectural">{t.disciplines.architectural}</option>
                    <option value="hse">{t.disciplines.hse}</option>
                  </select>
                </div>
              )}

              {mode === 'mir' && (
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldBatch}
                  </label>
                  <input
                    type="text"
                    value={tertiary}
                    onChange={(e) => setTertiary(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                  />
                </div>
              )}

              {mode === 'user' && (
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.users.fieldRole}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserMember['role'])}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                  >
                    <option value="ceo">{t.roles.ceo}</option>
                    <option value="project_director">{t.roles.project_director}</option>
                    <option value="accounts_manager">{t.roles.accounts_manager}</option>
                    <option value="procurement_officer">{t.roles.procurement_officer}</option>
                    <option value="qa_qc_manager">{t.roles.qa_qc_manager}</option>
                    <option value="resident_engineer">{t.roles.resident_engineer}</option>
                    <option value="site_engineer">{t.roles.site_engineer}</option>
                    <option value="document_controller">{t.roles.document_controller}</option>
                    <option value="planning_engineer">{t.roles.planning_engineer}</option>
                    <option value="hr_attendance">{t.roles.hr_attendance}</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {mode === 'mir' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.mir.fieldQuantity}
                </label>
                <input
                  type="text"
                  value={fourth}
                  onChange={(e) => setFourth(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.mir.colReceived}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>
            </div>
          )}

          {mode === 'wir' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.wir.fieldInspector}
                </label>
                <input
                  type="text"
                  value={tertiary}
                  onChange={(e) => setTertiary(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.wir.colInspectionDate}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>
            </div>
          )}

          {mode === 'task' && (
            <div className="space-y-4">
              {assignableMembers.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.tasks.selectTeamMember}
                  </label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => handleSelectTeamMember(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                  >
                    <option value="custom">{t.tasks.customAssigneeOption}</option>
                    {assignableMembers
                      .filter((m) => m.active)
                      .map((member) => (
                        <option key={member.id} value={member.id}>
                          {lang === 'ar' ? member.nameAr : member.nameEn} · {t.roles[member.role]}
                          {member.isPending ? ` · ${t.tasks.pendingApprovalTag}` : ''}
                        </option>
                      ))}
                  </select>
                  {isAdmin && (
                    <p className="mt-1 text-[11px] text-[#0068B3]">
                      {t.tasks.autoGrantProjectAccess}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.tasks.fieldPriority}
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                  >
                    <option value="high">{t.priorities.high}</option>
                    <option value="medium">{t.priorities.medium}</option>
                    <option value="low">{t.priorities.low}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.tasks.fieldDueDate}
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.tasks.fieldAssigneeWhatsapp}
                </label>
                <input
                  type="tel"
                  value={assigneeWhatsapp}
                  onChange={(e) => setAssigneeWhatsapp(e.target.value)}
                  placeholder="+966501234567"
                  className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>

              <label className="flex items-center gap-2.5 px-3 py-2 rounded-[4px] border border-[#DFC9EC] bg-[#F4ECF8] hover:bg-[#E6D6F0]/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyWhatsapp}
                  onChange={(e) => setNotifyWhatsapp(e.target.checked)}
                  className="w-4 h-4 rounded border-[#C7A6DC] text-[#00854D] focus:ring-[#00854D]"
                />
                <MessageCircle className="w-3.5 h-3.5 text-[#00854D] shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium text-[#231F20]">
                  {t.tasks.notifyViaWhatsapp}
                </span>
              </label>
            </div>
          )}

          {mode === 'user' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.users.fieldDepartment}
                </label>
                <input
                  type="text"
                  value={tertiary}
                  onChange={(e) => setTertiary(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.users.fieldWhatsapp}
                </label>
                <input
                  type="tel"
                  value={userWhatsapp}
                  onChange={(e) => setUserWhatsapp(e.target.value)}
                  placeholder="+966501234567"
                  className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>
            </div>
          )}

          {(mode === 'wir' || mode === 'mir' || mode === 'task') && (
            <div className="pt-2 border-t border-[#DFC9EC] space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.collaboration.optionalAttachment}
                </label>
                <label className="flex items-center justify-between gap-3 px-3.5 py-2 border border-dashed border-[#C7A6DC] rounded-[4px] bg-[#F4ECF8] hover:bg-[#E6D6F0]/70 cursor-pointer transition-colors">
                  <div className="flex items-center gap-2 min-w-0">
                    <Paperclip className="w-4 h-4 text-[#0068B3] shrink-0" aria-hidden="true" />
                    <span className="text-xs text-[#231F20] truncate">
                      {pickedFile
                        ? `${pickedFile.name} · ${formatFileSize(pickedFile.size)}`
                        : t.collaboration.dropzoneHint}
                    </span>
                  </div>
                  {pickedFile && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setPickedFile(null);
                      }}
                      aria-label={t.actions.close}
                      className="text-[#5E466E] hover:text-[#D83A52]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <input
                    type="file"
                    onChange={handleFileChange}
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt,.dwg,.dxf"
                    className="sr-only"
                  />
                </label>
                <p className="mt-1 text-[11px] text-[#5E466E]">{t.collaboration.sizeNote}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.collaboration.optionalInitialNote}
                </label>
                <textarea
                  rows={2}
                  value={initialNote}
                  onChange={(e) => setInitialNote(e.target.value)}
                  placeholder={t.collaboration.optionalInitialNotePlaceholder}
                  className="w-full px-3 py-2 text-xs bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] resize-none focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#5E466E]">{t.common.prototypeMemoryNote}</p>

          {submitError && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] border border-[#D83A52]/25 rounded-[4px]">
              {submitError}
            </div>
          )}

          {mode !== 'user' && !activeProjectId && (
            <div className="px-3 py-2 rounded-[4px] bg-[#FFF3DD] border border-[#F29B1E]/40 text-xs font-medium text-[#965400]">
              {t.permissions.noProjectsAssignedEmpty}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#DFC9EC]">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-4 py-2 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] transition-colors"
            >
              {t.actions.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting || (mode !== 'user' && !activeProjectId)}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-60 rounded-[4px] transition-colors"
            >
              {submitting ? t.collaboration.uploading : t.actions.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
