import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
  WriteBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { isValidHttpsUrl } from '../utils/fileAttachment';
import {
  initialAccountEntries,
  initialDocuments,
  initialDrawings,
  initialMilestones,
  initialMirs,
  initialProcurementOrders,
  initialProjects,
  initialSubmittals,
  initialTasks,
  initialUsers,
  initialWirs,
} from '../data/mockData';
import {
  AccountEntry,
  AccountEntryStatus,
  ApprovalStatus,
  AuditActionType,
  AuditEntityType,
  ChatChannelType,
  ChatMessage,
  DeliveryChannelStatus,
  DepartmentPortal,
  DocumentItem,
  Language,
  LocalizedText,
  MIRItem,
  PmsRole,
  ProcurementOrder,
  ProcurementStatus,
  Project,
  RecordAttachment,
  RecordNote,
  TaskNotification,
  TaskPriority,
  TaskStatus,
  UserAccessStatus,
  UserMember,
  UserNotificationPrefs,
  UserPermissions,
  UserProfile,
  WIRItem,
  WorkTask,
} from '../types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'h8168569@gmail.com';
export const SHARED_WORKSPACE_ID = 'kayanat_main';

const WORKSPACE_COLLECTIONS = [
  'projects',
  'milestones',
  'tasks',
  'wirs',
  'mirs',
  'submittals',
  'drawings',
  'documents',
  'team_members',
  'accounts_entries',
  'procurement_orders',
  'attendance_records',
  'audit_logs',
  'attachments',
  'record_notes',
  'task_notifications',
  'chat_messages',
] as const;

const IMMUTABLE_CONTENT_COLLECTIONS = new Set<string>([
  'audit_logs',
  'attachments',
  'record_notes',
  'task_notifications',
  'chat_messages',
]);

const PROJECT_CHILD_COLLECTIONS = new Set<string>([
  'milestones',
  'tasks',
  'wirs',
  'mirs',
  'submittals',
  'drawings',
  'documents',
  'attachments',
  'record_notes',
  'task_notifications',
]);

export const FULL_USER_PERMISSIONS: UserPermissions = {
  canCreateProjects: true,
  canApproveRegisters: true,
  canManageTasks: true,
  canUploadDocuments: true,
  canPostNotes: true,
  canManageAccounts: true,
  canManageProcurement: true,
  canManageAttendance: true,
  canViewActivityLog: true,
};

export const EMPTY_USER_PERMISSIONS: UserPermissions = {
  canCreateProjects: false,
  canApproveRegisters: false,
  canManageTasks: false,
  canUploadDocuments: false,
  canPostNotes: false,
  canManageAccounts: false,
  canManageProcurement: false,
  canManageAttendance: false,
  canViewActivityLog: false,
};

export function getDefaultPortalForRole(role: PmsRole): DepartmentPortal {
  switch (role) {
    case 'ceo':
    case 'project_director':
      return 'executive';
    case 'accounts_manager':
      return 'accounts';
    case 'procurement_officer':
      return 'procurement';
    case 'hr_attendance':
      return 'attendance';
    default:
      return 'project_management';
  }
}

export function getDefaultPermissionsForRole(role: PmsRole): UserPermissions {
  switch (role) {
    case 'ceo':
    case 'project_director':
      return { ...FULL_USER_PERMISSIONS };
    case 'accounts_manager':
      return {
        canCreateProjects: false,
        canApproveRegisters: false,
        canManageTasks: false,
        canUploadDocuments: true,
        canPostNotes: true,
        canManageAccounts: true,
        canManageProcurement: false,
        canManageAttendance: false,
        canViewActivityLog: false,
      };
    case 'procurement_officer':
      return {
        canCreateProjects: false,
        canApproveRegisters: false,
        canManageTasks: true,
        canUploadDocuments: true,
        canPostNotes: true,
        canManageAccounts: false,
        canManageProcurement: true,
        canManageAttendance: false,
        canViewActivityLog: false,
      };
    case 'hr_attendance':
      return {
        canCreateProjects: false,
        canApproveRegisters: false,
        canManageTasks: false,
        canUploadDocuments: true,
        canPostNotes: true,
        canManageAccounts: false,
        canManageProcurement: false,
        canManageAttendance: true,
        canViewActivityLog: false,
      };
    case 'qa_qc_manager':
    case 'resident_engineer':
      return {
        canCreateProjects: false,
        canApproveRegisters: true,
        canManageTasks: true,
        canUploadDocuments: true,
        canPostNotes: true,
        canManageAccounts: false,
        canManageProcurement: false,
        canManageAttendance: false,
        canViewActivityLog: false,
      };
    case 'document_controller':
      return {
        canCreateProjects: false,
        canApproveRegisters: false,
        canManageTasks: false,
        canUploadDocuments: true,
        canPostNotes: true,
        canManageAccounts: false,
        canManageProcurement: false,
        canManageAttendance: false,
        canViewActivityLog: false,
      };
    case 'planning_engineer':
    case 'site_engineer':
    default:
      return {
        canCreateProjects: false,
        canApproveRegisters: false,
        canManageTasks: true,
        canUploadDocuments: true,
        canPostNotes: true,
        canManageAccounts: false,
        canManageProcurement: false,
        canManageAttendance: false,
        canViewActivityLog: false,
      };
  }
}

function clampText(val: string, maxLen: number, fallback = 'N/A'): string {
  const cleaned = val.trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function sanitizeLocalized(loc: LocalizedText): LocalizedText {
  const en = clampText(loc.en, 400, 'Untitled');
  const ar = clampText(loc.ar || loc.en, 400, en);
  return { en, ar };
}

function sanitizeDateStr(dateStr: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : '2026-11-26';
}

/** Optional task start date: kept only when valid and not after the due date. */
function taskStartDateField(task: { startDate?: string; dueDate: string }): { startDate?: string } {
  const start = task.startDate || '';
  const due = sanitizeDateStr(task.dueDate);
  return /^\d{4}-\d{2}-\d{2}$/.test(start) && start <= due ? { startDate: start } : {};
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

function buildUniqueMemberUids(uids: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of uids) {
    const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= 100) break;
    }
  }
  return out;
}

