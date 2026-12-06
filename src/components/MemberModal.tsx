import { useEffect, useMemo, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  DepartmentPortal,
  Language,
  Project,
  UserAccessStatus,
  UserMember,
  UserPermissions,
  UserProfile,
} from '../types';
import { translations } from '../i18n';
import {
  getDefaultPermissionsForRole,
  getDefaultPortalForRole,
} from '../services/pmsFirestore';

interface MemberModalProps {
  lang: Language;
  isOpen: boolean;
  editingMember: UserMember | null;
  projects?: Project[];
  registeredUsers?: UserProfile[];
  onClose: () => void;
  onAddMember: (member: UserMember) => Promise<void> | void;
  onUpdateMember: (member: UserMember) => Promise<void> | void;
  onUpdateUserPermissions?: (
    targetUser: UserProfile,
    updates: {
      accessStatus: UserAccessStatus;
      role: 'member' | 'admin';
      pmsRole: UserMember['role'];
      departmentPortal: DepartmentPortal;
      permissions: UserPermissions;
      assignedProjectIds?: string[];
    }
  ) => Promise<void>;
  onRequestDeleteMember?: (member: UserMember) => void;
}

export function MemberModal({
  lang,
  isOpen,
  editingMember,
  projects = [],
  registeredUsers = [],
  onClose,
  onAddMember,
  onUpdateMember,
  onUpdateUserPermissions,
  onRequestDeleteMember,
}: MemberModalProps) {
  const t = translations[lang];

  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [role, setRole] = useState<UserMember['role']>('site_engineer');
  const [departmentEn, setDepartmentEn] = useState('');
  const [departmentAr, setDepartmentAr] = useState('');
  const [assignedProjects, setAssignedProjects] = useState('1');
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [lastActive, setLastActive] = useState('2026-11-26');
  const [active, setActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const initializedKeyRef = useRef<string | null>(null);
  const initialAssignedIdsRef = useRef<string[]>([]);

  const linkedAccount = useMemo(() => {
    const clean = email.trim().toLowerCase();
    if (!clean) return null;
    return (
      registeredUsers.find((u) => u.email.trim().toLowerCase() === clean) || null
    );
  }, [email, registeredUsers]);

  useEffect(() => {
    if (!isOpen) {
      initializedKeyRef.current = null;
      return;
    }
    const nextInitKey = editingMember ? `edit:${editingMember.id}` : 'create';
    if (initializedKeyRef.current === nextInitKey) {
      return;
    }
    initializedKeyRef.current = nextInitKey;
    setError('');
    setSubmitting(false);

    if (editingMember) {
      setNameEn(editingMember.name.en);
      setNameAr(editingMember.name.ar === editingMember.name.en ? '' : editingMember.name.ar);
      setEmail(editingMember.email);
      setWhatsappPhone(editingMember.whatsappPhone || '');
      setRole(editingMember.role);
      setDepartmentEn(editingMember.department.en);
      setDepartmentAr(
        editingMember.department.ar === editingMember.department.en
          ? ''
          : editingMember.department.ar
      );
      const matched = registeredUsers.find(
        (u) => u.email.trim().toLowerCase() === editingMember.email.trim().toLowerCase()
      );
      const hasExplicitAccountProjects =
        Boolean(matched) &&
        (matched!.accessStatus !== 'pending' ||
          (Array.isArray(matched!.assignedProjectIds) &&
            matched!.assignedProjectIds.length > 0));
      const initialIds = hasExplicitAccountProjects
        ? matched!.assignedProjectIds || []
        : editingMember.assignedProjectIds || [];
      initialAssignedIdsRef.current = initialIds;
      setSelectedProjectIds(initialIds);
      setAssignedProjects(
        matched && matched.role !== 'admin'
          ? String(initialIds.length)
          : String(
              initialIds.length > 0 ? initialIds.length : editingMember.assignedProjects
            )
      );
      setLastActive(editingMember.lastActive);
      setActive(editingMember.active);
    } else {
      initialAssignedIdsRef.current = [];
      setNameEn('');
      setNameAr('');
      setEmail('');
      setWhatsappPhone('');
      setRole('site_engineer');
      setDepartmentEn('');
      setDepartmentAr('');
      setSelectedProjectIds([]);
      setAssignedProjects('0');
      setLastActive(new Date().toISOString().slice(0, 10));
      setActive(true);
    }
  }, [isOpen, editingMember, registeredUsers]);

  if (!isOpen) return null;

  const isEditing = Boolean(editingMember);

  const toggleProjectSelection = (projectId: string, checked: boolean) => {
    const nextIds = checked
      ? Array.from(new Set([...selectedProjectIds, projectId]))
      : selectedProjectIds.filter((id) => id !== projectId);
    setSelectedProjectIds(nextIds);
    setAssignedProjects(String(nextIds.length));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanNameEn = nameEn.trim();
    const cleanEmail = email.trim();
    if (!cleanNameEn || cleanEmail.length < 3 || !cleanEmail.includes('@')) {
      setError(
        lang === 'en'
          ? 'Please enter the member name and a valid corporate email.'
          : 'يرجى إدخال اسم العضو وبريد إلكتروني صحيح.'
      );
      return;
    }

    const cleanDeptEn = departmentEn.trim() || 'Project Operations';
    const cleanDeptAr = departmentAr.trim() || (departmentEn.trim() || 'عمليات المشاريع');
    const isLinkedNonAdmin = Boolean(linkedAccount && linkedAccount.role !== 'admin');
    const numericProjects = isLinkedNonAdmin
      ? selectedProjectIds.length
      : selectedProjectIds.length > 0
      ? selectedProjectIds.length
      : Math.max(0, Math.round(Number(assignedProjects) || 0));

    const cleanWhatsapp = whatsappPhone.trim();
    const payload: UserMember = {
      id: editingMember ? editingMember.id : `usr-${Date.now()}`,
      name: {
        en: cleanNameEn,
        ar: nameAr.trim() || cleanNameEn,
      },
      email: cleanEmail,
      whatsappPhone: cleanWhatsapp,
      role,
      department: {
        en: cleanDeptEn,
        ar: cleanDeptAr,
      },
      assignedProjects: numericProjects,
      assignedProjectIds: selectedProjectIds,
      active,
      lastActive: /^\d{4}-\d{2}-\d{2}$/.test(lastActive) ? lastActive : '2026-11-26',
    };

    setSubmitting(true);
    setError('');
    try {
      if (editingMember) {
        await onUpdateMember(payload);
      } else {
        await onAddMember(payload);
      }

      if (linkedAccount && linkedAccount.role !== 'admin' && onUpdateUserPermissions) {
        const roleChanged = role !== linkedAccount.pmsRole;
        const hasAnyPerm = Object.values(linkedAccount.permissions).some(Boolean);
        const nextStatus =
          linkedAccount.accessStatus === 'pending' && selectedProjectIds.length > 0
            ? 'approved'
            : linkedAccount.accessStatus;
        await onUpdateUserPermissions(linkedAccount, {
          accessStatus: nextStatus,
          role: linkedAccount.role,
          pmsRole: role,
          departmentPortal: roleChanged
            ? getDefaultPortalForRole(role)
            : linkedAccount.departmentPortal,
          permissions:
            roleChanged || (nextStatus === 'approved' && !hasAnyPerm)
              ? getDefaultPermissionsForRole(role)
              : linkedAccount.permissions,
          assignedProjectIds: selectedProjectIds,
        });
      }

      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
          ? 'تعذر حفظ بيانات العضو والمشاريع المعيّنة.'
          : 'Failed to save member details and assigned projects.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E143D]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-[#DFC9EC] rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DFC9EC]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="member-modal-title" className="text-base font-bold text-[#231F20]">
                {isEditing ? t.users.editModalTitle : t.users.modalTitle}
              </h2>
              {isEditing && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-[3px] border ${
                    !linkedAccount
                      ? 'bg-[#FAF6FD] text-[#5E466E] border-[#DFC9EC]'
                      : linkedAccount.accessStatus === 'approved'
                      ? 'bg-[#D5F5E3] text-[#00643A] border-[#00854D]/25'
                      : linkedAccount.accessStatus === 'pending'
                      ? 'bg-[#FFF3DD] text-[#965400] border-[#F29B1E]/35'
                      : 'bg-[#FFEAEF] text-[#D83A52] border-[#D83A52]/25'
                  }`}
                >
                  {!linkedAccount
                    ? lang === 'ar'
                      ? 'مدعو مسبقاً'
                      : 'Pre-invited'
                    : linkedAccount.accessStatus === 'approved'
                    ? t.permissions.statusApproved
                    : linkedAccount.accessStatus === 'pending'
                    ? t.permissions.statusPending
                    : t.permissions.statusRevoked}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#5E466E]">{t.common.prototypeMemoryNote}</p>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.users.fieldName} *
              </label>
              <input
                type="text"
                required
                placeholder={lang === 'en' ? 'Eng. Tariq Al-Qahtani' : 'م. طارق القحطاني'}
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.users.fieldNameAr}
              </label>
              <input
                type="text"
                dir="rtl"
                placeholder="م. طارق القحطاني"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.users.fieldEmail} *
              </label>
              <input
                type="email"
                required
                placeholder="member@kayanatalola.sa"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.users.fieldWhatsapp}
              </label>
              <input
                type="tel"
                placeholder="+966501234567"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>
          </div>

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
              <option value="hr_attendance">{t.roles.hr_attendance}</option>
              <option value="qa_qc_manager">{t.roles.qa_qc_manager}</option>
              <option value="resident_engineer">{t.roles.resident_engineer}</option>
              <option value="site_engineer">{t.roles.site_engineer}</option>
              <option value="document_controller">{t.roles.document_controller}</option>
              <option value="planning_engineer">{t.roles.planning_engineer}</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.users.fieldDepartment}
              </label>
              <input
                type="text"
                placeholder={lang === 'en' ? 'Project Operations' : 'Project Operations'}
                value={departmentEn}
                onChange={(e) => setDepartmentEn(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.users.fieldDepartmentAr}
              </label>
              <input
                type="text"
                dir="rtl"
                placeholder="عمليات المشاريع"
                value={departmentAr}
                onChange={(e) => setDepartmentAr(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.users.fieldAssignedProjects}
              </label>
              <input
                type="number"
                min="0"
                step="1"
                readOnly={Boolean(linkedAccount && linkedAccount.role !== 'admin')}
                value={
                  linkedAccount && linkedAccount.role !== 'admin'
                    ? String(selectedProjectIds.length)
                    : assignedProjects
                }
                onChange={(e) => setAssignedProjects(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-data tabular-nums bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.users.fieldLastActive}
              </label>
              <input
                type="date"
                value={lastActive}
                onChange={(e) => setLastActive(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.users.fieldAccountStatus}
              </label>
              <select
                value={active ? 'active' : 'inactive'}
                onChange={(e) => setActive(e.target.value === 'active')}
                className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              >
                <option value="active">{t.common.active}</option>
                <option value="inactive">{t.common.inactive}</option>
              </select>
            </div>
          </div>

          {projects.length > 0 && (!linkedAccount || linkedAccount.role !== 'admin') && (
            <div className="rounded-[6px] border border-[#DFC9EC] bg-[#FAF6FD] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#231F20]">
                    <span>{t.permissions.assignedProjectsTitle}</span>
                    <span className="font-mono-data tabular-nums text-[11px] text-[#0068B3]">
                      {selectedProjectIds.length} / {projects.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5E466E] mt-0.5">
                    {linkedAccount
                      ? lang === 'ar'
                        ? 'سيتم تحديث صلاحية المشاريع لهذا الحساب مباشرة عند الحفظ.'
                        : 'Updates this user account’s real project access directly on save.'
                      : lang === 'ar'
                      ? 'يتم حفظ عدد المشاريع في الدليل وتطبيق الصلاحيات بعد تسجيل دخول المستخدم.'
                      : 'Saves project count in Team Directory; full workspace access applies once user signs in.'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const allIds = projects.map((p) => p.id);
                      setSelectedProjectIds(allIds);
                      setAssignedProjects(String(allIds.length));
                    }}
                    className="px-2 py-1 text-[11px] font-medium text-[#0068B3] bg-white border border-[#C7A6DC] hover:bg-[#E2F0FA]/35 rounded-[4px]"
                  >
                    {t.permissions.selectAllProjects}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProjectIds([]);
                      setAssignedProjects('0');
                    }}
                    className="px-2 py-1 text-[11px] font-medium text-[#5E466E] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px]"
                  >
                    {t.permissions.clearAllProjects}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                {projects.map((project) => {
                  const isChecked = selectedProjectIds.includes(project.id);
                  return (
                    <label
                      key={project.id}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] border text-xs cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-[#0068B3]/45 bg-white text-[#231F20]'
                          : 'border-[#DFC9EC] bg-white/70 text-[#5E466E] hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) =>
                          toggleProjectSelection(project.id, e.target.checked)
                        }
                        className="w-3.5 h-3.5 accent-[#0068B3] rounded shrink-0"
                      />
                      <span className="font-mono-data text-[11px] font-semibold text-[#0068B3] shrink-0">
                        {project.code}
                      </span>
                      <span className="truncate font-medium">
                        {project.name[lang]}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#DFC9EC]">
            <div>
              {isEditing && editingMember && onRequestDeleteMember && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => onRequestDeleteMember(editingMember)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] hover:bg-[#FFD6DF] border border-[#D83A52]/25 rounded-[4px] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.actions.removeMember}</span>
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
                disabled={submitting}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-60 rounded-[4px] transition-colors"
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
