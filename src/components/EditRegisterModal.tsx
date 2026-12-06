import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, MessageCircle, Trash2, X } from 'lucide-react';
import {
  ApprovalStatus,
  Discipline,
  Language,
  MIRItem,
  Project,
  TaskPriority,
  TaskStatus,
  UserMember,
  UserProfile,
  WIRItem,
  WorkTask,
} from '../types';
import { translations } from '../i18n';

export type EditableRegisterTarget =
  | { type: 'wir'; data: WIRItem }
  | { type: 'mir'; data: MIRItem }
  | { type: 'task'; data: WorkTask }
  | null;

interface EditRegisterModalProps {
  lang: Language;
  target: EditableRegisterTarget;
  projects: Project[];
  users?: UserMember[];
  registeredUsers?: UserProfile[];
  isAdmin: boolean;
  canApproveRegisters: boolean;
  canManageTasks?: boolean;
  onClose: () => void;
  onUpdateWir: (wir: WIRItem) => Promise<void> | void;
  onUpdateMir: (mir: MIRItem) => Promise<void> | void;
  onUpdateTask?: (
    task: WorkTask,
    options?: { notifyAssignee?: boolean }
  ) => Promise<void> | void;
  onDelete?: (target: NonNullable<EditableRegisterTarget>) => void;
}

const APPROVAL_STATUSES: ApprovalStatus[] = [
  'under_review',
  'approved',
  'approved_comments',
  'revise_resubmit',
  'rejected',
];

const TASK_STATUSES: TaskStatus[] = ['pending', 'in_progress', 'blocked', 'completed'];
const TASK_PRIORITIES: TaskPriority[] = ['high', 'medium', 'low'];

const DISCIPLINES: Discipline[] = [
  'civil',
  'structural',
  'mep',
  'architectural',
  'hse',
];

