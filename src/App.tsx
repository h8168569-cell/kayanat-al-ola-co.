/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth, signInWithCompanyGoogle } from './firebase';
import {
  addRecordAttachmentInDb,
  canUserAccessAccounts,
  canUserAccessProcurement,
  canUserAccessProjectId,
  createAccountEntryInDb,
  createDocumentInDb,
  createMirInDb,
  createProcurementOrderInDb,
  createProjectInDb,
  createTaskInDb,
  createTaskNotificationInDb,
  createTeamMemberInDb,
  createWirInDb,
  deleteChatMessageInDb,
  deleteMirInDb,
  deleteProjectInDb,
  deleteRecordAttachmentInDb,
  deleteRegisteredUserInDb,
  deleteTaskInDb,
  deleteTeamMemberInDb,
  deleteWirInDb,
  EMPTY_USER_PERMISSIONS,
  ensureAssigneeProjectAccessInDb,
  ensureUserAndSeedWorkspace,
  ensureUserProfile,
  FULL_USER_PERMISSIONS,
  isAdminUser,
  isBootstrappedAdminUser,
  isCallerVerifiedAdmin,
  markTaskNotificationReadInDb,
  postRecordNoteInDb,
  sendChatMessageInDb,
  subscribeAllUserProfiles,
  subscribeUserProfile,
  subscribeWorkspaceCollection,
  toggleTeamMemberActiveInDb,
  updateAccountEntryStatusInDb,
  updateApprovalStatusInDb,
  updateMirInDb,
  updateMyNotificationPrefsInDb,
  updateProcurementStatusInDb,
  updateProjectInDb,
  updateRegisteredUserDetailsInDb,
  updateTaskInDb,
  updateTaskStatusInDb,
  updateTeamMemberInDb,
  updateUserAccessAndPermissionsInDb,
  updateWirInDb,
} from './services/pmsFirestore';
import {
  AccountEntry,
  AccountEntryStatus,
  ApprovalStatus,
  AuditLogEntry,
  ChatChannelType,
  ChatMessage,
  DeliveryChannelStatus,
  DepartmentPortal,
  DocumentItem,
  DrawingItem,
  Language,
  MIRItem,
  NavSection,
  ProcurementOrder,
  ProcurementStatus,
  Project,
  RecordAttachment,
  RecordNote,
  ScheduleMilestone,
  SubmittalItem,
  TaskNotification,
  TaskStatus,
  UserAccessStatus,
  UserMember,
  UserNotificationPrefs,
  UserPermissions,
  UserProfile,
  WIRItem,
  WorkTask,
} from './types';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ProjectWorkspaceBar } from './components/ProjectWorkspaceBar';
import { DashboardView } from './components/DashboardView';
import { ProjectsView } from './components/ProjectsView';
import { ScheduleView } from './components/ScheduleView';
import { TasksView } from './components/TasksView';
import { WorkBoardView } from './components/board/WorkBoardView';
import { EngineeringRegistersView } from './components/EngineeringRegistersView';
import { DocumentsView } from './components/DocumentsView';
import { AccountsView } from './components/AccountsView';
import { ProcurementView } from './components/ProcurementView';
import { ReportsView } from './components/ReportsView';
import { UsersView } from './components/UsersView';
import { AuditLogView } from './components/AuditLogView';
import { AIAgentView } from './components/AIAgentView';
import { TeamChatPanel } from './components/TeamChatPanel';
import { NewProjectModal } from './components/NewProjectModal';
import {
  EditableRegisterTarget,
  EditRegisterModal,
} from './components/EditRegisterModal';
import { MemberModal } from './components/MemberModal';
import {
  NotificationsModal,
  NotificationsTab,
} from './components/NotificationsModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import {
  DetailDrawer,
  DrawerTab,
  InspectableRecord,
  InspectOptions,
  NewAttachmentInput,
  NewNoteInput,
} from './components/DetailDrawer';
import {
  DocumentUploadPayload,
  QuickEntryExtras,
  QuickEntryModal,
  QuickEntryMode,
} from './components/QuickEntryModal';
import { SignInScreen } from './components/SignInScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AccessPendingScreen } from './components/AccessPendingScreen';
import { KayanatLogo } from './components/KayanatLogo';
import {
  buildTaskNotificationMessage,
  buildWhatsappDispatchUrl,
  normalizeWhatsappDigits,
} from './utils/notificationLinks';
import { translations } from './i18n';

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [activeSection, setActiveSection] = useState<NavSection>('board');
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() => {
    try {
      return localStorage.getItem('kayanat_active_workspace') || 'all';
    } catch {
      return 'all';
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [hasVerifiedAdminDoc, setHasVerifiedAdminDoc] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [milestones, setMilestones] = useState<ScheduleMilestone[]>([]);
  const [tasks, setTasks] = useState<WorkTask[]>([]);
  const [wirs, setWirs] = useState<WIRItem[]>([]);
  const [mirs, setMirs] = useState<MIRItem[]>([]);
  const [submittals, setSubmittals] = useState<SubmittalItem[]>([]);
  const [drawings, setDrawings] = useState<DrawingItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [users, setUsers] = useState<UserMember[]>([]);
  const [accountEntries, setAccountEntries] = useState<AccountEntry[]>([]);
  const [procurementOrders, setProcurementOrders] = useState<ProcurementOrder[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [attachments, setAttachments] = useState<RecordAttachment[]>([]);
  const [recordNotes, setRecordNotes] = useState<RecordNote[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [taskNotifications, setTaskNotifications] = useState<TaskNotification[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notificationsInitialTab, setNotificationsInitialTab] =
    useState<NotificationsTab>('alerts');
  const [gatewayStatus, setGatewayStatus] = useState({
    whatsappConfigured: false,
  });
  const [taskToast, setTaskToast] = useState<{
    taskCode: string;
    assigneeName: string;
    waLink: string | null;
    whatsappStatus: DeliveryChannelStatus;
  } | null>(null);

  const requestedPortalRef = useRef<DepartmentPortal | undefined>(undefined);
  const initialPortalRoutedRef = useRef(false);

  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<UserMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'project'; project: Project }
    | { kind: 'task'; task: WorkTask }
    | { kind: 'wir'; wir: WIRItem }
    | { kind: 'mir'; mir: MIRItem }
    | { kind: 'member'; member: UserMember }
    | { kind: 'registeredUser'; account: UserProfile }
    | null
  >(null);
  const [deletingTarget, setDeletingTarget] = useState(false);
  const [quickEntryMode, setQuickEntryMode] = useState<QuickEntryMode>(null);
  const [editingRegister, setEditingRegister] = useState<EditableRegisterTarget>(null);
  const [inspectedRecord, setInspectedRecord] = useState<InspectableRecord | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('details');
  const [drawerNoteKind, setDrawerNoteKind] = useState<'chat' | 'note'>('chat');
  const [drawerFocusToken, setDrawerFocusToken] = useState(0);

  const handleInspectRecord = (
    record: InspectableRecord | null,
    options?: InspectOptions
  ) => {
    setInspectedRecord(record);
    setDrawerTab(options?.tab || 'details');
    setDrawerNoteKind(options?.noteKind || 'chat');
    setDrawerFocusToken((prev) => prev + 1);
  };

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      setProfileLoaded(false);
      setUserProfile(null);
      setHasVerifiedAdminDoc(false);
      setRegisteredUsers([]);
      if (!user) {
        setWorkspaceReady(false);
        setProjects([]);
        setMilestones([]);
        setTasks([]);
        setWirs([]);
        setMirs([]);
        setSubmittals([]);
        setDrawings([]);
        setDocuments([]);
        setUsers([]);
        setAccountEntries([]);
        setProcurementOrders([]);
        setAuditLogs([]);
        setAttachments([]);
        setRecordNotes([]);
        setChatMessages([]);
        setTaskNotifications([]);
        setTaskToast(null);
        setIsNotificationsOpen(false);
        initialPortalRoutedRef.current = false;
        setActiveSection('board');
      }
    });
    return () => unsub();
  }, []);

  // Step 1: Ensure /users/{uid} exists and listen live for admin approval & permission changes
  useEffect(() => {
    if (!authReady || !currentUser) return;

    let cancelled = false;
    let unsubProfile: (() => void) | null = null;

    const initProfile = async () => {
      if (!currentUser.emailVerified) {
        if (!cancelled) {
          setAuthError(
            lang === 'ar'
              ? 'يرجى استخدام حساب Google ببريد إلكتروني موثّق للدخول إلى المنصة.'
              : 'Please sign in with a verified Google email address to access Kayanat Al Ola Co.'
          );
          void signOut(auth);
        }
        return;
      }
      try {
        await ensureUserProfile(currentUser, lang, requestedPortalRef.current);
        if (cancelled) return;

        unsubProfile = subscribeUserProfile(currentUser.uid, (profile) => {
          if (!cancelled) {
            setUserProfile(profile);
            setProfileLoaded(true);
          }
        });
      } catch (err) {
        if (!cancelled) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };

    initProfile();

    return () => {
      cancelled = true;
      if (unsubProfile) unsubProfile();
    };
  }, [authReady, currentUser]);

  const isPrimaryAdmin = isBootstrappedAdminUser(currentUser);

  useEffect(() => {
    if (!authReady || !currentUser || isPrimaryAdmin) {
      setHasVerifiedAdminDoc(isPrimaryAdmin);
      return;
    }
    if (userProfile?.role !== 'admin') {
      setHasVerifiedAdminDoc(false);
      return;
    }
    let cancelled = false;
    isCallerVerifiedAdmin(currentUser)
      .then((verified) => {
        if (!cancelled) setHasVerifiedAdminDoc(verified);
      })
      .catch(() => {
        if (!cancelled) setHasVerifiedAdminDoc(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, currentUser, isPrimaryAdmin, userProfile?.role]);

  const isApproved =
    isPrimaryAdmin || userProfile?.accessStatus === 'approved';
  const isAdmin =
    isPrimaryAdmin ||
    (isAdminUser(currentUser, userProfile) && hasVerifiedAdminDoc);

  useEffect(() => {
    if (!authReady || !currentUser || !isAdmin) {
      setRegisteredUsers([]);
      return;
    }
    if (!isPrimaryAdmin && (!profileLoaded || !hasVerifiedAdminDoc)) {
      return;
    }
    return subscribeAllUserProfiles((profiles) => {
      setRegisteredUsers(profiles);
    });
  }, [
    authReady,
    currentUser,
    isAdmin,
    isPrimaryAdmin,
    profileLoaded,
    hasVerifiedAdminDoc,
  ]);
  const effectivePermissions: UserPermissions = isAdmin
    ? FULL_USER_PERMISSIONS
    : userProfile?.permissions || EMPTY_USER_PERMISSIONS;
  const canAccessAccounts = canUserAccessAccounts(userProfile, isAdmin);
  const canAccessProcurement = canUserAccessProcurement(userProfile, isAdmin);
  const canViewActivityLog =
    isAdmin ||
    userProfile?.pmsRole === 'ceo' ||
    userProfile?.pmsRole === 'project_director' ||
    effectivePermissions.canViewActivityLog;

  useEffect(() => {
    if (!profileLoaded || !isApproved || initialPortalRoutedRef.current) return;
    initialPortalRoutedRef.current = true;
    const portal = requestedPortalRef.current || userProfile?.departmentPortal;
    if (portal === 'accounts' && canAccessAccounts) {
      setActiveSection('accounts');
    } else if (portal === 'procurement' && canAccessProcurement) {
      setActiveSection('procurement');
    } else if (portal === 'executive' && canViewActivityLog) {
      setActiveSection('dashboard');
    }
  }, [
    profileLoaded,
    isApproved,
    userProfile?.departmentPortal,
    canAccessAccounts,
    canAccessProcurement,
    canViewActivityLog,
  ]);

  useEffect(() => {
    if (!profileLoaded) return;
    if (
      (activeSection === 'audit' && !canViewActivityLog) ||
      (activeSection === 'accounts' && !canAccessAccounts) ||
      (activeSection === 'procurement' && !canAccessProcurement) ||
      activeSection === 'attendance'
    ) {
      setActiveSection('dashboard');
    }
  }, [
    activeSection,
    profileLoaded,
    canViewActivityLog,
    canAccessAccounts,
    canAccessProcurement,
  ]);

  const isSiteEngineerNoProjects =
    !isAdmin &&
    userProfile?.pmsRole === 'site_engineer' &&
    (userProfile?.assignedProjectIds?.length || 0) === 0;
  const assignedProjectsDependencyKey = (
    userProfile?.assignedProjectIds || []
  ).join(',');

  // Step 2: Seed and subscribe to workspace collections only after admin approval
  useEffect(() => {
    if (!authReady || !currentUser || !profileLoaded || !isApproved) {
      setWorkspaceReady(false);
      return;
    }

    let cancelled = false;
    const unsubscribers: (() => void)[] = [];

    const initAndSubscribe = async () => {
      try {
        await ensureUserAndSeedWorkspace(currentUser, lang);
        if (cancelled) return;

        const uid = currentUser.uid;
        unsubscribers.push(
          subscribeWorkspaceCollection<UserMember>('team_members', uid, setUsers),
          subscribeWorkspaceCollection<ChatMessage>('chat_messages', uid, setChatMessages)
        );
        if (isSiteEngineerNoProjects) {
          setProjects([]);
          setMilestones([]);
          setTasks([]);
          setWirs([]);
          setMirs([]);
          setSubmittals([]);
          setDrawings([]);
          setDocuments([]);
          setAttachments([]);
          setRecordNotes([]);
          setTaskNotifications([]);
        } else {
          unsubscribers.push(
            subscribeWorkspaceCollection<Project>('projects', uid, setProjects),
            subscribeWorkspaceCollection<ScheduleMilestone>('milestones', uid, setMilestones),
            subscribeWorkspaceCollection<WorkTask>('tasks', uid, setTasks),
            subscribeWorkspaceCollection<WIRItem>('wirs', uid, setWirs),
            subscribeWorkspaceCollection<MIRItem>('mirs', uid, setMirs),
            subscribeWorkspaceCollection<SubmittalItem>('submittals', uid, setSubmittals),
            subscribeWorkspaceCollection<DrawingItem>('drawings', uid, setDrawings),
            subscribeWorkspaceCollection<DocumentItem>('documents', uid, setDocuments),
            subscribeWorkspaceCollection<RecordAttachment>('attachments', uid, setAttachments),
            subscribeWorkspaceCollection<RecordNote>('record_notes', uid, setRecordNotes),
            subscribeWorkspaceCollection<TaskNotification>(
              'task_notifications',
              uid,
              setTaskNotifications
            )
          );
        }
        if (canAccessAccounts) {
          unsubscribers.push(
            subscribeWorkspaceCollection<AccountEntry>(
              'accounts_entries',
              uid,
              setAccountEntries
            )
          );
        } else {
          setAccountEntries([]);
        }
        if (canAccessProcurement) {
          unsubscribers.push(
            subscribeWorkspaceCollection<ProcurementOrder>(
              'procurement_orders',
              uid,
              setProcurementOrders
            )
          );
        } else {
          setProcurementOrders([]);
        }
        if (canViewActivityLog) {
          unsubscribers.push(
            subscribeWorkspaceCollection<AuditLogEntry>('audit_logs', uid, setAuditLogs)
          );
        } else {
          setAuditLogs([]);
        }
        setWorkspaceReady(true);

        currentUser
          .getIdToken()
          .then((token) =>
            fetch('/api/notifications/status', {
              headers: { Authorization: `Bearer ${token}` },
            })
          )
          .then((res) => (res.ok ? res.json() : null))
          .then((data: { whatsappConfigured?: boolean } | null) => {
            if (!cancelled && data) {
              setGatewayStatus({
                whatsappConfigured: Boolean(data.whatsappConfigured),
              });
            }
          })
          .catch(() => {
            // Non-blocking fallback: default 1-click links remain available
          });
      } catch (err) {
        if (!cancelled) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };

    initAndSubscribe();

    return () => {
      cancelled = true;
      unsubscribers.forEach((fn) => fn());
    };
  }, [
    authReady,
    currentUser,
    profileLoaded,
    isApproved,
    isAdmin,
    userProfile?.pmsRole,
    isSiteEngineerNoProjects,
    assignedProjectsDependencyKey,
    canAccessAccounts,
    canAccessProcurement,
    canViewActivityLog,
  ]);

  const isSiteEngineerScoped = !isAdmin && userProfile?.pmsRole === 'site_engineer';

  const visibleProjects = useMemo(() => {
    if (!isSiteEngineerScoped) return projects;
    return projects.filter((p) =>
      canUserAccessProjectId(userProfile, p.id, isAdmin)
    );
  }, [projects, isSiteEngineerScoped, isAdmin, userProfile]);

  const visibleProjectIdSet = useMemo(
    () => new Set(visibleProjects.map((p) => p.id)),
    [visibleProjects]
  );

  const visibleMilestones = useMemo(
    () =>
      isSiteEngineerScoped
        ? milestones.filter((m) => visibleProjectIdSet.has(m.projectId))
        : milestones,
    [milestones, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleTasks = useMemo(
    () =>
      isSiteEngineerScoped
        ? tasks.filter((item) => visibleProjectIdSet.has(item.projectId))
        : tasks,
    [tasks, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleWirs = useMemo(
    () =>
      isSiteEngineerScoped
        ? wirs.filter((w) => visibleProjectIdSet.has(w.projectId))
        : wirs,
    [wirs, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleMirs = useMemo(
    () =>
      isSiteEngineerScoped
        ? mirs.filter((m) => visibleProjectIdSet.has(m.projectId))
        : mirs,
    [mirs, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleSubmittals = useMemo(
    () =>
      isSiteEngineerScoped
        ? submittals.filter((s) => visibleProjectIdSet.has(s.projectId))
        : submittals,
    [submittals, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleDrawings = useMemo(
    () =>
      isSiteEngineerScoped
        ? drawings.filter((d) => visibleProjectIdSet.has(d.projectId))
        : drawings,
    [drawings, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleDocuments = useMemo(
    () =>
      isSiteEngineerScoped
        ? documents.filter((d) => visibleProjectIdSet.has(d.projectId))
        : documents,
    [documents, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleAttachments = useMemo(
    () =>
      isSiteEngineerScoped
        ? attachments.filter((a) => visibleProjectIdSet.has(a.projectId))
        : attachments,
    [attachments, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleRecordNotes = useMemo(
    () =>
      isSiteEngineerScoped
        ? recordNotes.filter((n) => visibleProjectIdSet.has(n.projectId))
        : recordNotes,
    [recordNotes, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleTaskNotifications = useMemo(
    () =>
      isSiteEngineerScoped
        ? taskNotifications.filter((n) => visibleProjectIdSet.has(n.projectId))
        : taskNotifications,
    [taskNotifications, isSiteEngineerScoped, visibleProjectIdSet]
  );

  const visibleChatMessages = useMemo(
    () =>
      isSiteEngineerScoped
        ? chatMessages.filter(
            (m) =>
              m.channelType === 'common' || visibleProjectIdSet.has(m.projectId)
          )
        : chatMessages,
    [chatMessages, isSiteEngineerScoped, visibleProjectIdSet]
  );

  useEffect(() => {
    try {
      localStorage.setItem('kayanat_active_workspace', activeWorkspaceId);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    if (!workspaceReady) return;
    if (
      activeWorkspaceId !== 'all' &&
      !visibleProjects.some((p) => p.id === activeWorkspaceId)
    ) {
      setActiveWorkspaceId(visibleProjects.length === 1 ? visibleProjects[0].id : 'all');
    }
  }, [workspaceReady, visibleProjects, activeWorkspaceId]);

  const activeWorkspaceProject = useMemo(
    () =>
      activeWorkspaceId === 'all'
        ? null
        : visibleProjects.find((p) => p.id === activeWorkspaceId) || null,
    [activeWorkspaceId, visibleProjects]
  );

  const scopedProjects = useMemo(
    () => (activeWorkspaceProject ? [activeWorkspaceProject] : visibleProjects),
    [activeWorkspaceProject, visibleProjects]
  );

  const scopedMilestones = useMemo(
    () =>
      activeWorkspaceProject
        ? visibleMilestones.filter((m) => m.projectId === activeWorkspaceProject.id)
        : visibleMilestones,
    [activeWorkspaceProject, visibleMilestones]
  );

  const scopedTasks = useMemo(
    () =>
      activeWorkspaceProject
        ? visibleTasks.filter((item) => item.projectId === activeWorkspaceProject.id)
        : visibleTasks,
    [activeWorkspaceProject, visibleTasks]
  );

  const scopedWirs = useMemo(
    () =>
      activeWorkspaceProject
        ? visibleWirs.filter((w) => w.projectId === activeWorkspaceProject.id)
        : visibleWirs,
    [activeWorkspaceProject, visibleWirs]
  );

  const scopedMirs = useMemo(
    () =>
      activeWorkspaceProject
        ? visibleMirs.filter((m) => m.projectId === activeWorkspaceProject.id)
        : visibleMirs,
    [activeWorkspaceProject, visibleMirs]
  );

  const scopedSubmittals = useMemo(
    () =>
      activeWorkspaceProject
        ? visibleSubmittals.filter((s) => s.projectId === activeWorkspaceProject.id)
        : visibleSubmittals,
    [activeWorkspaceProject, visibleSubmittals]
  );

  const scopedDrawings = useMemo(
    () =>
      activeWorkspaceProject
        ? visibleDrawings.filter((d) => d.projectId === activeWorkspaceProject.id)
        : visibleDrawings,
    [activeWorkspaceProject, visibleDrawings]
  );

  const scopedDocuments = useMemo(
    () =>
      activeWorkspaceProject
        ? visibleDocuments.filter((d) => d.projectId === activeWorkspaceProject.id)
        : visibleDocuments,
    [activeWorkspaceProject, visibleDocuments]
  );

  const scopedAttachments = useMemo(
    () =>
      activeWorkspaceProject
        ? visibleAttachments.filter((a) => a.projectId === activeWorkspaceProject.id)
        : visibleAttachments,
    [activeWorkspaceProject, visibleAttachments]
  );

  const scopedRecordNotes = useMemo(
    () =>
      activeWorkspaceProject
        ? visibleRecordNotes.filter((n) => n.projectId === activeWorkspaceProject.id)
        : visibleRecordNotes,
    [activeWorkspaceProject, visibleRecordNotes]
  );

  const scopedAccountEntries = useMemo(
    () =>
      activeWorkspaceProject
        ? accountEntries.filter((e) => e.projectId === activeWorkspaceProject.id)
        : accountEntries,
    [activeWorkspaceProject, accountEntries]
  );

  const scopedProcurementOrders = useMemo(
    () =>
      activeWorkspaceProject
        ? procurementOrders.filter((o) => o.projectId === activeWorkspaceProject.id)
        : procurementOrders,
    [activeWorkspaceProject, procurementOrders]
  );

  const handleSelectWorkspace = (workspaceId: string, targetSection?: NavSection) => {
    setActiveWorkspaceId(workspaceId);
    setInspectedRecord(null);
    setMobileMenuOpen(false);
    if (targetSection) {
      setActiveSection(targetSection);
      return;
    }
    if (
      workspaceId !== 'all' &&
      (activeSection === 'projects' ||
        activeSection === 'users' ||
        activeSection === 'audit')
    ) {
      setActiveSection('dashboard');
    }
  };

  useEffect(() => {
    if (!taskToast) return;
    const timer = window.setTimeout(() => setTaskToast(null), 12000);
    return () => window.clearTimeout(timer);
  }, [taskToast]);

  const handleToggleLanguage = () => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  };

  const handleSendChatMessage = async (input: {
    channelType: ChatChannelType;
    projectId: string;
    projectCode: string;
    message: string;
    attachment?: {
      fileName: string;
      mimeType: string;
      fileSizeBytes: number;
      inlineData: string;
    };
  }) => {
    if (!currentUser || !effectivePermissions.canPostNotes) return;
    await sendChatMessageInDb(currentUser, {
      channelType: input.channelType,
      projectId: input.projectId,
      projectCode: input.projectCode,
      senderRole: userProfile?.pmsRole || 'site_engineer',
      message: input.message,
      attachmentName: input.attachment?.fileName,
      attachmentMimeType: input.attachment?.mimeType,
      attachmentSizeBytes: input.attachment?.fileSizeBytes,
      attachmentInlineData: input.attachment?.inlineData,
    });
  };

  const handleDeleteChatMessage = async (messageId: string) => {
    if (!currentUser) return;
    await deleteChatMessageInDb(messageId);
  };

  const handleSignIn = async (
    selectedPortal: DepartmentPortal,
    companyEmail?: string
  ) => {
    setAuthLoading(true);
    setAuthError(null);
    requestedPortalRef.current = selectedPortal;
    initialPortalRoutedRef.current = false;
    try {
      await signInWithCompanyGoogle(companyEmail);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const rawMsg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          lang === 'ar'
            ? 'قام المتصفح بحظر نافذة تسجيل الدخول. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مرة أخرى.'
            : 'Sign-in popup was blocked by the browser. Please allow popups and try again.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(
          lang === 'ar'
            ? 'تم إغلاق نافذة تسجيل الدخول بحساب الشركة قبل اكتمال العملية.'
            : 'Company email sign-in was cancelled before completion.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          lang === 'ar'
            ? 'النطاق الحالي غير مصرح به في إعدادات مصادقة Firebase.'
            : 'This domain is not authorized in Firebase Authentication settings.'
        );
      } else {
        setAuthError(rawMsg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setInspectedRecord(null);
    setActiveWorkspaceId('all');
    requestedPortalRef.current = undefined;
    initialPortalRoutedRef.current = false;
    await signOut(auth);
  };

  const handleCreateProject = async (project: Project) => {
    if (!currentUser || !effectivePermissions.canCreateProjects) return;
    try {
      await createProjectInDb(currentUser, project);
      setActiveWorkspaceId(project.id);
      setActiveSection('dashboard');
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateProject = async (project: Project) => {
    if (!currentUser || (!effectivePermissions.canCreateProjects && !isAdmin)) return;
    try {
      await updateProjectInDb(currentUser, project);
      setInspectedRecord((prev) =>
        prev && prev.type === 'project' && prev.data.id === project.id
          ? { type: 'project', data: project }
          : prev
      );
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const saveRecordExtras = async (
    projectId: string,
    recordType: 'wir' | 'mir' | 'task',
    recordId: string,
    recordRef: string,
    extras?: QuickEntryExtras
  ) => {
    if (!currentUser || !extras) return;
    if (extras.filePayload && effectivePermissions.canUploadDocuments) {
      await addRecordAttachmentInDb(currentUser, {
        projectId,
        recordType,
        recordId,
        recordRef,
        ...extras.filePayload,
      });
    }
    if (extras.initialNote && effectivePermissions.canPostNotes) {
      await postRecordNoteInDb(currentUser, {
        projectId,
        recordType,
        recordId,
        recordRef,
        entryKind: 'note',
        message: extras.initialNote,
        attachmentName: extras.filePayload?.fileName || '',
      });
    }
  };

  const handleAddWir = async (item: WIRItem, extras?: QuickEntryExtras) => {
    if (!currentUser || !canUserAccessProjectId(userProfile, item.projectId, isAdmin)) {
      return;
    }
    try {
      await createWirInDb(currentUser, item);
      await saveRecordExtras(item.projectId, 'wir', item.id, item.refNo, extras);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateWir = async (item: WIRItem) => {
    if (!currentUser) return;
    const existing = wirs.find((w) => w.id === item.id);
    if (existing?.status === 'rejected' && !isAdmin) return;
    const nextItem: WIRItem =
      isAdmin || effectivePermissions.canApproveRegisters || !existing
        ? item
        : { ...item, status: existing.status };
    try {
      await updateWirInDb(currentUser, nextItem);
      setInspectedRecord((prev) =>
        prev && prev.type === 'wir' && prev.data.id === nextItem.id
          ? { type: 'wir', data: nextItem }
          : prev
      );
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleAddMir = async (item: MIRItem, extras?: QuickEntryExtras) => {
    if (!currentUser || !canUserAccessProjectId(userProfile, item.projectId, isAdmin)) {
      return;
    }
    try {
      await createMirInDb(currentUser, item);
      await saveRecordExtras(item.projectId, 'mir', item.id, item.refNo, extras);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateMir = async (item: MIRItem) => {
    if (!currentUser) return;
    const existing = mirs.find((m) => m.id === item.id);
    if (existing?.status === 'rejected' && !isAdmin) return;
    const nextItem: MIRItem =
      isAdmin || effectivePermissions.canApproveRegisters || !existing
        ? item
        : { ...item, status: existing.status };
    try {
      await updateMirInDb(currentUser, nextItem);
      setInspectedRecord((prev) =>
        prev && prev.type === 'mir' && prev.data.id === nextItem.id
          ? { type: 'mir', data: nextItem }
          : prev
      );
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const resolveTaskAssigneeContact = (item: WorkTask) => {
    const assigneeLower = (item.assignee.en || item.assignee.ar || '').trim().toLowerCase();
    const explicitEmailLower = (item.assigneeEmail || '').trim().toLowerCase();

    const matchedMember = users.find((u) => {
      if (explicitEmailLower && u.email.toLowerCase() === explicitEmailLower) {
        return true;
      }
      return (
        u.name.en.trim().toLowerCase() === assigneeLower ||
        u.name.ar.trim().toLowerCase() === assigneeLower
      );
    });

    const matchedRegistered = registeredUsers.find((u) => {
      if (u.accessStatus !== 'approved' && !(isAdmin && u.accessStatus === 'pending')) {
        return false;
      }
      const prefEmail = (u.notificationPrefs?.notificationEmail || '').trim().toLowerCase();
      if (
        explicitEmailLower &&
        (u.email.toLowerCase() === explicitEmailLower || prefEmail === explicitEmailLower)
      ) {
        return true;
      }
      return Boolean(assigneeLower && u.displayName.trim().toLowerCase() === assigneeLower);
    });

    const myDisplayLower = (
      userProfile?.displayName ||
      currentUser?.displayName ||
      ''
    )
      .trim()
      .toLowerCase();
    const myEmailLower = (currentUser?.email || '').trim().toLowerCase();
    const isSelfAssigned =
      (explicitEmailLower && explicitEmailLower === myEmailLower) ||
      (myDisplayLower &&
        (assigneeLower === myDisplayLower ||
          assigneeLower.includes(
            myDisplayLower.replace(/^(eng\.?|م\.?|مهندس)\s+/i, '')
          )));

    const resolvedEmail =
      (item.assigneeEmail || '').trim() ||
      matchedMember?.email ||
      matchedRegistered?.notificationPrefs?.notificationEmail ||
      matchedRegistered?.email ||
      (isSelfAssigned ? currentNotificationPrefs.notificationEmail : '') ||
      '';
    const resolvedWhatsapp =
      (item.assigneeWhatsapp || '').trim() ||
      matchedMember?.whatsappPhone ||
      matchedRegistered?.notificationPrefs?.whatsappNumber ||
      (isSelfAssigned ? currentNotificationPrefs.whatsappNumber : '') ||
      '';

    return { resolvedEmail, resolvedWhatsapp, isSelfAssigned };
  };

  const handleUpdateTask = async (
    item: WorkTask,
    options?: { notifyAssignee?: boolean }
  ) => {
    if (
      !currentUser ||
      (!effectivePermissions.canManageTasks && !isAdmin) ||
      !canUserAccessProjectId(userProfile, item.projectId, isAdmin)
    ) {
      return;
    }
    const existing = tasks.find((tsk) => tsk.id === item.id);
    if (existing?.status === 'completed' && !isAdmin) return;
    try {
      const { resolvedEmail, resolvedWhatsapp } = resolveTaskAssigneeContact(item);
      const taskToSave: WorkTask = {
        ...item,
        ...(resolvedEmail ? { assigneeEmail: resolvedEmail } : {}),
        ...(resolvedWhatsapp ? { assigneeWhatsapp: resolvedWhatsapp } : {}),
      };

      if (isAdmin && (resolvedEmail || taskToSave.assignee.en)) {
        try {
          await ensureAssigneeProjectAccessInDb(
            currentUser,
            taskToSave.projectId,
            resolvedEmail,
            taskToSave.assignee.en
          );
        } catch {
          // Non-blocking: unregistered external assignees still save cleanly on the task
        }
      }

      await updateTaskInDb(currentUser, taskToSave);
      setInspectedRecord((prev) =>
        prev && prev.type === 'task' && prev.data.id === taskToSave.id
          ? { type: 'task', data: taskToSave }
          : prev
      );

      const assigneeChanged = existing
        ? existing.assignee.en.trim().toLowerCase() !==
            taskToSave.assignee.en.trim().toLowerCase() ||
          (existing.assigneeEmail || '').trim().toLowerCase() !==
            resolvedEmail.trim().toLowerCase()
        : false;

      if (options?.notifyAssignee || assigneeChanged) {
        const projectCode =
          projects.find((p) => p.id === taskToSave.projectId)?.code || 'KYN';
        const assigneeLabel = taskToSave.assignee[lang] || taskToSave.assignee.en;
        const appUrl =
          typeof window !== 'undefined' ? window.location.origin : undefined;
        const shouldNotifyWhatsapp = Boolean(resolvedWhatsapp);

        let whatsappDeliveryStatus: DeliveryChannelStatus = shouldNotifyWhatsapp
          ? 'ready_link'
          : 'disabled';

        const fallbackMsg = buildTaskNotificationMessage({
          lang,
          taskCode: taskToSave.code,
          taskTitle: taskToSave.title[lang] || taskToSave.title.en,
          projectCode,
          priority: taskToSave.priority,
          dueDate: taskToSave.dueDate,
          assigneeName: assigneeLabel,
          assignedByName:
            userProfile?.displayName ||
            currentUser.displayName ||
            currentUser.email ||
            'PMS',
          appUrl,
        });
        let waLink: string | null = shouldNotifyWhatsapp
          ? buildWhatsappDispatchUrl(resolvedWhatsapp, fallbackMsg.body)
          : null;

        try {
          const idToken = await currentUser.getIdToken();
          const resp = await fetch('/api/notifications/task-assigned', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              lang,
              taskCode: taskToSave.code,
              taskTitle: taskToSave.title[lang] || taskToSave.title.en,
              projectCode,
              priority: taskToSave.priority,
              dueDate: taskToSave.dueDate,
              assigneeName: assigneeLabel,
              assigneeWhatsapp: resolvedWhatsapp,
              notifyWhatsapp: shouldNotifyWhatsapp,
              appUrl,
            }),
          });
          if (resp.ok) {
            const dispatchData = (await resp.json()) as {
              whatsappDeliveryStatus?: DeliveryChannelStatus;
              waLink?: string | null;
            };
            if (dispatchData.whatsappDeliveryStatus) {
              whatsappDeliveryStatus = dispatchData.whatsappDeliveryStatus;
            }
            if (dispatchData.waLink !== undefined) waLink = dispatchData.waLink;
          }
        } catch {
          // Fallback WhatsApp link remains ready
        }

        await createTaskNotificationInDb(currentUser, {
          projectId: taskToSave.projectId,
          projectCode,
          taskId: taskToSave.id,
          taskCode: taskToSave.code,
          taskTitle: taskToSave.title,
          priority: taskToSave.priority,
          dueDate: taskToSave.dueDate,
          assigneeName: assigneeLabel,
          assigneeEmail: resolvedEmail,
          assigneeWhatsapp: resolvedWhatsapp,
          notifyEmail: false,
          notifyWhatsapp: shouldNotifyWhatsapp,
          emailDeliveryStatus: 'disabled',
          whatsappDeliveryStatus,
        });

        setTaskToast({
          taskCode: taskToSave.code,
          assigneeName: assigneeLabel,
          waLink,
          whatsappStatus: whatsappDeliveryStatus,
        });
      }
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const currentNotificationPrefs: UserNotificationPrefs = useMemo(
    () => ({
      emailEnabled: false,
      whatsappEnabled: userProfile?.notificationPrefs?.whatsappEnabled ?? true,
      notificationEmail:
        userProfile?.notificationPrefs?.notificationEmail || currentUser?.email || '',
      whatsappNumber: userProfile?.notificationPrefs?.whatsappNumber || '',
    }),
    [userProfile?.notificationPrefs, currentUser?.email]
  );

  const unreadNotificationsCount = useMemo(() => {
    if (!currentUser) return 0;
    const emailTokens = new Set(
      [currentUser.email, currentNotificationPrefs.notificationEmail]
        .filter(Boolean)
        .map((e) => e!.trim().toLowerCase())
    );
    const myWaDigits = normalizeWhatsappDigits(currentNotificationPrefs.whatsappNumber || '');
    const myNameToken = (
      userProfile?.displayName ||
      currentUser.displayName ||
      ''
    )
      .replace(/^(eng\.?|م\.?|مهندس)\s+/i, '')
      .trim()
      .toLowerCase();

    return visibleTaskNotifications.filter((n) => {
      if (n.readByRecipient) return false;
      const emailMatch =
        Boolean(n.assigneeEmail) &&
        emailTokens.has(n.assigneeEmail.trim().toLowerCase());
      const waMatch =
        Boolean(myWaDigits) &&
        normalizeWhatsappDigits(n.assigneeWhatsapp || '') === myWaDigits;
      const assigneeLower = (n.assigneeName || '').trim().toLowerCase();
      const nameMatch =
        Boolean(myNameToken) && assigneeLower.includes(myNameToken);
      return emailMatch || waMatch || nameMatch;
    }).length;
  }, [
    visibleTaskNotifications,
    currentUser,
    currentNotificationPrefs.notificationEmail,
    currentNotificationPrefs.whatsappNumber,
    userProfile?.displayName,
  ]);

  const handleSaveNotificationPrefs = async (prefs: UserNotificationPrefs) => {
    if (!currentUser) return;
    await updateMyNotificationPrefsInDb(currentUser, {
      ...prefs,
      emailEnabled: false,
    });
  };

  const handleMarkNotificationRead = async (id: string) => {
    await markTaskNotificationReadInDb(id, true);
  };

  const handleAddTask = async (item: WorkTask, extras?: QuickEntryExtras) => {
    if (
      !currentUser ||
      !effectivePermissions.canManageTasks ||
      !canUserAccessProjectId(userProfile, item.projectId, isAdmin)
    ) {
      return;
    }
    try {
      const { resolvedEmail, resolvedWhatsapp, isSelfAssigned } =
        resolveTaskAssigneeContact(item);

      const taskToSave: WorkTask = {
        ...item,
        ...(resolvedEmail ? { assigneeEmail: resolvedEmail } : {}),
        ...(resolvedWhatsapp ? { assigneeWhatsapp: resolvedWhatsapp } : {}),
      };

      if (isAdmin && (resolvedEmail || taskToSave.assignee.en)) {
        try {
          await ensureAssigneeProjectAccessInDb(
            currentUser,
            taskToSave.projectId,
            resolvedEmail,
            taskToSave.assignee.en
          );
        } catch {
          // Non-blocking: unregistered external assignees still save cleanly on the task
        }
      }

      await createTaskInDb(currentUser, taskToSave);
      await saveRecordExtras(
        taskToSave.projectId,
        'task',
        taskToSave.id,
        taskToSave.code,
        extras
      );

      const shouldNotifyWhatsapp =
        extras?.notifyWhatsapp !== false &&
        Boolean(resolvedWhatsapp) &&
        (!isSelfAssigned || currentNotificationPrefs.whatsappEnabled);

      const projectCode =
        projects.find((p) => p.id === taskToSave.projectId)?.code || 'KYN';
      const assigneeLabel = taskToSave.assignee[lang] || taskToSave.assignee.en;
      const appUrl =
        typeof window !== 'undefined' ? window.location.origin : undefined;

      let whatsappDeliveryStatus: DeliveryChannelStatus = shouldNotifyWhatsapp
        ? 'ready_link'
        : 'disabled';

      const fallbackMsg = buildTaskNotificationMessage({
        lang,
        taskCode: taskToSave.code,
        taskTitle: taskToSave.title[lang] || taskToSave.title.en,
        projectCode,
        priority: taskToSave.priority,
        dueDate: taskToSave.dueDate,
        assigneeName: assigneeLabel,
        assignedByName:
          userProfile?.displayName ||
          currentUser.displayName ||
          currentUser.email ||
          'PMS',
        appUrl,
      });
      let waLink: string | null = shouldNotifyWhatsapp
        ? buildWhatsappDispatchUrl(resolvedWhatsapp, fallbackMsg.body)
        : null;

      try {
        const idToken = await currentUser.getIdToken();
        const resp = await fetch('/api/notifications/task-assigned', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            lang,
            taskCode: taskToSave.code,
            taskTitle: taskToSave.title[lang] || taskToSave.title.en,
            projectCode,
            priority: taskToSave.priority,
            dueDate: taskToSave.dueDate,
            assigneeName: assigneeLabel,
            assigneeWhatsapp: resolvedWhatsapp,
            notifyWhatsapp: shouldNotifyWhatsapp,
            appUrl,
          }),
        });
        if (resp.ok) {
          const dispatchData = (await resp.json()) as {
            whatsappDeliveryStatus?: DeliveryChannelStatus;
            waLink?: string | null;
          };
          if (dispatchData.whatsappDeliveryStatus) {
            whatsappDeliveryStatus = dispatchData.whatsappDeliveryStatus;
          }
          if (dispatchData.waLink !== undefined) waLink = dispatchData.waLink;
        }
      } catch {
        // Non-blocking fallback: client-built waLink remains ready
      }

      await createTaskNotificationInDb(currentUser, {
        projectId: taskToSave.projectId,
        projectCode,
        taskId: taskToSave.id,
        taskCode: taskToSave.code,
        taskTitle: taskToSave.title,
        priority: taskToSave.priority,
        dueDate: taskToSave.dueDate,
        assigneeName: assigneeLabel,
        assigneeEmail: resolvedEmail,
        assigneeWhatsapp: resolvedWhatsapp,
        notifyEmail: false,
        notifyWhatsapp: shouldNotifyWhatsapp,
        emailDeliveryStatus: 'disabled',
        whatsappDeliveryStatus,
      });

      setTaskToast({
        taskCode: taskToSave.code,
        assigneeName: assigneeLabel,
        waLink,
        whatsappStatus: whatsappDeliveryStatus,
      });
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleAddUser = async (item: UserMember) => {
    if (!currentUser || !isAdmin) return;
    await createTeamMemberInDb(currentUser, item);
  };

  const handleUpdateUser = async (item: UserMember) => {
    if (!currentUser || !isAdmin) return;
    await updateTeamMemberInDb(currentUser, item);
  };

  const getRecordRefCode = (type: 'wir' | 'mir' | 'submittal' | 'drawing', id: string): string => {
    if (type === 'wir') return wirs.find((w) => w.id === id)?.refNo || id;
    if (type === 'mir') return mirs.find((m) => m.id === id)?.refNo || id;
    if (type === 'submittal') return submittals.find((s) => s.id === id)?.refNo || id;
    return drawings.find((d) => d.id === id)?.drawingNo || id;
  };

  const handleUpdateApprovalStatus = async (
    type: 'wir' | 'mir' | 'submittal' | 'drawing',
    id: string,
    status: ApprovalStatus
  ) => {
    if (!currentUser || !effectivePermissions.canApproveRegisters) return;
    const refCode = getRecordRefCode(type, id);
    try {
      await updateApprovalStatusInDb(currentUser, type, id, refCode, status);
      setInspectedRecord((prev) => {
        if (!prev || prev.type !== type || prev.data.id !== id) return prev;
        return {
          ...prev,
          data: { ...prev.data, status },
        } as InspectableRecord;
      });
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateTaskStatus = async (id: string, nextStatus: TaskStatus) => {
    if (!currentUser || !effectivePermissions.canManageTasks) return;
    const task = tasks.find((t) => t.id === id);
    if (!task || task.status === nextStatus) return;
    try {
      await updateTaskStatusInDb(currentUser, id, task.code, nextStatus);
      setInspectedRecord((prev) => {
        if (!prev || prev.type !== 'task' || prev.data.id !== id) return prev;
        return {
          type: 'task',
          data: { ...prev.data, status: nextStatus },
        };
      });
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleToggleTaskStatus = async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const nextStatus: WorkTask['status'] =
      task.status === 'completed' ? 'in_progress' : 'completed';
    await handleUpdateTaskStatus(id, nextStatus);
  };

  const handleToggleUserActive = async (id: string) => {
    if (!currentUser || !isAdmin) return;
    const member = users.find((u) => u.id === id);
    if (!member) return;
    try {
      await toggleTeamMemberActiveInDb(
        currentUser,
        id,
        member.name[lang],
        !member.active
      );
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateUserPermissions = async (
    targetUser: UserProfile,
    updates: {
      accessStatus: UserAccessStatus;
      role: 'member' | 'admin';
      pmsRole: UserMember['role'];
      departmentPortal: DepartmentPortal;
      permissions: UserPermissions;
      assignedProjectIds?: string[];
    }
  ) => {
    if (!currentUser || !isAdmin) return;
    await updateUserAccessAndPermissionsInDb(currentUser, targetUser, updates);
  };

  const handleCreateAccountEntry = async (entry: AccountEntry) => {
    if (!currentUser || !canAccessAccounts) return;
    try {
      await createAccountEntryInDb(currentUser, entry);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateAccountEntryStatus = async (
    entry: AccountEntry,
    status: AccountEntryStatus,
    paidSar?: number
  ) => {
    if (!currentUser || !canAccessAccounts) return;
    try {
      await updateAccountEntryStatusInDb(currentUser, entry, status, paidSar);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleCreateProcurementOrder = async (order: ProcurementOrder) => {
    if (!currentUser || !canAccessProcurement) return;
    try {
      await createProcurementOrderInDb(currentUser, order);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateProcurementStatus = async (
    order: ProcurementOrder,
    status: ProcurementStatus
  ) => {
    if (!currentUser || !canAccessProcurement) return;
    try {
      await updateProcurementStatusInDb(currentUser, order, status);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateRegisteredUserName = async (
    targetUser: UserProfile,
    displayName: string
  ) => {
    if (!currentUser || !isAdmin) return;
    await updateRegisteredUserDetailsInDb(currentUser, targetUser, displayName);
  };

  const handleConfirmDeleteTarget = async () => {
    if (!currentUser || !deleteTarget || deletingTarget) return;
    setDeletingTarget(true);
    try {
      if (deleteTarget.kind === 'project') {
        await deleteProjectInDb(currentUser, deleteTarget.project);
        setInspectedRecord((prev) =>
          prev && prev.type === 'project' && prev.data.id === deleteTarget.project.id
            ? null
            : prev
        );
        setEditingProject(null);
        setIsNewProjectOpen(false);
      } else if (deleteTarget.kind === 'task') {
        await deleteTaskInDb(currentUser, deleteTarget.task);
        setInspectedRecord((prev) =>
          prev && prev.type === 'task' && prev.data.id === deleteTarget.task.id
            ? null
            : prev
        );
        setEditingRegister((prev) =>
          prev && prev.type === 'task' && prev.data.id === deleteTarget.task.id ? null : prev
        );
      } else if (deleteTarget.kind === 'wir') {
        await deleteWirInDb(currentUser, deleteTarget.wir);
        setInspectedRecord((prev) =>
          prev && prev.type === 'wir' && prev.data.id === deleteTarget.wir.id ? null : prev
        );
        setEditingRegister((prev) =>
          prev && prev.type === 'wir' && prev.data.id === deleteTarget.wir.id ? null : prev
        );
      } else if (deleteTarget.kind === 'mir') {
        await deleteMirInDb(currentUser, deleteTarget.mir);
        setInspectedRecord((prev) =>
          prev && prev.type === 'mir' && prev.data.id === deleteTarget.mir.id ? null : prev
        );
        setEditingRegister((prev) =>
          prev && prev.type === 'mir' && prev.data.id === deleteTarget.mir.id ? null : prev
        );
      } else if (deleteTarget.kind === 'member') {
        await deleteTeamMemberInDb(currentUser, deleteTarget.member);
        setEditingMember(null);
        setIsMemberModalOpen(false);
      } else if (deleteTarget.kind === 'registeredUser') {
        await deleteRegisteredUserInDb(currentUser, deleteTarget.account);
      }
      setDeleteTarget(null);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setDeletingTarget(false);
    }
  };

  const handleAddDocument = async (
    item: DocumentItem,
    filePayload?: DocumentUploadPayload
  ) => {
    if (
      !currentUser ||
      !effectivePermissions.canUploadDocuments ||
      !canUserAccessProjectId(userProfile, item.projectId, isAdmin)
    ) {
      return;
    }
    try {
      await createDocumentInDb(currentUser, item);
      if (filePayload) {
        await addRecordAttachmentInDb(currentUser, {
          projectId: item.projectId,
          recordType: 'document',
          recordId: item.id,
          recordRef: item.docNo,
          ...filePayload,
        });
      }
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleAddAttachment = async (input: NewAttachmentInput) => {
    if (
      !currentUser ||
      !effectivePermissions.canUploadDocuments ||
      !canUserAccessProjectId(userProfile, input.projectId, isAdmin)
    ) {
      return;
    }
    try {
      await addRecordAttachmentInDb(currentUser, input);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteAttachment = async (id: string) => {
    if (!currentUser || !effectivePermissions.canUploadDocuments) return;
    try {
      await deleteRecordAttachmentInDb(id);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handlePostNote = async (input: NewNoteInput) => {
    if (
      !currentUser ||
      !effectivePermissions.canPostNotes ||
      !canUserAccessProjectId(userProfile, input.projectId, isAdmin)
    ) {
      return;
    }
    try {
      await postRecordNoteInDb(currentUser, input);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  if (!authReady || (currentUser && !profileLoaded)) {
    return (
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="min-h-screen bg-white flex flex-col items-center justify-center p-6"
      >
        <div className="max-w-xs w-full text-center space-y-5">
          <KayanatLogo className="w-56 sm:w-64 h-auto object-contain mx-auto" />
          <div className="h-1.5 w-44 mx-auto bg-[#E6D6F0] rounded-[2px] overflow-hidden grid grid-cols-3 animate-pulse">
            <div className="bg-[#6F358E]" />
            <div className="bg-[#F29B1E]" />
            <div className="bg-[#0068B3]" />
          </div>
          <div className="text-xs font-medium text-[#5E466E]">
            {lang === 'ar' ? 'جاري تهيئة مساحة العمل...' : 'Initializing Kayanat workspace...'}
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <SignInScreen
          lang={lang}
          onToggleLanguage={handleToggleLanguage}
          onSignIn={handleSignIn}
          loading={authLoading}
          error={authError}
        />
        <OfflineIndicator lang={lang} />
      </>
    );
  }

  if (!isApproved) {
    return (
      <>
        <AccessPendingScreen
          lang={lang}
          displayName={currentUser.displayName || currentUser.email || 'Member'}
          email={currentUser.email || ''}
          accessStatus={userProfile?.accessStatus || 'pending'}
          onToggleLanguage={handleToggleLanguage}
          onSignOut={handleSignOut}
        />
        <OfflineIndicator lang={lang} />
      </>
    );
  }

  const pendingAccessCount = isAdmin
    ? registeredUsers.filter((u) => u.accessStatus === 'pending').length
    : 0;

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen flex bg-[#F4ECF8] text-[#231F20]"
    >
      <Sidebar
        lang={lang}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        userEmail={currentUser.email || ''}
        userDisplayName={
          userProfile?.displayName || currentUser.displayName || currentUser.email || 'Member'
        }
        userRole={userProfile?.pmsRole}
        userPortal={userProfile?.departmentPortal}
        canAccessAccounts={canAccessAccounts}
        canAccessProcurement={canAccessProcurement}
        canViewActivityLog={canViewActivityLog}
        pendingAccessCount={pendingAccessCount}
        projects={visibleProjects}
        activeWorkspaceId={activeWorkspaceId}
        onSelectWorkspace={handleSelectWorkspace}
        onSignOut={handleSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          lang={lang}
          activeSection={activeSection}
          activeWorkspaceProject={activeWorkspaceProject}
          projects={visibleProjects}
          canCreateProjects={effectivePermissions.canCreateProjects}
          canAccessAccounts={canAccessAccounts}
          canAccessProcurement={canAccessProcurement}
          canViewActivityLog={canViewActivityLog}
          userPortal={userProfile?.departmentPortal}
          userRole={userProfile?.pmsRole}
          unreadNotificationsCount={unreadNotificationsCount}
          onToggleLanguage={handleToggleLanguage}
          onSelectWorkspace={handleSelectWorkspace}
          onSelectSection={setActiveSection}
          onOpenNewProject={() => {
            setEditingProject(null);
            setIsNewProjectOpen(true);
          }}
          onOpenAgent={() => setActiveSection('agent')}
          onOpenNotifications={() => {
            setNotificationsInitialTab('alerts');
            setIsNotificationsOpen(true);
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {!workspaceReady ? (
            <div className="space-y-4">
              <div className="h-8 w-64 bg-[#E6D6F0] rounded animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 bg-white border border-[#DFC9EC] rounded-lg animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeWorkspaceProject &&
                activeSection !== 'projects' &&
                activeSection !== 'users' &&
                activeSection !== 'audit' && (
                  <ProjectWorkspaceBar
                    lang={lang}
                    project={activeWorkspaceProject}
                    allProjects={visibleProjects}
                    activeSection={activeSection}
                    counts={{
                      tasks: scopedTasks.length,
                      drawings: scopedDrawings.length,
                      wir: scopedWirs.length,
                      submittals: scopedSubmittals.length,
                      mir: scopedMirs.length,
                      schedule: scopedMilestones.length,
                      documents: scopedDocuments.length,
                      chat: visibleChatMessages.filter(
                        (m) =>
                          m.channelType === 'project' &&
                          m.projectId === activeWorkspaceProject.id
                      ).length,
                    }}
                    onSelectSection={setActiveSection}
                    onSelectWorkspace={handleSelectWorkspace}
                    onInspectProject={(proj) =>
                      handleInspectRecord({ type: 'project', data: proj })
                    }
                  />
                )}
              <div key={activeWorkspaceId} className="contents">
                {activeSection === 'dashboard' && (
                  <DashboardView
                    lang={lang}
                    projects={scopedProjects}
                    tasks={scopedTasks}
                    wirs={scopedWirs}
                    mirs={scopedMirs}
                    submittals={scopedSubmittals}
                    drawings={scopedDrawings}
                    milestones={scopedMilestones}
                    accountEntriesCount={scopedAccountEntries.length}
                    procurementOrdersCount={scopedProcurementOrders.length}
                    canAccessAccounts={canAccessAccounts}
                    canAccessProcurement={canAccessProcurement}
                    canViewActivityLog={canViewActivityLog}
                    canManageTasks={effectivePermissions.canManageTasks}
                    engineerName={
                      userProfile?.displayName ||
                      currentUser.displayName ||
                      currentUser.email ||
                      undefined
                    }
                    engineerRole={userProfile?.pmsRole}
                    currentUserEmail={currentUser.email || ''}
                    notificationEmail={currentNotificationPrefs.notificationEmail}
                    unreadNotificationsCount={unreadNotificationsCount}
                    onNavigate={setActiveSection}
                    onInspect={(rec) => handleInspectRecord(rec)}
                    onOpenNotifications={() => {
                      setNotificationsInitialTab('alerts');
                      setIsNotificationsOpen(true);
                    }}
                    onNewTask={() => setQuickEntryMode('task')}
                    activeWorkspaceProject={activeWorkspaceProject}
                    allProjectsCount={visibleProjects.length}
                    onSelectWorkspace={handleSelectWorkspace}
                  />
                )}

                {activeSection === 'chat' && (
                  <TeamChatPanel
                    lang={lang}
                    projects={visibleProjects}
                    activeWorkspaceProjectId={activeWorkspaceId}
                    messages={visibleChatMessages}
                    currentUserUid={currentUser.uid}
                    currentUserRole={userProfile?.pmsRole || 'site_engineer'}
                    canPostNotes={effectivePermissions.canPostNotes || isAdmin}
                    canUploadDocuments={effectivePermissions.canUploadDocuments || isAdmin}
                    isAdmin={isAdmin}
                    onSendMessage={handleSendChatMessage}
                    onDeleteMessage={handleDeleteChatMessage}
                  />
                )}

                {activeSection === 'agent' && (
                  <AIAgentView
                    lang={lang}
                    currentUser={currentUser}
                    engineerName={
                      userProfile?.displayName ||
                      currentUser.displayName ||
                      currentUser.email ||
                      undefined
                    }
                    pmsRole={userProfile?.pmsRole}
                    isAdmin={isAdmin}
                    permissions={effectivePermissions}
                    projects={scopedProjects}
                    milestones={scopedMilestones}
                    tasks={scopedTasks}
                    wirs={scopedWirs}
                    mirs={scopedMirs}
                    submittals={scopedSubmittals}
                    drawings={scopedDrawings}
                    documents={scopedDocuments}
                    onAddTask={handleAddTask}
                    onAddWir={handleAddWir}
                    onAddMir={handleAddMir}
                    onUpdateTaskStatus={handleUpdateTaskStatus}
                    onNavigate={setActiveSection}
                  />
                )}

                {activeSection === 'schedule' && (
                  <ScheduleView
                    lang={lang}
                    projects={scopedProjects}
                    milestones={scopedMilestones}
                  />
                )}

                {activeSection === 'board' && (
                  <WorkBoardView
                    key={`${activeWorkspaceId}-board`}
                    lang={lang}
                    projects={scopedProjects}
                    activeProject={activeWorkspaceProject}
                    tasks={scopedTasks}
                    users={users}
                    recordNotes={scopedRecordNotes}
                    isAdmin={isAdmin}
                    canManageTasks={effectivePermissions.canManageTasks}
                    currentUserEmail={currentUser.email || ''}
                    currentUserName={
                      userProfile?.displayName || currentUser.displayName || ''
                    }
                    onAddTask={(task) => handleAddTask(task)}
                    onUpdateTask={(task) => handleUpdateTask(task)}
                    onUpdateTaskStatus={handleUpdateTaskStatus}
                    onInspect={handleInspectRecord}
                    onDeleteTask={(task) => setDeleteTarget({ kind: 'task', task })}
                    onOpenNewTaskForm={() => setQuickEntryMode('task')}
                  />
                )}

                {activeSection === 'tasks' && (
                  <TasksView
                    key={`${activeWorkspaceId}-tasks`}
                    lang={lang}
                    projects={scopedProjects}
                    activeProject={activeWorkspaceProject}
                    tasks={scopedTasks}
                    attachments={scopedAttachments}
                    recordNotes={scopedRecordNotes}
                    isAdmin={isAdmin}
                    canManageTasks={effectivePermissions.canManageTasks}
                    currentUserEmail={currentUser.email || ''}
                    currentUserName={
                      userProfile?.displayName || currentUser.displayName || ''
                    }
                    onAddTask={() => setQuickEntryMode('task')}
                    onInspect={handleInspectRecord}
                    onUpdateTaskStatus={handleUpdateTaskStatus}
                    onEditTask={(task) => setEditingRegister({ type: 'task', data: task })}
                    onDeleteTask={(task) => setDeleteTarget({ kind: 'task', task })}
                  />
                )}

                {(activeSection === 'wir' ||
                  activeSection === 'mir' ||
                  activeSection === 'submittals' ||
                  activeSection === 'drawings') && (
                  <EngineeringRegistersView
                    key={`${activeWorkspaceId}-${activeSection}`}
                    mode={activeSection}
                    lang={lang}
                    projects={scopedProjects}
                    activeProject={activeWorkspaceProject}
                    wirs={scopedWirs}
                    mirs={scopedMirs}
                    submittals={scopedSubmittals}
                    drawings={scopedDrawings}
                    attachments={scopedAttachments}
                    recordNotes={scopedRecordNotes}
                    isAdmin={isAdmin}
                    onInspect={handleInspectRecord}
                    onEditWir={(wir) => setEditingRegister({ type: 'wir', data: wir })}
                    onEditMir={(mir) => setEditingRegister({ type: 'mir', data: mir })}
                    onDeleteWir={(wir) => setDeleteTarget({ kind: 'wir', wir })}
                    onDeleteMir={(mir) => setDeleteTarget({ kind: 'mir', mir })}
                    onAddNew={
                      activeSection === 'wir'
                        ? () => setQuickEntryMode('wir')
                        : activeSection === 'mir'
                        ? () => setQuickEntryMode('mir')
                        : undefined
                    }
                  />
                )}

                {activeSection === 'documents' && (
                  <DocumentsView
                    lang={lang}
                    projects={scopedProjects}
                    documents={scopedDocuments}
                    attachments={scopedAttachments}
                    onInspect={(rec) => handleInspectRecord(rec)}
                    onAddDocument={
                      effectivePermissions.canUploadDocuments
                        ? () => setQuickEntryMode('document')
                        : undefined
                    }
                  />
                )}

                {activeSection === 'accounts' && canAccessAccounts && (
                  <AccountsView
                    lang={lang}
                    projects={scopedProjects}
                    entries={scopedAccountEntries}
                    canManageAccounts={canAccessAccounts}
                    onCreateEntry={handleCreateAccountEntry}
                    onUpdateStatus={handleUpdateAccountEntryStatus}
                  />
                )}

                {activeSection === 'procurement' && canAccessProcurement && (
                  <ProcurementView
                    lang={lang}
                    projects={scopedProjects}
                    orders={scopedProcurementOrders}
                    canManageProcurement={canAccessProcurement}
                    onCreateOrder={handleCreateProcurementOrder}
                    onUpdateStatus={handleUpdateProcurementStatus}
                  />
                )}

                {activeSection === 'reports' && (
                  <ReportsView
                    lang={lang}
                    projects={scopedProjects}
                    wirs={scopedWirs}
                    mirs={scopedMirs}
                    submittals={scopedSubmittals}
                    drawings={scopedDrawings}
                  />
                )}
              </div>

              {activeSection === 'projects' && (
                <ProjectsView
                  lang={lang}
                  projects={visibleProjects}
                  tasks={visibleTasks}
                  drawings={visibleDrawings}
                  wirs={visibleWirs}
                  submittals={visibleSubmittals}
                  mirs={visibleMirs}
                  activeWorkspaceId={activeWorkspaceId}
                  isAdmin={isAdmin}
                  canCreateProjects={effectivePermissions.canCreateProjects}
                  onOpenWorkspace={handleSelectWorkspace}
                  onOpenNewProject={() => {
                    setEditingProject(null);
                    setIsNewProjectOpen(true);
                  }}
                  onEditProject={(project) => {
                    setEditingProject(project);
                    setIsNewProjectOpen(true);
                  }}
                  onDeleteProject={(project) =>
                    setDeleteTarget({ kind: 'project', project })
                  }
                  onInspect={(rec) => handleInspectRecord(rec)}
                />
              )}

              {activeSection === 'users' && (
                <UsersView
                  lang={lang}
                  users={users}
                  projects={projects}
                  currentUserUid={currentUser.uid}
                  isAdmin={isAdmin}
                  isPrimaryAdmin={isPrimaryAdmin}
                  registeredUsers={registeredUsers}
                  onInviteUser={() => {
                    setEditingMember(null);
                    setIsMemberModalOpen(true);
                  }}
                  onEditUser={(member) => {
                    setEditingMember(member);
                    setIsMemberModalOpen(true);
                  }}
                  onDeleteUser={(member) =>
                    setDeleteTarget({ kind: 'member', member })
                  }
                  onToggleUserActive={handleToggleUserActive}
                  onUpdateUserPermissions={handleUpdateUserPermissions}
                  onUpdateRegisteredUserName={handleUpdateRegisteredUserName}
                  onDeleteRegisteredUser={(account) =>
                    setDeleteTarget({ kind: 'registeredUser', account })
                  }
                />
              )}

              {activeSection === 'audit' && canViewActivityLog && (
                <AuditLogView lang={lang} logs={auditLogs} />
              )}
            </>
          )}
        </main>
      </div>

      <NewProjectModal
        lang={lang}
        isOpen={isNewProjectOpen}
        editingProject={editingProject}
        onClose={() => {
          setIsNewProjectOpen(false);
          setEditingProject(null);
        }}
        onCreateProject={handleCreateProject}
        onUpdateProject={handleUpdateProject}
        onRequestDeleteProject={(project) =>
          setDeleteTarget({ kind: 'project', project })
        }
        nextIndex={projects.length}
      />

      <MemberModal
        lang={lang}
        isOpen={isMemberModalOpen}
        editingMember={editingMember}
        projects={projects}
        registeredUsers={registeredUsers}
        onClose={() => {
          setIsMemberModalOpen(false);
          setEditingMember(null);
        }}
        onAddMember={handleAddUser}
        onUpdateMember={handleUpdateUser}
        onUpdateUserPermissions={isAdmin ? handleUpdateUserPermissions : undefined}
        onRequestDeleteMember={(member) =>
          setDeleteTarget({ kind: 'member', member })
        }
      />

      <QuickEntryModal
        lang={lang}
        mode={quickEntryMode}
        projects={visibleProjects}
        defaultProjectId={activeWorkspaceProject?.id}
        isAdmin={isAdmin}
        teamMembers={users}
        registeredUsers={registeredUsers}
        onClose={() => setQuickEntryMode(null)}
        onAddWir={handleAddWir}
        onAddMir={handleAddMir}
        onAddTask={handleAddTask}
        onAddUser={handleAddUser}
        onAddDocument={handleAddDocument}
      />

      <NotificationsModal
        lang={lang}
        isOpen={isNotificationsOpen}
        initialTab={notificationsInitialTab}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={visibleTaskNotifications}
        projects={visibleProjects}
        tasks={visibleTasks}
        currentUserEmail={currentUser.email || ''}
        currentUserName={
          userProfile?.displayName || currentUser.displayName || currentUser.email || ''
        }
        currentPrefs={currentNotificationPrefs}
        gatewayStatus={gatewayStatus}
        onSavePrefs={handleSaveNotificationPrefs}
        onMarkRead={handleMarkNotificationRead}
        onInspectTask={(task) => handleInspectRecord({ type: 'task', data: task })}
      />

      <EditRegisterModal
        lang={lang}
        target={editingRegister}
        projects={visibleProjects}
        users={users}
        registeredUsers={registeredUsers}
        isAdmin={isAdmin}
        canApproveRegisters={effectivePermissions.canApproveRegisters}
        canManageTasks={effectivePermissions.canManageTasks}
        onClose={() => setEditingRegister(null)}
        onUpdateWir={handleUpdateWir}
        onUpdateMir={handleUpdateMir}
        onUpdateTask={handleUpdateTask}
        onDelete={(target) => {
          setEditingRegister(null);
          if (target.type === 'task') {
            setDeleteTarget({ kind: 'task', task: target.data });
          } else if (target.type === 'wir') {
            setDeleteTarget({ kind: 'wir', wir: target.data });
          } else if (target.type === 'mir') {
            setDeleteTarget({ kind: 'mir', mir: target.data });
          }
        }}
      />

      <DetailDrawer
        lang={lang}
        record={inspectedRecord}
        initialTab={drawerTab}
        initialNoteKind={drawerNoteKind}
        focusToken={drawerFocusToken}
        projects={visibleProjects}
        attachments={visibleAttachments}
        notes={visibleRecordNotes}
        isAdmin={isAdmin}
        canCreateProjects={effectivePermissions.canCreateProjects}
        canApproveRegisters={effectivePermissions.canApproveRegisters}
        canManageTasks={effectivePermissions.canManageTasks}
        canUploadDocuments={effectivePermissions.canUploadDocuments}
        canPostNotes={effectivePermissions.canPostNotes}
        onClose={() => setInspectedRecord(null)}
        onEditProject={(project) => {
          setEditingProject(project);
          setIsNewProjectOpen(true);
        }}
        onDeleteProject={(project) =>
          setDeleteTarget({ kind: 'project', project })
        }
        onEditWir={(wir) => setEditingRegister({ type: 'wir', data: wir })}
        onDeleteWir={(wir) => setDeleteTarget({ kind: 'wir', wir })}
        onEditMir={(mir) => setEditingRegister({ type: 'mir', data: mir })}
        onDeleteMir={(mir) => setDeleteTarget({ kind: 'mir', mir })}
        onEditTask={(task) => setEditingRegister({ type: 'task', data: task })}
        onDeleteTask={(task) => setDeleteTarget({ kind: 'task', task })}
        onUpdateApprovalStatus={handleUpdateApprovalStatus}
        onToggleTaskStatus={handleToggleTaskStatus}
        onAddAttachment={handleAddAttachment}
        onDeleteAttachment={handleDeleteAttachment}
        onPostNote={handlePostNote}
      />

      <ConfirmDialog
        lang={lang}
        isOpen={Boolean(deleteTarget)}
        loading={deletingTarget}
        title={
          deleteTarget?.kind === 'project'
            ? translations[lang].projects.deleteConfirmTitle
            : deleteTarget?.kind === 'task'
            ? translations[lang].tasks.deleteConfirmTitle
            : deleteTarget?.kind === 'wir'
            ? translations[lang].wir.deleteConfirmTitle
            : deleteTarget?.kind === 'mir'
            ? translations[lang].mir.deleteConfirmTitle
            : deleteTarget?.kind === 'registeredUser'
            ? translations[lang].users.removeAccountTitle
            : translations[lang].users.deleteConfirmTitle
        }
        description={
          deleteTarget?.kind === 'project'
            ? translations[lang].projects.deleteConfirmDesc
            : deleteTarget?.kind === 'task'
            ? translations[lang].tasks.deleteConfirmDesc
            : deleteTarget?.kind === 'wir'
            ? translations[lang].wir.deleteConfirmDesc
            : deleteTarget?.kind === 'mir'
            ? translations[lang].mir.deleteConfirmDesc
            : deleteTarget?.kind === 'registeredUser'
            ? translations[lang].users.removeAccountDesc
            : translations[lang].users.deleteConfirmDesc
        }
        targetLabel={
          deleteTarget?.kind === 'project'
            ? `${deleteTarget.project.code} — ${deleteTarget.project.name[lang]}`
            : deleteTarget?.kind === 'task'
            ? `${deleteTarget.task.code} — ${deleteTarget.task.title[lang]}`
            : deleteTarget?.kind === 'wir'
            ? `${deleteTarget.wir.refNo} — ${deleteTarget.wir.title[lang]}`
            : deleteTarget?.kind === 'mir'
            ? `${deleteTarget.mir.refNo} — ${deleteTarget.mir.material[lang]}`
            : deleteTarget?.kind === 'member'
            ? `${deleteTarget.member.name[lang]} (${deleteTarget.member.email})`
            : deleteTarget?.kind === 'registeredUser'
            ? `${deleteTarget.account.displayName} (${deleteTarget.account.email})`
            : ''
        }
        onCancel={() => {
          if (!deletingTarget) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDeleteTarget}
      />

      {taskToast && (
        <div
          role="status"
          className="fixed bottom-4 end-4 z-50 w-full max-w-sm bg-white border border-[#0068B3]/40 rounded-lg shadow-xl p-4 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#231F20]">
                {translations[lang].notifications.toastAssignedTitle}
              </div>
              <div className="text-xs text-[#5E466E] mt-0.5">
                <span className="font-mono-data font-semibold text-[#0068B3]">
                  {taskToast.taskCode}
                </span>{' '}
                · {translations[lang].notifications.toastSentChannels}{' '}
                <strong className="font-semibold text-[#231F20]">
                  {taskToast.assigneeName}
                </strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTaskToast(null)}
              aria-label={translations[lang].notifications.toastDismiss}
              className="p-1 text-[#5E466E] hover:text-[#231F20] rounded-[4px]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {taskToast.waLink && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={taskToast.waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-[#00854D] hover:bg-[#006B3E] rounded-[4px] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{translations[lang].notifications.sendWhatsapp}</span>
              </a>
            </div>
          )}
        </div>
      )}

      <OfflineIndicator lang={lang} />
    </div>
  );
}
