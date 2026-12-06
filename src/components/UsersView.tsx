import { useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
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
import { EmptyState } from './EmptyState';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  getDefaultPermissionsForRole,
  getDefaultPortalForRole,
} from '../services/pmsFirestore';

interface UsersViewProps {
  lang: Language;
  projects: Project[];
  users: UserMember[];
  currentUserUid?: string;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  registeredUsers: UserProfile[];
  onInviteUser: () => void;
  onEditUser: (member: UserMember) => void;
  onDeleteUser: (member: UserMember) => void;
  onToggleUserActive: (id: string) => void;
  onUpdateUserPermissions: (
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
  onUpdateRegisteredUserName: (
    targetUser: UserProfile,
    displayName: string
  ) => Promise<void>;
  onDeleteRegisteredUser: (targetUser: UserProfile) => void;
}

type PermissionUpdatePayload = {
  accessStatus: UserAccessStatus;
  role: 'member' | 'admin';
  pmsRole: UserMember['role'];
  departmentPortal: DepartmentPortal;
  permissions: UserPermissions;
  assignedProjectIds?: string[];
};

export function UsersView({
  lang,
  projects,
  users,
  currentUserUid,
  isAdmin,
  isPrimaryAdmin,
  registeredUsers,
  onInviteUser,
  onEditUser,
  onDeleteUser,
  onToggleUserActive,
  onUpdateUserPermissions,
  onUpdateRegisteredUserName,
  onDeleteRegisteredUser,
}: UsersViewProps) {
  const t = translations[lang];
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserMember['role']>('all');
  const [savingUids, setSavingUids] = useState<Record<string, boolean>>({});
  const [savedUid, setSavedUid] = useState<string | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [errorByUid, setErrorByUid] = useState<Record<string, string>>({});
  const [optimisticProjectsByUid, setOptimisticProjectsByUid] = useState<
    Record<string, string[]>
  >({});
  const [editingAccountUid, setEditingAccountUid] = useState<string | null>(null);
  const [accountNameDraft, setAccountNameDraft] = useState('');
  const pendingQueueRef = useRef<
    Record<string, { account: UserProfile; updates: PermissionUpdatePayload }>
  >({});
  const inFlightUidsRef = useRef<Set<string>>(new Set());

  const registeredByEmail = new Map<string, UserProfile>();
  for (const acc of registeredUsers) {
    const key = acc.email.trim().toLowerCase();
    if (key) registeredByEmail.set(key, acc);
  }
  const teamMemberByEmail = new Map<string, UserMember>();
  for (const member of users) {
    const key = member.email.trim().toLowerCase();
    if (key) teamMemberByEmail.set(key, member);
  }
  const projectById = new Map<string, Project>(projects.map((p) => [p.id, p]));

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.name.en.toLowerCase().includes(q) ||
      u.name.ar.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.department.en.toLowerCase().includes(q) ||
      u.department.ar.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const sortedAccounts = [...registeredUsers].sort((a, b) => {
    const rank = (u: UserProfile) =>
      u.accessStatus === 'pending' ? 0 : u.accessStatus === 'approved' ? 1 : 2;
    const diff = rank(a) - rank(b);
    if (diff !== 0) return diff;
    return a.email.localeCompare(b.email);
  });

  const pendingCount = registeredUsers.filter((u) => u.accessStatus === 'pending').length;

  const getInitials = (name: string) => {
    const cleaned = name.replace(/^(Eng\.|م\.)\s*/i, '').trim();
    const parts = cleaned.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const resolveAssignedProjectIds = (
    account: UserProfile,
    linkedDirectory?: UserMember
  ): string[] => {
    if (account.uid in optimisticProjectsByUid) {
      return optimisticProjectsByUid[account.uid];
    }
    if (account.accessStatus !== 'pending' && Array.isArray(account.assignedProjectIds)) {
      return account.assignedProjectIds;
    }
    if (account.assignedProjectIds && account.assignedProjectIds.length > 0) {
      return account.assignedProjectIds;
    }
    return linkedDirectory?.assignedProjectIds ?? [];
  };

  const applyPermissionUpdate = async (
    account: UserProfile,
    updates: PermissionUpdatePayload
  ) => {
    const uid = account.uid;
    const linkedDirectory = teamMemberByEmail.get(account.email.trim().toLowerCase());
    const preservedProjects =
      updates.assignedProjectIds ??
      (uid in optimisticProjectsByUid
        ? optimisticProjectsByUid[uid]
        : account.assignedProjectIds && account.assignedProjectIds.length > 0
        ? account.assignedProjectIds
        : account.accessStatus === 'pending' &&
          linkedDirectory?.assignedProjectIds &&
          linkedDirectory.assignedProjectIds.length > 0
        ? linkedDirectory.assignedProjectIds
        : account.assignedProjectIds ?? []);

    const normalizedUpdates: PermissionUpdatePayload = {
      ...updates,
      assignedProjectIds: preservedProjects,
    };

    setPermissionError(null);
    setErrorByUid((prev) => {
      if (!(uid in prev)) return prev;
      const copy = { ...prev };
      delete copy[uid];
      return copy;
    });

    if (updates.assignedProjectIds !== undefined) {
      setOptimisticProjectsByUid((prev) => ({
        ...prev,
        [uid]: preservedProjects,
      }));
    }

    pendingQueueRef.current[uid] = { account, updates: normalizedUpdates };
    if (inFlightUidsRef.current.has(uid)) {
      return;
    }

    inFlightUidsRef.current.add(uid);
    setSavingUids((prev) => ({ ...prev, [uid]: true }));

    try {
      while (pendingQueueRef.current[uid]) {
        const nextItem = pendingQueueRef.current[uid];
        delete pendingQueueRef.current[uid];
        await onUpdateUserPermissions(nextItem.account, nextItem.updates);
      }
      setSavedUid(uid);
      window.setTimeout(() => {
        setSavedUid((curr) => (curr === uid ? null : curr));
      }, 2200);
    } catch (err) {
      delete pendingQueueRef.current[uid];
      const msg =
        err instanceof Error
          ? err.message
          : lang === 'ar'
          ? 'تعذر حفظ تحديثات الصلاحيات والمشاريع. يرجى المحاولة مرة أخرى.'
          : 'Failed to save user project/permission updates. Please try again.';
      setPermissionError(msg);
      setErrorByUid((prev) => ({ ...prev, [uid]: msg }));
    } finally {
      inFlightUidsRef.current.delete(uid);
      setOptimisticProjectsByUid((prev) => {
        if (!(uid in prev)) return prev;
        const copy = { ...prev };
        delete copy[uid];
        return copy;
      });
      setSavingUids((prev) => {
        const copy = { ...prev };
        delete copy[uid];
        return copy;
      });
    }
  };

  const permissionDefs: { key: keyof UserPermissions; label: string }[] = [
    { key: 'canCreateProjects', label: t.permissions.permCreateProjects },
    { key: 'canApproveRegisters', label: t.permissions.permApproveRegisters },
    { key: 'canManageTasks', label: t.permissions.permManageTasks },
    { key: 'canUploadDocuments', label: t.permissions.permUploadDocuments },
    { key: 'canPostNotes', label: t.permissions.permPostNotes },
    { key: 'canManageAccounts', label: t.permissions.permManageAccounts },
    { key: 'canManageProcurement', label: t.permissions.permManageProcurement },
    { key: 'canManageAttendance', label: t.permissions.permManageAttendance },
    { key: 'canViewActivityLog', label: t.permissions.permViewActivityLog },
  ];

  const isAr = lang === 'ar';

  return (
    <div className="space-y-5">
      {/* Monday Board Header */}
      <div className="bg-white border border-[#DFC9EC] rounded-lg px-6 pt-5 pb-0 shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#231F20] tracking-tight">
              {t.users.title}
            </h1>
            <p className="mt-1 text-sm text-[#5E466E]">{t.users.subtitle}</p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={onInviteUser}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors duration-150 ease-architectural whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.actions.inviteUser}</span>
            </button>
          )}
        </div>