function arraysMatchExact(a: unknown, b: string[]): boolean {
  if (!Array.isArray(a) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function isBootstrappedAdminUser(user: User | null): boolean {
  return Boolean(
    user?.emailVerified &&
      (user.email || '').trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  );
}

export function isAdminUser(
  user: User | null,
  profile?: UserProfile | null
): boolean {
  return isBootstrappedAdminUser(user) || profile?.role === 'admin';
}

export function canUserAccessAccounts(
  profile?: UserProfile | null,
  isAdmin = false
): boolean {
  return (
    isAdmin ||
    profile?.role === 'admin' ||
    profile?.pmsRole === 'ceo' ||
    profile?.pmsRole === 'project_director' ||
    Boolean(profile?.permissions?.canManageAccounts)
  );
}

export function canUserAccessProcurement(
  profile?: UserProfile | null,
  isAdmin = false
): boolean {
  return (
    isAdmin ||
    profile?.role === 'admin' ||
    profile?.pmsRole === 'ceo' ||
    profile?.pmsRole === 'project_director' ||
    Boolean(profile?.permissions?.canManageProcurement)
  );
}

export function canUserAccessAttendance(
  profile?: UserProfile | null,
  isAdmin = false
): boolean {
  return (
    isAdmin ||
    profile?.role === 'admin' ||
    profile?.pmsRole === 'ceo' ||
    profile?.pmsRole === 'project_director' ||
    Boolean(profile?.permissions?.canManageAttendance)
  );
}

export function canUserAccessProjectId(
  profile: UserProfile | null | undefined,
  projectId: string,
  isAdmin = false
): boolean {
  if (isAdmin || profile?.role === 'admin') return true;
  if (!profile) return false;
  if (profile.pmsRole !== 'site_engineer') return true;
  return Array.isArray(profile.assignedProjectIds)
    ? profile.assignedProjectIds.includes(projectId)
    : false;
}

async function getWorkspaceMemberUids(fallbackUid: string): Promise<string[]> {
  try {
    const wsSnap = await getDoc(doc(db, 'workspaces', SHARED_WORKSPACE_ID));
    if (wsSnap.exists()) {
      const list = wsSnap.data()?.memberUids;
      if (Array.isArray(list) && list.length > 0) {
        const cleaned = buildUniqueMemberUids(list.map(String));
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch {
    // Fall back to current user UID if workspace gate doc is not yet initialized
  }
  return [sanitizeId(fallbackUid)];
}

async function getProjectDefaultMemberUids(fallbackUid: string): Promise<string[]> {
  const safeFallback = sanitizeId(fallbackUid);
  try {
    const wsSnap = await getDoc(doc(db, 'workspaces', SHARED_WORKSPACE_ID));
    if (wsSnap.exists()) {
      const data = wsSnap.data() as Record<string, unknown>;
      const list =
        Array.isArray(data.projectDefaultMemberUids) &&
        data.projectDefaultMemberUids.length > 0
          ? data.projectDefaultMemberUids
          : data.memberUids;
      if (Array.isArray(list) && list.length > 0) {
        const cleaned = buildUniqueMemberUids([...list.map(String), safeFallback]);
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch {
    // Fall back to current user UID if workspace gate doc is not yet initialized
  }
  return [safeFallback];
}

async function getDepartmentMemberUids(
  deptField: 'accountsMemberUids' | 'procurementMemberUids' | 'attendanceMemberUids',
  fallbackUid: string
): Promise<{ deptMemberUids: string[]; workspaceMemberUids: string[] }> {
  const safeFallback = sanitizeId(fallbackUid);
  try {
    const wsSnap = await getDoc(doc(db, 'workspaces', SHARED_WORKSPACE_ID));
    if (wsSnap.exists()) {
      const data = wsSnap.data() as Record<string, unknown>;
      const wsRaw = data.memberUids;
      const workspaceMemberUids =
        Array.isArray(wsRaw) && wsRaw.length > 0
          ? buildUniqueMemberUids([...wsRaw.map(String), safeFallback])
          : [safeFallback];

      const deptRaw = data[deptField];
      const deptMemberUids =
        Array.isArray(deptRaw) && deptRaw.length > 0
          ? buildUniqueMemberUids([...deptRaw.map(String), safeFallback])
          : workspaceMemberUids;

      return { deptMemberUids, workspaceMemberUids };
    }
  } catch {
    // Fall back cleanly if workspace doc is not yet readable
  }
  return {
    deptMemberUids: [safeFallback],
    workspaceMemberUids: [safeFallback],
  };
}

async function getProjectAndWorkspaceMemberUids(
  projectId: string,
  fallbackUid: string
): Promise<{ projectMemberUids: string[]; workspaceMemberUids: string[] }> {
  const safeProjectId = sanitizeId(projectId);
  const [prjSnap, wsSnap] = await Promise.all([
    getDoc(doc(db, 'projects', safeProjectId)).catch(() => null),
    getDoc(doc(db, 'workspaces', SHARED_WORKSPACE_ID)).catch(() => null),
  ]);

  const wsRaw = wsSnap?.exists() ? wsSnap.data()?.memberUids : null;
  const workspaceMemberUids =
    Array.isArray(wsRaw) && wsRaw.length > 0
      ? buildUniqueMemberUids(wsRaw.map(String))
      : [sanitizeId(fallbackUid)];

  const wsDefaultRaw = wsSnap?.exists()
    ? wsSnap.data()?.projectDefaultMemberUids
    : null;
  const defaultProjectMemberUids =
    Array.isArray(wsDefaultRaw) && wsDefaultRaw.length > 0
      ? buildUniqueMemberUids(wsDefaultRaw.map(String))
      : [sanitizeId(fallbackUid)];

  const prjRaw = prjSnap?.exists() ? prjSnap.data()?.memberUids : null;
  const projectMemberUids =
    Array.isArray(prjRaw) && prjRaw.length > 0
      ? buildUniqueMemberUids(prjRaw.map(String))
      : defaultProjectMemberUids;

  return {
    projectMemberUids: projectMemberUids.includes(sanitizeId(fallbackUid))
      ? projectMemberUids
      : buildUniqueMemberUids([...projectMemberUids, fallbackUid]),
    workspaceMemberUids: workspaceMemberUids.includes(sanitizeId(fallbackUid))
      ? workspaceMemberUids
      : buildUniqueMemberUids([...workspaceMemberUids, fallbackUid]),
  };
}

function queueAuditLog(
  batch: WriteBatch,
  user: User,
  memberUids: string[],
  action: AuditActionType,
  entityType: AuditEntityType,
  entityRef: string,
  summary: LocalizedText,
  customId?: string
) {
  const logId = sanitizeId(
    customId || `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const safeMembers = buildUniqueMemberUids([
    ...memberUids,
    user.uid,
  ]);
  batch.set(doc(db, 'audit_logs', logId), {
    ownerId: user.uid,
    memberUids: safeMembers,
    actorName: clampText(user.displayName || user.email || 'Kayanat Member', 150),
    actorEmail: clampText(user.email || 'user@kayanatalola.sa', 200),
    action,
    entityType,
    entityRef: clampText(entityRef, 80),
    summary: sanitizeLocalized(summary),
    timestampIso: new Date().toISOString().slice(0, 35),
    createdAt: serverTimestamp(),
  });
}

function normalizeUserProfile(raw: Record<string, unknown>, fallbackUid: string): UserProfile {
  const perms = (raw.permissions || {}) as Partial<UserPermissions>;
  const pmsRole =
    typeof raw.pmsRole === 'string'
      ? (raw.pmsRole as PmsRole)
      : 'site_engineer';
  const role: 'member' | 'admin' = raw.role === 'admin' ? 'admin' : 'member';
  const validPortals: DepartmentPortal[] = [
    'executive',
    'project_management',
    'accounts',
    'procurement',
    'attendance',
  ];
  const departmentPortal: DepartmentPortal =
    typeof raw.departmentPortal === 'string' &&
    validPortals.includes(raw.departmentPortal as DepartmentPortal)
      ? (raw.departmentPortal as DepartmentPortal)
      : role === 'admin'
      ? 'executive'
      : getDefaultPortalForRole(pmsRole);

  const isExecutiveLeadership =
    role === 'admin' || pmsRole === 'ceo' || pmsRole === 'project_director';

  const rawNotif = (raw.notificationPrefs || {}) as Partial<UserNotificationPrefs>;
  const fallbackEmail = String(raw.email || '');
  const notificationPrefs: UserNotificationPrefs = {
    emailEnabled:
      typeof rawNotif.emailEnabled === 'boolean' ? rawNotif.emailEnabled : true,
    whatsappEnabled:
      typeof rawNotif.whatsappEnabled === 'boolean' ? rawNotif.whatsappEnabled : true,
    notificationEmail:
      typeof rawNotif.notificationEmail === 'string' && rawNotif.notificationEmail.trim()
        ? rawNotif.notificationEmail
        : fallbackEmail,
    whatsappNumber:
      typeof rawNotif.whatsappNumber === 'string' ? rawNotif.whatsappNumber : '',
  };

  return {
    uid: String(raw.uid || fallbackUid),
    email: fallbackEmail,
    displayName: String(raw.displayName || raw.email || 'Member'),
    role,
    accessStatus:
      raw.accessStatus === 'approved' || raw.accessStatus === 'revoked'
        ? raw.accessStatus
        : 'pending',
    pmsRole,
    departmentPortal,
    permissions: {
      canCreateProjects: Boolean(perms.canCreateProjects),
      canApproveRegisters: Boolean(perms.canApproveRegisters),
      canManageTasks: Boolean(perms.canManageTasks),
      canUploadDocuments: Boolean(perms.canUploadDocuments),
      canPostNotes: Boolean(perms.canPostNotes),
      canManageAccounts:
        typeof perms.canManageAccounts === 'boolean'
          ? perms.canManageAccounts
          : isExecutiveLeadership,
      canManageProcurement:
        typeof perms.canManageProcurement === 'boolean'
          ? perms.canManageProcurement
          : isExecutiveLeadership,
      canManageAttendance:
        typeof perms.canManageAttendance === 'boolean'
          ? perms.canManageAttendance
          : isExecutiveLeadership,
      canViewActivityLog:
        typeof perms.canViewActivityLog === 'boolean'
          ? perms.canViewActivityLog
          : isExecutiveLeadership,
    },
    assignedProjectIds: Array.isArray(raw.assignedProjectIds)
      ? buildUniqueMemberUids(raw.assignedProjectIds.map(String))
      : [],
    preferredLang: raw.preferredLang === 'ar' ? 'ar' : 'en',
    seeded: Boolean(raw.seeded),
    notificationPrefs,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export async function ensureUserProfile(
  user: User,
  lang: Language,
  requestedPortal?: DepartmentPortal
): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
  }

  const isPrimaryAdmin = isBootstrappedAdminUser(user);

  const initialRequestedRole: PmsRole =
    requestedPortal === 'accounts'
      ? 'accounts_manager'
      : requestedPortal === 'procurement'
      ? 'procurement_officer'
      : requestedPortal === 'attendance'
      ? 'hr_attendance'
      : 'site_engineer';

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid: user.uid,
        email: clampText(user.email || 'user@kayanatalola.sa', 200),
        displayName: clampText(user.displayName || user.email || 'Kayanat Member', 150),
        role: isPrimaryAdmin ? 'admin' : 'member',
        accessStatus: isPrimaryAdmin ? 'approved' : 'pending',
        pmsRole: isPrimaryAdmin ? 'ceo' : initialRequestedRole,
        departmentPortal: isPrimaryAdmin
          ? 'executive'
          : requestedPortal || 'project_management',
        permissions: isPrimaryAdmin ? FULL_USER_PERMISSIONS : EMPTY_USER_PERMISSIONS,
        assignedProjectIds: [],
        preferredLang: lang,
        seeded: false,
        notificationPrefs: {
          emailEnabled: true,
          whatsappEnabled: true,
          notificationEmail: clampText(user.email || 'user@kayanatalola.sa', 200),
          whatsappNumber: '',
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
    }
    return;
  }

  const data = snap.data() as Record<string, unknown>;
  const existingPerms = (data.permissions || {}) as Partial<UserPermissions>;
  if (
    isPrimaryAdmin &&
    (!data.accessStatus ||
      !data.permissions ||
      !data.pmsRole ||
      data.role !== 'admin' ||
      existingPerms.canManageAccounts !== true ||
      existingPerms.canViewActivityLog !== true)
  ) {
    try {
      await updateDoc(userRef, {
        role: 'admin',
        accessStatus: 'approved',
        pmsRole: (data.pmsRole as PmsRole) || 'ceo',
        departmentPortal: (data.departmentPortal as DepartmentPortal) || 'executive',
        permissions: FULL_USER_PERMISSIONS,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  }
}

export function subscribeUserProfile(
  uid: string,
  onProfile: (profile: UserProfile | null) => void
): Unsubscribe {
  const userRef = doc(db, 'users', uid);
  return onSnapshot(
    userRef,
    (snap) => {
      if (!snap.exists()) {
        onProfile(null);
        return;
      }
      onProfile(normalizeUserProfile(snap.data() as Record<string, unknown>, snap.id));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  );
}

export function subscribeAllUserProfiles(
  onProfiles: (profiles: UserProfile[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) =>
        normalizeUserProfile(docSnap.data() as Record<string, unknown>, docSnap.id)
      );
      onProfiles(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  );
}

interface WorkspaceMembershipScope {
  approvedUids: string[];
  projectDefaultMemberUids: string[];
  accountsMemberUids: string[];
  procurementMemberUids: string[];
  attendanceMemberUids: string[];
  profilesByUid: Map<string, UserProfile>;
}

function buildWorkspaceMembershipScope(
  adminUid: string,
  approvedProfiles: UserProfile[]
): WorkspaceMembershipScope {
  const profilesByUid = new Map<string, UserProfile>();
  for (const profile of approvedProfiles) {
    profilesByUid.set(sanitizeId(profile.uid), profile);
  }

  const approvedUids = buildUniqueMemberUids([
    adminUid,
    ...approvedProfiles.map((p) => p.uid),
  ]);
  const projectDefaultMemberUids = buildUniqueMemberUids([
    adminUid,
    ...approvedProfiles
      .filter((p) => p.role === 'admin' || p.pmsRole !== 'site_engineer')
      .map((p) => p.uid),
  ]);
  const accountsMemberUids = buildUniqueMemberUids([
    adminUid,
    ...approvedProfiles
      .filter((p) => canUserAccessAccounts(p))
      .map((p) => p.uid),
  ]);
  const procurementMemberUids = buildUniqueMemberUids([
    adminUid,
    ...approvedProfiles
      .filter((p) => canUserAccessProcurement(p))
      .map((p) => p.uid),
  ]);
  const attendanceMemberUids = buildUniqueMemberUids([
    adminUid,
    ...approvedProfiles
      .filter((p) => canUserAccessAttendance(p))
      .map((p) => p.uid),
  ]);

  return {
    approvedUids,
    projectDefaultMemberUids,
    accountsMemberUids,
    procurementMemberUids,
    attendanceMemberUids,
    profilesByUid,
  };
}

function getScopedProjectMemberUids(
  scope: WorkspaceMembershipScope,
  adminUid: string,
  projectId: string
): string[] {
  const allowed = [adminUid];
  for (const uid of scope.approvedUids) {
    if (uid === adminUid) continue;
    const prof = scope.profilesByUid.get(uid);
    if (!prof || canUserAccessProjectId(prof, projectId)) {
      allowed.push(uid);
    }
  }
  return buildUniqueMemberUids(allowed);
}

export async function isCallerVerifiedAdmin(user: User): Promise<boolean> {
  if (isBootstrappedAdminUser(user)) return true;
  if (!user.emailVerified) return false;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', sanitizeId(user.uid)));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

async function fetchApprovedWorkspaceScope(
  adminUser: User
): Promise<WorkspaceMembershipScope> {
  const isAdminCaller = await isCallerVerifiedAdmin(adminUser);
  if (!isAdminCaller) {
    const memberUids = await getWorkspaceMemberUids(adminUser.uid);
    const projectDefaultMemberUids = await getProjectDefaultMemberUids(adminUser.uid);
    return {
      approvedUids: memberUids,
      projectDefaultMemberUids,
      accountsMemberUids: memberUids,
      procurementMemberUids: memberUids,
      attendanceMemberUids: memberUids,
      profilesByUid: new Map(),
    };
  }
  const usersSnap = await getDocs(collection(db, 'users'));
  const approvedProfiles: UserProfile[] = [];
  usersSnap.forEach((docSnap) => {
    const prof = normalizeUserProfile(
      docSnap.data() as Record<string, unknown>,
      docSnap.id
    );
    if (prof.accessStatus === 'approved' || prof.role === 'admin') {
      approvedProfiles.push(prof);
    }
  });
  return buildWorkspaceMembershipScope(adminUser.uid, approvedProfiles);
}

async function fetchApprovedWorkspaceUids(adminUser: User): Promise<string[]> {
  const scope = await fetchApprovedWorkspaceScope(adminUser);
  return scope.approvedUids;
}

async function syncSharedWorkspaceMembership(
  adminUser: User,
  scopeInput: WorkspaceMembershipScope | string[]
): Promise<void> {
  const scope: WorkspaceMembershipScope = Array.isArray(scopeInput)
    ? {
        approvedUids: buildUniqueMemberUids([adminUser.uid, ...scopeInput]),
        projectDefaultMemberUids: buildUniqueMemberUids([adminUser.uid, ...scopeInput]),
        accountsMemberUids: buildUniqueMemberUids([adminUser.uid, ...scopeInput]),
        procurementMemberUids: buildUniqueMemberUids([adminUser.uid, ...scopeInput]),
        attendanceMemberUids: buildUniqueMemberUids([adminUser.uid, ...scopeInput]),
        profilesByUid: new Map(),
      }
    : scopeInput;

  const safeMembers = scope.approvedUids;
  const wsRef = doc(db, 'workspaces', SHARED_WORKSPACE_ID);
  const wsSnap = await getDoc(wsRef);

  const pendingOps: Array<{
    ref: ReturnType<typeof doc>;
    isSet?: boolean;
    data: Record<string, unknown>;
  }> = [];

  if (!wsSnap.exists()) {
    pendingOps.push({
      ref: wsRef,
      isSet: true,
      data: {
        ownerId: adminUser.uid,
        name: 'Kayanat Al Ola PMS',
        memberUids: safeMembers,
        projectDefaultMemberUids: scope.projectDefaultMemberUids,
        accountsMemberUids: scope.accountsMemberUids,
        procurementMemberUids: scope.procurementMemberUids,
        attendanceMemberUids: scope.attendanceMemberUids,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  } else {
    const wsData = wsSnap.data() as Record<string, unknown>;
    if (
      !arraysMatchExact(wsData.memberUids, safeMembers) ||
      !arraysMatchExact(
        wsData.projectDefaultMemberUids,
        scope.projectDefaultMemberUids
      ) ||
      !arraysMatchExact(wsData.accountsMemberUids, scope.accountsMemberUids) ||
      !arraysMatchExact(wsData.procurementMemberUids, scope.procurementMemberUids) ||
      !arraysMatchExact(wsData.attendanceMemberUids, scope.attendanceMemberUids)
    ) {
      pendingOps.push({
        ref: wsRef,
        data: {
          memberUids: safeMembers,
          projectDefaultMemberUids: scope.projectDefaultMemberUids,
          accountsMemberUids: scope.accountsMemberUids,
          procurementMemberUids: scope.procurementMemberUids,
          attendanceMemberUids: scope.attendanceMemberUids,
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  for (const colName of WORKSPACE_COLLECTIONS) {
    const [ownedSnap, memberSnap] = await Promise.all([
      getDocs(query(collection(db, colName), where('ownerId', '==', adminUser.uid))),
      getDocs(
        query(
          collection(db, colName),
          where('memberUids', 'array-contains', adminUser.uid)
        )
      ),
    ]);

    const seenRefs = new Map<string, (typeof ownedSnap.docs)[number]>();
    ownedSnap.forEach((d) => seenRefs.set(d.id, d));
    memberSnap.forEach((d) => seenRefs.set(d.id, d));

    const isImmutableContent = IMMUTABLE_CONTENT_COLLECTIONS.has(colName);
    seenRefs.forEach((docSnap) => {
      let targetMembers = safeMembers;
      if (colName === 'accounts_entries') {
        targetMembers = scope.accountsMemberUids;
      } else if (colName === 'procurement_orders') {
        targetMembers = scope.procurementMemberUids;
      } else if (colName === 'attendance_records') {
        targetMembers = scope.attendanceMemberUids;
      } else if (colName === 'projects') {
        targetMembers = getScopedProjectMemberUids(scope, adminUser.uid, docSnap.id);
      } else if (colName === 'chat_messages') {
        const channelType = String(docSnap.data()?.channelType || 'common');
        const projectId = String(docSnap.data()?.projectId || '');
        targetMembers =
          channelType === 'project' && projectId && projectId !== 'common'
            ? getScopedProjectMemberUids(scope, adminUser.uid, projectId)
            : safeMembers;
      } else if (PROJECT_CHILD_COLLECTIONS.has(colName)) {
        const projectId = String(docSnap.data()?.projectId || '');
        targetMembers = projectId
          ? getScopedProjectMemberUids(scope, adminUser.uid, projectId)
          : safeMembers;
      }

      const existingMembers = docSnap.data()?.memberUids;
      if (!arraysMatchExact(existingMembers, targetMembers)) {
        pendingOps.push({
          ref: docSnap.ref,
          data: isImmutableContent
            ? { memberUids: targetMembers }
            : { memberUids: targetMembers, updatedAt: serverTimestamp() },
        });
      }
    });
  }

  if (pendingOps.length === 0) return;

  const chunkSize = 400;
  for (let i = 0; i < pendingOps.length; i += chunkSize) {
    const batch = writeBatch(db);
    for (const op of pendingOps.slice(i, i + chunkSize)) {
      if (op.isSet) {
        batch.set(op.ref, op.data);
      } else {
        batch.update(op.ref, op.data);
      }
    }
    await batch.commit();
  }
}

export async function ensureUserAndSeedWorkspace(
  user: User,
  _lang: Language
): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
  }

  if (!snap.exists()) return;
  const userData = snap.data() as Record<string, unknown>;
  const isPrimaryAdmin = isBootstrappedAdminUser(user);

  if (userData.accessStatus !== 'approved' && !isPrimaryAdmin) {
    return;
  }

  // Non-primary approved users share the central company workspace instead of seeding isolated copies
  if (!isPrimaryAdmin) {
    if (userData.seeded !== true) {
      try {
        await updateDoc(userRef, {
          seeded: true,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    }
    return;
  }

  const prefix = sanitizeId(user.uid.slice(0, 12));
  let workspaceScope: WorkspaceMembershipScope = buildWorkspaceMembershipScope(
    user.uid,
    []
  );
  try {
    workspaceScope = await fetchApprovedWorkspaceScope(user);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
  const approvedUids = workspaceScope.approvedUids;

  let existingAdminProjects;
  try {
    existingAdminProjects = await getDocs(
      query(collection(db, 'projects'), where('ownerId', '==', user.uid), limit(1))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }

  const mapProjectId = (oldId: string) =>
    oldId === 'company_hq' ? 'company_hq' : `${prefix}_${oldId.replace(/-/g, '_')}`;

  if (userData.seeded === true || !existingAdminProjects.empty) {
    try {
      await syncSharedWorkspaceMembership(user, workspaceScope);
      // Ensure any approved admin user also has a verified /admins/{uid} registry doc
      for (const prof of workspaceScope.profilesByUid.values()) {
        const cleanProfEmail = prof.email.trim().toLowerCase();
        if (
          prof.role === 'admin' &&
          prof.accessStatus === 'approved' &&
          cleanProfEmail !== BOOTSTRAPPED_ADMIN_EMAIL
        ) {
          const safeAdminUid = sanitizeId(prof.uid);
          const adminDocRef = doc(db, 'admins', safeAdminUid);
          const adminDocSnap = await getDoc(adminDocRef).catch(() => null);
          if (adminDocSnap && !adminDocSnap.exists()) {
            await setDoc(adminDocRef, {
              uid: safeAdminUid,
              email: clampText(prof.email, 200),
              grantedBy: user.uid,
              createdAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      }
      if (userData.seeded !== true) {
        await updateDoc(userRef, {
          seeded: true,
          updatedAt: serverTimestamp(),
        });
      }

      const [existingLogs, existingAcc, existingPo] = await Promise.all([
        getDocs(query(collection(db, 'audit_logs'), where('ownerId', '==', user.uid), limit(1))),
        getDocs(query(collection(db, 'accounts_entries'), where('ownerId', '==', user.uid), limit(1))),
        getDocs(query(collection(db, 'procurement_orders'), where('ownerId', '==', user.uid), limit(1))),
      ]);

      if (existingLogs.empty || existingAcc.empty || existingPo.empty) {
        const extraBatch = writeBatch(db);
        if (existingAcc.empty) {
          for (const acc of initialAccountEntries) {
            const newId = `${prefix}_${acc.id.replace(/-/g, '_')}`;
            extraBatch.set(doc(db, 'accounts_entries', newId), {
              ownerId: user.uid,
              memberUids: workspaceScope.accountsMemberUids,
              projectId: mapProjectId(acc.projectId),
              refNo: clampText(acc.refNo, 50),
              title: sanitizeLocalized(acc.title),
              entryType: acc.entryType,
              party: sanitizeLocalized(acc.party),
              amountSar: acc.amountSar,
              paidSar: acc.paidSar,
              dueDate: sanitizeDateStr(acc.dueDate),
              status: acc.status,
              remarks: sanitizeLocalized(acc.remarks),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
        if (existingPo.empty) {
          for (const po of initialProcurementOrders) {
            const newId = `${prefix}_${po.id.replace(/-/g, '_')}`;
            extraBatch.set(doc(db, 'procurement_orders', newId), {
              ownerId: user.uid,
              memberUids: workspaceScope.procurementMemberUids,
              projectId: mapProjectId(po.projectId),
              poNo: clampText(po.poNo, 50),
              itemTitle: sanitizeLocalized(po.itemTitle),
              vendor: sanitizeLocalized(po.vendor),
              category: po.category,
              amountSar: po.amountSar,
              orderDate: sanitizeDateStr(po.orderDate),
              expectedDelivery: sanitizeDateStr(po.expectedDelivery),
              status: po.status,
              remarks: sanitizeLocalized(po.remarks),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
        if (existingLogs.empty) {
          queueAuditLog(
            extraBatch,
            user,
            approvedUids,
            'workspace_initialized',
            'workspace',
            'KYN-PMS',
            {
              en: 'Cloud workspace audit logging enabled for Kayanat Al Ola records.',
              ar: 'تم تفعيل سجل التدقيق السحابي لسجلات كيانات الأولى.',
            },
            `${prefix}_log_init`
          );
        }
        await extraBatch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `workspaces/${SHARED_WORKSPACE_ID}`);
    }
    return;
  }

  const batch = writeBatch(db);

  batch.set(doc(db, 'workspaces', SHARED_WORKSPACE_ID), {
    ownerId: user.uid,
    name: 'Kayanat Al Ola PMS',
    memberUids: approvedUids,
    projectDefaultMemberUids: workspaceScope.projectDefaultMemberUids,
    accountsMemberUids: workspaceScope.accountsMemberUids,
    procurementMemberUids: workspaceScope.procurementMemberUids,
    attendanceMemberUids: workspaceScope.attendanceMemberUids,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(userRef, {
    seeded: true,
    updatedAt: serverTimestamp(),
  });

  for (const prj of initialProjects) {
    const newId = mapProjectId(prj.id);
    batch.set(doc(db, 'projects', newId), {
      ownerId: user.uid,
      memberUids: approvedUids,
      code: clampText(prj.code, 40),
      name: sanitizeLocalized(prj.name),
      client: sanitizeLocalized(prj.client),
      location: sanitizeLocalized(prj.location),
      manager: sanitizeLocalized(prj.manager),
      startDate: sanitizeDateStr(prj.startDate),
      endDate: sanitizeDateStr(prj.endDate),
      budgetSar: prj.budgetSar,
      progress: prj.progress,
      status: prj.status,
      activeWirs: prj.activeWirs,
      openSubmittals: prj.openSubmittals,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const ms of initialMilestones) {
    const newId = `${prefix}_${ms.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'milestones', newId), {
      ownerId: user.uid,
      memberUids: approvedUids,
      projectId: mapProjectId(ms.projectId),
      wbsCode: clampText(ms.wbsCode, 32),
      title: sanitizeLocalized(ms.title),
      phase: sanitizeLocalized(ms.phase),
      startDate: sanitizeDateStr(ms.startDate),
      endDate: sanitizeDateStr(ms.endDate),
      progress: ms.progress,
      isCritical: ms.isCritical,
      status: ms.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const tsk of initialTasks) {
    const newId = `${prefix}_${tsk.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'tasks', newId), {
      ownerId: user.uid,
      memberUids: approvedUids,
      projectId: mapProjectId(tsk.projectId),
      code: clampText(tsk.code, 40),
      title: sanitizeLocalized(tsk.title),
      discipline: tsk.discipline,
      assignee: sanitizeLocalized(tsk.assignee),
      dueDate: sanitizeDateStr(tsk.dueDate),
      priority: tsk.priority,
      status: tsk.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const wir of initialWirs) {
    const newId = `${prefix}_${wir.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'wirs', newId), {
      ownerId: user.uid,
      memberUids: approvedUids,
      projectId: mapProjectId(wir.projectId),
      refNo: clampText(wir.refNo, 50),
      title: sanitizeLocalized(wir.title),
      discipline: wir.discipline,
      zone: sanitizeLocalized(wir.zone),
      inspector: sanitizeLocalized(wir.inspector),
      submittedDate: sanitizeDateStr(wir.submittedDate),
      inspectionDate: sanitizeDateStr(wir.inspectionDate),
      status: wir.status,
      remarks: sanitizeLocalized(wir.remarks),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const mir of initialMirs) {
    const newId = `${prefix}_${mir.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'mirs', newId), {
      ownerId: user.uid,
      memberUids: approvedUids,
      projectId: mapProjectId(mir.projectId),
      refNo: clampText(mir.refNo, 50),
      material: sanitizeLocalized(mir.material),
      supplier: sanitizeLocalized(mir.supplier),
      batchNo: clampText(mir.batchNo, 80),
      quantity: sanitizeLocalized(mir.quantity),
      receivedDate: sanitizeDateStr(mir.receivedDate),
      inspector: sanitizeLocalized(mir.inspector),
      status: mir.status,
      remarks: sanitizeLocalized(mir.remarks),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const sub of initialSubmittals) {
    const newId = `${prefix}_${sub.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'submittals', newId), {
      ownerId: user.uid,
      memberUids: approvedUids,
      projectId: mapProjectId(sub.projectId),
      refNo: clampText(sub.refNo, 50),
      title: sanitizeLocalized(sub.title),
      csiDivision: clampText(sub.csiDivision, 40),
      manufacturer: sanitizeLocalized(sub.manufacturer),
      revision: clampText(sub.revision, 20),
      submittedDate: sanitizeDateStr(sub.submittedDate),
      reviewer: sanitizeLocalized(sub.reviewer),
      status: sub.status,
      remarks: sanitizeLocalized(sub.remarks),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const drw of initialDrawings) {
    const newId = `${prefix}_${drw.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'drawings', newId), {
      ownerId: user.uid,
      memberUids: approvedUids,
      projectId: mapProjectId(drw.projectId),
      drawingNo: clampText(drw.drawingNo, 60),
      title: sanitizeLocalized(drw.title),
      discipline: drw.discipline,
      revision: clampText(drw.revision, 20),
      stage: drw.stage,
      submittedDate: sanitizeDateStr(drw.submittedDate),
      reviewer: sanitizeLocalized(drw.reviewer),
      status: drw.status,
      remarks: sanitizeLocalized(drw.remarks),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const d of initialDocuments) {
    const newId = `${prefix}_${d.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'documents', newId), {
      ownerId: user.uid,
      memberUids: approvedUids,
      projectId: mapProjectId(d.projectId),
      docNo: clampText(d.docNo, 60),
      title: sanitizeLocalized(d.title),
      category: d.category,
      revision: clampText(d.revision, 20),
      uploadedBy: sanitizeLocalized(d.uploadedBy),
      updatedDate: sanitizeDateStr(d.updatedDate),
      fileSize: clampText(d.fileSize, 20),
      format: clampText(d.format, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const u of initialUsers) {
    const newId = `${prefix}_${u.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'team_members', newId), {
      ownerId: user.uid,
      memberUids: approvedUids,
      name: sanitizeLocalized(u.name),
      email: clampText(u.email, 200),
      role: u.role,
      department: sanitizeLocalized(u.department),
      assignedProjects: u.assignedProjects,
      active: u.active,
      lastActive: sanitizeDateStr(u.lastActive),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const acc of initialAccountEntries) {
    const newId = `${prefix}_${acc.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'accounts_entries', newId), {
      ownerId: user.uid,
      memberUids: workspaceScope.accountsMemberUids,
      projectId: mapProjectId(acc.projectId),
      refNo: clampText(acc.refNo, 50),
      title: sanitizeLocalized(acc.title),
      entryType: acc.entryType,
      party: sanitizeLocalized(acc.party),
      amountSar: acc.amountSar,
      paidSar: acc.paidSar,
      dueDate: sanitizeDateStr(acc.dueDate),
      status: acc.status,
      remarks: sanitizeLocalized(acc.remarks),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const po of initialProcurementOrders) {
    const newId = `${prefix}_${po.id.replace(/-/g, '_')}`;
    batch.set(doc(db, 'procurement_orders', newId), {
      ownerId: user.uid,
      memberUids: workspaceScope.procurementMemberUids,
      projectId: mapProjectId(po.projectId),
      poNo: clampText(po.poNo, 50),
      itemTitle: sanitizeLocalized(po.itemTitle),
      vendor: sanitizeLocalized(po.vendor),
      category: po.category,
      amountSar: po.amountSar,
      orderDate: sanitizeDateStr(po.orderDate),
      expectedDelivery: sanitizeDateStr(po.expectedDelivery),
      status: po.status,
      remarks: sanitizeLocalized(po.remarks),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  queueAuditLog(
    batch,
    user,
    approvedUids,
    'workspace_initialized',
    'workspace',
    'KYN-PMS',
    {
      en: 'Initialized cloud workspace with Kayanat Al Ola project registers.',
      ar: 'تمت تهيئة مساحة العمل السحابية بسجلات مشاريع كيانات الأولى.',
    },
    `${prefix}_log_init`
  );

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

function getCreatedMillis(data: Record<string, unknown>, docId: string): number {
  const created = data.createdAt as { toMillis?: () => number } | null | undefined;
  if (created && typeof created.toMillis === 'function') {
    return created.toMillis();
  }
  // Pending serverTimestamp() in local optimistic snapshot -> sort to top immediately
  if (data.createdAt === null) {
    return Date.now();
  }
  const tsMatch = /_(\d{13})(?:_|$)/.exec(docId);
  if (tsMatch) return Number(tsMatch[1]);
  return 0;
}

function sortCollectionItems<T extends { id: string }>(
  collectionName: string,
  items: Array<T & Record<string, unknown>>
): T[] {
  if (collectionName === 'milestones') {
    return [...items].sort((a, b) => {
      const startDiff = String(a.startDate || '').localeCompare(String(b.startDate || ''));
      if (startDiff !== 0) return startDiff;
      return String(a.wbsCode || a.id).localeCompare(String(b.wbsCode || b.id));
    });
  }
  if (collectionName === 'team_members') {
    return [...items].sort((a, b) => a.id.localeCompare(b.id));
  }
  if (
    collectionName === 'wirs' ||
    collectionName === 'mirs' ||
    collectionName === 'submittals' ||
    collectionName === 'drawings' ||
    collectionName === 'tasks' ||
    collectionName === 'documents' ||
    collectionName === 'projects' ||
    collectionName === 'accounts_entries' ||
    collectionName === 'procurement_orders' ||
    collectionName === 'attendance_records' ||
    collectionName === 'task_notifications'
  ) {
    return [...items].sort((a, b) => {
      const msDiff = getCreatedMillis(b, b.id) - getCreatedMillis(a, a.id);
      if (msDiff !== 0) return msDiff;
      return a.id.localeCompare(b.id);
    });
  }
  if (collectionName === 'chat_messages') {
    return [...items].sort((a, b) => {
      const msDiff = getCreatedMillis(a, a.id) - getCreatedMillis(b, b.id);
      if (msDiff !== 0) return msDiff;
      return a.id.localeCompare(b.id);
    });
  }
  return items;
}

export function subscribeWorkspaceCollection<T extends { id: string }>(
  collectionName: string,
  uid: string,
  onData: (items: T[]) => void
): Unsubscribe {
  const q = query(
    collection(db, collectionName),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rawItems = snapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<T, 'id'>),
        id: docSnap.id,
      })) as Array<T & Record<string, unknown>>;
      onData(sortCollectionItems(collectionName, rawItems));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, collectionName);
    }
  );
}

export async function createProjectInDb(user: User, project: Project): Promise<void> {
  const id = sanitizeId(project.id);
  const path = `projects/${id}`;
  const workspaceMemberUids = await getWorkspaceMemberUids(user.uid);
  const projectMemberUids = (await isCallerVerifiedAdmin(user))
    ? getScopedProjectMemberUids(await fetchApprovedWorkspaceScope(user), user.uid, id)
    : await getProjectDefaultMemberUids(user.uid);
  const batch = writeBatch(db);
  batch.set(doc(db, 'projects', id), {
    ownerId: user.uid,
    memberUids: projectMemberUids,
    code: clampText(project.code, 40),
    name: sanitizeLocalized(project.name),
    client: sanitizeLocalized(project.client),
    location: sanitizeLocalized(project.location),
    manager: sanitizeLocalized(project.manager),
    startDate: sanitizeDateStr(project.startDate),
    endDate: sanitizeDateStr(project.endDate),
    budgetSar: Math.max(0, Number(project.budgetSar) || 0),
    progress: Math.min(100, Math.max(0, Number(project.progress) || 0)),
    status: project.status,
    activeWirs: Math.max(0, Number(project.activeWirs) || 0),
    openSubmittals: Math.max(0, Number(project.openSubmittals) || 0),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, workspaceMemberUids, 'project_created', 'project', project.code, {
    en: `Created project "${project.name.en}" (${project.location.en}).`,
    ar: `تم إنشاء مشروع "${project.name.ar}" (${project.location.ar}).`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProjectInDb(user: User, project: Project): Promise<void> {
  const id = sanitizeId(project.id);
  const path = `projects/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const batch = writeBatch(db);
  batch.update(doc(db, 'projects', id), {
    code: clampText(project.code, 40),
    name: sanitizeLocalized(project.name),
    client: sanitizeLocalized(project.client),
    location: sanitizeLocalized(project.location),
    manager: sanitizeLocalized(project.manager),
    startDate: sanitizeDateStr(project.startDate),
    endDate: sanitizeDateStr(project.endDate),
    budgetSar: Math.max(0, Number(project.budgetSar) || 0),
    progress: Math.min(100, Math.max(0, Math.round(Number(project.progress) || 0))),
    status: project.status,
    activeWirs: Math.max(0, Math.round(Number(project.activeWirs) || 0)),
    openSubmittals: Math.max(0, Math.round(Number(project.openSubmittals) || 0)),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'project_updated', 'project', project.code, {
    en: `Updated project details for "${project.name.en}" (${project.code}).`,
    ar: `تم تحديث تفاصيل مشروع "${project.name.ar}" (${project.code}).`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectInDb(user: User, project: Project): Promise<void> {
  const id = sanitizeId(project.id);
  const path = `projects/${id}`;
  const childCollections = [
    'milestones',
    'tasks',
    'wirs',
    'mirs',
    'submittals',
    'drawings',
    'documents',
    'attachments',
    'record_notes',
    'task_notifications',
    'chat_messages',
  ];

  try {
    const workspaceMembers = await getWorkspaceMemberUids(user.uid);
    const childRefs: ReturnType<typeof doc>[] = [];
    for (const colName of childCollections) {
      const snap = await getDocs(
        query(
          collection(db, colName),
          where('memberUids', 'array-contains', user.uid),
          where('projectId', '==', id)
        )
      );
      snap.forEach((docSnap) => {
        if (colName === 'chat_messages' && docSnap.data()?.channelType !== 'project') {
          return;
        }
        childRefs.push(docSnap.ref);
      });
    }

    const chunkSize = 400;
    if (childRefs.length > chunkSize) {
      const head = childRefs.slice(0, childRefs.length - chunkSize);
      for (let i = 0; i < head.length; i += chunkSize) {
        const chunkBatch = writeBatch(db);
        for (const ref of head.slice(i, i + chunkSize)) {
          chunkBatch.delete(ref);
        }
        await chunkBatch.commit();
      }
      const tail = childRefs.slice(childRefs.length - chunkSize);
      const finalBatch = writeBatch(db);
      for (const ref of tail) {
        finalBatch.delete(ref);
      }
      finalBatch.delete(doc(db, 'projects', id));
      queueAuditLog(finalBatch, user, workspaceMembers, 'project_deleted', 'project', project.code, {
        en: `Removed project "${project.name.en}" (${project.code}) and its linked records.`,
        ar: `تم حذف مشروع "${project.name.ar}" (${project.code}) وسجلاته المرتبطة.`,
      });
      await finalBatch.commit();
      return;
    }

    const batch = writeBatch(db);
    for (const ref of childRefs) {
      batch.delete(ref);
    }
    batch.delete(doc(db, 'projects', id));
    queueAuditLog(batch, user, workspaceMembers, 'project_deleted', 'project', project.code, {
      en: `Removed project "${project.name.en}" (${project.code}) and its linked records.`,
      ar: `تم حذف مشروع "${project.name.ar}" (${project.code}) وسجلاته المرتبطة.`,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createWirInDb(user: User, wir: WIRItem): Promise<void> {
  const id = sanitizeId(wir.id);
  const path = `wirs/${id}`;
  const { projectMemberUids, workspaceMemberUids } =
    await getProjectAndWorkspaceMemberUids(wir.projectId, user.uid);
  const batch = writeBatch(db);
  batch.set(doc(db, 'wirs', id), {
    ownerId: user.uid,
    memberUids: projectMemberUids,
    projectId: sanitizeId(wir.projectId),
    refNo: clampText(wir.refNo, 50, 'WIR-000'),
    title: sanitizeLocalized(wir.title),
    discipline: wir.discipline,
    zone: sanitizeLocalized(wir.zone),
    inspector: sanitizeLocalized(wir.inspector),
    submittedDate: sanitizeDateStr(wir.submittedDate),
    inspectionDate: sanitizeDateStr(wir.inspectionDate),
    status: wir.status,
    remarks: sanitizeLocalized(wir.remarks),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, workspaceMemberUids, 'wir_created', 'wir', wir.refNo, {
    en: `Submitted WIR: ${wir.title.en}.`,
    ar: `تم تقديم طلب فحص العمل: ${wir.title.ar}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWirInDb(user: User, wir: WIRItem): Promise<void> {
  const id = sanitizeId(wir.id);
  const path = `wirs/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const safeRef = clampText(wir.refNo, 50, 'WIR-000');
  const safeTitle = sanitizeLocalized(wir.title);
  const batch = writeBatch(db);
  batch.update(doc(db, 'wirs', id), {
    refNo: safeRef,
    title: safeTitle,
    discipline: wir.discipline,
    zone: sanitizeLocalized(wir.zone),
    inspector: sanitizeLocalized(wir.inspector),
    submittedDate: sanitizeDateStr(wir.submittedDate),
    inspectionDate: sanitizeDateStr(wir.inspectionDate),
    status: wir.status,
    remarks: sanitizeLocalized(wir.remarks),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'wir_updated', 'wir', safeRef, {
    en: `Updated WIR ${safeRef}: ${safeTitle.en}.`,
    ar: `تم تحديث طلب فحص العمل ${safeRef}: ${safeTitle.ar}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWirInDb(user: User, wir: WIRItem): Promise<void> {
  const id = sanitizeId(wir.id);
  const projectId = sanitizeId(wir.projectId);
  const path = `wirs/${id}`;

  try {
    const workspaceMemberUids = await getWorkspaceMemberUids(user.uid);
    const [attSnap, noteSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'attachments'),
          where('memberUids', 'array-contains', user.uid),
          where('projectId', '==', projectId)
        )
      ),
      getDocs(
        query(
          collection(db, 'record_notes'),
          where('memberUids', 'array-contains', user.uid),
          where('projectId', '==', projectId)
        )
      ),
    ]);

    const batch = writeBatch(db);
    attSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.recordId === id && d.recordType === 'wir') {
        batch.delete(docSnap.ref);
      }
    });
    noteSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.recordId === id && d.recordType === 'wir') {
        batch.delete(docSnap.ref);
      }
    });
    batch.delete(doc(db, 'wirs', id));
    queueAuditLog(batch, user, workspaceMemberUids, 'wir_deleted', 'wir', wir.refNo, {
      en: `Deleted WIR ${wir.refNo}: ${wir.title.en}.`,
      ar: `تم حذف طلب فحص العمل ${wir.refNo}: ${wir.title.ar}.`,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createMirInDb(user: User, mir: MIRItem): Promise<void> {
  const id = sanitizeId(mir.id);
  const path = `mirs/${id}`;
  const { projectMemberUids, workspaceMemberUids } =
    await getProjectAndWorkspaceMemberUids(mir.projectId, user.uid);
  const batch = writeBatch(db);
  batch.set(doc(db, 'mirs', id), {
    ownerId: user.uid,
    memberUids: projectMemberUids,
    projectId: sanitizeId(mir.projectId),
    refNo: clampText(mir.refNo, 50, 'MIR-000'),
    material: sanitizeLocalized(mir.material),
    supplier: sanitizeLocalized(mir.supplier),
    batchNo: clampText(mir.batchNo, 80),
    quantity: sanitizeLocalized(mir.quantity),
    receivedDate: sanitizeDateStr(mir.receivedDate),
    inspector: sanitizeLocalized(mir.inspector),
    status: mir.status,
    remarks: sanitizeLocalized(mir.remarks),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, workspaceMemberUids, 'mir_created', 'mir', mir.refNo, {
    en: `Logged MIR for ${mir.material.en}.`,
    ar: `تم تسجيل طلب فحص المواد: ${mir.material.ar}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMirInDb(user: User, mir: MIRItem): Promise<void> {
  const id = sanitizeId(mir.id);
  const path = `mirs/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const safeRef = clampText(mir.refNo, 50, 'MIR-000');
  const safeMaterial = sanitizeLocalized(mir.material);
  const batch = writeBatch(db);
  batch.update(doc(db, 'mirs', id), {
    refNo: safeRef,
    material: safeMaterial,
    supplier: sanitizeLocalized(mir.supplier),
    batchNo: clampText(mir.batchNo, 80),
    quantity: sanitizeLocalized(mir.quantity),
    receivedDate: sanitizeDateStr(mir.receivedDate),
    inspector: sanitizeLocalized(mir.inspector),
    status: mir.status,
    remarks: sanitizeLocalized(mir.remarks),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'mir_updated', 'mir', safeRef, {
    en: `Updated MIR ${safeRef}: ${safeMaterial.en}.`,
    ar: `تم تحديث طلب فحص المواد ${safeRef}: ${safeMaterial.ar}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMirInDb(user: User, mir: MIRItem): Promise<void> {
  const id = sanitizeId(mir.id);
  const projectId = sanitizeId(mir.projectId);
  const path = `mirs/${id}`;

  try {
    const workspaceMemberUids = await getWorkspaceMemberUids(user.uid);
    const [attSnap, noteSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'attachments'),
          where('memberUids', 'array-contains', user.uid),
          where('projectId', '==', projectId)
        )
      ),
      getDocs(
        query(
          collection(db, 'record_notes'),
          where('memberUids', 'array-contains', user.uid),
          where('projectId', '==', projectId)
        )
      ),
    ]);

    const batch = writeBatch(db);
    attSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.recordId === id && d.recordType === 'mir') {
        batch.delete(docSnap.ref);
      }
    });
    noteSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.recordId === id && d.recordType === 'mir') {
        batch.delete(docSnap.ref);
      }
    });
    batch.delete(doc(db, 'mirs', id));
    queueAuditLog(batch, user, workspaceMemberUids, 'mir_deleted', 'mir', mir.refNo, {
      en: `Deleted MIR ${mir.refNo}: ${mir.material.en}.`,
      ar: `تم حذف طلب فحص المواد ${mir.refNo}: ${mir.material.ar}.`,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTaskInDb(user: User, task: WorkTask): Promise<void> {
  const id = sanitizeId(task.id);
  const path = `tasks/${id}`;
  const { projectMemberUids, workspaceMemberUids } =
    await getProjectAndWorkspaceMemberUids(task.projectId, user.uid);
  const batch = writeBatch(db);
  const safeEmail = (task.assigneeEmail || '').trim().slice(0, 200);
  const safeWhatsapp = (task.assigneeWhatsapp || '').trim().slice(0, 30);
  batch.set(doc(db, 'tasks', id), {
    ownerId: user.uid,
    memberUids: projectMemberUids,
    projectId: sanitizeId(task.projectId),
    code: clampText(task.code, 40),
    title: sanitizeLocalized(task.title),
    discipline: task.discipline,
    assignee: sanitizeLocalized(task.assignee),
    ...(safeEmail ? { assigneeEmail: safeEmail } : {}),
    ...(safeWhatsapp ? { assigneeWhatsapp: safeWhatsapp } : {}),
    ...taskStartDateField(task),
    dueDate: sanitizeDateStr(task.dueDate),
    priority: task.priority,
    status: task.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, workspaceMemberUids, 'task_created', 'task', task.code, {
    en: `Logged task: ${task.title.en}.`,
    ar: `تم تسجيل مهمة: ${task.title.ar}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createTeamMemberInDb(user: User, member: UserMember): Promise<void> {
  const id = sanitizeId(member.id);
  const path = `team_members/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const batch = writeBatch(db);
  const safePhone = (member.whatsappPhone || '').trim().slice(0, 30);
  const safeProjectIds = buildUniqueMemberUids(member.assignedProjectIds || []);
  const projectCount =
    safeProjectIds.length > 0
      ? safeProjectIds.length
      : Math.max(0, Number(member.assignedProjects) || 0);
  batch.set(doc(db, 'team_members', id), {
    ownerId: user.uid,
    memberUids,
    name: sanitizeLocalized(member.name),
    email: clampText(member.email, 200),
    ...(safePhone ? { whatsappPhone: safePhone } : {}),
    role: member.role,
    department: sanitizeLocalized(member.department),
    assignedProjects: projectCount,
    assignedProjectIds: safeProjectIds,
    active: Boolean(member.active),
    lastActive: sanitizeDateStr(member.lastActive),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'member_added', 'member', member.email, {
    en: `Added team member ${member.name.en} (${member.role}).`,
    ar: `تمت إضافة عضو الفريق ${member.name.ar}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeamMemberInDb(user: User, member: UserMember): Promise<void> {
  const id = sanitizeId(member.id);
  const path = `team_members/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const batch = writeBatch(db);
  const safePhone = (member.whatsappPhone || '').trim().slice(0, 30);
  const safeProjectIds = buildUniqueMemberUids(member.assignedProjectIds || []);
  const projectCount =
    member.assignedProjectIds !== undefined
      ? safeProjectIds.length
      : Math.max(0, Math.round(Number(member.assignedProjects) || 0));
  batch.update(doc(db, 'team_members', id), {
    name: sanitizeLocalized(member.name),
    email: clampText(member.email, 200),
    whatsappPhone: safePhone,
    role: member.role,
    department: sanitizeLocalized(member.department),
    assignedProjects: projectCount,
    ...(member.assignedProjectIds !== undefined ? { assignedProjectIds: safeProjectIds } : {}),
    active: Boolean(member.active),
    lastActive: sanitizeDateStr(member.lastActive),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'member_updated', 'member', member.email, {
    en: `Updated team member details for ${member.name.en} (${member.role}).`,
    ar: `تم تحديث بيانات عضو الفريق ${member.name.ar}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeamMemberInDb(user: User, member: UserMember): Promise<void> {
  const id = sanitizeId(member.id);
  const path = `team_members/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const batch = writeBatch(db);
  batch.delete(doc(db, 'team_members', id));
  queueAuditLog(batch, user, memberUids, 'member_removed', 'member', member.email, {
    en: `Removed team member ${member.name.en} (${member.email}) from directory.`,
    ar: `تمت إزالة عضو الفريق ${member.name.ar} (${member.email}) من الدليل.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const approvalLabelsEn: Record<ApprovalStatus, string> = {
  approved: 'Approved',
  approved_comments: 'Approved w/ Comments',
  under_review: 'Under Review',
  revise_resubmit: 'Revise & Resubmit',
  rejected: 'Rejected',
};

const approvalLabelsAr: Record<ApprovalStatus, string> = {
  approved: 'معتمد',
  approved_comments: 'معتمد مع ملاحظات',
  under_review: 'قيد المراجعة',
  revise_resubmit: 'تعديل وإعادة تقديم',
  rejected: 'مرفوض',
};

export async function updateApprovalStatusInDb(
  user: User,
  type: 'wir' | 'mir' | 'submittal' | 'drawing',
  id: string,
  refCode: string,
  status: ApprovalStatus
): Promise<void> {
  const collectionMap = {
    wir: 'wirs',
    mir: 'mirs',
    submittal: 'submittals',
    drawing: 'drawings',
  };
  const col = collectionMap[type];
  const path = `${col}/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const batch = writeBatch(db);
  batch.update(doc(db, col, id), {
    status,
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'approval_updated', type, refCode, {
    en: `Updated ${refCode} status to ${approvalLabelsEn[status]}.`,
    ar: `تم تحديث حالة ${refCode} إلى ${approvalLabelsAr[status]}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

const taskLabelsEn: Record<TaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  blocked: 'Blocked',
  completed: 'Completed',
};

const taskLabelsAr: Record<TaskStatus, string> = {
  pending: 'معلق',
  in_progress: 'قيد التنفيذ',
  blocked: 'متوقف',
  completed: 'مكتمل',
};

export async function updateTaskStatusInDb(
  user: User,
  id: string,
  taskCode: string,
  status: TaskStatus
): Promise<void> {
  const path = `tasks/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const batch = writeBatch(db);
  batch.update(doc(db, 'tasks', id), {
    status,
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'task_updated', 'task', taskCode, {
    en: `Moved task ${taskCode} to ${taskLabelsEn[status]}.`,
    ar: `تم نقل المهمة ${taskCode} إلى حالة ${taskLabelsAr[status]}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskInDb(user: User, task: WorkTask): Promise<void> {
  const id = sanitizeId(task.id);
  const path = `tasks/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const safeCode = clampText(task.code, 40, 'TSK-000');
  const safeTitle = sanitizeLocalized(task.title);
  const safeEmail = (task.assigneeEmail || '').trim().slice(0, 200);
  const safeWhatsapp = (task.assigneeWhatsapp || '').trim().slice(0, 30);
  const batch = writeBatch(db);
  batch.update(doc(db, 'tasks', id), {
    code: safeCode,
    title: safeTitle,
    discipline: task.discipline,
    assignee: sanitizeLocalized(task.assignee),
    assigneeEmail: safeEmail,
    assigneeWhatsapp: safeWhatsapp,
    // Clear a start date that is missing or no longer before the due date.
    startDate: taskStartDateField(task).startDate ?? deleteField(),
    dueDate: sanitizeDateStr(task.dueDate),
    priority: task.priority,
    status: task.status,
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'task_updated', 'task', safeCode, {
    en: `Updated task ${safeCode}: ${safeTitle.en}.`,
    ar: `تم تحديث المهمة ${safeCode}: ${safeTitle.ar}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskInDb(user: User, task: WorkTask): Promise<void> {
  const id = sanitizeId(task.id);
  const projectId = sanitizeId(task.projectId);
  const path = `tasks/${id}`;

  try {
    const workspaceMemberUids = await getWorkspaceMemberUids(user.uid);
    const [attSnap, noteSnap, notifSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'attachments'),
          where('memberUids', 'array-contains', user.uid),
          where('projectId', '==', projectId)
        )
      ),
      getDocs(
        query(
          collection(db, 'record_notes'),
          where('memberUids', 'array-contains', user.uid),
          where('projectId', '==', projectId)
        )
      ),
      getDocs(
        query(
          collection(db, 'task_notifications'),
          where('memberUids', 'array-contains', user.uid),
          where('projectId', '==', projectId)
        )
      ),
    ]);

    const batch = writeBatch(db);
    attSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.recordId === id && d.recordType === 'task') {
        batch.delete(docSnap.ref);
      }
    });
    noteSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.recordId === id && d.recordType === 'task') {
        batch.delete(docSnap.ref);
      }
    });
    notifSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.taskId === id) {
        batch.delete(docSnap.ref);
      }
    });
    batch.delete(doc(db, 'tasks', id));
    queueAuditLog(batch, user, workspaceMemberUids, 'task_deleted', 'task', task.code, {
      en: `Deleted task ${task.code}: ${task.title.en}.`,
      ar: `تم حذف المهمة ${task.code}: ${task.title.ar}.`,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleTeamMemberActiveInDb(
  user: User,
  id: string,
  memberName: string,
  active: boolean
): Promise<void> {
  const path = `team_members/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const batch = writeBatch(db);
  batch.update(doc(db, 'team_members', id), {
    active,
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'member_toggled', 'member', memberName, {
    en: `${active ? 'Activated' : 'Deactivated'} directory access for ${memberName}.`,
    ar: `تم ${active ? 'تفعيل' : 'تعطيل'} صلاحية العضو ${memberName}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createDocumentInDb(
  user: User,
  documentItem: DocumentItem
): Promise<void> {
  const id = sanitizeId(documentItem.id);
  const path = `documents/${id}`;
  const { projectMemberUids, workspaceMemberUids } =
    await getProjectAndWorkspaceMemberUids(documentItem.projectId, user.uid);
  const safeExternalUrl =
    documentItem.externalUrl && isValidHttpsUrl(documentItem.externalUrl)
      ? documentItem.externalUrl.trim().slice(0, 1000)
      : '';
  const batch = writeBatch(db);
  batch.set(doc(db, 'documents', id), {
    ownerId: user.uid,
    memberUids: projectMemberUids,
    projectId: sanitizeId(documentItem.projectId),
    docNo: clampText(documentItem.docNo, 60),
    title: sanitizeLocalized(documentItem.title),
    category: documentItem.category,
    revision: clampText(documentItem.revision, 20, 'Rev 00'),
    uploadedBy: sanitizeLocalized(documentItem.uploadedBy),
    updatedDate: sanitizeDateStr(documentItem.updatedDate),
    fileSize: clampText(documentItem.fileSize, 20, '120 KB'),
    format: clampText(documentItem.format, 20, 'PDF'),
    ...(safeExternalUrl ? { externalUrl: safeExternalUrl } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, workspaceMemberUids, 'document_added', 'document', documentItem.docNo, {
    en: `Registered controlled document "${documentItem.title.en}" (${documentItem.format}).`,
    ar: `تم تسجيل الوثيقة المعتمدة "${documentItem.title.ar}" (${documentItem.format}).`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addRecordAttachmentInDb(
  user: User,
  attachment: Omit<
    RecordAttachment,
    'id' | 'uploadedByName' | 'uploadedByEmail' | 'uploadedIso' | 'createdAt'
  > & { id?: string }
): Promise<void> {
  const id = sanitizeId(
    attachment.id || `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const path = `attachments/${id}`;
  const { projectMemberUids, workspaceMemberUids } =
    await getProjectAndWorkspaceMemberUids(attachment.projectId, user.uid);
  const batch = writeBatch(db);
  const safeInline =
    attachment.inlineData && attachment.inlineData.length <= 980000
      ? attachment.inlineData
      : '';
  const safeExternalUrl =
    attachment.externalUrl && isValidHttpsUrl(attachment.externalUrl)
      ? attachment.externalUrl.trim().slice(0, 1000)
      : '';
  const safeBytes = Math.min(2147483648, Math.max(0, Math.round(Number(attachment.fileSizeBytes) || 0)));
  const safeFileName = clampText(attachment.fileName, 200, 'attachment');
  const safeRef = clampText(attachment.recordRef, 80, 'RECORD');

  batch.set(doc(db, 'attachments', id), {
    ownerId: user.uid,
    memberUids: projectMemberUids,
    projectId: sanitizeId(attachment.projectId),
    recordType: attachment.recordType,
    recordId: sanitizeId(attachment.recordId),
    recordRef: safeRef,
    fileName: safeFileName,
    mimeType: clampText(attachment.mimeType, 120, 'application/octet-stream'),
    fileSizeBytes: safeBytes,
    inlineData: safeInline,
    ...(safeExternalUrl ? { externalUrl: safeExternalUrl } : {}),
    uploadedByName: clampText(user.displayName || user.email || 'Kayanat Member', 150),
    uploadedByEmail: clampText(user.email || 'user@kayanatalola.sa', 200),
    uploadedIso: new Date().toISOString().slice(0, 35),
    createdAt: serverTimestamp(),
  });

  queueAuditLog(batch, user, workspaceMemberUids, 'attachment_added', 'attachment', safeRef, {
    en: `Attached file "${safeFileName}" to ${safeRef}.`,
    ar: `تم إرفاق الملف "${safeFileName}" بالسجل ${safeRef}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRecordAttachmentInDb(id: string): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `attachments/${safeId}`;
  try {
    await deleteDoc(doc(db, 'attachments', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function postRecordNoteInDb(
  user: User,
  note: Omit<
    RecordNote,
    'id' | 'authorName' | 'authorEmail' | 'timestampIso' | 'createdAt'
  > & { id?: string }
): Promise<void> {
  const id = sanitizeId(
    note.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const path = `record_notes/${id}`;
  const { projectMemberUids, workspaceMemberUids } =
    await getProjectAndWorkspaceMemberUids(note.projectId, user.uid);
  const batch = writeBatch(db);
  const safeMessage = clampText(note.message, 2000, 'Note');
  const safeAttachmentName = (note.attachmentName || '').trim().slice(0, 200);
  const safeRef = clampText(note.recordRef, 80, 'RECORD');

  batch.set(doc(db, 'record_notes', id), {
    ownerId: user.uid,
    memberUids: projectMemberUids,
    projectId: sanitizeId(note.projectId),
    recordType: note.recordType,
    recordId: sanitizeId(note.recordId),
    recordRef: safeRef,
    entryKind: note.entryKind === 'note' ? 'note' : 'chat',
    message: safeMessage,
    attachmentName: safeAttachmentName,
    authorName: clampText(user.displayName || user.email || 'Kayanat Member', 150),
    authorEmail: clampText(user.email || 'user@kayanatalola.sa', 200),
    timestampIso: new Date().toISOString().slice(0, 35),
    createdAt: serverTimestamp(),
  });

  const kindEn = note.entryKind === 'note' ? 'note' : 'chat message';
  const kindAr = note.entryKind === 'note' ? 'ملاحظة رسمية' : 'رسالة محادثة';
  queueAuditLog(batch, user, workspaceMemberUids, 'note_posted', 'note', safeRef, {
    en: `Posted ${kindEn} on ${safeRef}${safeAttachmentName ? ` with file "${safeAttachmentName}"` : ''}.`,
    ar: `تمت إضافة ${kindAr} على ${safeRef}${safeAttachmentName ? ` مع الملف "${safeAttachmentName}"` : ''}.`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function sendChatMessageInDb(
  user: User,
  input: {
    channelType: ChatChannelType;
    projectId: string;
    projectCode: string;
    senderRole: PmsRole;
    message: string;
    attachmentName?: string;
    attachmentMimeType?: string;
    attachmentSizeBytes?: number;
    attachmentInlineData?: string;
  }
): Promise<void> {
  const id = sanitizeId(
    `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const path = `chat_messages/${id}`;
  const isProjectChannel = input.channelType === 'project';
  const safeProjectId = isProjectChannel ? sanitizeId(input.projectId) : 'common';
  const safeProjectCode = isProjectChannel
    ? clampText(input.projectCode, 40, 'PRJ')
    : 'COMMON';

  const memberUids = isProjectChannel
    ? (await getProjectAndWorkspaceMemberUids(safeProjectId, user.uid)).projectMemberUids
    : await getWorkspaceMemberUids(user.uid);

  const safeAttachmentName = (input.attachmentName || '').trim().slice(0, 200);
  const safeAttachmentMime = safeAttachmentName
    ? clampText(input.attachmentMimeType || 'application/octet-stream', 120, 'application/octet-stream')
    : '';
  const safeAttachmentBytes = safeAttachmentName
    ? Math.min(2147483648, Math.max(0, Math.round(Number(input.attachmentSizeBytes) || 0)))
    : 0;
  const safeInlineData =
    safeAttachmentName &&
    input.attachmentInlineData &&
    input.attachmentInlineData.length <= 980000
      ? input.attachmentInlineData
      : '';

  const fallbackMsg = safeAttachmentName ? `Shared file: ${safeAttachmentName}` : 'Message';
  const payload: Omit<ChatMessage, 'id' | 'createdAt'> & {
    ownerId: string;
    memberUids: string[];
    createdAt: ReturnType<typeof serverTimestamp>;
  } = {
    ownerId: user.uid,
    memberUids,
    channelType: isProjectChannel ? 'project' : 'common',
    projectId: safeProjectId,
    projectCode: safeProjectCode,
    senderUid: user.uid,
    senderName: clampText(user.displayName || user.email || 'Kayanat Member', 150),
    senderEmail: clampText(user.email || 'user@kayanatalola.sa', 200),
    senderRole: input.senderRole,
    message: clampText(input.message, 2000, fallbackMsg),
    attachmentName: safeAttachmentName,
    attachmentMimeType: safeAttachmentMime,
    attachmentSizeBytes: safeAttachmentBytes,
    attachmentInlineData: safeInlineData,
    timestampIso: new Date().toISOString().slice(0, 35),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'chat_messages', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChatMessageInDb(messageId: string): Promise<void> {
  const safeId = sanitizeId(messageId);
  const path = `chat_messages/${safeId}`;
  try {
    await deleteDoc(doc(db, 'chat_messages', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAccountEntryInDb(
  user: User,
  entry: AccountEntry
): Promise<void> {
  const id = sanitizeId(entry.id);
  const path = `accounts_entries/${id}`;
  const { deptMemberUids, workspaceMemberUids } = await getDepartmentMemberUids(
    'accountsMemberUids',
    user.uid
  );
  const safeRef = clampText(entry.refNo, 50, 'ACC-001');
  const safeTitle = sanitizeLocalized(entry.title);
  const batch = writeBatch(db);
  batch.set(doc(db, 'accounts_entries', id), {
    ownerId: user.uid,
    memberUids: deptMemberUids,
    projectId: sanitizeId(entry.projectId || 'company_hq'),
    refNo: safeRef,
    title: safeTitle,
    entryType: entry.entryType,
    party: sanitizeLocalized(entry.party),
    amountSar: Math.max(0, Number(entry.amountSar) || 0),
    paidSar: Math.max(0, Number(entry.paidSar) || 0),
    dueDate: sanitizeDateStr(entry.dueDate),
    status: entry.status,
    remarks: sanitizeLocalized(entry.remarks),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, workspaceMemberUids, 'account_created', 'accounts', safeRef, {
    en: `Logged accounts entry ${safeRef}: ${safeTitle.en}.`,
    ar: `تم تسجيل قيد مالي ${safeRef}: ${safeTitle.ar}.`,
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAccountEntryStatusInDb(
  user: User,
  entry: AccountEntry,
  status: AccountEntryStatus,
  paidSar?: number
): Promise<void> {
  const id = sanitizeId(entry.id);
  const path = `accounts_entries/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const batch = writeBatch(db);
  const nextPaid =
    typeof paidSar === 'number'
      ? Math.max(0, paidSar)
      : status === 'paid'
      ? Math.max(0, Number(entry.amountSar) || 0)
      : Math.max(0, Number(entry.paidSar) || 0);
  batch.update(doc(db, 'accounts_entries', id), {
    status,
    paidSar: nextPaid,
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'account_updated', 'accounts', entry.refNo, {
    en: `Updated accounts entry ${entry.refNo} status to ${status}.`,
    ar: `تم تحديث حالة القيد المالي ${entry.refNo} إلى ${status}.`,
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createProcurementOrderInDb(
  user: User,
  order: ProcurementOrder
): Promise<void> {
  const id = sanitizeId(order.id);
  const path = `procurement_orders/${id}`;
  const { deptMemberUids, workspaceMemberUids } = await getDepartmentMemberUids(
    'procurementMemberUids',
    user.uid
  );
  const safePo = clampText(order.poNo, 50, 'PO-001');
  const safeTitle = sanitizeLocalized(order.itemTitle);
  const batch = writeBatch(db);
  batch.set(doc(db, 'procurement_orders', id), {
    ownerId: user.uid,
    memberUids: deptMemberUids,
    projectId: sanitizeId(order.projectId || 'company_hq'),
    poNo: safePo,
    itemTitle: safeTitle,
    vendor: sanitizeLocalized(order.vendor),
    category: order.category,
    amountSar: Math.max(0, Number(order.amountSar) || 0),
    orderDate: sanitizeDateStr(order.orderDate),
    expectedDelivery: sanitizeDateStr(order.expectedDelivery),
    status: order.status,
    remarks: sanitizeLocalized(order.remarks),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, workspaceMemberUids, 'procurement_created', 'procurement', safePo, {
    en: `Created procurement order ${safePo}: ${safeTitle.en}.`,
    ar: `تم إنشاء أمر شراء ${safePo}: ${safeTitle.ar}.`,
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProcurementStatusInDb(
  user: User,
  order: ProcurementOrder,
  status: ProcurementStatus
): Promise<void> {
  const id = sanitizeId(order.id);
  const path = `procurement_orders/${id}`;
  const memberUids = await getWorkspaceMemberUids(user.uid);
  const batch = writeBatch(db);
  batch.update(doc(db, 'procurement_orders', id), {
    status,
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, user, memberUids, 'procurement_updated', 'procurement', order.poNo, {
    en: `Updated procurement ${order.poNo} stage to ${status}.`,
    ar: `تم تحديث مرحلة أمر الشراء ${order.poNo} إلى ${status}.`,
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserAccessAndPermissionsInDb(
  adminUser: User,
  targetUser: UserProfile,
  updates: {
    accessStatus: UserAccessStatus;
    role: 'member' | 'admin';
    pmsRole: PmsRole;
    departmentPortal: DepartmentPortal;
    permissions: UserPermissions;
    assignedProjectIds?: string[];
  }
): Promise<void> {
  const safeUid = sanitizeId(targetUser.uid);
  const userPath = `users/${safeUid}`;
  const batch = writeBatch(db);
  const isTargetPrimary =
    targetUser.email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
  const callerIsPrimary = isBootstrappedAdminUser(adminUser);

  const finalRole: 'member' | 'admin' = isTargetPrimary
    ? 'admin'
    : callerIsPrimary
    ? updates.role
    : targetUser.role;
  const finalStatus: UserAccessStatus = isTargetPrimary
    ? 'approved'
    : updates.accessStatus;
  const finalPerms: UserPermissions =
    finalRole === 'admin' ? { ...FULL_USER_PERMISSIONS } : { ...updates.permissions };
  const currentScope = await fetchApprovedWorkspaceScope(adminUser);
  const updatedApproved =
    finalStatus === 'approved'
      ? buildUniqueMemberUids([...currentScope.approvedUids, safeUid])
      : buildUniqueMemberUids(currentScope.approvedUids.filter((id) => id !== safeUid));

  const normalizedEmail = targetUser.email.trim().toLowerCase();
  const matchedTeamDocs: Array<{
    ref: ReturnType<typeof doc>;
    data: Record<string, unknown>;
  }> = [];
  let inheritedProjectIds: string[] = [];

  if (normalizedEmail) {
    const [ownedTeamSnap, memberTeamSnap] = await Promise.all([
      getDocs(query(collection(db, 'team_members'), where('ownerId', '==', adminUser.uid))),
      getDocs(
        query(
          collection(db, 'team_members'),
          where('memberUids', 'array-contains', adminUser.uid)
        )
      ),
    ]);
    const seenTeamIds = new Set<string>();
    const collectMatching = (docSnap: (typeof ownedTeamSnap.docs)[number]) => {
      if (seenTeamIds.has(docSnap.id)) return;
      seenTeamIds.add(docSnap.id);
      const data = docSnap.data() as Record<string, unknown>;
      if (String(data.email || '').trim().toLowerCase() === normalizedEmail) {
        matchedTeamDocs.push({ ref: docSnap.ref, data });
        if (Array.isArray(data.assignedProjectIds)) {
          inheritedProjectIds = buildUniqueMemberUids([
            ...inheritedProjectIds,
            ...data.assignedProjectIds.map((item) => String(item || '')),
          ]);
        }
      }
    };
    ownedTeamSnap.forEach(collectMatching);
    memberTeamSnap.forEach(collectMatching);
  }

  const autoMemberId = sanitizeId(`tm_${safeUid}`);
  const autoMemberRef = doc(db, 'team_members', autoMemberId);
  const existingAutoSnap =
    matchedTeamDocs.length === 0 && finalStatus === 'approved' && normalizedEmail
      ? await getDoc(autoMemberRef).catch(() => null)
      : null;

  if (existingAutoSnap?.exists()) {
    const autoData = existingAutoSnap.data() as Record<string, unknown>;
    if (Array.isArray(autoData.assignedProjectIds)) {
      inheritedProjectIds = buildUniqueMemberUids([
        ...inheritedProjectIds,
        ...autoData.assignedProjectIds.map((item) => String(item || '')),
      ]);
    }
  }

  const finalAssignedProjects: string[] =
    finalRole === 'admin'
      ? []
      : buildUniqueMemberUids(
          updates.assignedProjectIds ??
            (targetUser.assignedProjectIds && targetUser.assignedProjectIds.length > 0
              ? targetUser.assignedProjectIds
              : inheritedProjectIds)
        );

  batch.update(doc(db, 'users', safeUid), {
    accessStatus: finalStatus,
    role: finalRole,
    pmsRole: updates.pmsRole,
    departmentPortal: updates.departmentPortal,
    permissions: finalPerms,
    assignedProjectIds: finalAssignedProjects,
    updatedAt: serverTimestamp(),
  });

  if (matchedTeamDocs.length > 0) {
    matchedTeamDocs.forEach(({ ref, data }) => {
      const nextCount = finalAssignedProjects.length;
      batch.update(ref, {
        role: updates.pmsRole,
        assignedProjects: finalRole === 'admin' ? Math.max(nextCount, Number(data.assignedProjects) || 0) : nextCount,
        assignedProjectIds: finalAssignedProjects,
        active: finalStatus !== 'revoked',
        updatedAt: serverTimestamp(),
      });
    });
  } else if (finalStatus === 'approved' && normalizedEmail) {
    if (existingAutoSnap?.exists()) {
      const autoData = existingAutoSnap.data() as Record<string, unknown>;
      const nextCount = finalAssignedProjects.length;
      batch.update(autoMemberRef, {
        email: clampText(targetUser.email, 200),
        role: updates.pmsRole,
        assignedProjects:
          finalRole === 'admin'
            ? Math.max(nextCount, Number(autoData.assignedProjects) || 0)
            : nextCount,
        assignedProjectIds: finalAssignedProjects,
        active: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      const portalDeptMap: Record<DepartmentPortal, LocalizedText> = {
        executive: { en: 'Executive Management', ar: 'الإدارة العليا' },
        project_management: { en: 'Project Operations', ar: 'عمليات المشاريع' },
        accounts: { en: 'Accounts & Finance', ar: 'الحسابات والمالية' },
        procurement: { en: 'Procurement & Supply', ar: 'المشتريات والتوريد' },
        attendance: { en: 'HR & Attendance', ar: 'الموارد البشرية والحضور' },
      };
      const safeDisplay = clampText(targetUser.displayName || normalizedEmail.split('@')[0], 150);
      const todayDate = new Date().toISOString().slice(0, 10);
      const safeWhatsapp = (targetUser.notificationPrefs?.whatsappNumber || '').trim().slice(0, 30);
      batch.set(autoMemberRef, {
        ownerId: adminUser.uid,
        memberUids: updatedApproved,
        name: { en: safeDisplay, ar: safeDisplay },
        email: clampText(targetUser.email, 200),
        ...(safeWhatsapp ? { whatsappPhone: safeWhatsapp } : {}),
        role: updates.pmsRole,
        department: portalDeptMap[updates.departmentPortal] || portalDeptMap.project_management,
        assignedProjects: finalAssignedProjects.length,
        assignedProjectIds: finalAssignedProjects,
        active: true,
        lastActive: sanitizeDateStr(todayDate),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  if (callerIsPrimary && !isTargetPrimary) {
    const adminRef = doc(db, 'admins', safeUid);
    if (finalRole === 'admin' && finalStatus === 'approved') {
      batch.set(adminRef, {
        uid: safeUid,
        email: clampText(targetUser.email, 200),
        grantedBy: adminUser.uid,
        createdAt: serverTimestamp(),
      });
    } else if (targetUser.role === 'admin') {
      batch.delete(adminRef);
    }
  }

  const statusEn =
    finalStatus === 'approved'
      ? 'Approved'
      : finalStatus === 'revoked'
      ? 'Revoked'
      : 'Pending';
  const statusAr =
    finalStatus === 'approved'
      ? 'معتمد'
      : finalStatus === 'revoked'
      ? 'موقوف'
      : 'قيد الانتظار';

  queueAuditLog(batch, adminUser, updatedApproved, 'permission_updated', 'user_access', targetUser.email, {
    en: `Updated ${targetUser.displayName} access to ${statusEn} (${updates.pmsRole}, ${finalRole}).`,
    ar: `تم تحديث صلاحية وصول ${targetUser.displayName} إلى ${statusAr} (${updates.pmsRole}).`,
  });

  const targetHadAccess = currentScope.approvedUids.includes(safeUid);
  const prevSiteEngIds = new Set(targetUser.assignedProjectIds || []);
  const lostAccess =
    targetHadAccess &&
    (finalStatus !== 'approved' ||
      (finalRole !== 'admin' &&
        updates.pmsRole === 'site_engineer' &&
        (targetUser.role === 'admin' ||
          targetUser.pmsRole !== 'site_engineer' ||
          Array.from(prevSiteEngIds).some((pid) => !finalAssignedProjects.includes(pid)))));

  try {
    if (lostAccess && currentScope.profilesByUid.size > 0) {
      const otherProfiles = Array.from(currentScope.profilesByUid.values()).filter(
        (p) => sanitizeId(p.uid) !== safeUid
      );
      if (finalStatus === 'approved') {
        const safePreIds =
          targetUser.role === 'admin' || targetUser.pmsRole !== 'site_engineer'
            ? finalAssignedProjects
            : finalAssignedProjects.filter((pid) => prevSiteEngIds.has(pid));
        otherProfiles.push({
          ...targetUser,
          uid: safeUid,
          accessStatus: finalStatus,
          role: finalRole,
          pmsRole: updates.pmsRole,
          departmentPortal: updates.departmentPortal,
          permissions: finalPerms,
          assignedProjectIds: safePreIds,
        });
      }
      const preCommitScope = buildWorkspaceMembershipScope(adminUser.uid, otherProfiles);
      await syncSharedWorkspaceMembership(adminUser, preCommitScope);
    }

    await batch.commit();
    const freshScope = await fetchApprovedWorkspaceScope(adminUser);
    await syncSharedWorkspaceMembership(adminUser, freshScope);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function ensureAssigneeProjectAccessInDb(
  adminUser: User,
  projectId: string,
  assigneeEmail?: string,
  assigneeName?: string
): Promise<boolean> {
  if (!(await isCallerVerifiedAdmin(adminUser))) return false;
  const safeProjectId = sanitizeId(projectId);
  if (!safeProjectId) return false;

  const cleanEmail = (assigneeEmail || '').trim().toLowerCase();
  const cleanName = (assigneeName || '').trim().toLowerCase();
  if (!cleanEmail && !cleanName) return false;

  const prjRef = doc(db, 'projects', safeProjectId);
  const prjSnap = await getDoc(prjRef).catch(() => null);
  if (!prjSnap || !prjSnap.exists()) return false;

  const [usersSnap, ownedTeamSnap, memberTeamSnap] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(query(collection(db, 'team_members'), where('ownerId', '==', adminUser.uid))),
    getDocs(
      query(
        collection(db, 'team_members'),
        where('memberUids', 'array-contains', adminUser.uid)
      )
    ),
  ]);

  const allProfiles: UserProfile[] = [];
  usersSnap.forEach((docSnap) => {
    allProfiles.push(normalizeUserProfile(docSnap.data() as Record<string, unknown>, docSnap.id));
  });

  let targetProfile: UserProfile | undefined = cleanEmail
    ? allProfiles.find(
        (p) =>
          p.email.trim().toLowerCase() === cleanEmail ||
          (p.notificationPrefs?.notificationEmail || '').trim().toLowerCase() === cleanEmail
      )
    : undefined;

  if (!targetProfile && cleanName) {
    const nameMatches = allProfiles.filter(
      (p) => p.displayName.trim().toLowerCase() === cleanName
    );
    if (nameMatches.length === 1) {
      targetProfile = nameMatches[0];
    }
  }

  const targetEmail = (
    targetProfile?.email ||
    cleanEmail ||
    ''
  )
    .trim()
    .toLowerCase();

  const seenTeamIds = new Set<string>();
  const matchedTeamDocs: Array<{
    ref: ReturnType<typeof doc>;
    data: Record<string, unknown>;
  }> = [];

  const collectTeamMatch = (docSnap: (typeof ownedTeamSnap.docs)[number]) => {
    if (seenTeamIds.has(docSnap.id)) return;
    seenTeamIds.add(docSnap.id);
    const data = docSnap.data() as Record<string, unknown>;
    const rowEmail = String(data.email || '').trim().toLowerCase();
    const rowName = (data.name || {}) as Partial<LocalizedText>;
    const nameMatch =
      cleanName &&
      (String(rowName.en || '').trim().toLowerCase() === cleanName ||
        String(rowName.ar || '').trim().toLowerCase() === cleanName);
    if ((targetEmail && rowEmail === targetEmail) || (!targetEmail && nameMatch)) {
      matchedTeamDocs.push({ ref: docSnap.ref, data });
    }
  };
  ownedTeamSnap.forEach(collectTeamMatch);
  memberTeamSnap.forEach(collectTeamMatch);

  const pendingOps: Array<{
    ref: ReturnType<typeof doc>;
    isSet?: boolean;
    data: Record<string, unknown>;
  }> = [];

  // Keep matching team_members records updated with this projectId
  for (const { ref, data } of matchedTeamDocs) {
    const existingIds = Array.isArray(data.assignedProjectIds)
      ? buildUniqueMemberUids(data.assignedProjectIds.map(String))
      : [];
    if (!existingIds.includes(safeProjectId)) {
      const nextIds = buildUniqueMemberUids([...existingIds, safeProjectId]);
      pendingOps.push({
        ref,
        data: {
          assignedProjectIds: nextIds,
          assignedProjects: nextIds.length,
          active: true,
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  if (!targetProfile || targetProfile.role === 'admin' || targetProfile.accessStatus === 'revoked') {
    if (pendingOps.length === 0) return false;
    const chunkSize = 400;
    for (let i = 0; i < pendingOps.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const op of pendingOps.slice(i, i + chunkSize)) {
        batch.update(op.ref, op.data);
      }
      await batch.commit();
    }
    return true;
  }

  const safeTargetUid = sanitizeId(targetProfile.uid);
  const wasPending = targetProfile.accessStatus === 'pending';
  const existingProfileProjects = buildUniqueMemberUids(targetProfile.assignedProjectIds || []);
  const nextAssignedProjects = buildUniqueMemberUids([
    ...existingProfileProjects,
    safeProjectId,
  ]);
  const assignedChanged = !existingProfileProjects.includes(safeProjectId);

  const prjData = prjSnap.data() as Record<string, unknown>;
  const existingPrjMembers = Array.isArray(prjData.memberUids)
    ? buildUniqueMemberUids(prjData.memberUids.map(String))
    : [adminUser.uid];
  const uidMissingFromProject = !existingPrjMembers.includes(safeTargetUid);

  if (!wasPending && !assignedChanged && !uidMissingFromProject && pendingOps.length === 0) {
    return false;
  }

  if (wasPending || assignedChanged) {
    const hasAnyPerm = Object.values(targetProfile.permissions || {}).some(Boolean);
    const nextPerms =
      wasPending && !hasAnyPerm
        ? getDefaultPermissionsForRole(targetProfile.pmsRole)
        : targetProfile.permissions;
    pendingOps.push({
      ref: doc(db, 'users', safeTargetUid),
      data: {
        accessStatus: 'approved',
        permissions: nextPerms,
        assignedProjectIds: nextAssignedProjects,
        updatedAt: serverTimestamp(),
      },
    });
  }

  if (wasPending) {
    const wsRef = doc(db, 'workspaces', SHARED_WORKSPACE_ID);
    const wsSnap = await getDoc(wsRef).catch(() => null);
    if (wsSnap?.exists()) {
      const wsData = wsSnap.data() as Record<string, unknown>;
      const wsMembers = Array.isArray(wsData.memberUids)
        ? buildUniqueMemberUids(wsData.memberUids.map(String))
        : [adminUser.uid];
      const nextWsMembers = buildUniqueMemberUids([...wsMembers, safeTargetUid]);
      const wsDefaultMembers = Array.isArray(wsData.projectDefaultMemberUids)
        ? buildUniqueMemberUids(wsData.projectDefaultMemberUids.map(String))
        : wsMembers;
      const nextDefaultMembers =
        targetProfile.pmsRole !== 'site_engineer'
          ? buildUniqueMemberUids([...wsDefaultMembers, safeTargetUid])
          : wsDefaultMembers;

      if (
        !arraysMatchExact(wsMembers, nextWsMembers) ||
        !arraysMatchExact(wsDefaultMembers, nextDefaultMembers)
      ) {
        pendingOps.push({
          ref: wsRef,
          data: {
            memberUids: nextWsMembers,
            projectDefaultMemberUids: nextDefaultMembers,
            updatedAt: serverTimestamp(),
          },
        });
      }
    }

    if (matchedTeamDocs.length === 0 && targetProfile.email) {
      const autoMemberRef = doc(db, 'team_members', sanitizeId(`tm_${safeTargetUid}`));
      const existingAutoSnap = await getDoc(autoMemberRef).catch(() => null);
      if (existingAutoSnap?.exists()) {
        const autoData = existingAutoSnap.data() as Record<string, unknown>;
        const autoIds = Array.isArray(autoData.assignedProjectIds)
          ? buildUniqueMemberUids(autoData.assignedProjectIds.map(String))
          : [];
        const mergedIds = buildUniqueMemberUids([...autoIds, safeProjectId]);
        pendingOps.push({
          ref: autoMemberRef,
          data: {
            assignedProjectIds: mergedIds,
            assignedProjects: mergedIds.length,
            active: true,
            updatedAt: serverTimestamp(),
          },
        });
      } else {
        const portalDeptMap: Record<DepartmentPortal, LocalizedText> = {
          executive: { en: 'Executive Management', ar: 'الإدارة العليا' },
          project_management: { en: 'Project Operations', ar: 'عمليات المشاريع' },
          accounts: { en: 'Accounts & Finance', ar: 'الحسابات والمالية' },
          procurement: { en: 'Procurement & Supply', ar: 'المشتريات والتوريد' },
          attendance: { en: 'HR & Attendance', ar: 'الموارد البشرية والحضور' },
        };
        const safeDisplay = clampText(
          targetProfile.displayName || targetProfile.email.split('@')[0],
          150
        );
        const wsMembersList = await getWorkspaceMemberUids(adminUser.uid);
        const safeWhatsapp = (targetProfile.notificationPrefs?.whatsappNumber || '')
          .trim()
          .slice(0, 30);
        pendingOps.push({
          ref: autoMemberRef,
          isSet: true,
          data: {
            ownerId: adminUser.uid,
            memberUids: buildUniqueMemberUids([...wsMembersList, safeTargetUid]),
            name: { en: safeDisplay, ar: safeDisplay },
            email: clampText(targetProfile.email, 200),
            ...(safeWhatsapp ? { whatsappPhone: safeWhatsapp } : {}),
            role: targetProfile.pmsRole,
            department:
              portalDeptMap[targetProfile.departmentPortal] ||
              portalDeptMap.project_management,
            assignedProjects: nextAssignedProjects.length,
            assignedProjectIds: nextAssignedProjects,
            active: true,
            lastActive: sanitizeDateStr(new Date().toISOString().slice(0, 10)),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
      }
    }
  }

  const nextPrjMembers = buildUniqueMemberUids([...existingPrjMembers, safeTargetUid]);
  if (!arraysMatchExact(existingPrjMembers, nextPrjMembers)) {
    pendingOps.push({
      ref: prjRef,
      data: {
        memberUids: nextPrjMembers,
        updatedAt: serverTimestamp(),
      },
    });
  }

  // Ensure the assignee can read all existing child records inside this project
  for (const colName of [...PROJECT_CHILD_COLLECTIONS, 'chat_messages']) {
    const [ownedSnap, memberSnap] = await Promise.all([
      getDocs(query(collection(db, colName), where('ownerId', '==', adminUser.uid))),
      getDocs(
        query(
          collection(db, colName),
          where('memberUids', 'array-contains', adminUser.uid)
        )
      ),
    ]);
    const seenChildIds = new Set<string>();
    const isImmutable = IMMUTABLE_CONTENT_COLLECTIONS.has(colName);
    const processChild = (docSnap: (typeof ownedSnap.docs)[number]) => {
      if (seenChildIds.has(docSnap.id)) return;
      seenChildIds.add(docSnap.id);
      const data = docSnap.data() as Record<string, unknown>;
      if (colName === 'chat_messages' && data.channelType !== 'project') return;
      if (String(data.projectId || '') !== safeProjectId) return;
      const currMembers = Array.isArray(data.memberUids)
        ? buildUniqueMemberUids(data.memberUids.map(String))
        : [];
      if (!currMembers.includes(safeTargetUid)) {
        const nextMembers = buildUniqueMemberUids([...currMembers, safeTargetUid]);
        pendingOps.push({
          ref: docSnap.ref,
          data: isImmutable
            ? { memberUids: nextMembers }
            : { memberUids: nextMembers, updatedAt: serverTimestamp() },
        });
      }
    };
    ownedSnap.forEach(processChild);
    memberSnap.forEach(processChild);
  }

  if (pendingOps.length === 0) return false;
  const chunkSize = 400;
  for (let i = 0; i < pendingOps.length; i += chunkSize) {
    const batch = writeBatch(db);
    for (const op of pendingOps.slice(i, i + chunkSize)) {
      if (op.isSet) {
        batch.set(op.ref, op.data);
      } else {
        batch.update(op.ref, op.data);
      }
    }
    await batch.commit();
  }
  return true;
}

export async function updateRegisteredUserDetailsInDb(
  adminUser: User,
  targetUser: UserProfile,
  displayName: string
): Promise<void> {
  const safeUid = sanitizeId(targetUser.uid);
  const userPath = `users/${safeUid}`;
  const safeName = clampText(displayName, 150, targetUser.email || 'Member');
  const memberUids = await fetchApprovedWorkspaceUids(adminUser);
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', safeUid), {
    displayName: safeName,
    updatedAt: serverTimestamp(),
  });
  queueAuditLog(batch, adminUser, memberUids, 'member_updated', 'user_access', targetUser.email, {
    en: `Updated account name for ${targetUser.email} to "${safeName}".`,
    ar: `تم تحديث اسم الحساب ${targetUser.email} إلى "${safeName}".`,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function deleteRegisteredUserInDb(
  adminUser: User,
  targetUser: UserProfile
): Promise<void> {
  if (targetUser.email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) return;
  const safeUid = sanitizeId(targetUser.uid);
  const userPath = `users/${safeUid}`;
  const currentApproved = await fetchApprovedWorkspaceUids(adminUser);
  const updatedApproved = buildUniqueMemberUids(
    currentApproved.filter((id) => id !== safeUid)
  );
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', safeUid));
  if (targetUser.role === 'admin') {
    batch.delete(doc(db, 'admins', safeUid));
  }
  queueAuditLog(batch, adminUser, updatedApproved, 'member_removed', 'user_access', targetUser.email, {
    en: `Removed workspace access record for ${targetUser.displayName} (${targetUser.email}).`,
    ar: `تمت إزالة سجل وصول المستخدم ${targetUser.displayName} (${targetUser.email}).`,
  });

  try {
    await batch.commit();
    const freshScope = await fetchApprovedWorkspaceScope(adminUser);
    await syncSharedWorkspaceMembership(adminUser, freshScope);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export async function updateMyNotificationPrefsInDb(
  user: User,
  prefs: UserNotificationPrefs
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      notificationPrefs: {
        emailEnabled: Boolean(prefs.emailEnabled),
        whatsappEnabled: Boolean(prefs.whatsappEnabled),
        notificationEmail: prefs.notificationEmail.trim().slice(0, 200),
        whatsappNumber: prefs.whatsappNumber.trim().slice(0, 30),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTaskNotificationInDb(
  user: User,
  input: {
    projectId: string;
    projectCode: string;
    taskId: string;
    taskCode: string;
    taskTitle: LocalizedText;
    priority: TaskPriority;
    dueDate: string;
    assigneeName: string;
    assigneeEmail: string;
    assigneeWhatsapp: string;
    notifyEmail: boolean;
    notifyWhatsapp: boolean;
    emailDeliveryStatus: DeliveryChannelStatus;
    whatsappDeliveryStatus: DeliveryChannelStatus;
    recipientCount?: number;
    recipientEmails?: string[];
    logAuditBroadcast?: boolean;
  }
): Promise<TaskNotification | null> {
  const id = sanitizeId(
    `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const path = `task_notifications/${id}`;
  const { projectMemberUids, workspaceMemberUids } = await getProjectAndWorkspaceMemberUids(
    input.projectId,
    user.uid
  );
  const timestampIso = new Date().toISOString().slice(0, 35);
  const cleanRecipientEmails = Array.isArray(input.recipientEmails)
    ? input.recipientEmails
        .map((e) => e.trim().slice(0, 200))
        .filter((e) => e.length > 0)
        .slice(0, 50)
    : [];
  const recipientCount =
    typeof input.recipientCount === 'number'
      ? Math.min(100, Math.max(0, Math.round(input.recipientCount)))
      : cleanRecipientEmails.length > 0
      ? cleanRecipientEmails.length
      : input.assigneeEmail.trim()
      ? 1
      : 0;

  const payload = {
    ownerId: user.uid,
    memberUids: projectMemberUids,
    projectId: sanitizeId(input.projectId),
    projectCode: clampText(input.projectCode, 40, 'KYN'),
    taskId: sanitizeId(input.taskId),
    taskCode: clampText(input.taskCode, 40, 'TSK'),
    taskTitle: sanitizeLocalized(input.taskTitle),
    priority: input.priority,
    dueDate: sanitizeDateStr(input.dueDate),
    assigneeName: clampText(input.assigneeName, 150, 'Engineer'),
    assigneeEmail: input.assigneeEmail.trim().slice(0, 200),
    assigneeWhatsapp: input.assigneeWhatsapp.trim().slice(0, 30),
    assignedByName: clampText(
      user.displayName || user.email || 'Kayanat Member',
      150
    ),
    assignedByEmail: clampText(
      user.email || 'user@kayanatalola.sa',
      200
    ),
    notifyEmail: Boolean(input.notifyEmail),
    notifyWhatsapp: Boolean(input.notifyWhatsapp),
    emailDeliveryStatus: input.emailDeliveryStatus,
    whatsappDeliveryStatus: input.whatsappDeliveryStatus,
    ...(recipientCount > 0 ? { recipientCount } : {}),
    ...(cleanRecipientEmails.length > 0 ? { recipientEmails: cleanRecipientEmails } : {}),
    readByRecipient: false,
    timestampIso,
    createdAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'task_notifications', id), payload);
    if (input.logAuditBroadcast) {
      queueAuditLog(
        batch,
        user,
        workspaceMemberUids,
        'email_broadcast',
        'workspace',
        input.projectCode || 'KYN',
        {
          en: `Sent email update "${payload.taskTitle.en}" to ${recipientCount} recipient(s).`,
          ar: `تم إرسال تحديث بريدي "${payload.taskTitle.ar}" إلى ${recipientCount} مستلم(ين).`,
        }
      );
    }
    await batch.commit();
    return {
      id,
      ...payload,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return null;
  }
}

export async function markTaskNotificationReadInDb(
  notificationId: string,
  readByRecipient = true
): Promise<void> {
  const safeId = sanitizeId(notificationId);
  const path = `task_notifications/${safeId}`;
  try {
    await updateDoc(doc(db, 'task_notifications', safeId), {
      readByRecipient: Boolean(readByRecipient),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

