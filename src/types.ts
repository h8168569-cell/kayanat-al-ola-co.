export type Language = 'en' | 'ar';

export type NavSection =
  | 'dashboard'
  | 'board'
  | 'agent'
  | 'projects'
  | 'schedule'
  | 'tasks'
  | 'wir'
  | 'mir'
  | 'submittals'
  | 'drawings'
  | 'documents'
  | 'accounts'
  | 'procurement'
  | 'attendance'
  | 'reports'
  | 'chat'
  | 'users'
  | 'audit';

export type DepartmentPortal =
  | 'executive'
  | 'project_management'
  | 'accounts'
  | 'procurement'
  | 'attendance';

export interface LocalizedText {
  en: string;
  ar: string;
}

export type ProjectStatus = 'active' | 'planning' | 'at_risk' | 'completed';
export type ApprovalStatus = 'approved' | 'approved_comments' | 'under_review' | 'revise_resubmit' | 'rejected';
export type TaskStatus = 'in_progress' | 'pending' | 'completed' | 'blocked';
export type TaskPriority = 'high' | 'medium' | 'low';
export type Discipline = 'civil' | 'structural' | 'mep' | 'architectural' | 'hse';

export type AccountEntryType = 'ipc' | 'invoice' | 'expense' | 'budget';
export type AccountEntryStatus = 'paid' | 'approved' | 'pending' | 'overdue';

export type ProcurementCategory = 'materials' | 'equipment' | 'subcontract' | 'services';
export type ProcurementStatus = 'requested' | 'rfq_sent' | 'po_issued' | 'in_transit' | 'delivered';

export type AttendanceStatus = 'present' | 'late' | 'remote' | 'leave' | 'absent';
export type AttendanceDepartment =
  | 'project_management'
  | 'accounts'
  | 'procurement'
  | 'executive'
  | 'site_ops';

export interface Project {
  id: string;
  code: string;
  name: LocalizedText;
  client: LocalizedText;
  location: LocalizedText;
  manager: LocalizedText;
  startDate: string;
  endDate: string;
  budgetSar: number;
  progress: number;
  status: ProjectStatus;
  activeWirs: number;
  openSubmittals: number;
}

export interface ScheduleMilestone {
  id: string;
  projectId: string;
  wbsCode: string;
  title: LocalizedText;
  phase: LocalizedText;
  startDate: string;
  endDate: string;
  progress: number;
  isCritical: boolean;
  status: 'completed' | 'in_progress' | 'upcoming' | 'delayed';
}

export interface WorkTask {
  id: string;
  code: string;
  projectId: string;
  title: LocalizedText;
  discipline: Discipline;
  assignee: LocalizedText;
  assigneeEmail?: string;
  assigneeWhatsapp?: string;
  /** Optional planned start (YYYY-MM-DD); used by the Work Board Gantt view. */
  startDate?: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  notes?: LocalizedText;
}

export interface WIRItem {
  id: string;
  refNo: string;
  projectId: string;
  title: LocalizedText;
  discipline: Discipline;
  zone: LocalizedText;
  inspector: LocalizedText;
  submittedDate: string;
  inspectionDate: string;
  status: ApprovalStatus;
  remarks: LocalizedText;
}

export interface MIRItem {
  id: string;
  refNo: string;
  projectId: string;
  material: LocalizedText;
  supplier: LocalizedText;
  batchNo: string;
  quantity: LocalizedText;
  receivedDate: string;
  inspector: LocalizedText;
  status: ApprovalStatus;
  remarks: LocalizedText;
}

export interface SubmittalItem {
  id: string;
  refNo: string;
  projectId: string;
  title: LocalizedText;
  csiDivision: string;
  manufacturer: LocalizedText;
  revision: string;
  submittedDate: string;
  reviewer: LocalizedText;
  status: ApprovalStatus;
  remarks: LocalizedText;
}

export interface DrawingItem {
  id: string;
  drawingNo: string;
  projectId: string;
  title: LocalizedText;
  discipline: Discipline;
  revision: string;
  stage: 'IFC' | 'Shop Drawing' | 'As-Built';
  submittedDate: string;
  reviewer: LocalizedText;
  status: ApprovalStatus;
  remarks: LocalizedText;
}

export interface DocumentItem {
  id: string;
  docNo: string;
  projectId: string;
  title: LocalizedText;
  category: 'specification' | 'method_statement' | 'hse_plan' | 'contract' | 'manual';
  revision: string;
  uploadedBy: LocalizedText;
  updatedDate: string;
  fileSize: string;
  format: string;
  externalUrl?: string;
}

export interface AccountEntry {
  id: string;
  projectId: string;
  refNo: string;
  title: LocalizedText;
  entryType: AccountEntryType;
  party: LocalizedText;
  amountSar: number;
  paidSar: number;
  dueDate: string;
  status: AccountEntryStatus;
  remarks: LocalizedText;
}

export interface ProcurementOrder {
  id: string;
  projectId: string;
  poNo: string;
  itemTitle: LocalizedText;
  vendor: LocalizedText;
  category: ProcurementCategory;
  amountSar: number;
  orderDate: string;
  expectedDelivery: string;
  status: ProcurementStatus;
  remarks: LocalizedText;
}

export interface AttendanceRecord {
  id: string;
  projectId: string;
  employeeUid: string;
  employeeName: LocalizedText;
  employeeEmail: string;
  department: AttendanceDepartment;
  date: string;
  checkIn: string;
  checkOut: string;
  status: AttendanceStatus;
  notes: LocalizedText;
}