        {/* Underlined View Tab + Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-t border-[#DFC9EC] pt-2">
          <div className="flex items-center gap-5 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold text-[#0068B3] border-b-2 border-[#0068B3] whitespace-nowrap">
              <span>{isAr ? 'دليل الفريق والصلاحيات' : 'Team Directory'}</span>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pb-2 lg:pb-1">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserMember['role'])}
              aria-label={t.users.colRole}
              className="px-3 py-1.5 text-xs bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3] sm:w-56"
            >
              <option value="all">{t.common.allRoles}</option>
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

      {/* Admin Access Control & Permissions Console */}
      {isAdmin && (
        <section className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DFC9EC] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#FAF6FD]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#0068B3] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-[#231F20]">
                  {t.permissions.adminConsoleTitle}
                </h2>
                <p className="text-xs text-[#5E466E] mt-0.5">
                  {t.permissions.adminConsoleSubtitle}
                </p>
              </div>
            </div>
            {pendingCount > 0 && (
              <div className="text-xs font-semibold text-[#965400] font-mono-data tabular-nums whitespace-nowrap">
                {pendingCount} {t.permissions.pendingCountLabel}
              </div>
            )}
          </div>

          {permissionError && (
            <div className="mx-5 mt-4 px-3.5 py-2.5 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] border border-[#D83A52]/25 rounded-[4px] flex items-center justify-between gap-2">
              <span>{permissionError}</span>
              <button
                type="button"
                onClick={() => setPermissionError(null)}
                aria-label={t.actions.close}
                className="p-0.5 hover:opacity-80"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="divide-y divide-[#DFC9EC]">
            {sortedAccounts.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[#5E466E]">
                {t.permissions.noRegisteredUsers}
              </div>
            ) : (
              sortedAccounts.map((account) => {
                const isPrimary = account.email === BOOTSTRAPPED_ADMIN_EMAIL;
                const isSelf = Boolean(currentUserUid && account.uid === currentUserUid);
                const canEditAccount =
                  !isPrimary && (isPrimaryAdmin || account.role !== 'admin');
                const isPending = account.accessStatus === 'pending';
                const isRevoked = account.accessStatus === 'revoked';
                const isBusy = Boolean(savingUids[account.uid]);
                const accountError = errorByUid[account.uid];

                return (
                  <div
                    key={account.uid}
                    className={`p-5 space-y-4 ${
                      isPending ? 'bg-[#FFF8EB]/45' : isRevoked ? 'bg-[#FAF6FD]/80' : 'bg-white'
                    }`}
                  >
                    {/* User Identity & Primary Actions */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#0068B3] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(account.displayName)}
                        </div>
                        <div className="min-w-0">
                          {editingAccountUid === account.uid ? (
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                if (!accountNameDraft.trim() || isBusy) return;
                                setSavingUids((prev) => ({ ...prev, [account.uid]: true }));
                                try {
                                  await onUpdateRegisteredUserName(account, accountNameDraft.trim());
                                  setEditingAccountUid(null);
                                } catch (err) {
                                  const msg =
                                    err instanceof Error
                                      ? err.message
                                      : lang === 'ar'
                                      ? 'تعذر تحديث اسم الحساب.'
                                      : 'Failed to update account name.';
                                  setErrorByUid((prev) => ({ ...prev, [account.uid]: msg }));
                                } finally {
                                  setSavingUids((prev) => {
                                    const copy = { ...prev };
                                    delete copy[account.uid];
                                    return copy;
                                  });
                                }
                              }}
                              className="flex items-center gap-1.5"
                            >
                              <input
                                type="text"
                                required
                                value={accountNameDraft}
                                onChange={(e) => setAccountNameDraft(e.target.value)}
                                aria-label={t.users.editAccountName}
                                className="px-2 py-1 text-xs bg-white border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                              />
                              <button
                                type="submit"
                                disabled={isBusy}
                                aria-label={t.actions.save}
                                className="p-1 text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px]"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingAccountUid(null)}
                                aria-label={t.actions.cancel}
                                className="p-1 text-[#5E466E] hover:text-[#231F20] border border-[#C7A6DC] rounded-[4px] bg-white"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </form>
                          ) : (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="text-sm font-semibold text-[#231F20] truncate">
                                {account.displayName}
                              </span>
                              <span className="text-[#C7A6DC]" aria-hidden="true">·</span>
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                  account.accessStatus === 'approved'
                                    ? 'text-[#00854D]'
                                    : isPending
                                    ? 'text-[#965400]'
                                    : 'text-[#D83A52]'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    account.accessStatus === 'approved'
                                      ? 'bg-[#00854D]'
                                      : isPending
                                      ? 'bg-[#F29B1E]'
                                      : 'bg-[#D83A52]'
                                  }`}
                                  aria-hidden="true"
                                />
                                <span>
                                  {account.accessStatus === 'approved'
                                    ? t.permissions.statusApproved
                                    : isPending
                                    ? t.permissions.statusPending
                                    : t.permissions.statusRevoked}
                                </span>
                              </span>
                              {(isPrimary || account.role === 'admin') && (
                                <>
                                  <span className="text-[#C7A6DC]" aria-hidden="true">·</span>
                                  <span className="text-xs font-semibold text-[#0068B3]">
                                    {isPrimary
                                      ? t.permissions.primaryAdminTag
                                      : t.permissions.adminBadge}
                                  </span>
                                </>
                              )}
                            </div>
                          )}
                          <div className="text-xs font-mono-data text-[#5E466E] truncate mt-0.5">
                            {account.email}
                          </div>
                        </div>
                      </div>

                      {/* Controls */}
                      {canEditAccount && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <select
                            aria-label={t.permissions.pmsRoleLabel}
                            disabled={isBusy}
                            value={account.pmsRole}
                            onChange={(e) => {
                              const nextRole = e.target.value as UserMember['role'];
                              void applyPermissionUpdate(account, {
                                accessStatus:
                                  account.accessStatus === 'pending'
                                    ? 'approved'
                                    : account.accessStatus,
                                role: account.role,
                                pmsRole: nextRole,
                                departmentPortal: getDefaultPortalForRole(nextRole),
                                permissions: getDefaultPermissionsForRole(nextRole),
                              });
                            }}
                            className="px-2.5 py-1.5 text-xs bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                          >
                            <option value="ceo">{t.roles.ceo}</option>
                            <option value="project_director">{t.roles.project_director}</option>
                            <option value="accounts_manager">{t.roles.accounts_manager}</option>
                            <option value="procurement_officer">{t.roles.procurement_officer}</option>
                            <option value="hr_attendance">{t.roles.hr_attendance}</option>
                            <option value="qa_qc_manager">{t.roles.qa_qc_manager}</option>
                            <option value="resident_engineer">{t.roles.resident_engineer}</option>
                            <option value="site_engineer">{t.roles.site_engineer}</option>
                            <option value="document_controller">
                              {t.roles.document_controller}
                            </option>
                            <option value="planning_engineer">{t.roles.planning_engineer}</option>
                          </select>

                          <select
                            aria-label={t.permissions.departmentPortalLabel}
                            disabled={isBusy}
                            value={account.departmentPortal}
                            onChange={(e) => {
                              const nextPortal = e.target.value as DepartmentPortal;
                              void applyPermissionUpdate(account, {
                                accessStatus:
                                  account.accessStatus === 'pending'
                                    ? 'approved'
                                    : account.accessStatus,
                                role: account.role,
                                pmsRole: account.pmsRole,
                                departmentPortal: nextPortal,
                                permissions: account.permissions,
                              });
                            }}
                            className="px-2.5 py-1.5 text-xs bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                          >
                            <option value="executive">{t.portals.executive}</option>
                            <option value="project_management">{t.portals.project_management}</option>
                            <option value="accounts">{t.portals.accounts}</option>
                            <option value="procurement">{t.portals.procurement}</option>
                            <option value="attendance">{t.portals.attendance}</option>
                          </select>

                          {account.accessStatus !== 'approved' ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                const hasAnyPerm = Object.values(account.permissions).some(Boolean);
                                const linkedDirectory = teamMemberByEmail.get(
                                  account.email.trim().toLowerCase()
                                );
                                const resolvedRole =
                                  account.accessStatus === 'pending' &&
                                  account.pmsRole === 'site_engineer' &&
                                  linkedDirectory?.role
                                    ? linkedDirectory.role
                                    : account.pmsRole;
                                const resolvedPortal =
                                  account.accessStatus === 'pending' &&
                                  account.departmentPortal === 'project_management' &&
                                  linkedDirectory?.role
                                    ? getDefaultPortalForRole(resolvedRole)
                                    : account.departmentPortal;
                                const inheritedIds =
                                  account.assignedProjectIds &&
                                  account.assignedProjectIds.length > 0
                                    ? account.assignedProjectIds
                                    : linkedDirectory?.assignedProjectIds;
                                void applyPermissionUpdate(account, {
                                  accessStatus: 'approved',
                                  role: account.role,
                                  pmsRole: resolvedRole,
                                  departmentPortal: resolvedPortal,
                                  permissions: hasAnyPerm
                                    ? account.permissions
                                    : getDefaultPermissionsForRole(resolvedRole),
                                  ...(inheritedIds !== undefined
                                    ? { assignedProjectIds: inheritedIds }
                                    : {}),
                                });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-60 rounded-[4px] transition-colors"
                            >
                              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {isBusy
                                  ? t.permissions.savingPermissions
                                  : isRevoked
                                  ? t.permissions.restoreAccess
                                  : t.permissions.grantAccess}
                              </span>
                            </button>
                          ) : (
                            <>
                              {isPrimaryAdmin && !isSelf && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void applyPermissionUpdate(account, {
                                      accessStatus: 'approved',
                                      role: account.role === 'admin' ? 'member' : 'admin',
                                      pmsRole: account.pmsRole,
                                      departmentPortal: account.departmentPortal,
                                      permissions: account.permissions,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] disabled:opacity-60 rounded-[4px] transition-colors"
                                >
                                  <Shield className="w-3.5 h-3.5 text-[#0068B3]" aria-hidden="true" />
                                  <span>
                                    {account.role === 'admin'
                                      ? t.permissions.removeAdmin
                                      : t.permissions.makeAdmin}
                                  </span>
                                </button>
                              )}

                              {!isSelf && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void applyPermissionUpdate(account, {
                                      accessStatus: 'revoked',
                                      role: 'member',
                                      pmsRole: account.pmsRole,
                                      departmentPortal: account.departmentPortal,
                                      permissions: account.permissions,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] hover:bg-[#FFD6DF] border border-[#D83A52]/25 disabled:opacity-60 rounded-[4px] transition-colors"
                                >
                                  <ShieldOff className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t.permissions.revokeAccess}</span>
                                </button>
                              )}
                            </>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            title={t.users.editAccountName}
                            aria-label={t.users.editAccountName}
                            onClick={() => {
                              setEditingAccountUid(account.uid);
                              setAccountNameDraft(account.displayName);
                            }}
                            className="p-1.5 text-[#5E466E] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 border border-[#DFC9EC] rounded-[4px] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          {!isSelf && (
                            <button
                              type="button"
                              disabled={isBusy}
                              title={t.actions.removeMember}
                              aria-label={t.actions.removeMember}
                              onClick={() => onDeleteRegisteredUser(account)}
                              className="p-1.5 text-[#5E466E] hover:text-[#D83A52] hover:bg-[#FFEAEF] border border-[#DFC9EC] rounded-[4px] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Granular Module Permissions */}
                    {!isPrimary && account.role !== 'admin' && (
                      <div className="space-y-3 pt-2 border-t border-[#DFC9EC]">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2">
                          {permissionDefs.map((perm) => {
                            const checked = account.permissions[perm.key];
                            return (
                              <label
                                key={perm.key}
                                className={`flex items-center gap-2 px-2.5 py-2 rounded-[4px] border text-xs cursor-pointer transition-colors ${
                                  checked
                                    ? 'border-[#0068B3]/40 bg-[#E2F0FA]/35 text-[#231F20]'
                                    : 'border-[#DFC9EC] bg-white text-[#5E466E] hover:bg-[#FAF6FD]'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  disabled={isBusy}
                                  checked={checked}
                                  onChange={(e) => {
                                    const nextPerms: UserPermissions = {
                                      ...account.permissions,
                                      [perm.key]: e.target.checked,
                                    };
                                    void applyPermissionUpdate(account, {
                                      accessStatus:
                                        e.target.checked && account.accessStatus === 'pending'
                                          ? 'approved'
                                          : account.accessStatus,
                                      role: account.role,
                                      pmsRole: account.pmsRole,
                                      departmentPortal: account.departmentPortal,
                                      permissions: nextPerms,
                                    });
                                  }}
                                  className="w-3.5 h-3.5 accent-[#0068B3] rounded"
                                />
                                <span className="truncate font-medium">{perm.label}</span>
                              </label>
                            );
                          })}
                        </div>

                        {/* Assigned Projects Scope (Strictly enforced for Site Engineers) */}
                        {projects.length > 0 && (
                          (() => {
                            const linkedDirectory = teamMemberByEmail.get(
                              account.email.trim().toLowerCase()
                            );
                            const assignedList = resolveAssignedProjectIds(
                              account,
                              linkedDirectory
                            );
                            const isJustSaved = savedUid === account.uid;
                            const hasAnyPerm = Object.values(account.permissions).some(Boolean);
                            const autoApprovedPerms =
                              account.accessStatus === 'pending' && !hasAnyPerm
                                ? getDefaultPermissionsForRole(account.pmsRole)
                                : account.permissions;
                            return (
                              <div
                                className={`rounded-[6px] border p-3 space-y-2.5 ${
                                  account.pmsRole === 'site_engineer'
                                    ? 'border-[#0068B3]/30 bg-[#F4ECF8]'
                                    : 'border-[#DFC9EC] bg-[#FBF9F6]'
                                }`}
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#231F20]">
                                      <span>{t.permissions.assignedProjectsTitle}</span>
                                      <span className="font-mono-data tabular-nums text-[11px] text-[#0068B3]">
                                        {assignedList.length} / {projects.length}
                                      </span>
                                      {isBusy && (
                                        <span className="text-[11px] font-medium text-[#0068B3]">
                                          {t.permissions.savingPermissions}
                                        </span>
                                      )}
                                      {!isBusy && isJustSaved && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#00854D]">
                                          <Check className="w-3 h-3" aria-hidden="true" />
                                          <span>{lang === 'ar' ? 'تم الحفظ' : 'Saved'}</span>
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-[#5E466E] mt-0.5">
                                      {account.pmsRole === 'site_engineer'
                                        ? t.permissions.assignedProjectsSiteEngineerHint
                                        : t.permissions.assignedProjectsOtherRoleHint}
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void applyPermissionUpdate(account, {
                                          accessStatus:
                                            account.accessStatus === 'pending'
                                              ? 'approved'
                                              : account.accessStatus,
                                          role: account.role,
                                          pmsRole: account.pmsRole,
                                          departmentPortal: account.departmentPortal,
                                          permissions: autoApprovedPerms,
                                          assignedProjectIds: projects.map((p) => p.id),
                                        })
                                      }
                                      className="px-2.5 py-1 text-[11px] font-medium text-[#0068B3] bg-white border border-[#C7A6DC] hover:bg-[#E2F0FA]/35 rounded-[4px] transition-colors whitespace-nowrap"
                                    >
                                      {t.permissions.selectAllProjects}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void applyPermissionUpdate(account, {
                                          accessStatus: account.accessStatus,
                                          role: account.role,
                                          pmsRole: account.pmsRole,
                                          departmentPortal: account.departmentPortal,
                                          permissions: account.permissions,
                                          assignedProjectIds: [],
                                        })
                                      }
                                      className="px-2.5 py-1 text-[11px] font-medium text-[#5E466E] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] transition-colors whitespace-nowrap"
                                    >
                                      {t.permissions.clearAllProjects}
                                    </button>
                                  </div>
                                </div>

                                {accountError && (
                                  <div className="px-2.5 py-1.5 rounded-[4px] bg-[#FFEAEF] border border-[#D83A52]/25 text-[11px] font-medium text-[#D83A52]">
                                    {accountError}
                                  </div>
                                )}

                                {account.pmsRole === 'site_engineer' &&
                                  assignedList.length === 0 && (
                                    <div className="px-2.5 py-1.5 rounded-[4px] bg-[#FFF3DD] border border-[#F29B1E]/40 text-[11px] font-medium text-[#965400]">
                                      {t.permissions.noProjectsAssignedWarning}
                                    </div>
                                  )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                  {projects.map((project) => {
                                    const isAssigned = assignedList.includes(project.id);
                                    return (
                                      <label
                                        key={project.id}
                                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] border text-xs cursor-pointer transition-colors ${
                                          isAssigned
                                            ? 'border-[#0068B3]/45 bg-white text-[#231F20]'
                                            : 'border-[#DFC9EC] bg-white/70 text-[#5E466E] hover:bg-white'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isAssigned}
                                          onChange={(e) => {
                                            const nextIds = e.target.checked
                                              ? Array.from(new Set([...assignedList, project.id]))
                                              : assignedList.filter((id) => id !== project.id);
                                            const willApprove =
                                              e.target.checked && account.accessStatus === 'pending';
                                            void applyPermissionUpdate(account, {
                                              accessStatus: willApprove
                                                ? 'approved'
                                                : account.accessStatus,
                                              role: account.role,
                                              pmsRole: account.pmsRole,
                                              departmentPortal: account.departmentPortal,
                                              permissions: willApprove
                                                ? autoApprovedPerms
                                                : account.permissions,
                                              assignedProjectIds: nextIds,
                                            });
                                          }}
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
                            );
                          })()
                        )}
                      </div>
                    )}

                    {(isPrimary || account.role === 'admin') && (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#0068B3] pt-1">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {lang === 'ar'
                            ? 'صلاحيات كاملة على كافة المشاريع، الاعتمادات، المهام، الوثائق، وإدارة المستخدمين.'
                            : 'Full access granted across all projects, approvals, tasks, documents, and team controls.'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          lang={lang}
          onReset={() => {
            setSearch('');
            setRoleFilter('all');
          }}
        />
      ) : (
        <div className="bg-white border border-[#DFC9EC] shadow-[0_1px_2px_rgba(111,53,142,0.03)] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#DFC9EC] bg-[#FAF6FD] text-[12px] font-medium text-[#5E466E]">
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC]">
                    {t.users.colName}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.users.colRole}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.users.colDepartment}
                  </th>
                  <th className="py-2.5 px-4 text-end border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.users.colProjects}
                  </th>
                  <th className="py-2.5 px-4 text-start border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.users.colLastActive}
                  </th>
                  <th className="py-2.5 px-4 text-center border-e border-[#DFC9EC] whitespace-nowrap">
                    {t.common.status}
                  </th>
                  {isAdmin && (
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{t.common.actions}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFC9EC] text-sm">
                {filtered.map((user) => (
                  <tr
                    key={user.id}
                    onClick={isAdmin ? () => onEditUser(user) : undefined}
                    className={`hover:bg-[#FAF6FD] transition-colors ${
                      isAdmin ? 'cursor-pointer' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 border-e border-[#DFC9EC] min-w-[230px]">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#0068B3] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(user.name[lang])}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#231F20] truncate">
                              {user.name[lang]}
                            </span>
                            {(() => {
                              const linked = registeredByEmail.get(
                                user.email.trim().toLowerCase()
                              );
                              if (!linked) {
                                return (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-[3px] bg-[#FAF6FD] text-[#5E466E] border border-[#DFC9EC]">
                                    {isAr ? 'مدعو مسبقاً' : 'Pre-invited'}
                                  </span>
                                );
                              }
                              const badgeCls =
                                linked.accessStatus === 'approved'
                                  ? 'bg-[#D5F5E3] text-[#00643A] border-[#00854D]/25'
                                  : linked.accessStatus === 'pending'
                                  ? 'bg-[#FFF3DD] text-[#965400] border-[#F29B1E]/35'
                                  : 'bg-[#FFEAEF] text-[#D83A52] border-[#D83A52]/25';
                              const badgeLabel =
                                linked.accessStatus === 'approved'
                                  ? t.permissions.statusApproved
                                  : linked.accessStatus === 'pending'
                                  ? t.permissions.statusPending
                                  : t.permissions.statusRevoked;
                              return (
                                <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-[3px] border ${badgeCls}`}>
                                  {badgeLabel}
                                </span>
                              );
                            })()}
                          </div>
                          <div className="text-xs font-mono-data text-[#5E466E] truncate">
                            {user.email}
                          </div>
                          {user.whatsappPhone && (
                            <div className="text-[11px] font-mono-data text-[#00854D] truncate">
                              WA: {user.whatsappPhone}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs font-medium text-[#231F20] whitespace-nowrap">
                      {t.roles[user.role]}
                    </td>
                    <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs text-[#5E466E] whitespace-nowrap">
                      {user.department[lang]}
                    </td>
                    <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-end font-mono-data tabular-nums text-xs font-semibold text-[#231F20] whitespace-nowrap">
                      {(() => {
                        const linkedAccount = registeredByEmail.get(
                          user.email.trim().toLowerCase()
                        );
                        if (linkedAccount?.role === 'admin') {
                          return (
                            <span className="text-[#0068B3]">
                              {projects.length}{' '}
                              <span className="text-[10px] font-sans font-medium text-[#5E466E]">
                                ({lang === 'ar' ? 'الكل' : 'All'})
                              </span>
                            </span>
                          );
                        }
                        const liveIds = linkedAccount
                          ? resolveAssignedProjectIds(linkedAccount, user)
                          : user.assignedProjectIds ?? [];
                        const codes = liveIds
                          .map((pid) => projectById.get(pid)?.code)
                          .filter(Boolean) as string[];
                        const countDisplay =
                          liveIds.length > 0 || linkedAccount
                            ? liveIds.length
                            : user.assignedProjects;
                        return (
                          <div className="flex flex-col items-end gap-0.5">
                            <span>{countDisplay}</span>
                            {codes.length > 0 && (
                              <span className="text-[10px] font-medium text-[#0068B3]">
                                {codes.join(', ')}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-2.5 px-4 border-e border-[#DFC9EC] text-xs font-mono-data text-[#5E466E] whitespace-nowrap">
                      {user.lastActive}
                    </td>
                    <td className="p-1 border-e border-[#DFC9EC] whitespace-nowrap">
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleUserActive(user.id);
                          }}
                          className={`w-full h-8 px-2.5 text-xs font-medium rounded-[3px] transition-opacity hover:opacity-90 ${
                            user.active
                              ? 'bg-[#00854D] text-white'
                              : 'bg-[#5E466E] text-white'
                          }`}
                        >
                          {user.active ? t.common.active : t.common.inactive}
                        </button>
                      ) : (
                        <div
                          className={`w-full h-8 px-2.5 flex items-center justify-center text-xs font-medium rounded-[3px] ${
                            user.active
                              ? 'bg-[#00854D] text-white'
                              : 'bg-[#5E466E] text-white'
                          }`}
                        >
                          {user.active ? t.common.active : t.common.inactive}
                        </div>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="py-2.5 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            title={t.actions.editDetails}
                            aria-label={t.actions.editDetails}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditUser(user);
                            }}
                            className="p-1.5 text-[#5E466E] hover:text-[#0068B3] hover:bg-[#E2F0FA]/50 rounded-[4px] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            title={t.actions.removeMember}
                            aria-label={t.actions.removeMember}
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteUser(user);
                            }}
                            className="p-1.5 text-[#5E466E] hover:text-[#D83A52] hover:bg-[#FFEAEF] rounded-[4px] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