export function EditRegisterModal({
  lang,
  target,
  projects,
  users = [],
  registeredUsers = [],
  isAdmin,
  canApproveRegisters,
  canManageTasks = true,
  onClose,
  onUpdateWir,
  onUpdateMir,
  onUpdateTask,
  onDelete,
}: EditRegisterModalProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';

  // Shared fields
  const [refNo, setRefNo] = useState('');
  const [status, setStatus] = useState<ApprovalStatus>('under_review');
  const [inspectorEn, setInspectorEn] = useState('');
  const [inspectorAr, setInspectorAr] = useState('');
  const [remarksEn, setRemarksEn] = useState('');
  const [remarksAr, setRemarksAr] = useState('');

  // WIR & Task shared fields
  const [titleEn, setTitleEn] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [discipline, setDiscipline] = useState<Discipline>('structural');

  // WIR fields
  const [zoneEn, setZoneEn] = useState('');
  const [zoneAr, setZoneAr] = useState('');
  const [submittedDate, setSubmittedDate] = useState('');
  const [inspectionDate, setInspectionDate] = useState('');

  // MIR fields
  const [materialEn, setMaterialEn] = useState('');
  const [materialAr, setMaterialAr] = useState('');
  const [supplierEn, setSupplierEn] = useState('');
  const [supplierAr, setSupplierAr] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [quantityEn, setQuantityEn] = useState('');
  const [quantityAr, setQuantityAr] = useState('');
  const [receivedDate, setReceivedDate] = useState('');

  // Task fields
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('pending');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [assigneeEn, setAssigneeEn] = useState('');
  const [assigneeAr, setAssigneeAr] = useState('');
  const [assigneeEmail, setAssigneeEmail] = useState('');
  const [assigneeWhatsapp, setAssigneeWhatsapp] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string>('custom');
  const [dueDate, setDueDate] = useState('');
  const [notifyAssignee, setNotifyAssignee] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const initTargetKeyRef = useRef<string | null>(null);

  const assignableUsers = useMemo(() => {
    const seenEmails = new Set<string>();
    const list: Array<{
      id: string;
      nameEn: string;
      nameAr: string;
      email: string;
      whatsappPhone: string;
      role: UserMember['role'];
      isPending?: boolean;
    }> = [];

    for (const u of users) {
      if (!u.active) continue;
      const emailKey = (u.email || '').trim().toLowerCase();
      if (emailKey) seenEmails.add(emailKey);
      list.push({
        id: u.id,
        nameEn: u.name.en,
        nameAr: u.name.ar,
        email: u.email,
        whatsappPhone: u.whatsappPhone || '',
        role: u.role,
      });
    }

    for (const acc of registeredUsers) {
      const allowPending = isAdmin && acc.accessStatus === 'pending';
      if (acc.accessStatus !== 'approved' && !allowPending) continue;
      const emailKey = (acc.email || '').trim().toLowerCase();
      if (!emailKey || seenEmails.has(emailKey)) continue;
      seenEmails.add(emailKey);
      list.push({
        id: `acc_${acc.uid}`,
        nameEn: acc.displayName || acc.email,
        nameAr: acc.displayName || acc.email,
        email: acc.notificationPrefs?.notificationEmail || acc.email,
        whatsappPhone: acc.notificationPrefs?.whatsappNumber || '',
        role: acc.pmsRole,
        isPending: allowPending,
      });
    }

    return list;
  }, [users, registeredUsers, isAdmin]);

  useEffect(() => {
    if (!target) {
      initTargetKeyRef.current = null;
      return;
    }
    const nextKey = `${target.type}:${target.data.id}`;
    if (initTargetKeyRef.current === nextKey) {
      return;
    }
    initTargetKeyRef.current = nextKey;
    setError('');
    setSubmitting(false);
    setNotifyAssignee(false);

    if (target.type === 'wir') {
      const w = target.data;
      setRefNo(w.refNo);
      setStatus(w.status);
      setTitleEn(w.title.en);
      setTitleAr(w.title.ar === w.title.en ? '' : w.title.ar);
      setDiscipline(w.discipline);
      setZoneEn(w.zone.en);
      setZoneAr(w.zone.ar === w.zone.en ? '' : w.zone.ar);
      setInspectorEn(w.inspector.en);
      setInspectorAr(w.inspector.ar === w.inspector.en ? '' : w.inspector.ar);
      setSubmittedDate(w.submittedDate);
      setInspectionDate(w.inspectionDate);
      setRemarksEn(w.remarks.en);
      setRemarksAr(w.remarks.ar === w.remarks.en ? '' : w.remarks.ar);
    } else if (target.type === 'mir') {
      const m = target.data;
      setRefNo(m.refNo);
      setStatus(m.status);
      setMaterialEn(m.material.en);
      setMaterialAr(m.material.ar === m.material.en ? '' : m.material.ar);
      setSupplierEn(m.supplier.en);
      setSupplierAr(m.supplier.ar === m.supplier.en ? '' : m.supplier.ar);
      setBatchNo(m.batchNo);
      setQuantityEn(m.quantity.en);
      setQuantityAr(m.quantity.ar === m.quantity.en ? '' : m.quantity.ar);
      setReceivedDate(m.receivedDate);
      setInspectorEn(m.inspector.en);
      setInspectorAr(m.inspector.ar === m.inspector.en ? '' : m.inspector.ar);
      setRemarksEn(m.remarks.en);
      setRemarksAr(m.remarks.ar === m.remarks.en ? '' : m.remarks.ar);
    } else {
      const task = target.data;
      setRefNo(task.code);
      setTaskStatus(task.status);
      setPriority(task.priority);
      setDiscipline(task.discipline);
      setTitleEn(task.title.en);
      setTitleAr(task.title.ar === task.title.en ? '' : task.title.ar);
      setAssigneeEn(task.assignee.en);
      setAssigneeAr(task.assignee.ar === task.assignee.en ? '' : task.assignee.ar);
      setAssigneeEmail(task.assigneeEmail || '');
      setAssigneeWhatsapp(task.assigneeWhatsapp || '');
      setDueDate(task.dueDate);
      const matched = assignableUsers.find(
        (u) =>
          (task.assigneeEmail && u.email.toLowerCase() === task.assigneeEmail.toLowerCase()) ||
          u.nameEn.toLowerCase() === task.assignee.en.toLowerCase()
      );
      setSelectedUserId(matched ? matched.id : 'custom');
    }
  }, [target, assignableUsers]);

  if (!target) return null;

  const isWir = target.type === 'wir';
  const isMir = target.type === 'mir';
  const isTask = target.type === 'task';

  const isLocked = isTask
    ? (target.data.status === 'completed' && !isAdmin) || (!canManageTasks && !isAdmin)
    : target.data.status === 'rejected' && !isAdmin;
  const canEditStatus = isTask ? canManageTasks || isAdmin : isAdmin || canApproveRegisters;

  const linkedProject = projects.find((p) => p.id === target.data.projectId);
  const projectLabel = linkedProject
    ? `${linkedProject.code} — ${linkedProject.name[lang]}`
    : target.data.projectId;

  const handleSelectTeamMember = (memberId: string) => {
    setSelectedUserId(memberId);
    if (memberId === 'custom') return;
    const member = assignableUsers.find((u) => u.id === memberId);
    if (member) {
      setAssigneeEn(member.nameEn);
      setAssigneeAr(member.nameAr === member.nameEn ? '' : member.nameAr);
      setAssigneeEmail(member.email || '');
      setAssigneeWhatsapp(member.whatsappPhone || '');
      setNotifyAssignee(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || isLocked) return;

    const cleanRef = refNo.trim();
    if (cleanRef.length < 2) {
      setError(
        lang === 'en'
          ? 'Reference code must be at least 2 characters.'
          : 'يجب أن لا يقل الرمز المرجعي عن حرفين.'
      );
      return;
    }

    if (isTask) {
      if (!titleEn.trim() || !assigneeEn.trim()) {
        setError(
          lang === 'en'
            ? 'Please enter the task title and assignee.'
            : 'يرجى إدخال عنوان المهمة واسم المسؤول.'
        );
        return;
      }

      if (!onUpdateTask) return;
      const payload: WorkTask = {
        ...target.data,
        code: cleanRef,
        title: {
          en: titleEn.trim(),
          ar: titleAr.trim() || titleEn.trim(),
        },
        discipline,
        assignee: {
          en: assigneeEn.trim(),
          ar: assigneeAr.trim() || assigneeEn.trim(),
        },
        assigneeEmail: assigneeEmail.trim(),
        assigneeWhatsapp: assigneeWhatsapp.trim(),
        dueDate: dueDate || target.data.dueDate,
        priority,
        status: taskStatus,
      };

      setSubmitting(true);
      try {
        await onUpdateTask(payload, { notifyAssignee });
        onClose();
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (isWir) {
      if (!titleEn.trim() || !zoneEn.trim() || !inspectorEn.trim()) {
        setError(
          lang === 'en'
            ? 'Please complete inspection scope, zone, and inspector.'
            : 'يرجى إكمال نطاق الفحص والمنطقة والمفتش.'
        );
        return;
      }

      const payload: WIRItem = {
        ...target.data,
        refNo: cleanRef,
        title: {
          en: titleEn.trim(),
          ar: titleAr.trim() || titleEn.trim(),
        },
        discipline,
        zone: {
          en: zoneEn.trim(),
          ar: zoneAr.trim() || zoneEn.trim(),
        },
        inspector: {
          en: inspectorEn.trim(),
          ar: inspectorAr.trim() || inspectorEn.trim(),
        },
        submittedDate: submittedDate || target.data.submittedDate,
        inspectionDate: inspectionDate || target.data.inspectionDate,
        status: canEditStatus ? status : target.data.status,
        remarks: {
          en: remarksEn.trim() || 'Updated WIR details.',
          ar: remarksAr.trim() || remarksEn.trim() || 'تم تحديث تفاصيل طلب الفحص.',
        },
      };

      setSubmitting(true);
      try {
        await onUpdateWir(payload);
        onClose();
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!materialEn.trim() || !supplierEn.trim() || !batchNo.trim() || !quantityEn.trim()) {
      setError(
        lang === 'en'
          ? 'Please complete material, supplier, batch number, and quantity.'
          : 'يرجى إكمال وصف المادة والمورد ورقم التشغيلة والكمية.'
      );
      return;
    }

    const payload: MIRItem = {
      ...target.data,
      refNo: cleanRef,
      material: {
        en: materialEn.trim(),
        ar: materialAr.trim() || materialEn.trim(),
      },
      supplier: {
        en: supplierEn.trim(),
        ar: supplierAr.trim() || supplierEn.trim(),
      },
      batchNo: batchNo.trim(),
      quantity: {
        en: quantityEn.trim(),
        ar: quantityAr.trim() || quantityEn.trim(),
      },
      receivedDate: receivedDate || target.data.receivedDate,
      inspector: {
        en: inspectorEn.trim() || 'Eng. Tariq Al-Qahtani',
        ar: inspectorAr.trim() || inspectorEn.trim() || 'م. طارق القحطاني',
      },
      status: canEditStatus ? status : target.data.status,
      remarks: {
        en: remarksEn.trim() || 'Updated MIR details.',
        ar: remarksAr.trim() || remarksEn.trim() || 'تم تحديث تفاصيل طلب فحص المواد.',
      },
    };

    setSubmitting(true);
    try {
      await onUpdateMir(payload);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle = isTask
    ? t.tasks.editModalTitle
    : isWir
    ? t.wir.editModalTitle
    : t.mir.editModalTitle;
  const modalSubtitle = isTask
    ? t.tasks.editModalSubtitle
    : isWir
    ? t.wir.editModalSubtitle
    : t.mir.editModalSubtitle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E143D]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-register-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border border-[#DFC9EC] rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DFC9EC]">
          <div>
            <h2 id="edit-register-modal-title" className="text-base font-bold text-[#231F20]">
              {modalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#5E466E]">{modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.actions.close}
            className="p-1.5 text-[#5E466E] hover:text-[#231F20] hover:bg-[#FAF6FD] rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068B3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] border border-[#D83A52]/25 rounded-[4px]">
              {error}
            </div>
          )}

          {isLocked && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-[#965400] bg-[#FFF8EB] border border-[#F29B1E]/40 rounded-[4px]">
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isTask
                  ? t.tasks.completedLocked
                  : isWir
                  ? t.wir.rejectedLocked
                  : t.mir.rejectedLocked}
              </span>
            </div>
          )}

          {/* Read-only Project Banner */}
          <div className="px-3.5 py-2.5 bg-[#FAF6FD] border border-[#DFC9EC] rounded-[4px] flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#5E466E]">{t.common.project}</span>
            <span className="text-xs font-semibold text-[#231F20] truncate">{projectLabel}</span>
          </div>

          <div
            className={`grid grid-cols-1 ${
              isWir || isTask ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
            } gap-4`}
          >
            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {isTask ? t.tasks.fieldCode : isWir ? t.wir.fieldRefNo : t.mir.fieldRefNo} *
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={refNo}
                onChange={(e) => setRefNo(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
              />
            </div>

            {(isWir || isTask) && (
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.common.discipline}
                </label>
                <select
                  disabled={isLocked}
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value as Discipline)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                >
                  {DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {t.disciplines[d]}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {isTask ? t.tasks.fieldStatus : t.common.status}
              </label>
              {isTask ? (
                <select
                  disabled={isLocked || !canEditStatus}
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD] disabled:text-[#5E466E]"
                >
                  {TASK_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {t.statuses[st]}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  disabled={isLocked || !canEditStatus}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ApprovalStatus)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD] disabled:text-[#5E466E]"
                >
                  {APPROVAL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {t.statuses[st]}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {isTask && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.tasks.fieldTitle} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.tasks.fieldTitleAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={isLocked}
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.tasks.fieldPriority}
                  </label>
                  <select
                    disabled={isLocked}
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  >
                    {TASK_PRIORITIES.map((pr) => (
                      <option key={pr} value={pr}>
                        {t.priorities[pr]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.tasks.fieldDueDate}
                  </label>
                  <input
                    type="date"
                    disabled={isLocked}
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>

              {assignableUsers.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.tasks.selectTeamMember}
                  </label>
                  <select
                    disabled={isLocked}
                    value={selectedUserId}
                    onChange={(e) => handleSelectTeamMember(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  >
                    <option value="custom">{t.tasks.customAssigneeOption}</option>
                    {assignableUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {isAr ? u.nameAr : u.nameEn} — {t.roles[u.role]}
                        {u.isPending ? ` · ${t.tasks.pendingApprovalTag}` : ''}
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
                    {t.tasks.fieldAssignee} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={assigneeEn}
                    onChange={(e) => {
                      setAssigneeEn(e.target.value);
                      setSelectedUserId('custom');
                    }}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.tasks.fieldAssigneeAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={isLocked}
                    value={assigneeAr}
                    onChange={(e) => setAssigneeAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.tasks.fieldAssigneeWhatsapp}
                </label>
                <input
                  type="tel"
                  disabled={isLocked}
                  value={assigneeWhatsapp}
                  onChange={(e) => {
                    setAssigneeWhatsapp(e.target.value);
                    if (e.target.value.trim()) setNotifyAssignee(true);
                  }}
                  placeholder="+966500000000"
                  className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                />
              </div>

              {!isLocked && (
                <label className="flex items-center gap-2.5 px-3 py-2 rounded-[4px] border border-[#DFC9EC] bg-[#F4ECF8] hover:bg-[#E6D6F0]/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyAssignee}
                    onChange={(e) => setNotifyAssignee(e.target.checked)}
                    className="w-4 h-4 rounded border-[#C7A6DC] text-[#00854D] focus:ring-[#00854D]"
                  />
                  <MessageCircle className="w-3.5 h-3.5 text-[#00854D] shrink-0" aria-hidden="true" />
                  <span className="text-xs font-medium text-[#231F20]">
                    {t.tasks.notifyOnReassign}
                  </span>
                </label>
              )}
            </>
          )}

          {isWir && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.wir.fieldDescription} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.wir.fieldDescriptionAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={isLocked}
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.wir.fieldZone} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={zoneEn}
                    onChange={(e) => setZoneEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.wir.fieldZoneAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={isLocked}
                    value={zoneAr}
                    onChange={(e) => setZoneAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.wir.fieldInspector} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={inspectorEn}
                    onChange={(e) => setInspectorEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.wir.fieldInspectorAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={isLocked}
                    value={inspectorAr}
                    onChange={(e) => setInspectorAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.wir.fieldSubmittedDate}
                  </label>
                  <input
                    type="date"
                    disabled={isLocked}
                    value={submittedDate}
                    onChange={(e) => setSubmittedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.wir.fieldInspectionDate}
                  </label>
                  <input
                    type="date"
                    disabled={isLocked}
                    value={inspectionDate}
                    onChange={(e) => setInspectionDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>
            </>
          )}

          {isMir && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldMaterial} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={materialEn}
                    onChange={(e) => setMaterialEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldMaterialAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={isLocked}
                    value={materialAr}
                    onChange={(e) => setMaterialAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldSupplier} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={supplierEn}
                    onChange={(e) => setSupplierEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldSupplierAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={isLocked}
                    value={supplierAr}
                    onChange={(e) => setSupplierAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldBatch} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={batchNo}
                    onChange={(e) => setBatchNo(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldQuantity} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={quantityEn}
                    onChange={(e) => setQuantityEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldQuantityAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={isLocked}
                    value={quantityAr}
                    onChange={(e) => setQuantityAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldReceivedDate}
                  </label>
                  <input
                    type="date"
                    disabled={isLocked}
                    value={receivedDate}
                    onChange={(e) => setReceivedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldInspector}
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={inspectorEn}
                    onChange={(e) => setInspectorEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                    {t.mir.fieldInspectorAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={isLocked}
                    value={inspectorAr}
                    onChange={(e) => setInspectorAr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                  />
                </div>
              </div>
            </>
          )}

          {/* Remarks for WIR / MIR */}
          {(isWir || isMir) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {isWir ? t.wir.fieldRemarksEn : t.mir.fieldRemarksEn}
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={remarksEn}
                  onChange={(e) => setRemarksEn(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {isWir ? t.wir.fieldRemarksAr : t.mir.fieldRemarksAr}
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  disabled={isLocked}
                  value={remarksAr}
                  onChange={(e) => setRemarksAr(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] disabled:bg-[#FAF6FD]"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-[#DFC9EC]">
            <div>
              {onDelete && (!isTask || canManageTasks || isAdmin) && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => onDelete(target)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] hover:bg-[#FFD6DF] border border-[#D83A52]/25 rounded-[4px] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.actions.deleteRecord}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] transition-colors"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting || isLocked}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-50 rounded-[4px] transition-colors"
              >
                {t.actions.save}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