export type PmsRole =
  | 'ceo'
  | 'project_director'
  | 'accounts_manager'
  | 'procurement_officer'
  | 'hr_attendance'
  | 'qa_qc_manager'
  | 'resident_engineer'
  | 'site_engineer'
  | 'document_controller'
  | 'planning_engineer';

export interface UserNotificationPrefs {
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  notificationEmail: string;
  whatsappNumber: string;
}

export type DeliveryChannelStatus = 'sent' | 'ready_link' | 'disabled' | 'failed';

export interface TaskNotification {
  id: string;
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
  assignedByName: string;
  assignedByEmail: string;
  notifyEmail: boolean;
  notifyWhatsapp: boolean;
  emailDeliveryStatus: DeliveryChannelStatus;
  whatsappDeliveryStatus: DeliveryChannelStatus;
  recipientCount?: number;
  recipientEmails?: string[];
  readByRecipient: boolean;
  timestampIso: string;
  createdAt?: unknown;
}

export interface UserMember {
  id: string;
  name: LocalizedText;
  email: string;
  whatsappPhone?: string;
  role: PmsRole;
  department: LocalizedText;
  assignedProjects: number;
  assignedProjectIds?: string[];
  active: boolean;
  lastActive: string;
}

export type UserAccessStatus = 'approved' | 'pending' | 'revoked';

export interface UserPermissions {
  canCreateProjects: boolean;
  canApproveRegisters: boolean;
  canManageTasks: boolean;
  canUploadDocuments: boolean;
  canPostNotes: boolean;
  canManageAccounts: boolean;
  canManageProcurement: boolean;
  canManageAttendance: boolean;
  canViewActivityLog: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'member' | 'admin';
  accessStatus: UserAccessStatus;
  pmsRole: PmsRole;
  departmentPortal: DepartmentPortal;
  permissions: UserPermissions;
  assignedProjectIds?: string[];
  preferredLang: Language;
  seeded: boolean;
  notificationPrefs?: UserNotificationPrefs;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type RecordKind =
  | 'project'
  | 'wir'
  | 'mir'
  | 'submittal'
  | 'drawing'
  | 'task'
  | 'document';

export type AuditActionType =
  | 'project_created'
  | 'project_updated'
  | 'project_deleted'
  | 'wir_created'
  | 'wir_updated'
  | 'wir_deleted'
  | 'mir_created'
  | 'mir_updated'
  | 'mir_deleted'
  | 'task_created'
  | 'member_added'
  | 'member_updated'
  | 'member_removed'
  | 'approval_updated'
  | 'task_updated'
  | 'task_deleted'
  | 'member_toggled'
  | 'attachment_added'
  | 'note_posted'
  | 'document_added'
  | 'account_created'
  | 'account_updated'
  | 'procurement_created'
  | 'procurement_updated'
  | 'attendance_logged'
  | 'attendance_updated'
  | 'permission_updated'
  | 'email_broadcast'
  | 'workspace_initialized';

export type AuditEntityType =
  | 'project'
  | 'wir'
  | 'mir'
  | 'submittal'
  | 'drawing'
  | 'task'
  | 'document'
  | 'attachment'
  | 'note'
  | 'accounts'
  | 'procurement'
  | 'attendance'
  | 'member'
  | 'user_access'
  | 'workspace';

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorEmail: string;
  action: AuditActionType;
  entityType: AuditEntityType;
  entityRef: string;
  summary: LocalizedText;
  timestampIso: string;
  createdAt?: { toMillis?: () => number } | unknown;
}

export interface RecordAttachment {
  id: string;
  projectId: string;
  recordType: RecordKind;
  recordId: string;
  recordRef: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  inlineData: string;
  externalUrl?: string;
  uploadedByName: string;
  uploadedByEmail: string;
  uploadedIso: string;
  createdAt?: { toMillis?: () => number } | unknown;
}

export interface RecordNote {
  id: string;
  projectId: string;
  recordType: RecordKind;
  recordId: string;
  recordRef: string;
  entryKind: 'chat' | 'note';
  message: string;
  attachmentName: string;
  authorName: string;
  authorEmail: string;
  timestampIso: string;
  createdAt?: { toMillis?: () => number } | unknown;
}

export interface AgentToolStep {
  id: string;
  toolName: string;
  labelEn: string;
  labelAr: string;
  status: 'completed' | 'queued' | 'denied';
  detail: string;
}

export interface AgentProposedAction {
  id: string;
  type:
    | 'create_work_task'
    | 'submit_wir'
    | 'submit_mir'
    | 'update_task_status'
    | 'navigate_workspace';
  titleEn: string;
  titleAr: string;
  permitted: boolean;
  permissionReasonEn?: string;
  permissionReasonAr?: string;
  payload: Record<string, unknown>;
  executionState?: 'pending' | 'executing' | 'executed' | 'error';
  executedRef?: string;
  executionError?: string;
}

export interface AgentChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestampIso: string;
  toolSteps?: AgentToolStep[];
  proposedActions?: AgentProposedAction[];
  isError?: boolean;
}

export type ChatChannelType = 'common' | 'project';

export interface ChatMessage {
  id: string;
  channelType: ChatChannelType;
  projectId: string;
  projectCode: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  senderRole: PmsRole;
  message: string;
  attachmentName: string;
  attachmentMimeType: string;
  attachmentSizeBytes: number;
  attachmentInlineData: string;
  timestampIso: string;
  createdAt?: { toMillis?: () => number } | unknown;
}

