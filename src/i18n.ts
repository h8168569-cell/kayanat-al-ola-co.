import { Language } from './types';

export interface Translations {
  brandName: string;
  companyFull: string;
  prototypeNoticeShort: string;
  workspaces: {
    switcherLabel: string;
    allWorkspaces: string;
    allWorkspacesShort: string;
    isolatedNotice: string;
    openWorkspace: string;
    activeWorkspaceBadge: string;
    backToAll: string;
    projectsCountSuffix: string;
    switchHint: string;
    projectPagesLabel: string;
    overviewPage: string;
    goToProjects: string;
    switchPageHint: string;
  };
  navGroups: {
    overview: string;
    execution: string;
    quality: string;
    operations: string;
    governance: string;
  };
  nav: {
    dashboard: string;
    board: string;
    agent: string;
    projects: string;
    schedule: string;
    tasks: string;
    wir: string;
    mir: string;
    submittals: string;
    drawings: string;
    documents: string;
    accounts: string;
    procurement: string;
    attendance: string;
    reports: string;
    chat: string;
    users: string;
    audit: string;
  };
  actions: {
    newProject: string;
    newWir: string;
    newMir: string;
    newTask: string;
    inviteUser: string;
    attachDocument: string;
    exportCsv: string;
    printSummary: string;
    cancel: string;
    create: string;
    save: string;
    close: string;
    clearFilters: string;
    viewDetails: string;
    approve: string;
    approveWithComments: string;
    requestRevision: string;
    reject: string;
    markCompleted: string;
    reopen: string;
    editDetails: string;
    deleteRecord: string;
    removeProject: string;
    removeMember: string;
    confirmDelete: string;
    deleting: string;
  };
  common: {
    searchPlaceholder: string;
    allProjects: string;
    allStatuses: string;
    allDisciplines: string;
    allRoles: string;
    allCategories: string;
    project: string;
    status: string;
    discipline: string;
    date: string;
    actions: string;
    noResultsTitle: string;
    noResultsDesc: string;
    prototypeMemoryNote: string;
    sarCurrency: string;
    criticalPath: string;
    standardActivity: string;
    active: string;
    inactive: string;
    revision: string;
    remarks: string;
    reviewer: string;
    inspector: string;
    submitted: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    kpiActiveProjects: string;
    kpiPortfolioProgress: string;
    kpiWirApprovalRate: string;
    kpiOpenSubmittals: string;
    portfolioTitle: string;
    portfolioSubtitle: string;
    recentInspectionsTitle: string;
    recentInspectionsSubtitle: string;
    upcomingMilestonesTitle: string;
    upcomingMilestonesSubtitle: string;
    viewAllProjects: string;
    viewAllWir: string;
    viewSchedule: string;
    ganttPreviewTitle: string;
    ganttPreviewSubtitle: string;
    myTasksTitle: string;
    myTasksSubtitle: string;
    viewAllTasks: string;
    alertsBtn: string;
    emailAllBtn: string;
    newTaskBtn: string;
    complianceDonutTitle: string;
    complianceDonutSubtitle: string;
    approvalRateLabel: string;
    myAssignedMetric: string;
    noAssignedTasks: string;
  };
  projects: {
    title: string;
    subtitle: string;
    colCode: string;
    colName: string;
    colClient: string;
    colLocation: string;
    colManager: string;
    colTimeline: string;
    colBudget: string;
    colProgress: string;
    modalTitle: string;
    modalSubtitle: string;
    fieldCode: string;
    fieldNameEn: string;
    fieldNameAr: string;
    fieldClient: string;
    fieldLocation: string;
    fieldManager: string;
    fieldStartDate: string;
    fieldEndDate: string;
    fieldBudget: string;
    fieldStatus: string;
    editModalTitle: string;
    editModalSubtitle: string;
    fieldProgress: string;
    fieldActiveWirs: string;
    fieldOpenSubmittals: string;
    deleteConfirmTitle: string;
    deleteConfirmDesc: string;
    completedLocked: string;
  };
  schedule: {
    title: string;
    subtitle: string;
    colWbs: string;
    colActivity: string;
    colPhase: string;
    colDates: string;
    colPath: string;
    colProgress: string;
    summaryTotal: string;
    summaryCompleted: string;
    summaryCritical: string;
    summaryDelayed: string;
    viewGantt: string;
    viewTable: string;
    groupByProject: string;
    criticalOnly: string;
    todayLabel: string;
    daysUnit: string;
    timelineLabel: string;
  };
  tasks: {
    title: string;
    subtitle: string;
    colCode: string;
    colTask: string;
    colAssignee: string;
    colDueDate: string;
    colPriority: string;
    modalTitle: string;
    editModalTitle: string;
    editModalSubtitle: string;
    fieldCode: string;
    fieldTitle: string;
    fieldTitleAr: string;
    fieldAssignee: string;
    fieldAssigneeAr: string;
    fieldAssigneeEmail: string;
    fieldAssigneeWhatsapp: string;
    selectTeamMember: string;
    customAssigneeOption: string;
    notifyViaEmail: string;
    notifyViaWhatsapp: string;
    notifyAllTeamEmail: string;
    extraEmailsLabel: string;
    extraEmailsPlaceholder: string;
    fieldDueDate: string;
    fieldPriority: string;
    fieldStatus: string;
    viewKanban: string;
    viewTimeline: string;
    viewTable: string;
    dragHint: string;
    moveToStatus: string;
    noTasksInColumn: string;
    completedLocked: string;
    timelineTitle: string;
    timelineSubtitle: string;
    dueLabel: string;
    deleteConfirmTitle: string;
    deleteConfirmDesc: string;
    notifyOnReassign: string;
    autoGrantProjectAccess: string;
    pendingApprovalTag: string;
    filterAllAssignees: string;
    filterMyTasks: string;
  };
  wir: {
    title: string;
    subtitle: string;
    colRef: string;
    colDescription: string;
    colZone: string;
    colInspectionDate: string;
    modalTitle: string;
    editModalTitle: string;
    editModalSubtitle: string;
    fieldRefNo: string;
    fieldDescription: string;
    fieldDescriptionAr: string;
    fieldZone: string;
    fieldZoneAr: string;
    fieldInspector: string;
    fieldInspectorAr: string;
    fieldSubmittedDate: string;
    fieldInspectionDate: string;
    fieldRemarksEn: string;
    fieldRemarksAr: string;
    rejectedLocked: string;
    deleteConfirmTitle: string;
    deleteConfirmDesc: string;
  };
  mir: {
    title: string;
    subtitle: string;
    colRef: string;
    colMaterial: string;
    colSupplier: string;
    colBatch: string;
    colQuantity: string;
    colReceived: string;
    modalTitle: string;
    editModalTitle: string;
    editModalSubtitle: string;
    fieldRefNo: string;
    fieldMaterial: string;
    fieldMaterialAr: string;
    fieldSupplier: string;
    fieldSupplierAr: string;
    fieldBatch: string;
    fieldQuantity: string;
    fieldQuantityAr: string;
    fieldReceivedDate: string;
    fieldInspector: string;
    fieldInspectorAr: string;
    fieldRemarksEn: string;
    fieldRemarksAr: string;
    rejectedLocked: string;
    deleteConfirmTitle: string;
    deleteConfirmDesc: string;
  };
  submittals: {
    title: string;
    subtitle: string;
    colRef: string;
    colTitle: string;
    colDivision: string;
    colManufacturer: string;
  };
  drawings: {
    title: string;
    subtitle: string;
    colNo: string;
    colTitle: string;
    colStage: string;
  };
  documents: {
    title: string;
    subtitle: string;
    colDocNo: string;
    colTitle: string;
    colCategory: string;
    colUpdated: string;
    colFormat: string;
    colUploader: string;
    modalTitle: string;
    fieldTitle: string;
    fieldCategory: string;
    fieldRevision: string;
    fieldFile: string;
    fieldOneDriveUrl: string;
    openOneDrive: string;
    largeFileOneDriveHint: string;
  };
  reports: {
    title: string;
    subtitle: string;
    qaSummaryTitle: string;
    disciplineMatrixTitle: string;
    projectHealthTitle: string;
    totalWirs: string;
    totalMirs: string;
    totalSubmittals: string;
    totalDrawings: string;
    approvedCount: string;
    pendingCount: string;
    revisionCount: string;
    approvalRate: string;
    exportSuccess: string;
  };
  users: {
    title: string;
    subtitle: string;
    colName: string;
    colRole: string;
    colDepartment: string;
    colProjects: string;
    colLastActive: string;
    modalTitle: string;
    fieldName: string;
    fieldEmail: string;
    fieldRole: string;
    fieldDepartment: string;
    editModalTitle: string;
    fieldNameAr: string;
    fieldWhatsapp: string;
    fieldDepartmentAr: string;
    fieldAssignedProjects: string;
    fieldLastActive: string;
    fieldAccountStatus: string;
    deleteConfirmTitle: string;
    deleteConfirmDesc: string;
    editAccountName: string;
    removeAccountTitle: string;
    removeAccountDesc: string;
  };
  auditLog: {
    title: string;
    subtitle: string;
    colTimestamp: string;
    colActor: string;
    colAction: string;
    colEntity: string;
    colReference: string;
    colSummary: string;
    allEvents: string;
    newestFirst: string;
    oldestFirst: string;
    totalEvents: string;
    actions: {
      project_created: string;
      project_updated: string;
      project_deleted: string;
      wir_created: string;
      wir_updated: string;
      wir_deleted: string;
      mir_created: string;
      mir_updated: string;
      mir_deleted: string;
      task_created: string;
      member_added: string;
      member_updated: string;
      member_removed: string;
      approval_updated: string;
      task_updated: string;
      task_deleted: string;
      member_toggled: string;
      attachment_added: string;
      note_posted: string;
      document_added: string;
      account_created: string;
      account_updated: string;
      procurement_created: string;
      procurement_updated: string;
      attendance_logged: string;
      attendance_updated: string;
      permission_updated: string;
      email_broadcast: string;
      workspace_initialized: string;
    };
    entities: {
      project: string;
      wir: string;
      mir: string;
      submittal: string;
      drawing: string;
      task: string;
      document: string;
      attachment: string;
      note: string;
      accounts: string;
      procurement: string;
      attendance: string;
      member: string;
      user_access: string;
      workspace: string;
    };
  };
  collaboration: {
    tabDetails: string;
    tabAttachments: string;
    tabNotesChat: string;
    attachFileBtn: string;
    dropzoneHint: string;
    sizeNote: string;
    downloadFile: string;
    removeFile: string;
    noAttachments: string;
    noNotes: string;
    noteKindChat: string;
    noteKindNote: string;
    messagePlaceholder: string;
    notePlaceholder: string;
    sendMessage: string;
    attachAndMention: string;
    metadataOnlyNotice: string;
    uploading: string;
    quickAttach: string;
    quickChat: string;
    quickNote: string;
    optionalAttachment: string;
    optionalInitialNote: string;
    optionalInitialNotePlaceholder: string;
    oneDriveLinkTitle: string;
    pasteOneDriveUrl: string;
    oneDriveFileNamePlaceholder: string;
    addOneDriveLink: string;
    openExternalLink: string;
    invalidHttpsUrl: string;
    oneDriveReadyBadge: string;
    attachOneDriveInChat: string;
    attachedFilesSummary: string;
    connectOneDrive: string;
    disconnectOneDrive: string;
    uploadToOneDrive: string;
    uploadingToOneDrive: string;
    browseOneDrive: string;
    oneDriveConnectedAs: string;
    oneDriveNotConfigured: string;
    oneDriveSearchPlaceholder: string;
    oneDriveNoFiles: string;
    uploadPickedToOneDrive: string;
    oneDriveStorageQuota: string;
    oneDriveTopBarBtn: string;
    oneDriveModalTitle: string;
    oneDriveModalSubtitle: string;
    openOneDriveOnline: string;
    refreshStatus: string;
    copyCallbackUrl: string;
    copied: string;
    oneDriveSetupTitle: string;
    oneDriveSetupStep1: string;
    oneDriveSetupStep2: string;
    oneDriveSetupStep3: string;
    oneDriveDirectLimitNote: string;
    connectGoogleDrive: string;
    googleDriveConnectedAs: string;
    googleDriveStorageQuota: string;
    uploadToGoogleDrive: string;
    uploadingToGoogleDrive: string;
    uploadPickedToGoogleDrive: string;
    browseGoogleDrive: string;
    googleDriveSearchPlaceholder: string;
    googleDriveNoFiles: string;
    openGoogleDriveOnline: string;
    googleDriveReadyBadge: string;
    cloudStorageTopBarBtn: string;
    cloudStorageModalTitle: string;
    cloudStorageModalSubtitle: string;
    signedInMailDriveTab: string;
    oneDriveTab: string;
    googleDriveReconnectNote: string;
    googleDriveDirectLimitNote: string;
  };
  permissions: {
    pendingTitle: string;
    pendingSubtitle: string;
    revokedTitle: string;
    revokedSubtitle: string;
    requestedAccount: string;
    statusLabel: string;
    statusApproved: string;
    statusPending: string;
    statusRevoked: string;
    awaitingAdminNote: string;
    signOutSwitch: string;
    adminConsoleTitle: string;
    adminConsoleSubtitle: string;
    pendingCountLabel: string;
    grantAccess: string;
    revokeAccess: string;
    restoreAccess: string;
    makeAdmin: string;
    removeAdmin: string;
    primaryAdminTag: string;
    adminBadge: string;
    noRegisteredUsers: string;
    pmsRoleLabel: string;
    departmentPortalLabel: string;
    permCreateProjects: string;
    permApproveRegisters: string;
    permManageTasks: string;
    permUploadDocuments: string;
    permPostNotes: string;
    permManageAccounts: string;
    permManageProcurement: string;
    permManageAttendance: string;
    permViewActivityLog: string;
    noPermissionApprove: string;
    noPermissionTasks: string;
    noPermissionUpload: string;
    noPermissionNotes: string;
    savingPermissions: string;
    assignedProjectsTitle: string;
    assignedProjectsSiteEngineerHint: string;
    assignedProjectsOtherRoleHint: string;
    selectAllProjects: string;
    clearAllProjects: string;
    noProjectsAssignedWarning: string;
    noProjectsAssignedEmpty: string;
  };
  portals: {
    title: string;
    subtitle: string;
    executive: string;
    executiveDesc: string;
    project_management: string;
    project_managementDesc: string;
    accounts: string;
    accountsDesc: string;
    procurement: string;
    procurementDesc: string;
    attendance: string;
    attendanceDesc: string;
  };
  accounts: {
    title: string;
    subtitle: string;
    newEntry: string;
    kpiTotalValue: string;
    kpiPaidValue: string;
    kpiPendingValue: string;
    kpiOverdueCount: string;
    colRef: string;
    colTitle: string;
    colType: string;
    colParty: string;
    colAmount: string;
    colPaid: string;
    colDueDate: string;
    types: {
      ipc: string;
      invoice: string;
      expense: string;
      budget: string;
    };
    statuses: {
      paid: string;
      approved: string;
      pending: string;
      overdue: string;
    };
    modalTitle: string;
    fieldRefNo: string;
    fieldTitleEn: string;
    fieldTitleAr: string;
    fieldPartyEn: string;
    fieldPartyAr: string;
    fieldAmount: string;
    fieldPaid: string;
    fieldDueDate: string;
    fieldRemarks: string;
    markPaid: string;
    approveEntry: string;
    readOnlyNote: string;
  };
  procurement: {
    title: string;
    subtitle: string;
    newOrder: string;
    kpiTotalValue: string;
    kpiActiveRfqs: string;
    kpiInTransit: string;
    kpiDelivered: string;
    colPoNo: string;
    colItem: string;
    colVendor: string;
    colCategory: string;
    colAmount: string;
    colExpected: string;
    categories: {
      materials: string;
      equipment: string;
      subcontract: string;
      services: string;
    };
    statuses: {
      requested: string;
      rfq_sent: string;
      po_issued: string;
      in_transit: string;
      delivered: string;
    };
    modalTitle: string;
    fieldPoNo: string;
    fieldItemEn: string;
    fieldItemAr: string;
    fieldVendorEn: string;
    fieldVendorAr: string;
    fieldAmount: string;
    fieldOrderDate: string;
    fieldExpectedDate: string;
    fieldRemarks: string;
    advanceStage: string;
    readOnlyNote: string;
  };
  attendance: {
    title: string;
    subtitle: string;
    myCardTitle: string;
    myCardSubtitle: string;
    clockInBtn: string;
    clockOutBtn: string;
    clockedInAt: string;
    clockedOutAt: string;
    newRecord: string;
    kpiPresent: string;
    kpiLate: string;
    kpiRemote: string;
    kpiLeave: string;
    colEmployee: string;
    colDepartment: string;
    colDate: string;
    colCheckIn: string;
    colCheckOut: string;
    colNotes: string;
    departments: {
      project_management: string;
      accounts: string;
      procurement: string;
      executive: string;
      site_ops: string;
    };
    statuses: {
      present: string;
      late: string;
      remote: string;
      leave: string;
      absent: string;
    };
    modalTitle: string;
    fieldEmployeeName: string;
    fieldEmployeeEmail: string;
    fieldCheckIn: string;
    fieldCheckOut: string;
    fieldNotes: string;
    allDepartments: string;
    tabMonthlySheet: string;
    tabDailyRegister: string;
    exportExcel: string;
    monthLabel: string;
    prevMonth: string;
    nextMonth: string;
    colTotalDays: string;
    colTotalHours: string;
    colTotalsRow: string;
    legendTitle: string;
    clickCellHint: string;
    editCellModalTitle: string;
    monthlyEmptyDesc: string;
  };
  statuses: {
    active: string;
    planning: string;
    at_risk: string;
    completed: string;
    approved: string;
    approved_comments: string;
    under_review: string;
    revise_resubmit: string;
    rejected: string;
    in_progress: string;
    pending: string;
    blocked: string;
    upcoming: string;
    delayed: string;
  };
  priorities: {
    high: string;
    medium: string;
    low: string;
  };
  disciplines: {
    civil: string;
    structural: string;
    mep: string;
    architectural: string;
    hse: string;
  };
  docCategories: {
    specification: string;
    method_statement: string;
    hse_plan: string;
    contract: string;
    manual: string;
  };
  roles: {
    ceo: string;
    project_director: string;
    accounts_manager: string;
    procurement_officer: string;
    hr_attendance: string;
    qa_qc_manager: string;
    resident_engineer: string;
    site_engineer: string;
    document_controller: string;
    planning_engineer: string;
  };
  chat: {
    title: string;
    subtitle: string;
    commonTabTitle: string;
    commonTabDesc: string;
    projectTabTitle: string;
    projectTabDesc: string;
    selectProjectLabel: string;
    noProjectsAvailable: string;
    emptyCommon: string;
    emptyProject: string;
    placeholderCommon: string;
    placeholderProject: string;
    attachFile: string;
    downloadAttachment: string;
    deleteMessage: string;
    send: string;
    sending: string;
    metadataOnly: string;
    sizeHint: string;
    youBadge: string;
    noPermission: string;
  };
  agent: {
    title: string;
    subtitle: string;
    badge: string;
    scopeAll: string;
    clearChat: string;
    inputPlaceholder: string;
    send: string;
    thinking: string;
    toolsUsed: string;
    proposedActionsTitle: string;
    executeAction: string;
    executingAction: string;
    executedBadge: string;
    openSection: string;
    permissionBlocked: string;
    emptyTitle: string;
    emptyDesc: string;
    quickPromptsTitle: string;
    contextBadgeProjects: string;
    contextBadgePending: string;
    contextBadgeTasks: string;
    quickPrompts: {
      label: string;
      prompt: string;
    }[];
  };
  notifications: {
    topBarBtn: string;
    modalTitle: string;
    modalSubtitle: string;
    tabAlerts: string;
    tabBroadcast: string;
    tabPreferences: string;
    filterMine: string;
    filterAll: string;
    unreadLabel: string;
    markRead: string;
    markedRead: string;
    openTask: string;
    sendWhatsapp: string;
    sendEmail: string;
    assignedTo: string;
    assignedBy: string;
    recipientsCountSuffix: string;
    noAlertsTitle: string;
    noAlertsDesc: string;
    statusSent: string;
    statusReadyLink: string;
    statusDisabled: string;
    statusFailed: string;
    prefsTitle: string;
    prefsSubtitle: string;
    fieldEmail: string;
    fieldWhatsapp: string;
    whatsappHint: string;
    toggleEmail: string;
    toggleWhatsapp: string;
    savePrefs: string;
    savingPrefs: string;
    savedPrefsBanner: string;
    gatewayStatusTitle: string;
    gatewayAutoActive: string;
    gatewayQuickLinkMode: string;
    toastAssignedTitle: string;
    toastBroadcastTitle: string;
    toastSentChannels: string;
    toastDismiss: string;
    broadcastTitle: string;
    broadcastSubtitle: string;
    selectAllRecipients: string;
    clearRecipients: string;
    selectedRecipientsCount: string;
    directoryEmailsLabel: string;
    customEmailsLabel: string;
    customEmailsPlaceholder: string;
    broadcastProjectLabel: string;
    allPortfolioOption: string;
    broadcastSubjectLabel: string;
    broadcastDefaultSubject: string;
    broadcastMessageLabel: string;
    broadcastMessagePlaceholder: string;
    insertPortfolioSummaryBtn: string;
    sendBroadcastBtn: string;
    sendingBroadcastBtn: string;
    broadcastNoEmailsError: string;
    broadcastMissingContentError: string;
    broadcastSentSuccess: string;
    broadcastReadyLink: string;
    broadcastFailedNotice: string;
    openEmailClientAll: string;
    gmailReadyBadge: string;
    gmailNotConnectedBadge: string;
    connectGmailBtn: string;
    sendViaGmailBtn: string;
    gmailConfirmTitle: string;
    gmailConfirmSubtitle: string;
    gmailSenderLabel: string;
    gmailRecipientsLabel: string;
    gmailConfirmSendBtn: string;
    gmailConnectAndSendBtn: string;
    gmailSendingBtn: string;
    gmailSentBanner: string;
    gmailConnectHint: string;
    toastGmailSentTitle: string;
    notifyProjectAssignmentEmail: string;
  };
  pwa: {
    installBtn: string;
    installShort: string;
    modalTitle: string;
    modalSubtitle: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    desktopTitle: string;
    desktopStep1: string;
    desktopStep2: string;
    iframeHint: string;
    copyLinkBtn: string;
    copiedLink: string;
    offlineBanner: string;
  };
}

export const translations: Record<Language, Translations> = {
  en: {
    brandName: 'Kayanat Al Ola Co.',
    companyFull: 'Kayanat Al Ola For Projects',
    prototypeNoticeShort: 'Cloud Workspace · Signed in',
    navGroups: {
      overview: 'Overview',
      execution: 'Project Management',
      quality: 'Quality & Engineering',
      operations: 'Departments',
      governance: 'PM & CEO Governance',
    },
    nav: {
      dashboard: 'Dashboard',
      board: 'Work Board',
      agent: 'AI Agent',
      projects: 'Projects',
      schedule: 'Schedule',
      tasks: 'Tasks',
      wir: 'WIR Register',
      mir: 'MIR Register',
      submittals: 'Material Submittals',
      drawings: 'Shop Drawings',
      documents: 'Documents',
      accounts: 'Accounts',
      procurement: 'Procurement',
      attendance: 'Attendance',
      reports: 'Reports',
      chat: 'Team Chat',
      users: 'User Management',
      audit: 'Activity Log (PM & CEO)',
    },
    actions: {
      newProject: 'New Project',
      newWir: 'New WIR',
      newMir: 'New MIR',
      newTask: 'Add Task',
      inviteUser: 'Add Member',
      attachDocument: 'Attach Document',
      exportCsv: 'Export CSV',
      printSummary: 'Print Summary',
      cancel: 'Cancel',
      create: 'Create Project',
      save: 'Save Entry',
      close: 'Close',
      clearFilters: 'Clear Filters',
      viewDetails: 'Inspect',
      approve: 'Approve',
      approveWithComments: 'Approve w/ Comments',
      requestRevision: 'Revise & Resubmit',
      reject: 'Reject',
      markCompleted: 'Mark Completed',
      reopen: 'Reopen Task',
      editDetails: 'Edit Details',
      deleteRecord: 'Delete',
      removeProject: 'Remove Project',
      removeMember: 'Remove Member',
      confirmDelete: 'Confirm Remove',
      deleting: 'Removing...',
    },
    common: {
      searchPlaceholder: 'Search by reference, title, or person...',
      allProjects: 'All Projects',
      allStatuses: 'All Statuses',
      allDisciplines: 'All Disciplines',
      allRoles: 'All Roles',
      allCategories: 'All Categories',
      project: 'Project',
      status: 'Status',
      discipline: 'Discipline',
      date: 'Date',
      actions: 'Action',
      noResultsTitle: 'No matching records found',
      noResultsDesc: 'Adjust your search terms or clear active filters to view all records.',
      prototypeMemoryNote: 'Saved directly to your Cloud Firestore workspace.',
      sarCurrency: 'SAR',
      criticalPath: 'Critical Path',
      standardActivity: 'Standard',
      active: 'Active',
      inactive: 'Inactive',
      revision: 'Rev',
      remarks: 'Engineering Remarks',
      reviewer: 'Reviewer',
      inspector: 'Inspector',
      submitted: 'Submitted',
    },
    dashboard: {
      title: 'Executive Operations Overview',
      subtitle: 'Portfolio progress, inspection compliance, and engineering submittal metrics for Kayanat Al Ola.',
      kpiActiveProjects: 'Active Projects',
      kpiPortfolioProgress: 'Weighted Progress',
      kpiWirApprovalRate: 'WIR Approval Rate',
      kpiOpenSubmittals: 'Pending Reviews',
      portfolioTitle: 'Active Project Portfolio',
      portfolioSubtitle: 'Schedule completion and open engineering items by contract',
      recentInspectionsTitle: 'Recent Inspection Activity (WIR & MIR)',
      recentInspectionsSubtitle: 'Latest field quality checks and material deliveries',
      upcomingMilestonesTitle: 'Upcoming Schedule Milestones',
      upcomingMilestonesSubtitle: 'Key baseline deliverables requiring coordination',
      viewAllProjects: 'View all projects',
      viewAllWir: 'Open WIR register',
      viewSchedule: 'Open Gantt schedule',
      ganttPreviewTitle: 'Master Schedule Gantt Timeline',
      ganttPreviewSubtitle: 'Baseline progress, critical path milestones, and active contract windows',
      myTasksTitle: 'My Assigned Tasks & Field Actions',
      myTasksSubtitle: 'Tasks assigned directly to you or open engineering priorities requiring follow-up',
      viewAllTasks: 'Open tasks board',
      alertsBtn: 'WhatsApp Alerts',
      emailAllBtn: 'WhatsApp Alerts',
      newTaskBtn: 'Assign Task',
      complianceDonutTitle: 'QA/QC Compliance & Approval Mix',
      complianceDonutSubtitle: 'Live approval ratio across WIR, MIR, submittals, and shop drawings',
      approvalRateLabel: 'Cleared',
      myAssignedMetric: 'My Open Tasks',
      noAssignedTasks: 'No active tasks assigned yet. Log a task to trigger WhatsApp updates.',
    },
    projects: {
      title: 'Projects Register',
      subtitle: 'Active and planned construction contracts managed by Kayanat Al Ola For Projects.',
      colCode: 'Code',
      colName: 'Project Name',
      colClient: 'Client',
      colLocation: 'Location',
      colManager: 'Project Manager',
      colTimeline: 'Contract Window',
      colBudget: 'Contract Value',
      colProgress: 'Progress',
      modalTitle: 'Create New Project',
      modalSubtitle: 'Add a project record to the browser-memory prototype workspace.',
      fieldCode: 'Project Code',
      fieldNameEn: 'Project Title (English)',
      fieldNameAr: 'Project Title (Arabic, optional)',
      fieldClient: 'Client / Authority',
      fieldLocation: 'City / Region',
      fieldManager: 'Project Manager',
      fieldStartDate: 'Start Date',
      fieldEndDate: 'Target Completion',
      fieldBudget: 'Contract Value (SAR)',
      fieldStatus: 'Project Status',
      editModalTitle: 'Edit Project Details',
      editModalSubtitle: 'Update contract metadata, dates, budget, or clear optional details.',
      fieldProgress: 'Physical Progress (%)',
      fieldActiveWirs: 'Active WIRs',
      fieldOpenSubmittals: 'Open Submittals',
      deleteConfirmTitle: 'Remove Project & Linked Records',
      deleteConfirmDesc: 'This permanently deletes the project and all linked milestones, tasks, inspections, submittals, drawings, documents, attachments, and notes.',
      completedLocked: 'Completed projects can only be modified by an administrator.',
    },
    schedule: {
      title: 'Master Project Schedule',
      subtitle: 'Work breakdown milestones, critical path tracking, and phase completion percentages.',
      colWbs: 'WBS',
      colActivity: 'Milestone / Activity',
      colPhase: 'Phase',
      colDates: 'Baseline Window',
      colPath: 'Criticality',
      colProgress: 'Completion',
      summaryTotal: 'Total Milestones',
      summaryCompleted: 'Completed',
      summaryCritical: 'Critical Path Items',
      summaryDelayed: 'Delayed Items',
      viewGantt: 'Gantt Chart',
      viewTable: 'Table View',
      groupByProject: 'Group by Project',
      criticalOnly: 'Critical Path Only',
      todayLabel: 'Today',
      daysUnit: 'd',
      timelineLabel: 'Timeline Axis',
    },
    tasks: {
      title: 'Site & Engineering Tasks',
      subtitle: 'Action items assigned across site supervision, technical office, and procurement.',
      colCode: 'ID',
      colTask: 'Task Description',
      colAssignee: 'Assignee',
      colDueDate: 'Due Date',
      colPriority: 'Priority',
      modalTitle: 'Log Engineering Task',
      editModalTitle: 'Edit Engineering Task',
      editModalSubtitle: 'Update task code, scope, assignee contact details, priority, status, or due date.',
      fieldCode: 'Task Code',
      fieldTitle: 'Task Title',
      fieldTitleAr: 'Task Title (Arabic, optional)',
      fieldAssignee: 'Assigned To',
      fieldAssigneeAr: 'Assignee Name (Arabic, optional)',
      fieldAssigneeEmail: 'Assignee Email (for alert)',
      fieldAssigneeWhatsapp: 'Assignee WhatsApp (e.g. +9665...)',
      selectTeamMember: 'Select Team Member',
      customAssigneeOption: 'Custom Name / External Engineer',
      notifyViaEmail: 'Send Email update on assignment',
      notifyViaWhatsapp: 'Send WhatsApp update on assignment',
      notifyAllTeamEmail: 'Also email update to all given team emails',
      extraEmailsLabel: 'Extra given emails (optional, comma-separated)',
      extraEmailsPlaceholder: 'pm@kayanatalola.sa, ceo@kayanatalola.sa',
      fieldDueDate: 'Due Date',
      fieldPriority: 'Priority',
      fieldStatus: 'Task Status',
      viewKanban: 'Kanban Board',
      viewTimeline: 'Task Timeline',
      viewTable: 'Table View',
      dragHint: 'Drag cards between lanes or use the status selector to update Firestore.',
      moveToStatus: 'Move to',
      noTasksInColumn: 'No tasks in this stage',
      completedLocked: 'Completed (Admin locked)',
      timelineTitle: 'Tasks & Deadlines Timeline',
      timelineSubtitle: 'Chronological distribution of engineering tasks against the current reporting date',
      dueLabel: 'Due',
      deleteConfirmTitle: 'Delete Engineering Task',
      deleteConfirmDesc: 'This permanently deletes the task and any attached files, notes, or notifications linked to it.',
      notifyOnReassign: 'Notify assignee via WhatsApp when saving',
      autoGrantProjectAccess: 'Assigning this task automatically grants the selected team member access to this project.',
      pendingApprovalTag: 'Pending approval',
      filterAllAssignees: 'All Assignees',
      filterMyTasks: 'My Assigned Tasks',
    },
    wir: {
      title: 'Work Inspection Requests (WIR)',
      subtitle: 'Field quality assurance requests submitted for consultant inspection and sign-off.',
      colRef: 'WIR Ref.',
      colDescription: 'Inspection Scope',
      colZone: 'Location / Zone',
      colInspectionDate: 'Inspection Date',
      modalTitle: 'Submit Work Inspection Request',
      editModalTitle: 'Edit WIR Details',
      editModalSubtitle: 'Update inspection scope, zone, dates, inspector, or technical remarks.',
      fieldRefNo: 'WIR Reference No.',
      fieldDescription: 'Inspection Scope / Activity (English)',
      fieldDescriptionAr: 'Inspection Scope / Activity (Arabic, optional)',
      fieldZone: 'Building / Zone / Level (English)',
      fieldZoneAr: 'Building / Zone / Level (Arabic, optional)',
      fieldInspector: 'QA/QC Inspector (English)',
      fieldInspectorAr: 'QA/QC Inspector (Arabic, optional)',
      fieldSubmittedDate: 'Submitted Date',
      fieldInspectionDate: 'Inspection Date',
      fieldRemarksEn: 'Engineering Remarks (English)',
      fieldRemarksAr: 'Engineering Remarks (Arabic, optional)',
      rejectedLocked: 'Rejected WIRs can only be edited by an administrator.',
      deleteConfirmTitle: 'Delete Work Inspection Request',
      deleteConfirmDesc: 'This permanently deletes this WIR record along with its linked attachments and discussion notes.',
    },
    mir: {
      title: 'Material Inspection Requests (MIR)',
      subtitle: 'Site delivery verifications checking compliance against approved material submittals.',
      colRef: 'MIR Ref.',
      colMaterial: 'Material Description',
      colSupplier: 'Supplier',
      colBatch: 'Batch / DN',
      colQuantity: 'Quantity',
      colReceived: 'Delivery Date',
      modalTitle: 'Log Material Inspection Request',
      editModalTitle: 'Edit MIR Details',
      editModalSubtitle: 'Update material description, supplier, batch, quantity, delivery date, or remarks.',
      fieldRefNo: 'MIR Reference No.',
      fieldMaterial: 'Material Description (English)',
      fieldMaterialAr: 'Material Description (Arabic, optional)',
      fieldSupplier: 'Supplier / Vendor (English)',
      fieldSupplierAr: 'Supplier / Vendor (Arabic, optional)',
      fieldBatch: 'Delivery Note / Batch No.',
      fieldQuantity: 'Delivered Quantity (English)',
      fieldQuantityAr: 'Delivered Quantity (Arabic, optional)',
      fieldReceivedDate: 'Delivery Date',
      fieldInspector: 'QA/QC Inspector (English)',
      fieldInspectorAr: 'QA/QC Inspector (Arabic, optional)',
      fieldRemarksEn: 'Engineering Remarks (English)',
      fieldRemarksAr: 'Engineering Remarks (Arabic, optional)',
      rejectedLocked: 'Rejected MIRs can only be edited by an administrator.',
      deleteConfirmTitle: 'Delete Material Inspection Request',
      deleteConfirmDesc: 'This permanently deletes this MIR record along with its linked attachments and discussion notes.',
    },
    submittals: {
      title: 'Material Submittals Register',
      subtitle: 'Technical compliance dossiers, vendor catalogues, and sample approvals by CSI division.',
      colRef: 'Submittal Ref.',
      colTitle: 'Material / System Title',
      colDivision: 'CSI Div.',
      colManufacturer: 'Manufacturer',
    },
    drawings: {
      title: 'Shop Drawings & Approvals',
      subtitle: 'Shop drawings, Issued For Construction (IFC) revisions, and as-built documentation.',
      colNo: 'Drawing No.',
      colTitle: 'Drawing Title',
      colStage: 'Stage',
    },
    documents: {
      title: 'Controlled Documents',
      subtitle: 'Centralized project specifications, method statements, HSE plans, and O&M manuals.',
      colDocNo: 'Doc. No.',
      colTitle: 'Document Title',
      colCategory: 'Category',
      colUpdated: 'Last Updated',
      colFormat: 'File',
      colUploader: 'Originator',
      modalTitle: 'Register & Attach Document',
      fieldTitle: 'Document Title',
      fieldCategory: 'Document Category',
      fieldRevision: 'Revision',
      fieldFile: 'Attach File (PDF, Image, Office)',
      fieldOneDriveUrl: 'External Link (Optional)',
      openOneDrive: 'Open Link',
      largeFileOneDriveHint: 'Files up to 700 KB (photos auto-compress) can be downloaded directly by any project team member.',
    },
    reports: {
      title: 'Engineering & QA/QC Reports',
      subtitle: 'Consolidated approval metrics, discipline compliance breakdown, and exportable registers.',
      qaSummaryTitle: 'Quality & Technical Review Summary',
      disciplineMatrixTitle: 'Approval Performance by Discipline',
      projectHealthTitle: 'Contract Progress & Open Actions',
      totalWirs: 'WIR Submissions',
      totalMirs: 'MIR Inspections',
      totalSubmittals: 'Material Submittals',
      totalDrawings: 'Drawing Packages',
      approvedCount: 'Approved',
      pendingCount: 'Under Review',
      revisionCount: 'Revise / Rejected',
      approvalRate: 'First-Pass & Conditional Approval',
      exportSuccess: 'CSV file downloaded from browser memory.',
    },
    users: {
      title: 'User Management & Roles',
      subtitle: 'Directory of Kayanat Al Ola project leadership, QA/QC, and technical staff.',
      colName: 'Member',
      colRole: 'Role',
      colDepartment: 'Department',
      colProjects: 'Assigned Projects',
      colLastActive: 'Last Activity',
      modalTitle: 'Add Team Member',
      fieldName: 'Full Name',
      fieldEmail: 'Corporate Email',
      fieldRole: 'Assigned Role',
      fieldDepartment: 'Department (English)',
      editModalTitle: 'Edit Team Member Details',
      fieldNameAr: 'Full Name (Arabic, optional)',
      fieldWhatsapp: 'WhatsApp Number (E.164)',
      fieldDepartmentAr: 'Department (Arabic, optional)',
      fieldAssignedProjects: 'Assigned Projects',
      fieldLastActive: 'Last Activity Date',
      fieldAccountStatus: 'Directory Status',
      deleteConfirmTitle: 'Remove Team Member',
      deleteConfirmDesc: 'This permanently removes this member record from the project team directory.',
      editAccountName: 'Edit Member Name',
      removeAccountTitle: 'Remove Workspace Access Record',
      removeAccountDesc: 'Removes this user profile and permissions from the access control registry. If they sign in again, they will require fresh approval.',
    },
    auditLog: {
      title: 'Activity Log — Projects Manager & CEO',
      subtitle: 'Executive governance trail across projects, approvals, accounts, procurement, and access control.',
      colTimestamp: 'Timestamp',
      colActor: 'User',
      colAction: 'Action',
      colEntity: 'Module',
      colReference: 'Reference',
      colSummary: 'Event Details',
      allEvents: 'All Modules',
      newestFirst: 'Newest First',
      oldestFirst: 'Oldest First',
      totalEvents: 'events recorded',
      actions: {
        project_created: 'Project Created',
        project_updated: 'Project Updated',
        project_deleted: 'Project Removed',
        wir_created: 'WIR Submitted',
        wir_updated: 'WIR Updated',
        wir_deleted: 'WIR Deleted',
        mir_created: 'MIR Logged',
        mir_updated: 'MIR Updated',
        mir_deleted: 'MIR Deleted',
        task_created: 'Task Created',
        member_added: 'Member Added',
        member_updated: 'Member Updated',
        member_removed: 'Member Removed',
        approval_updated: 'Approval Updated',
        task_updated: 'Task Updated',
        task_deleted: 'Task Deleted',
        member_toggled: 'Access Updated',
        attachment_added: 'File Attached',
        note_posted: 'Note / Chat Posted',
        document_added: 'Document Attached',
        account_created: 'Account Entry Logged',
        account_updated: 'Account Status Updated',
        procurement_created: 'PO / RFQ Created',
        procurement_updated: 'Procurement Updated',
        attendance_logged: 'Attendance Logged',
        attendance_updated: 'Attendance Updated',
        permission_updated: 'Permission Updated',
        email_broadcast: 'Email Update Sent to All',
        workspace_initialized: 'Workspace Initialized',
      },
      entities: {
        project: 'Projects',
        wir: 'WIR',
        mir: 'MIR',
        submittal: 'Submittals',
        drawing: 'Drawings',
        task: 'Tasks',
        document: 'Documents',
        attachment: 'Attachments',
        note: 'Notes & Chat',
        accounts: 'Accounts',
        procurement: 'Procurement',
        attendance: 'Attendance',
        member: 'Users',
        user_access: 'Access Control',
        workspace: 'Workspace',
      },
    },
    collaboration: {
      tabDetails: 'Details',
      tabAttachments: 'Attachments',
      tabNotesChat: 'Notes & Chat',
      attachFileBtn: 'Attach File',
      dropzoneHint: 'Drop a file here or click to attach (PDF, PNG, JPG, Office, CSV)',
      sizeNote: 'Files up to 700 KB include direct download/preview (large photos auto-compress automatically).',
      downloadFile: 'Download',
      removeFile: 'Remove',
      noAttachments: 'No files attached to this record yet.',
      noNotes: 'No notes or chat messages recorded yet. Start the engineering discussion below.',
      noteKindChat: 'Chat',
      noteKindNote: 'Formal Note',
      messagePlaceholder: 'Write a chat update for the project team...',
      notePlaceholder: 'Log a formal site or engineering note...',
      sendMessage: 'Send',
      attachAndMention: 'Attach file',
      metadataOnlyNotice: 'Metadata stored (file exceeds 700 KB direct download limit)',
      uploading: 'Attaching...',
      quickAttach: 'Attach',
      quickChat: 'Chat',
      quickNote: 'Note',
      optionalAttachment: 'Attach File (Optional)',
      optionalInitialNote: 'Initial Note (Optional)',
      optionalInitialNotePlaceholder: 'Add an optional engineering note or instruction...',
      oneDriveLinkTitle: 'Connect OneDrive / Large File Link',
      pasteOneDriveUrl: 'Paste OneDrive / SharePoint https:// link...',
      oneDriveFileNamePlaceholder: 'File label (optional, e.g. Structural Drawings.pdf)',
      addOneDriveLink: 'Link File',
      openExternalLink: 'Open OneDrive Link',
      invalidHttpsUrl: 'Please enter a valid https:// URL (e.g. https://1drv.ms/... or https://onedrive.live.com/...).',
      oneDriveReadyBadge: 'OneDrive storage connected',
      attachOneDriveInChat: 'Link OneDrive File',
      attachedFilesSummary: 'Attached Files & OneDrive Links',
      connectOneDrive: 'Connect OneDrive',
      disconnectOneDrive: 'Disconnect',
      uploadToOneDrive: 'Upload directly to OneDrive',
      uploadingToOneDrive: 'Uploading to OneDrive...',
      browseOneDrive: 'Browse OneDrive',
      oneDriveConnectedAs: 'OneDrive connected',
      oneDriveNotConfigured: 'Set MICROSOFT_AZURE_CLIENT_ID in Settings > Secrets to enable direct OneDrive uploads (share links remain active).',
      oneDriveSearchPlaceholder: 'Search your OneDrive files...',
      oneDriveNoFiles: 'No files found in OneDrive.',
      uploadPickedToOneDrive: 'Upload this file directly to OneDrive (up to 250 MB)',
      oneDriveStorageQuota: 'OneDrive Storage',
      oneDriveTopBarBtn: 'OneDrive',
      oneDriveModalTitle: 'Microsoft OneDrive Storage',
      oneDriveModalSubtitle: 'Connect your Microsoft OneDrive account to upload files directly (up to 250 MB) or attach large files already stored online.',
      openOneDriveOnline: 'Open OneDrive Online',
      refreshStatus: 'Recheck Status',
      copyCallbackUrl: 'Copy Callback URL',
      copied: 'Copied',
      oneDriveSetupTitle: 'Azure AD Setup Required for Direct OneDrive Sign-In',
      oneDriveSetupStep1: 'Register an App in Azure Portal (App registrations) and add this Redirect URI under SPA (or Web):',
      oneDriveSetupStep2: 'Enable Microsoft Graph delegated permissions: Files.ReadWrite, User.Read, offline_access.',
      oneDriveSetupStep3: 'Add MICROSOFT_AZURE_CLIENT_ID in AI Studio Settings > Secrets, then click Recheck Status.',
      oneDriveDirectLimitNote: 'Direct in-app uploads support up to 250 MB per file; linked OneDrive files support up to 2 GB.',
      connectGoogleDrive: 'Connect Google Drive',
      googleDriveConnectedAs: 'Google Drive connected',
      googleDriveStorageQuota: 'Google Drive Storage',
      uploadToGoogleDrive: 'Upload to Google Drive',
      uploadingToGoogleDrive: 'Uploading to Google Drive...',
      uploadPickedToGoogleDrive: 'Upload this file directly to Google Drive (up to 250 MB)',
      browseGoogleDrive: 'Browse Google Drive',
      googleDriveSearchPlaceholder: 'Search your Google Drive files...',
      googleDriveNoFiles: 'No files found in Google Drive.',
      openGoogleDriveOnline: 'Open Google Drive',
      googleDriveReadyBadge: 'Google Drive linked',
      cloudStorageTopBarBtn: 'Drive Storage',
      cloudStorageModalTitle: 'Cloud File Storage',
      cloudStorageModalSubtitle: 'Store and attach large project files directly in Google Drive (from your signed-in account) or OneDrive.',
      signedInMailDriveTab: 'Google Drive (Signed-in Mail)',
      oneDriveTab: 'Microsoft OneDrive',
      googleDriveReconnectNote: 'Uses the Google Drive storage of the mail account you used to sign in. Click Connect to grant or refresh Drive access for this session.',
      googleDriveDirectLimitNote: 'Direct uploads go straight to your Google Drive KayanatPMS folder (up to 250 MB per file; existing Drive links up to 2 GB).',
    },
    permissions: {
      pendingTitle: 'Administrator Approval Required',
      pendingSubtitle: 'Your Google account is signed in, and your workspace access request is waiting for approval by the Kayanat Al Ola Co. administrator.',
      revokedTitle: 'Workspace Access Revoked',
      revokedSubtitle: 'Your access to Kayanat Al Ola Co. has been disabled by the workspace administrator.',
      requestedAccount: 'Signed-in Account',
      statusLabel: 'Access Status',
      statusApproved: 'Approved',
      statusPending: 'Pending Approval',
      statusRevoked: 'Revoked',
      awaitingAdminNote: 'Once the administrator grants permission and assigns your project role, this page will open automatically.',
      signOutSwitch: 'Sign out & switch account',
      adminConsoleTitle: 'Admin Access Control & Permissions',
      adminConsoleSubtitle: 'Approve new Google sign-ins, assign personal department login portals, set roles, and manage module permissions.',
      pendingCountLabel: 'pending approval',
      grantAccess: 'Grant Access',
      revokeAccess: 'Revoke',
      restoreAccess: 'Restore Access',
      makeAdmin: 'Make Admin',
      removeAdmin: 'Remove Admin',
      primaryAdminTag: 'Primary Admin',
      adminBadge: 'Admin',
      noRegisteredUsers: 'No external user sign-ins recorded yet. When team members sign in via your shared link, they appear here for approval.',
      pmsRoleLabel: 'PMS Role',
      departmentPortalLabel: 'Personal Login Portal',
      permCreateProjects: 'Create Projects',
      permApproveRegisters: 'Approve WIR / MIR / Drawings',
      permManageTasks: 'Manage Tasks',
      permUploadDocuments: 'Upload Docs & Files',
      permPostNotes: 'Notes & Chat',
      permManageAccounts: 'Manage Accounts',
      permManageProcurement: 'Manage Procurement',
      permManageAttendance: 'Manage Attendance',
      permViewActivityLog: 'Activity Log (PM & CEO)',
      noPermissionApprove: 'Your account does not have permission to issue review decisions. Contact your workspace administrator.',
      noPermissionTasks: 'Read-only task view. Contact your administrator for task management permission.',
      noPermissionUpload: 'Your account does not have permission to upload files or documents.',
      noPermissionNotes: 'Your account does not have permission to post notes or chat messages.',
      savingPermissions: 'Saving...',
      assignedProjectsTitle: 'Assigned Projects Access',
      assignedProjectsSiteEngineerHint: 'Site Engineer scope: access is strictly restricted to the checked projects below.',
      assignedProjectsOtherRoleHint: 'Optional assignment tracker (non-site-engineer roles can access all portfolio projects).',
      selectAllProjects: 'Assign All',
      clearAllProjects: 'Clear All',
      noProjectsAssignedWarning: 'No projects assigned yet — this Site Engineer currently cannot view any projects or records.',
      noProjectsAssignedEmpty: 'No projects have been assigned to your account yet. Contact your workspace administrator.',
    },
    portals: {
      title: 'Company Mail & Department Portal',
      subtitle: 'Enter your company mail (optional) and select your personal department workspace before signing in.',
      executive: 'Executive (PM & CEO)',
      executiveDesc: 'Executive overview, approvals & Activity Log',
      project_management: 'Project Management',
      project_managementDesc: 'Projects, schedule, tasks & QA/QC engineering',
      accounts: 'Accounts & Finance',
      accountsDesc: 'IPCs, supplier invoices, budgets & payments',
      procurement: 'Procurement',
      procurementDesc: 'RFQs, purchase orders & vendor deliveries',
      attendance: 'Attendance',
      attendanceDesc: 'Daily check-in, shifts & department attendance',
    },
    accounts: {
      title: 'Accounts & Financial Control',
      subtitle: 'Track interim payment certificates (IPCs), vendor invoices, site expenses, and contract cashflow.',
      newEntry: 'Log Financial Entry',
      kpiTotalValue: 'Total Certified / Billed',
      kpiPaidValue: 'Settled / Paid',
      kpiPendingValue: 'Outstanding Balance',
      kpiOverdueCount: 'Overdue Items',
      colRef: 'Voucher / Ref.',
      colTitle: 'Description',
      colType: 'Type',
      colParty: 'Client / Vendor',
      colAmount: 'Amount (SAR)',
      colPaid: 'Paid (SAR)',
      colDueDate: 'Due Date',
      types: {
        ipc: 'Client IPC',
        invoice: 'Vendor Invoice',
        expense: 'Site Expense',
        budget: 'Budget Allocation',
      },
      statuses: {
        paid: 'Paid',
        approved: 'Approved',
        pending: 'Pending',
        overdue: 'Overdue',
      },
      modalTitle: 'Log Accounts & Finance Entry',
      fieldRefNo: 'Reference / Voucher No.',
      fieldTitleEn: 'Description (English)',
      fieldTitleAr: 'Description (Arabic, optional)',
      fieldPartyEn: 'Client / Subcontractor / Vendor',
      fieldPartyAr: 'Client / Vendor (Arabic, optional)',
      fieldAmount: 'Total Amount (SAR)',
      fieldPaid: 'Amount Paid (SAR)',
      fieldDueDate: 'Due Date',
      fieldRemarks: 'Finance Remarks',
      markPaid: 'Mark Paid',
      approveEntry: 'Approve',
      readOnlyNote: 'Read-only finance view. Contact Admin for Accounts management access.',
    },
    procurement: {
      title: 'Procurement & Purchasing',
      subtitle: 'Manage material requisitions, supplier RFQs, purchase orders, and expected site deliveries.',
      newOrder: 'New Purchase Order',
      kpiTotalValue: 'Total Committed (SAR)',
      kpiActiveRfqs: 'Open Requests / RFQs',
      kpiInTransit: 'Issued & In Transit',
      kpiDelivered: 'Delivered to Site',
      colPoNo: 'PO / RFQ Ref.',
      colItem: 'Scope / Material',
      colVendor: 'Supplier / Vendor',
      colCategory: 'Category',
      colAmount: 'PO Value (SAR)',
      colExpected: 'Expected Delivery',
      categories: {
        materials: 'Materials',
        equipment: 'Equipment',
        subcontract: 'Subcontract',
        services: 'Services',
      },
      statuses: {
        requested: 'Requested',
        rfq_sent: 'RFQ Sent',
        po_issued: 'PO Issued',
        in_transit: 'In Transit',
        delivered: 'Delivered',
      },
      modalTitle: 'Create Procurement Order / RFQ',
      fieldPoNo: 'PO / RFQ Number',
      fieldItemEn: 'Item / Package Description (English)',
      fieldItemAr: 'Item / Package Description (Arabic, optional)',
      fieldVendorEn: 'Supplier / Vendor Name',
      fieldVendorAr: 'Supplier Name (Arabic, optional)',
      fieldAmount: 'Order Value (SAR)',
      fieldOrderDate: 'Order Date',
      fieldExpectedDate: 'Expected Delivery',
      fieldRemarks: 'Procurement Remarks',
      advanceStage: 'Advance Stage',
      readOnlyNote: 'Read-only procurement view. Contact Admin for Purchasing permissions.',
    },
    attendance: {
      title: 'Staff Attendance & Timekeeping',
      subtitle: 'Personal daily check-in/out and workforce attendance tracking across Kayanat departments.',
      myCardTitle: 'Personal Daily Attendance Login',
      myCardSubtitle: 'Record your daily check-in and check-out directly under your authenticated account.',
      clockInBtn: 'Check In Now',
      clockOutBtn: 'Check Out Now',
      clockedInAt: 'Checked in at',
      clockedOutAt: 'Checked out at',
      newRecord: 'Log Staff Attendance',
      kpiPresent: 'Present',
      kpiLate: 'Late Arrivals',
      kpiRemote: 'Remote / Field',
      kpiLeave: 'On Leave / Absent',
      colEmployee: 'Staff Member',
      colDepartment: 'Department',
      colDate: 'Date',
      colCheckIn: 'Check In',
      colCheckOut: 'Check Out',
      colNotes: 'Notes / Location',
      departments: {
        project_management: 'Project Management',
        accounts: 'Accounts',
        procurement: 'Procurement',
        executive: 'Executive (PM & CEO)',
        site_ops: 'Site Operations',
      },
      statuses: {
        present: 'Present',
        late: 'Late',
        remote: 'Remote / Site',
        leave: 'On Leave',
        absent: 'Absent',
      },
      modalTitle: 'Log Staff Attendance Record',
      fieldEmployeeName: 'Staff Name',
      fieldEmployeeEmail: 'Corporate Email',
      fieldCheckIn: 'Check-In Time',
      fieldCheckOut: 'Check-Out Time',
      fieldNotes: 'Site / Shift Notes',
      allDepartments: 'All Departments',
      tabMonthlySheet: 'Monthly Sheet',
      tabDailyRegister: 'Daily Register',
      exportExcel: 'Download Excel (.xlsx)',
      monthLabel: 'Attendance Month',
      prevMonth: 'Previous Month',
      nextMonth: 'Next Month',
      colTotalDays: 'Days',
      colTotalHours: 'Hours',
      colTotalsRow: 'Monthly Totals',
      legendTitle: 'Status Legend',
      clickCellHint: 'Click any day cell to log or update attendance for that date.',
      editCellModalTitle: 'Update Day Attendance',
      monthlyEmptyDesc: 'No attendance records found for this month. Switch months or log an attendance entry.',
    },
    workspaces: {
      switcherLabel: 'Project Workspace',
      allWorkspaces: 'All Workspaces (Portfolio)',
      allWorkspacesShort: 'All Projects',
      isolatedNotice: 'Isolated Project Workspace',
      openWorkspace: 'Open Workspace',
      activeWorkspaceBadge: 'Active Workspace',
      backToAll: 'All Projects',
      projectsCountSuffix: 'projects',
      switchHint: 'Switch project workspace',
      projectPagesLabel: 'Project Pages',
      overviewPage: 'Overview',
      goToProjects: 'All Projects',
      switchPageHint: 'Switch project page',
    },
    statuses: {
      active: 'Active',
      planning: 'Planning',
      at_risk: 'At Risk',
      completed: 'Completed',
      approved: 'Approved',
      approved_comments: 'Approved w/ Comments',
      under_review: 'Under Review',
      revise_resubmit: 'Revise & Resubmit',
      rejected: 'Rejected',
      in_progress: 'In Progress',
      pending: 'Pending',
      blocked: 'Blocked',
      upcoming: 'Upcoming',
      delayed: 'Delayed',
    },
    priorities: {
      high: 'High',
      medium: 'Medium',
      low: 'Low',
    },
    disciplines: {
      civil: 'Civil',
      structural: 'Structural',
      mep: 'MEP',
      architectural: 'Architectural',
      hse: 'HSE',
    },
    docCategories: {
      specification: 'Specification',
      method_statement: 'Method Statement',
      hse_plan: 'HSE Plan',
      contract: 'Contract',
      manual: 'O&M Manual',
    },
    roles: {
      ceo: 'CEO',
      project_director: 'Projects Manager / Director',
      accounts_manager: 'Accounts Manager',
      procurement_officer: 'Procurement Officer',
      hr_attendance: 'Attendance / HR Coordinator',
      qa_qc_manager: 'QA/QC Manager',
      resident_engineer: 'Resident Engineer',
      site_engineer: 'Site Engineer',
      document_controller: 'Document Controller',
      planning_engineer: 'Planning Engineer',
    },
    chat: {
      title: 'Team Communication Hub',
      subtitle: 'Real-time Common Chat Box for all workspace members and Project Chat Boxes scoped per contract.',
      commonTabTitle: 'Common Chat Box',
      commonTabDesc: 'Company-wide engineering updates visible to all approved team members',
      projectTabTitle: 'Project Chat Box',
      projectTabDesc: 'Focused coordination channel scoped to the selected project workspace',
      selectProjectLabel: 'Active Project Channel',
      noProjectsAvailable: 'No projects available in your workspace scope.',
      emptyCommon: 'No messages in the Common Chat Box yet. Say hello to the team!',
      emptyProject: 'No messages in this Project Chat Box yet. Coordinate on site deliverables below.',
      placeholderCommon: 'Write a message to everyone in the Common Chat Box...',
      placeholderProject: 'Write a message to this project team...',
      attachFile: 'Attach File',
      downloadAttachment: 'Download',
      deleteMessage: 'Delete',
      send: 'Send',
      sending: 'Sending...',
      metadataOnly: 'Metadata only (>700 KB)',
      sizeHint: 'Direct attachments up to 700 KB (photos auto-compress) can be downloaded by any channel member.',
      youBadge: 'You',
      noPermission: 'Your account does not have permission to post chat messages.',
    },
    agent: {
      title: 'Kayanat Engineering AI Agent',
      subtitle: 'Autonomous project intelligence, QA/QC register search, and bilingual WIR, MIR, and task drafting connected to your live workspace.',
      badge: 'Live Workspace Agent',
      scopeAll: 'All Portfolio Projects',
      clearChat: 'New Session',
      inputPlaceholder: 'Ask about project risks, pending WIR/MIR reviews, critical path delays, or instruct the agent to draft a WIR, MIR, or task...',
      send: 'Send',
      thinking: 'Analyzing live workspace & running agent tools...',
      toolsUsed: 'Agent Execution Trace',
      proposedActionsTitle: 'Action Proposal Ready for Workspace',
      executeAction: 'Confirm & Save to Workspace',
      executingAction: 'Saving...',
      executedBadge: 'Saved to Workspace',
      openSection: 'Open Module',
      permissionBlocked: 'Permission Required',
      emptyTitle: 'Ready to assist your engineering operations',
      emptyDesc: 'Ask questions across your projects, inspections, submittals, drawings, and schedule—or instruct the agent to prepare bilingual WIRs, MIRs, and field tasks.',
      quickPromptsTitle: 'Recommended Engineering Workflows',
      contextBadgeProjects: 'Projects',
      contextBadgePending: 'Pending Reviews',
      contextBadgeTasks: 'Open Tasks',
      quickPrompts: [
        {
          label: 'Portfolio Risk & Delay Briefing',
          prompt: 'Give me an executive briefing on portfolio progress, at-risk projects, delayed milestones, and blocked tasks.',
        },
        {
          label: 'QA/QC Pending Approvals Audit',
          prompt: 'Search all WIRs, MIRs, submittals, and drawings that are currently under review or marked revise & resubmit, and list priorities.',
        },
        {
          label: 'Draft a New WIR',
          prompt: 'Draft a civil/structural WIR for foundation waterproofing and rebar inspection today at Zone B.',
        },
        {
          label: 'Create Follow-up Action Task',
          prompt: 'Check for blocked or delayed items and create a high-priority follow-up task for the resident engineer.',
        },
      ],
    },
    notifications: {
      topBarBtn: 'Alerts',
      modalTitle: 'Task Assignment Alerts — WhatsApp',
      modalSubtitle: 'Track real-time task assignments and manage your personal WhatsApp alert number.',
      tabAlerts: 'Assignment Alerts',
      tabBroadcast: 'WhatsApp Alerts',
      tabPreferences: 'My WhatsApp Settings',
      filterMine: 'Assigned to Me',
      filterAll: 'All Task Alerts',
      unreadLabel: 'Unread',
      markRead: 'Mark Read',
      markedRead: 'Read',
      openTask: 'Inspect Task',
      sendWhatsapp: 'Send WhatsApp',
      sendEmail: 'Send Email',
      assignedTo: 'Assigned to',
      assignedBy: 'Assigned by',
      recipientsCountSuffix: 'recipients',
      noAlertsTitle: 'No task assignment alerts yet',
      noAlertsDesc: 'When a task is assigned to a team member, instant WhatsApp alert actions appear here.',
      statusSent: 'Auto-sent',
      statusReadyLink: 'Ready 1-Click Send',
      statusDisabled: 'Off',
      statusFailed: 'Retry via Link',
      prefsTitle: 'Personal WhatsApp Alert Channel',
      prefsSubtitle: 'Configure your WhatsApp number to receive task assignment notifications.',
      fieldEmail: 'Notification Email Address',
      fieldWhatsapp: 'WhatsApp Number (with country code)',
      whatsappHint: 'Include country code without spaces or dashes (e.g. +966501234567).',
      toggleEmail: 'Receive Email alerts when assigned a task',
      toggleWhatsapp: 'Receive WhatsApp alerts when assigned a task',
      savePrefs: 'Save Alert Settings',
      savingPrefs: 'Saving...',
      savedPrefsBanner: 'Your WhatsApp alert preferences have been saved.',
      gatewayStatusTitle: 'Delivery Mode',
      gatewayAutoActive: 'Automated background WhatsApp delivery active via configured server secrets.',
      gatewayQuickLinkMode: 'In-app feed + instant 1-click WhatsApp dispatch active.',
      toastAssignedTitle: 'Task Assigned & Alert Ready',
      toastBroadcastTitle: 'Team Email Update Ready',
      toastSentChannels: 'Notification recorded for',
      toastDismiss: 'Dismiss',
      broadcastTitle: 'Send Update by Email to All Given Emails',
      broadcastSubtitle: 'Select emails from the team directory or add extra addresses to send a project or status update to everyone at once.',
      selectAllRecipients: 'Select All',
      clearRecipients: 'Clear All',
      selectedRecipientsCount: 'selected emails',
      directoryEmailsLabel: 'Given Team & User Emails',
      customEmailsLabel: 'Additional Given Emails (comma or newline separated)',
      customEmailsPlaceholder: 'eng1@company.com, eng2@company.com',
      broadcastProjectLabel: 'Project / Scope',
      allPortfolioOption: 'All Portfolio Projects',
      broadcastSubjectLabel: 'Email Subject',
      broadcastDefaultSubject: 'Kayanat Project Progress & Engineering Update',
      broadcastMessageLabel: 'Update Message',
      broadcastMessagePlaceholder: 'Write your engineering update, WIR/MIR status, or action items for all recipients...',
      insertPortfolioSummaryBtn: 'Insert Live Portfolio Summary',
      sendBroadcastBtn: 'Send Email Update to All',
      sendingBroadcastBtn: 'Sending Update...',
      broadcastNoEmailsError: 'Select or enter at least one valid email address.',
      broadcastMissingContentError: 'Please enter both an email subject and update message.',
      broadcastSentSuccess: 'Email update dispatched automatically to all selected recipients:',
      broadcastReadyLink: 'Email update logged. Open your mail client to deliver to all selected recipients:',
      broadcastFailedNotice: 'Automated email provider could not deliver silently; use the 1-click multi-recipient email button below:',
      openEmailClientAll: 'Open Email Client for All',
      gmailReadyBadge: 'Gmail Connected',
      gmailNotConnectedBadge: 'Gmail Not Connected',
      connectGmailBtn: 'Connect Google Gmail',
      sendViaGmailBtn: 'Send via Gmail',
      gmailConfirmTitle: 'Confirm & Send Email via Gmail',
      gmailConfirmSubtitle: 'Review recipients, subject, and message before sending directly from your connected Google Gmail account.',
      gmailSenderLabel: 'Sending From (Gmail)',
      gmailRecipientsLabel: 'Recipients (To)',
      gmailConfirmSendBtn: 'Confirm & Send via Gmail',
      gmailConnectAndSendBtn: 'Connect Gmail & Send',
      gmailSendingBtn: 'Sending via Gmail...',
      gmailSentBanner: 'Email sent directly via your Google Gmail account.',
      gmailConnectHint: 'Connect your Google Gmail account to send real emails directly from Kayanat Al Ola Co..',
      toastGmailSentTitle: 'Email Sent via Gmail',
      notifyProjectAssignmentEmail: 'Email Assignment Update',
    },
    pwa: {
      installBtn: 'Install App',
      installShort: 'Install',
      modalTitle: 'Install Kayanat Al Ola Co. App',
      modalSubtitle: 'Run Kayanat Al Ola Co. directly from your phone home screen or computer desktop with offline support.',
      iosTitle: 'iPhone / iPad (Safari)',
      iosStep1: 'Tap the Share icon in the Safari toolbar.',
      iosStep2: 'Scroll down and tap "Add to Home Screen", then tap Add.',
      desktopTitle: 'Android / Chrome / Edge Desktop',
      desktopStep1: 'Open the browser address bar Install icon (or browser menu ⋮).',
      desktopStep2: 'Choose "Install Kayanat Al Ola Co." or "Add to Home screen".',
      iframeHint: 'If you are viewing inside an embedded preview, copy or open the app URL directly in Chrome, Edge, or Safari to install.',
      copyLinkBtn: 'Copy App Link',
      copiedLink: 'Link copied',
      offlineBanner: 'Offline Mode — Viewing cached workspace data.',
    },
  },
  ar: {
    brandName: 'كيانات الأولى',
    companyFull: 'كيانات الأولى للمشاريع',
    prototypeNoticeShort: 'مساحة عمل سحابية · متصل',
    navGroups: {
      overview: 'نظرة عامة',
      execution: 'إدارة المشاريع',
      quality: 'الجودة والهندسة',
      operations: 'الأقسام والإدارات',
      governance: 'الحوكمة (مدير المشاريع و CEO)',
    },
    nav: {
      dashboard: 'لوحة التحكم',
      board: 'لوحة العمل',
      agent: 'الوكيل الذكي',
      projects: 'المشاريع',
      schedule: 'الجدول الزمني',
      tasks: 'المهام',
      wir: 'طلبات فحص الأعمال (WIR)',
      mir: 'طلبات فحص المواد (MIR)',
      submittals: 'اعتماد المواد (Submittals)',
      drawings: 'المخططات التنفيذية (Shop Drawings)',
      documents: 'الوثائق والمستندات',
      accounts: 'الحسابات والمالية',
      procurement: 'المشتريات والتوريد',
      attendance: 'الحضور والانصراف',
      reports: 'التقارير',
      chat: 'محادثات الفريق',
      users: 'إدارة المستخدمين',
      audit: 'سجل النشاط (PM & CEO)',
    },
    actions: {
      newProject: 'مشروع جديد',
      newWir: 'طلب فحص عمل',
      newMir: 'طلب فحص مواد',
      newTask: 'إضافة مهمة',
      inviteUser: 'إضافة عضو',
      attachDocument: 'إرفاق وثيقة',
      exportCsv: 'تصدير CSV',
      printSummary: 'طباعة الملخص',
      cancel: 'إلغاء',
      create: 'إنشاء المشروع',
      save: 'حفظ السجل',
      close: 'إغلاق',
      clearFilters: 'إعادة تعيين الفلاتر',
      viewDetails: 'معاينة',
      approve: 'اعتماد',
      approveWithComments: 'اعتماد مع ملاحظات',
      requestRevision: 'تعديل وإعادة تقديم',
      reject: 'رفض',
      markCompleted: 'تحديد كمكتمل',
      reopen: 'إعادة فتح المهمة',
      editDetails: 'تعديل التفاصيل',
      deleteRecord: 'حذف',
      removeProject: 'حذف المشروع',
      removeMember: 'حذف العضو',
      confirmDelete: 'تأكيد الحذف',
      deleting: 'جاري الحذف...',
    },
    common: {
      searchPlaceholder: 'ابحث بالرقم المرجعي أو العنوان أو المسؤول...',
      allProjects: 'جميع المشاريع',
      allStatuses: 'جميع الحالات',
      allDisciplines: 'جميع التخصصات',
      allRoles: 'جميع الأدوار',
      allCategories: 'جميع التصنيفات',
      project: 'المشروع',
      status: 'الحالة',
      discipline: 'التخصص',
      date: 'التاريخ',
      actions: 'إجراء',
      noResultsTitle: 'لا توجد سجلات مطابقة',
      noResultsDesc: 'قم بتعديل كلمات البحث أو مسح الفلاتر النشطة لعرض السجلات.',
      prototypeMemoryNote: 'يتم حفظ التعديلات مباشرة في قاعدة البيانات السحابية.',
      sarCurrency: 'ر.س',
      criticalPath: 'المسار الحرج',
      standardActivity: 'نشاط قياسي',
      active: 'نشط',
      inactive: 'غير نشط',
      revision: 'إصدار',
      remarks: 'الملاحظات الهندسية',
      reviewer: 'المراجع',
      inspector: 'المفتش',
      submitted: 'تاريخ التقديم',
    },
    dashboard: {
      title: 'ملخص العمليات التنفيذية',
      subtitle: 'مؤشرات تقدم المحفظة، التزام فحوصات الجودة، وحالة الاعتمادات الهندسية لكيانات الأولى.',
      kpiActiveProjects: 'المشاريع النشطة',
      kpiPortfolioProgress: 'نسبة الإنجاز الموزونة',
      kpiWirApprovalRate: 'نسبة اعتماد WIR',
      kpiOpenSubmittals: 'مراجعات قيد الانتظار',
      portfolioTitle: 'محفظة المشاريع النشطة',
      portfolioSubtitle: 'نسبة الإنجاز الزمني والاعتمادات المفتوحة لكل عقد',
      recentInspectionsTitle: 'أحدث طلبات الفحص (WIR و MIR)',
      recentInspectionsSubtitle: 'آخر فحوصات الجودة الميدانية وتوريدات المواد',
      upcomingMilestonesTitle: 'المعالم الزمنية القادمة',
      upcomingMilestonesSubtitle: 'التسليمات الرئيسية التي تتطلب متابعة وتنسيقاً',
      viewAllProjects: 'عرض كافة المشاريع',
      viewAllWir: 'فتح سجل WIR',
      viewSchedule: 'فتح مخطط جانت الزمني',
      ganttPreviewTitle: 'المخطط الزمني للجدول الرئيسي (Gantt)',
      ganttPreviewSubtitle: 'نسب الإنجاز، معالم المسار الحرج، والفترات التعاقدية للمشاريع',
      myTasksTitle: 'المهام المسندة إليّ والإجراءات الميدانية',
      myTasksSubtitle: 'المهام المسندة لك مباشرة أو الأولويات الهندسية المفتوحة التي تتطلب متابعة',
      viewAllTasks: 'فتح لوحة المهام',
      alertsBtn: 'تنبيهات واتساب',
      emailAllBtn: 'تنبيهات واتساب',
      newTaskBtn: 'إسناد مهمة',
      complianceDonutTitle: 'نسبة الاعتماد وتوزيع حالات الجودة',
      complianceDonutSubtitle: 'معدل الاعتماد المباشر عبر طلبات WIR و MIR والمواد والمخططات',
      approvalRateLabel: 'نسبة الاعتماد',
      myAssignedMetric: 'مهامي المفتوحة',
      noAssignedTasks: 'لا توجد مهام مسندة حالياً. أضف مهمة لتجهيز تحديث واتساب.',
    },
    projects: {
      title: 'سجل المشاريع',
      subtitle: 'العقود الإنشائية والهندسية النشطة والمخطط لها لدى شركة كيانات الأولى للمشاريع.',
      colCode: 'الرمز',
      colName: 'اسم المشروع',
      colClient: 'العميل / الجهة',
      colLocation: 'الموقع',
      colManager: 'مدير المشروع',
      colTimeline: 'المدة التعاقدية',
      colBudget: 'قيمة العقد',
      colProgress: 'الإنجاز',
      modalTitle: 'إنشاء مشروع جديد',
      modalSubtitle: 'أضف سجل مشروع جديد إلى ذاكرة المتصفح ضمن النموذج الأولي.',
      fieldCode: 'رمز المشروع',
      fieldNameEn: 'اسم المشروع (بالإنجليزية)',
      fieldNameAr: 'اسم المشروع (بالعربية - اختياري)',
      fieldClient: 'العميل / الجهة المالكة',
      fieldLocation: 'المدينة / المنطقة',
      fieldManager: 'مدير المشروع',
      fieldStartDate: 'تاريخ البدء',
      fieldEndDate: 'تاريخ الانتهاء المستهدف',
      fieldBudget: 'قيمة العقد (ر.س)',
      fieldStatus: 'حالة المشروع',
      editModalTitle: 'تعديل تفاصيل المشروع',
      editModalSubtitle: 'تحديث بيانات العقد، التواريخ، الميزانية، نسبة الإنجاز، أو إزالة التفاصيل الاختيارية.',
      fieldProgress: 'نسبة الإنجاز الفعلي (%)',
      fieldActiveWirs: 'طلبات WIR النشطة',
      fieldOpenSubmittals: 'الاعتمادات المفتوحة',
      deleteConfirmTitle: 'حذف المشروع وسجلاته المرتبطة',
      deleteConfirmDesc: 'سيؤدي هذا إلى حذف المشروع نهائياً مع كافة المعالم والمهام والفحوصات والوثائق والمرفقات والملاحظات المرتبطة به.',
      completedLocked: 'المشاريع المكتملة لا يمكن تعديلها إلا من قبل مسؤول النظام.',
    },
    schedule: {
      title: 'الجدول الزمني الرئيسي',
      subtitle: 'معالم هيكل تجزئة العمل (WBS)، تتبع المسار الحرج، ونسب إنجاز المراحل.',
      colWbs: 'رمز WBS',
      colActivity: 'النشاط / المعلم الزمني',
      colPhase: 'المرحلة',
      colDates: 'الفترة المخططة',
      colPath: 'الحرجية',
      colProgress: 'نسبة الإنجاز',
      summaryTotal: 'إجمالي المعالم',
      summaryCompleted: 'مكتمل',
      summaryCritical: 'على المسار الحرج',
      summaryDelayed: 'متأخر',
      viewGantt: 'مخطط جانت (Gantt)',
      viewTable: 'عرض الجدول',
      groupByProject: 'تجميع حسب المشروع',
      criticalOnly: 'المسار الحرج فقط',
      todayLabel: 'اليوم',
      daysUnit: 'يوم',
      timelineLabel: 'المحور الزمني',
    },
    tasks: {
      title: 'المهام الميدانية والهندسية',
      subtitle: 'مهام المتابعة الموزعة بين الإشراف الميداني، المكتب الفني، والمشتريات.',
      colCode: 'الرمز',
      colTask: 'وصف المهمة',
      colAssignee: 'المسؤول',
      colDueDate: 'تاريخ الاستحقاق',
      colPriority: 'الأولوية',
      modalTitle: 'تسجيل مهمة هندسية',
      editModalTitle: 'تعديل المهمة الهندسية',
      editModalSubtitle: 'تحديث رمز المهمة والوصف وبيانات التواصل للمكلّف والأولوية والحالة وتاريخ الاستحقاق.',
      fieldCode: 'رمز المهمة',
      fieldTitle: 'عنوان المهمة',
      fieldTitleAr: 'عنوان المهمة (بالعربية - اختياري)',
      fieldAssignee: 'تعيين إلى',
      fieldAssigneeAr: 'اسم المسؤول (بالعربية - اختياري)',
      fieldAssigneeEmail: 'البريد الإلكتروني للمكلّف (للتنبيه)',
      fieldAssigneeWhatsapp: 'رقم واتساب المكلّف (مثال: 9665...)',
      selectTeamMember: 'اختر عضو الفريق',
      customAssigneeOption: 'اسم مخصص / مهندس خارجي',
      notifyViaEmail: 'إرسال تنبيه عبر البريد الإلكتروني عند الإسناد',
      notifyViaWhatsapp: 'إرسال تنبيه عبر واتساب عند الإسناد',
      notifyAllTeamEmail: 'إرسال تحديث بالبريد لجميع عناوين الفريق المسجلة أيضاً',
      extraEmailsLabel: 'عناوين بريد إضافية (اختياري، مفصولة بفاصلة)',
      extraEmailsPlaceholder: 'pm@kayanatalola.sa, ceo@kayanatalola.sa',
      fieldDueDate: 'تاريخ الاستحقاق',
      fieldPriority: 'الأولوية',
      fieldStatus: 'حالة المهمة',
      viewKanban: 'لوحة كانبان (Kanban)',
      viewTimeline: 'الخط الزمني للمهام',
      viewTable: 'عرض الجدول',
      dragHint: 'اسحب البطاقات بين الأعمدة أو استخدم محدد الحالة للتحديث المباشر.',
      moveToStatus: 'نقل إلى',
      noTasksInColumn: 'لا توجد مهام في هذه المرحلة',
      completedLocked: 'مكتملة (مقفلة للصلاحية الإدارية)',
      timelineTitle: 'الخط الزمني لاستحقاق المهام',
      timelineSubtitle: 'التوزيع الزمني للمهام الهندسية مقارنةً بتاريخ المتابعة الحالي',
      dueLabel: 'الاستحقاق',
      deleteConfirmTitle: 'حذف المهمة الهندسية',
      deleteConfirmDesc: 'سيؤدي هذا إلى حذف المهمة نهائياً مع كافة المرفقات والملاحظات والإشعارات المرتبطة بها.',
      notifyOnReassign: 'إرسال تنبيه للمكلّف عبر واتساب عند الحفظ',
      autoGrantProjectAccess: 'إسناد هذه المهمة يمنح عضو الفريق المختار صلاحية الوصول لهذا المشروع تلقائياً.',
      pendingApprovalTag: 'بانتظار الموافقة',
      filterAllAssignees: 'جميع المكلّفين',
      filterMyTasks: 'مهامي المسندة',
    },
    wir: {
      title: 'طلبات فحص الأعمال (WIR)',
      subtitle: 'طلبات ضمان الجودة الميدانية المقدمة لاستشاري المشروع للفحص والاعتماد.',
      colRef: 'رقم WIR',
      colDescription: 'نطاق الفحص',
      colZone: 'الموقع / المنطقة',
      colInspectionDate: 'تاريخ الفحص',
      modalTitle: 'تقديم طلب فحص عمل (WIR)',
      editModalTitle: 'تعديل تفاصيل طلب فحص الأعمال (WIR)',
      editModalSubtitle: 'تحديث نطاق الفحص، المنطقة، التواريخ، المهندس المفتش، والملاحظات الفنية.',
      fieldRefNo: 'الرقم المرجعي (WIR)',
      fieldDescription: 'نطاق العمل المطلوب فحصه (بالإنجليزية)',
      fieldDescriptionAr: 'نطاق العمل المطلوب فحصه (بالعربية - اختياري)',
      fieldZone: 'المبنى / المنطقة / الدور (بالإنجليزية)',
      fieldZoneAr: 'المبنى / المنطقة / الدور (بالعربية - اختياري)',
      fieldInspector: 'مهندس الجودة المفتش (بالإنجليزية)',
      fieldInspectorAr: 'مهندس الجودة المفتش (بالعربية - اختياري)',
      fieldSubmittedDate: 'تاريخ التقديم',
      fieldInspectionDate: 'تاريخ الفحص',
      fieldRemarksEn: 'الملاحظات الهندسية (بالإنجليزية)',
      fieldRemarksAr: 'الملاحظات الهندسية (بالعربية - اختياري)',
      rejectedLocked: 'طلبات WIR المرفوضة لا يمكن تعديلها إلا من قبل مسؤول النظام.',
      deleteConfirmTitle: 'حذف طلب فحص الأعمال (WIR)',
      deleteConfirmDesc: 'سيؤدي هذا إلى حذف سجل طلب فحص الأعمال نهائياً مع كافة المرفقات والملاحظات المرتبطة به.',
    },
    mir: {
      title: 'طلبات فحص المواد (MIR)',
      subtitle: 'فحوصات مطابقة المواد الموردة للموقع مع الاعتمادات الفنية المعتمدة.',
      colRef: 'رقم MIR',
      colMaterial: 'وصف المادة',
      colSupplier: 'المورد',
      colBatch: 'رقم التشغيلة / الإرسالية',
      colQuantity: 'الكمية',
      colReceived: 'تاريخ التوريد',
      modalTitle: 'تسجيل طلب فحص مواد (MIR)',
      editModalTitle: 'تعديل تفاصيل طلب فحص المواد (MIR)',
      editModalSubtitle: 'تحديث وصف المادة، المورد، رقم التشغيلة، الكمية، تاريخ التوريد، والملاحظات.',
      fieldRefNo: 'الرقم المرجعي (MIR)',
      fieldMaterial: 'وصف المادة (بالإنجليزية)',
      fieldMaterialAr: 'وصف المادة (بالعربية - اختياري)',
      fieldSupplier: 'المورد / المصنع (بالإنجليزية)',
      fieldSupplierAr: 'المورد / المصنع (بالعربية - اختياري)',
      fieldBatch: 'رقم الإرسالية / التشغيلة',
      fieldQuantity: 'الكمية الموردة (بالإنجليزية)',
      fieldQuantityAr: 'الكمية الموردة (بالعربية - اختياري)',
      fieldReceivedDate: 'تاريخ التوريد',
      fieldInspector: 'مهندس الجودة المفتش (بالإنجليزية)',
      fieldInspectorAr: 'مهندس الجودة المفتش (بالعربية - اختياري)',
      fieldRemarksEn: 'الملاحظات الهندسية (بالإنجليزية)',
      fieldRemarksAr: 'الملاحظات الهندسية (بالعربية - اختياري)',
      rejectedLocked: 'طلبات MIR المرفوضة لا يمكن تعديلها إلا من قبل مسؤول النظام.',
      deleteConfirmTitle: 'حذف طلب فحص المواد (MIR)',
      deleteConfirmDesc: 'سيؤدي هذا إلى حذف سجل طلب فحص المواد نهائياً مع كافة المرفقات والملاحظات المرتبطة به.',
    },
    submittals: {
      title: 'سجل اعتماد المواد',
      subtitle: 'ملفات المطابقة الفنية، الكتالوجات، واعتمادات العينات حسب تصنيف CSI.',
      colRef: 'رقم الاعتماد',
      colTitle: 'المادة / النظام',
      colDivision: 'قسم CSI',
      colManufacturer: 'الشركة المصنعة',
    },
    drawings: {
      title: 'المخططات التنفيذية واعتماد الرسومات (Shop Drawings)',
      subtitle: 'المخططات التنفيذية (Shop Drawings)، مخططات التنفيذ (IFC)، ومخططات ما تم تنفيذه.',
      colNo: 'رقم المخطط',
      colTitle: 'عنوان المخطط',
      colStage: 'المرحلة',
    },
    documents: {
      title: 'الوثائق والمستندات المعتمدة',
      subtitle: 'مستودع المواصفات الفنية، طرق التنفيذ، خطط السلامة، والعقود.',
      colDocNo: 'رقم الوثيقة',
      colTitle: 'عنوان الوثيقة',
      colCategory: 'التصنيف',
      colUpdated: 'آخر تحديث',
      colFormat: 'الملف',
      colUploader: 'جهة الإصدار',
      modalTitle: 'تسجيل وإرفاق وثيقة',
      fieldTitle: 'عنوان الوثيقة',
      fieldCategory: 'تصنيف الوثيقة',
      fieldRevision: 'رقم الإصدار',
      fieldFile: 'إرفاق ملف (PDF، صورة، Office)',
      fieldOneDriveUrl: 'رابط خارجي (اختياري)',
      openOneDrive: 'فتح الرابط',
      largeFileOneDriveHint: 'الملفات حتى 700 كيلوبايت (مع ضغط الصور تلقائياً) متاحة للتنزيل المباشر لجميع أعضاء المشروع.',
    },
    reports: {
      title: 'تقارير الهندسة وضمان الجودة',
      subtitle: 'مؤشرات الاعتماد المجمعة، أداء التخصصات الفنية، وتصدير السجلات.',
      qaSummaryTitle: 'ملخص مراجعات الجودة والمكتب الفني',
      disciplineMatrixTitle: 'أداء الاعتمادات حسب التخصص',
      projectHealthTitle: 'تقدم العقود والبنود المفتوحة',
      totalWirs: 'طلبات فحص الأعمال',
      totalMirs: 'طلبات فحص المواد',
      totalSubmittals: 'اعتمادات المواد',
      totalDrawings: 'حزم المخططات',
      approvedCount: 'معتمد',
      pendingCount: 'قيد المراجعة',
      revisionCount: 'تعديل / مرفوض',
      approvalRate: 'نسبة الاعتماد الكلي والمشروط',
      exportSuccess: 'تم تنزيل ملف CSV من ذاكرة المتصفح.',
    },
    users: {
      title: 'إدارة المستخدمين والأدوار',
      subtitle: 'دليل قيادات المشاريع، فريق الجودة، والمهندسين في كيانات الأولى.',
      colName: 'العضو',
      colRole: 'الدور الوظيفي',
      colDepartment: 'الإدارة',
      colProjects: 'المشاريع المسندة',
      colLastActive: 'آخر نشاط',
      modalTitle: 'إضافة عضو فريق',
      fieldName: 'الاسم الكامل',
      fieldEmail: 'البريد الإلكتروني',
      fieldRole: 'الدور الوظيفي',
      fieldDepartment: 'الإدارة / القسم (بالإنجليزية)',
      editModalTitle: 'تعديل بيانات عضو الفريق',
      fieldNameAr: 'الاسم الكامل (بالعربية - اختياري)',
      fieldWhatsapp: 'رقم الواتساب (مع رمز الدولة)',
      fieldDepartmentAr: 'الإدارة / القسم (بالعربية - اختياري)',
      fieldAssignedProjects: 'عدد المشاريع المسندة',
      fieldLastActive: 'تاريخ آخر نشاط',
      fieldAccountStatus: 'حالة العضو في الدليل',
      deleteConfirmTitle: 'حذف عضو الفريق',
      deleteConfirmDesc: 'سيؤدي هذا إلى إزالة سجل هذا العضو نهائياً من دليل فريق المشروع.',
      editAccountName: 'تعديل اسم المستخدم',
      removeAccountTitle: 'إزالة سجل وصول المستخدم',
      removeAccountDesc: 'يزيل ملف المستخدم وصلاحياته من قائمة التحكم بالوصول. عند تسجيل دخوله مجدداً سيحتاج لموافقة جديدة.',
    },
    auditLog: {
      title: 'سجل النشاط — مدير المشاريع والرئيس التنفيذي',
      subtitle: 'سجل حوكمة ومتابعة زمني شامل للمشاريع والاعتمادات والحسابات والمشتريات وصلاحيات الوصول.',
      colTimestamp: 'التاريخ والوقت',
      colActor: 'المستخدم',
      colAction: 'الإجراء',
      colEntity: 'الوحدة',
      colReference: 'المرجع',
      colSummary: 'تفاصيل الحدث',
      allEvents: 'جميع الوحدات',
      newestFirst: 'الأحدث أولاً',
      oldestFirst: 'الأقدم أولاً',
      totalEvents: 'حدثاً مسجلاً',
      actions: {
        project_created: 'إنشاء مشروع',
        project_updated: 'تحديث مشروع',
        project_deleted: 'حذف مشروع',
        wir_created: 'تقديم طلب WIR',
        wir_updated: 'تحديث طلب WIR',
        wir_deleted: 'حذف طلب WIR',
        mir_created: 'تسجيل طلب MIR',
        mir_updated: 'تحديث طلب MIR',
        mir_deleted: 'حذف طلب MIR',
        task_created: 'إضافة مهمة',
        member_added: 'إضافة عضو',
        member_updated: 'تحديث عضو',
        member_removed: 'حذف عضو',
        approval_updated: 'تحديث الاعتماد',
        task_updated: 'تحديث مهمة',
        task_deleted: 'حذف مهمة',
        member_toggled: 'تحديث صلاحية عضو',
        attachment_added: 'إرفاق ملف',
        note_posted: 'إضافة ملاحظة / رسالة',
        document_added: 'إرفاق وثيقة',
        account_created: 'تسجيل قيد مالي',
        account_updated: 'تحديث حالة قيد مالي',
        procurement_created: 'إنشاء طلب شراء',
        procurement_updated: 'تحديث أمر شراء',
        attendance_logged: 'تسجيل حضور',
        attendance_updated: 'تحديث سجل حضور',
        permission_updated: 'تحديث الصلاحيات',
        email_broadcast: 'إرسال تحديث بريدي للجميع',
        workspace_initialized: 'تهيئة مساحة العمل',
      },
      entities: {
        project: 'المشاريع',
        wir: 'فحص الأعمال',
        mir: 'فحص المواد',
        submittal: 'اعتماد المواد',
        drawing: 'المخططات',
        task: 'المهام',
        document: 'الوثائق',
        attachment: 'المرفقات',
        note: 'الملاحظات والدردشة',
        accounts: 'الحسابات',
        procurement: 'المشتريات',
        attendance: 'الحضور',
        member: 'المستخدمون',
        user_access: 'صلاحيات الوصول',
        workspace: 'مساحة العمل',
      },
    },
    collaboration: {
      tabDetails: 'التفاصيل',
      tabAttachments: 'المرفقات',
      tabNotesChat: 'الملاحظات والدردشة',
      attachFileBtn: 'إرفاق ملف',
      dropzoneHint: 'اسحب ملفاً هنا أو انقر للإرفاق (PDF، صور، Office، CSV)',
      sizeNote: 'الملفات حتى 700 كيلوبايت تدعم المعاينة والتنزيل المباشر (مع ضغط الصور تلقائياً).',
      downloadFile: 'تنزيل',
      removeFile: 'حذف',
      noAttachments: 'لا توجد ملفات مرفقة بهذا السجل حتى الآن.',
      noNotes: 'لا توجد ملاحظات أو رسائل مسجلة بعد. ابدأ النقاش الهندسي أدناه.',
      noteKindChat: 'محادثة',
      noteKindNote: 'ملاحظة رسمية',
      messagePlaceholder: 'اكتب رسالة لفريق المشروع...',
      notePlaceholder: 'سجّل ملاحظة هندسية أو ميدانية رسمية...',
      sendMessage: 'إرسال',
      attachAndMention: 'إرفاق ملف',
      metadataOnlyNotice: 'تم حفظ البيانات الوصفية (يتجاوز الملف حد التنزيل المباشر 700 كيلوبايت)',
      uploading: 'جاري الإرفاق...',
      quickAttach: 'إرفاق',
      quickChat: 'محادثة',
      quickNote: 'ملاحظة',
      optionalAttachment: 'إرفاق ملف (اختياري)',
      optionalInitialNote: 'ملاحظة مبدئية (اختياري)',
      optionalInitialNotePlaceholder: 'أضف ملاحظة هندسية أو تعليمات اختيارية...',
      oneDriveLinkTitle: 'ربط ملف كبير عبر OneDrive',
      pasteOneDriveUrl: 'الصق رابط OneDrive / SharePoint (https://)...',
      oneDriveFileNamePlaceholder: 'اسم الملف (اختياري، مثل: المخططات الإنشائية.pdf)',
      addOneDriveLink: 'ربط الملف',
      openExternalLink: 'فتح رابط OneDrive',
      invalidHttpsUrl: 'يرجى إدخال رابط https:// صحيح (مثل https://1drv.ms/... أو https://onedrive.live.com/...).',
      oneDriveReadyBadge: 'تم ربط تخزين OneDrive',
      attachOneDriveInChat: 'ربط ملف OneDrive',
      attachedFilesSummary: 'الملفات المرفقة وروابط OneDrive',
      connectOneDrive: 'ربط حساب OneDrive',
      disconnectOneDrive: 'فصل الحساب',
      uploadToOneDrive: 'رفع مباشر إلى OneDrive',
      uploadingToOneDrive: 'جاري الرفع إلى OneDrive...',
      browseOneDrive: 'تصفح OneDrive',
      oneDriveConnectedAs: 'OneDrive متصل',
      oneDriveNotConfigured: 'أضف MICROSOFT_AZURE_CLIENT_ID في الإعدادات > الأسرار لتفعيل الرفع المباشر إلى OneDrive (روابط المشاركة تعمل حالياً).',
      oneDriveSearchPlaceholder: 'ابحث في ملفات OneDrive...',
      oneDriveNoFiles: 'لم يتم العثور على ملفات في OneDrive.',
      uploadPickedToOneDrive: 'رفع هذا الملف مباشرة إلى OneDrive (حتى 250 ميجابايت)',
      oneDriveStorageQuota: 'مساحة تخزين OneDrive',
      oneDriveTopBarBtn: 'OneDrive',
      oneDriveModalTitle: 'تخزين Microsoft OneDrive السحابي',
      oneDriveModalSubtitle: 'اربط حساب Microsoft OneDrive لرفع الملفات مباشرة (حتى 250 ميجابايت) أو إرفاق ملفات كبيرة مخزنة عبر الإنترنت.',
      openOneDriveOnline: 'فتح OneDrive عبر الإنترنت',
      refreshStatus: 'تحديث الحالة',
      copyCallbackUrl: 'نسخ رابط Callback',
      copied: 'تم النسخ',
      oneDriveSetupTitle: 'يلزم إعداد Azure AD لتفعيل ربط OneDrive المباشر',
      oneDriveSetupStep1: 'أنشئ تطبيقاً في Azure Portal (App registrations) وأضف رابط Redirect URI التالي ضمن SPA (أو Web):',
      oneDriveSetupStep2: 'فعّل صلاحيات Microsoft Graph المفوضة: Files.ReadWrite و User.Read و offline_access.',
      oneDriveSetupStep3: 'أضف MICROSOFT_AZURE_CLIENT_ID في Settings > Secrets داخل AI Studio ثم اضغط تحديث الحالة.',
      oneDriveDirectLimitNote: 'الرفع المباشر يدعم حتى 250 ميجابايت للملف، ويمكن ربط ملفات OneDrive حتى 2 جيجابايت.',
      connectGoogleDrive: 'ربط Google Drive',
      googleDriveConnectedAs: 'Google Drive متصل',
      googleDriveStorageQuota: 'مساحة Google Drive',
      uploadToGoogleDrive: 'رفع إلى Google Drive',
      uploadingToGoogleDrive: 'جاري الرفع إلى Google Drive...',
      uploadPickedToGoogleDrive: 'رفع هذا الملف مباشرة إلى Google Drive (حتى 250 ميجابايت)',
      browseGoogleDrive: 'تصفح Google Drive',
      googleDriveSearchPlaceholder: 'ابحث في ملفات Google Drive...',
      googleDriveNoFiles: 'لم يتم العثور على ملفات في Google Drive.',
      openGoogleDriveOnline: 'فتح Google Drive',
      googleDriveReadyBadge: 'تم ربط Google Drive',
      cloudStorageTopBarBtn: 'تخزين Drive',
      cloudStorageModalTitle: 'التخزين السحابي للملفات',
      cloudStorageModalSubtitle: 'خزّن وأرفق الملفات الهندسية الكبيرة مباشرة عبر Google Drive (حساب البريد المسجل به) أو OneDrive.',
      signedInMailDriveTab: 'Google Drive (البريد المسجل)',
      oneDriveTab: 'Microsoft OneDrive',
      googleDriveReconnectNote: 'يستخدم مساحة تخزين Google Drive الخاصة بحساب البريد الذي سجلت الدخول به. اضغط ربط لتفعيل أو تحديث الصلاحية لهذه الجلسة.',
      googleDriveDirectLimitNote: 'يتم رفع الملفات مباشرة إلى مجلد KayanatPMS في Google Drive (حتى 250 ميجابايت للملف، وروابط حتى 2 جيجابايت).',
    },
    permissions: {
      pendingTitle: 'بانتظار موافقة مسؤول النظام',
      pendingSubtitle: 'تم تسجيل دخولك بحساب Google، وطلب الوصول الخاص بك قيد المراجعة لدى مسؤول نظام كيانات الأولى.',
      revokedTitle: 'تم إيقاف صلاحية الوصول',
      revokedSubtitle: 'تم تعطيل وصول هذا الحساب إلى منصة كيانات الأولى من قبل مسؤول النظام.',
      requestedAccount: 'الحساب المسجل',
      statusLabel: 'حالة الصلاحية',
      statusApproved: 'معتمد',
      statusPending: 'بانتظار الموافقة',
      statusRevoked: 'موقوف',
      awaitingAdminNote: 'بمجرد منح المسؤول الصلاحية وتحديد دورك الوظيفي، سيتم فتح المنصة تلقائياً.',
      signOutSwitch: 'تسجيل الخروج وتبديل الحساب',
      adminConsoleTitle: 'إدارة الموافقات والصلاحيات (المسؤول)',
      adminConsoleSubtitle: 'منح أو سحب صلاحية الدخول، تعيين بوابة القسم الشخصية، وتحديد صلاحيات الوحدات لكل مستخدم.',
      pendingCountLabel: 'بانتظار الموافقة',
      grantAccess: 'منح الصلاحية',
      revokeAccess: 'إيقاف الوصول',
      restoreAccess: 'إعادة التفعيل',
      makeAdmin: 'ترقية لمسؤول',
      removeAdmin: 'إزالة صلاحية المسؤول',
      primaryAdminTag: 'المسؤول الرئيسي',
      adminBadge: 'مسؤول',
      noRegisteredUsers: 'لا توجد طلبات دخول مسجلة بعد. عند دخول أي مستخدم عبر الرابط المشارك سيظهر هنا للاعتماد.',
      pmsRoleLabel: 'الدور الوظيفي',
      departmentPortalLabel: 'بوابة الدخول الشخصية',
      permCreateProjects: 'إنشاء المشاريع',
      permApproveRegisters: 'اعتماد WIR / MIR / المخططات',
      permManageTasks: 'إدارة المهام',
      permUploadDocuments: 'رفع الوثائق والمرفقات',
      permPostNotes: 'الملاحظات والدردشة',
      permManageAccounts: 'إدارة الحسابات',
      permManageProcurement: 'إدارة المشتريات',
      permManageAttendance: 'إدارة حضور الفريق',
      permViewActivityLog: 'سجل النشاط (PM & CEO)',
      noPermissionApprove: 'لا يملك حسابك صلاحية إصدار قرارات الاعتماد. تواصل مع مسؤول النظام.',
      noPermissionTasks: 'عرض المهام للقراءة فقط. تواصل مع المسؤول لمنح صلاحية تعديل المهام.',
      noPermissionUpload: 'لا يملك حسابك صلاحية رفع الوثائق أو إرفاق الملفات.',
      noPermissionNotes: 'لا يملك حسابك صلاحية إضافة الملاحظات أو رسائل الدردشة.',
      savingPermissions: 'جاري الحفظ...',
      assignedProjectsTitle: 'صلاحية المشاريع المعيّنة',
      assignedProjectsSiteEngineerHint: 'نطاق مهندس الموقع: الوصول مقصور حصرياً على المشاريع المحددة أدناه.',
      assignedProjectsOtherRoleHint: 'تحديد اختياري للمتابعة (الأدوار غير مهندس الموقع يمكنها الوصول لكافة المشاريع).',
      selectAllProjects: 'تعيين الكل',
      clearAllProjects: 'إلغاء الكل',
      noProjectsAssignedWarning: 'لم يتم تعيين أي مشروع بعد — لا يمكن لمهندس الموقع عرض أي مشاريع أو سجلات حالياً.',
      noProjectsAssignedEmpty: 'لم يتم تعيين أي مشاريع لحسابك حتى الآن. تواصل مع مسؤول مساحة العمل.',
    },
    portals: {
      title: 'بريد الشركة وبوابة القسم الشخصية',
      subtitle: 'أدخل بريد الشركة (اختياري) واختر قسمك الشخصي قبل تسجيل الدخول بحساب Google.',
      executive: 'الإدارة العليا (مدير المشاريع و CEO)',
      executiveDesc: 'لوحة القيادة التنفيذية، الاعتمادات وسجل النشاط',
      project_management: 'إدارة المشاريع',
      project_managementDesc: 'المشاريع، الجدول الزمني، المهام وفحوصات الجودة',
      accounts: 'الحسابات والمالية',
      accountsDesc: 'المستخلصات، فواتير الموردين، الميزانيات والمدفوعات',
      procurement: 'المشتريات والتوريد',
      procurementDesc: 'طلبات التسعير، أوامر الشراء ومتابعة التوريدات',
      attendance: 'الحضور والانصراف',
      attendanceDesc: 'تسجيل الحضور اليومي ومتابعة دوام الموظفين',
    },
    accounts: {
      title: 'الحسابات والإدارة المالية',
      subtitle: 'متابعة المستخلصات (IPCs)، فواتير الموردين، مصاريف المواقع، والتدفق المالي للعقود.',
      newEntry: 'تسجيل قيد مالي',
      kpiTotalValue: 'إجمالي المعتمد / المفوتر',
      kpiPaidValue: 'المسدد والمدفوع',
      kpiPendingValue: 'الرصيد المتبقي',
      kpiOverdueCount: 'مستحقات متأخرة',
      colRef: 'رقم السند',
      colTitle: 'البيان المالي',
      colType: 'النوع',
      colParty: 'الجهة / المورد',
      colAmount: 'المبلغ (ر.س)',
      colPaid: 'المدفوع (ر.س)',
      colDueDate: 'تاريخ الاستحقاق',
      types: {
        ipc: 'مستخلص عميل (IPC)',
        invoice: 'فاتورة مورد',
        expense: 'مصروف موقع',
        budget: 'مخصص ميزانية',
      },
      statuses: {
        paid: 'مدفوع',
        approved: 'معتمد',
        pending: 'معلق',
        overdue: 'متأخر',
      },
      modalTitle: 'تسجيل قيد في الحسابات والمالية',
      fieldRefNo: 'الرقم المرجعي / السند',
      fieldTitleEn: 'الوصف (بالإنجليزية)',
      fieldTitleAr: 'الوصف (بالعربية - اختياري)',
      fieldPartyEn: 'العميل / المقاول / المورد',
      fieldPartyAr: 'الجهة (بالعربية - اختياري)',
      fieldAmount: 'المبلغ الإجمالي (ر.س)',
      fieldPaid: 'المبلغ المدفوع (ر.س)',
      fieldDueDate: 'تاريخ الاستحقاق',
      fieldRemarks: 'ملاحظات مالية',
      markPaid: 'تحديد كمدفوع',
      approveEntry: 'اعتماد',
      readOnlyNote: 'عرض مالي للقراءة فقط. تواصل مع المسؤول لمنح صلاحية إدارة الحسابات.',
    },
    procurement: {
      title: 'المشتريات والتوريد',
      subtitle: 'إدارة طلبات الشراء، طلبات التسعير (RFQ)، أوامر الشراء (PO)، ومواعيد التوريد للمواقع.',
      newOrder: 'أمر شراء جديد',
      kpiTotalValue: 'إجمالي قيمة الأوامر (ر.س)',
      kpiActiveRfqs: 'طلبات قيد التسعير',
      kpiInTransit: 'صادر / قيد التوريد',
      kpiDelivered: 'تم التوريد للموقع',
      colPoNo: 'رقم الأمر / RFQ',
      colItem: 'المادة / البند',
      colVendor: 'المورد / المصنع',
      colCategory: 'التصنيف',
      colAmount: 'القيمة (ر.س)',
      colExpected: 'تاريخ التسليم المتوقع',
      categories: {
        materials: 'مواد إنشائية',
        equipment: 'معدات',
        subcontract: 'مقاول باطن',
        services: 'خدمات هندسية',
      },
      statuses: {
        requested: 'مطلوب',
        rfq_sent: 'أُرسل التسعير',
        po_issued: 'صدر أمر الشراء',
        in_transit: 'قيد الشحن',
        delivered: 'تم التسليم',
      },
      modalTitle: 'إنشاء أمر شراء / طلب تسعير',
      fieldPoNo: 'رقم أمر الشراء (PO)',
      fieldItemEn: 'وصف المادة / البند (بالإنجليزية)',
      fieldItemAr: 'وصف المادة / البند (بالعربية - اختياري)',
      fieldVendorEn: 'اسم المورد',
      fieldVendorAr: 'اسم المورد (بالعربية - اختياري)',
      fieldAmount: 'قيمة الأمر (ر.س)',
      fieldOrderDate: 'تاريخ الطلب',
      fieldExpectedDate: 'التسليم المتوقع',
      fieldRemarks: 'ملاحظات المشتريات',
      advanceStage: 'ترقية المرحلة',
      readOnlyNote: 'عرض المشتريات للقراءة فقط. تواصل مع المسؤول لمنح صلاحية المشتريات.',
    },
    attendance: {
      title: 'الحضور والانصراف وسجلات الدوام',
      subtitle: 'تسجيل الدخول والخروج اليومي الشخصي ومتابعة حضور الموظفين عبر إدارات كيانات.',
      myCardTitle: 'تسجيل الحضور والانصراف الشخصي اليومي',
      myCardSubtitle: 'سجّل حضورك أو انصرافك اليومي مباشرة عبر حسابك الشخصي الموثق.',
      clockInBtn: 'تسجيل الحضور الآن',
      clockOutBtn: 'تسجيل الانصراف الآن',
      clockedInAt: 'تم تسجيل الحضور الساعة',
      clockedOutAt: 'تم تسجيل الانصراف الساعة',
      newRecord: 'تسجيل حضور موظف',
      kpiPresent: 'حاضر',
      kpiLate: 'تأخر',
      kpiRemote: 'عمل عن بُعد / ميداني',
      kpiLeave: 'إجازة / غياب',
      colEmployee: 'الموظف',
      colDepartment: 'القسم',
      colDate: 'التاريخ',
      colCheckIn: 'الحضور',
      colCheckOut: 'الانصراف',
      colNotes: 'ملاحظات / الموقع',
      departments: {
        project_management: 'إدارة المشاريع',
        accounts: 'الحسابات',
        procurement: 'المشتريات',
        executive: 'الإدارة العليا (PM & CEO)',
        site_ops: 'العمليات الميدانية',
      },
      statuses: {
        present: 'حاضر',
        late: 'متأخر',
        remote: 'ميداني / عن بُعد',
        leave: 'إجازة',
        absent: 'غائب',
      },
      modalTitle: 'إضافة سجل حضور وانصراف',
      fieldEmployeeName: 'اسم الموظف',
      fieldEmployeeEmail: 'البريد الإلكتروني',
      fieldCheckIn: 'وقت الحضور',
      fieldCheckOut: 'وقت الانصراف',
      fieldNotes: 'ملاحظات الموقع / الوردية',
      allDepartments: 'جميع الأقسام',
      tabMonthlySheet: 'الكشف الشهري',
      tabDailyRegister: 'السجل اليومي',
      exportExcel: 'تنزيل إكسل (.xlsx)',
      monthLabel: 'شهر الحضور',
      prevMonth: 'الشهر السابق',
      nextMonth: 'الشهر التالي',
      colTotalDays: 'الأيام',
      colTotalHours: 'الساعات',
      colTotalsRow: 'إجمالي الشهر',
      legendTitle: 'دليل الرموز',
      clickCellHint: 'انقر على أي يوم لتسجيل أو تعديل الحضور لذلك التاريخ.',
      editCellModalTitle: 'تحديث حضور اليوم',
      monthlyEmptyDesc: 'لا توجد سجلات حضور مسجلة لهذا الشهر. اختر شهراً آخر أو أضف سجل حضور.',
    },
    workspaces: {
      switcherLabel: 'مساحة عمل المشروع',
      allWorkspaces: 'كافة المشاريع (المحفظة)',
      allWorkspacesShort: 'كافة المشاريع',
      isolatedNotice: 'مساحة عمل مشروع مستقلة',
      openWorkspace: 'فتح مساحة العمل',
      activeWorkspaceBadge: 'مساحة العمل النشطة',
      backToAll: 'كافة المشاريع',
      projectsCountSuffix: 'مشاريع',
      switchHint: 'تبديل مساحة عمل المشروع',
      projectPagesLabel: 'صفحات المشروع',
      overviewPage: 'نظرة عامة',
      goToProjects: 'كافة المشاريع',
      switchPageHint: 'تبديل صفحة المشروع',
    },
    statuses: {
      active: 'نشط',
      planning: 'قيد التخطيط',
      at_risk: 'معرض للتأخير',
      completed: 'مكتمل',
      approved: 'معتمد',
      approved_comments: 'معتمد مع ملاحظات',
      under_review: 'قيد المراجعة',
      revise_resubmit: 'تعديل وإعادة تقديم',
      rejected: 'مرفوض',
      in_progress: 'قيد التنفيذ',
      pending: 'معلق',
      blocked: 'متوقف',
      upcoming: 'قادم',
      delayed: 'متأخر',
    },
    priorities: {
      high: 'عالية',
      medium: 'متوسطة',
      low: 'منخفضة',
    },
    disciplines: {
      civil: 'مدني',
      structural: 'إنشائي',
      mep: 'كهروميكانيك (MEP)',
      architectural: 'معماري',
      hse: 'الصحة والسلامة',
    },
    docCategories: {
      specification: 'مواصفات فنية',
      method_statement: 'طريقة تنفيذ',
      hse_plan: 'خطة سلامة',
      contract: 'عقد',
      manual: 'دليل تشغيل وصيانة',
    },
    roles: {
      ceo: 'الرئيس التنفيذي (CEO)',
      project_director: 'مدير المشاريع',
      accounts_manager: 'مدير الحسابات',
      procurement_officer: 'مسؤول المشتريات',
      hr_attendance: 'منسق الحضور والموارد البشرية',
      qa_qc_manager: 'مدير ضمان ومراقبة الجودة',
      resident_engineer: 'مهندس مقيم',
      site_engineer: 'مهندس موقع',
      document_controller: 'مراقب وثائق',
      planning_engineer: 'مهندس تخطيط',
    },
    chat: {
      title: 'مركز محادثات الفريق',
      subtitle: 'صندوق محادثة عامة لجميع أعضاء المنصة وصندوق محادثة مخصص لكل مشروع.',
      commonTabTitle: 'المحادثة العامة (Common Chat)',
      commonTabDesc: 'تحديثات ومناقشات عامة لجميع أعضاء الفريق المعتمدين',
      projectTabTitle: 'محادثة المشروع (Project Chat)',
      projectTabDesc: 'قناة تواصل مخصصة لمناقشات وملفات المشروع المحدد',
      selectProjectLabel: 'قناة المشروع النشط',
      noProjectsAvailable: 'لا توجد مشاريع متاحة ضمن صلاحياتك حالياً.',
      emptyCommon: 'لا توجد رسائل في المحادثة العامة بعد. ابدأ المحادثة مع الفريق!',
      emptyProject: 'لا توجد رسائل في محادثة هذا المشروع بعد. ابدأ التنسيق مع فريق المشروع أدناه.',
      placeholderCommon: 'اكتب رسالة لجميع أعضاء الفريق في المحادثة العامة...',
      placeholderProject: 'اكتب رسالة لفريق هذا المشروع...',
      attachFile: 'إرفاق ملف',
      downloadAttachment: 'تنزيل',
      deleteMessage: 'حذف',
      send: 'إرسال',
      sending: 'جاري الإرسال...',
      metadataOnly: 'بيانات وصفية فقط (أكبر من 700 كيلوبايت)',
      sizeHint: 'المرفقات حتى 700 كيلوبايت (مع ضغط الصور تلقائياً) متاحة للتنزيل المباشر لأعضاء القناة.',
      youBadge: 'أنت',
      noPermission: 'لا يملك حسابك صلاحية إرسال رسائل المحادثة.',
    },
    agent: {
      title: 'الوكيل الهندسي الذكي لكيانات',
      subtitle: 'تحليل ذكي لمحفظة المشاريع، البحث الفوري في سجلات الجودة، وإعداد مسودات WIR و MIR والمهام الثنائية اللغة مباشرةً.',
      badge: 'متصل ببيانات مساحة العمل',
      scopeAll: 'كافة مشاريع المحفظة',
      clearChat: 'محادثة جديدة',
      inputPlaceholder: 'اسأل عن مخاطر المشاريع، الفحوصات المعلقة، تأخيرات المسار الحرج، أو اطلب إعداد طلب WIR أو MIR أو مهمة جديدة...',
      send: 'إرسال',
      thinking: 'جاري تحليل مساحة العمل وتشغيل أدوات الوكيل...',
      toolsUsed: 'سجل تنفيذ أدوات الوكيل',
      proposedActionsTitle: 'إجراء مقترح للحفظ في مساحة العمل',
      executeAction: 'تأكيد وحفظ في المنصة',
      executingAction: 'جاري الحفظ...',
      executedBadge: 'تم الحفظ في المنصة',
      openSection: 'فتح القسم',
      permissionBlocked: 'الصلاحية غير متوفرة',
      emptyTitle: 'جاهز لمساعدتك في إدارة العمليات الهندسية',
      emptyDesc: 'استعلم عن حالة المشاريع، طلبات الفحص، الاعتمادات، والمهام—أو وجّه الوكيل لإعداد طلبات WIR و MIR ومهام ميدانية ثنائية اللغة.',
      quickPromptsTitle: 'مهام وسير عمل مقترحة',
      contextBadgeProjects: 'المشاريع',
      contextBadgePending: 'مراجعات معلقة',
      contextBadgeTasks: 'مهام مفتوحة',
      quickPrompts: [
        {
          label: 'ملخص مخاطر المحفظة والتأخيرات',
          prompt: 'قدّم لي ملخصاً تنفيذياً عن تقدم المشاريع، المشاريع المعرضة للتأخير، المعالم المتأخرة، والمهام المتوقفة.',
        },
        {
          label: 'تدقيق الاعتمادات والفحوصات المعلقة',
          prompt: 'ابحث في جميع طلبات WIR و MIR واعتمادات المواد والمخططات التي لا تزال قيد المراجعة أو تحتاج تعديلاً، ورتبها حسب الأولوية.',
        },
        {
          label: 'إعداد طلب فحص أعمال (WIR)',
          prompt: 'أعدّ مسودة طلب فحص أعمال (WIR) إنشائي لفحص العزل المائي وحديد التسليح للأساسات في المنطقة B اليوم.',
        },
        {
          label: 'إنشاء مهمة متابعة عاجلة',
          prompt: 'تحقق من البنود المتوقفة أو المتأخرة وأنشئ مهمة متابعة عالية الأولوية للمهندس المقيم.',
        },
      ],
    },
    notifications: {
      topBarBtn: 'التنبيهات',
      modalTitle: 'تنبيهات إسناد المهام — واتساب',
      modalSubtitle: 'تابع إشعارات المهام المسندة إليك واضبط رقم واتساب لاستقبال التحديثات.',
      tabAlerts: 'سجل التنبيهات',
      tabBroadcast: 'تنبيهات واتساب',
      tabPreferences: 'إعدادات واتساب',
      filterMine: 'المسندة إليّ',
      filterAll: 'كافة التنبيهات',
      unreadLabel: 'غير مقروء',
      markRead: 'تحديد كمقروء',
      markedRead: 'تمت القراءة',
      openTask: 'فتح المهمة',
      sendWhatsapp: 'إرسال عبر واتساب',
      sendEmail: 'إرسال عبر البريد',
      assignedTo: 'مسندة إلى',
      assignedBy: 'أُسندت بواسطة',
      recipientsCountSuffix: 'مستلمين',
      noAlertsTitle: 'لا توجد تنبيهات إسناد مهام بعد',
      noAlertsDesc: 'عند إسناد أي مهمة لأحد أعضاء الفريق ستظهر تفاصيل الإشعار وخيار واتساب هنا.',
      statusSent: 'تم الإرسال تلقائياً',
      statusReadyLink: 'جاهز للإرسال الفوري',
      statusDisabled: 'معطّل',
      statusFailed: 'أعد المحاولة بالرابط',
      prefsTitle: 'قناة تنبيه واتساب الشخصية',
      prefsSubtitle: 'حدد رقم الواتساب لاستقبال الإشعارات عند إسناد مهمة جديدة إليك في كيانات الأولى.',
      fieldEmail: 'البريد الإلكتروني للتنبيهات',
      fieldWhatsapp: 'رقم الواتساب (مع رمز الدولة)',
      whatsappHint: 'أدخل رمز الدولة بدون مسافات (مثال: +966501234567).',
      toggleEmail: 'استلام تحديث عبر البريد الإلكتروني عند إسناد مهمة لي',
      toggleWhatsapp: 'استلام تحديث عبر واتساب عند إسناد مهمة لي',
      savePrefs: 'حفظ إعدادات التنبيه',
      savingPrefs: 'جاري الحفظ...',
      savedPrefsBanner: 'تم حفظ إعدادات تنبيهات واتساب بنجاح.',
      gatewayStatusTitle: 'وضع الإرسال',
      gatewayAutoActive: 'الإرسال التلقائي الخلفي عبر واتساب مفعّل.',
      gatewayQuickLinkMode: 'التنبيه داخل المنصة مع زر الإرسال الفوري عبر واتساب مفعّل.',
      toastAssignedTitle: 'تم إسناد المهمة وتجهيز التنبيه',
      toastBroadcastTitle: 'تم تجهيز التحديث البريدي للجميع',
      toastSentChannels: 'تم تسجيل إشعار لـ',
      toastDismiss: 'إغلاق',
      broadcastTitle: 'إرسال تحديث عبر البريد الإلكتروني لجميع العناوين المحددة',
      broadcastSubtitle: 'اختر العناوين المسجلة في دليل الفريق أو أضف عناوين بريد جديدة لإرسال تحديث موحد للجميع دفعة واحدة.',
      selectAllRecipients: 'تحديد الكل',
      clearRecipients: 'إلغاء الكل',
      selectedRecipientsCount: 'بريد محدد',
      directoryEmailsLabel: 'عناوين البريد المسجلة للفريق',
      customEmailsLabel: 'عناوين بريد إضافية (مفصولة بفاصلة أو سطر جديد)',
      customEmailsPlaceholder: 'eng1@company.com, eng2@company.com',
      broadcastProjectLabel: 'المشروع / النطاق',
      allPortfolioOption: 'كافة مشاريع المحفظة',
      broadcastSubjectLabel: 'عنوان الرسالة (الموضوع)',
      broadcastDefaultSubject: 'تحديث سير العمل والمشاريع — كيانات الأولى',
      broadcastMessageLabel: 'نص التحديث البريدي',
      broadcastMessagePlaceholder: 'اكتب تحديث المشروع، حالة فحوصات WIR/MIR، أو المهام المطلوبة لإرسالها للجميع...',
      insertPortfolioSummaryBtn: 'إدراج ملخص المحفظة المباشر',
      sendBroadcastBtn: 'إرسال التحديث بالبريد للجميع',
      sendingBroadcastBtn: 'جاري الإرسال...',
      broadcastNoEmailsError: 'يرجى تحديد أو إدخال عنوان بريد إلكتروني صحيح واحد على الأقل.',
      broadcastMissingContentError: 'يرجى كتابة موضوع الرسالة ونص التحديث.',
      broadcastSentSuccess: 'تم إرسال التحديث البريدي تلقائياً إلى جميع المستلمين المحددين:',
      broadcastReadyLink: 'تم تسجيل التحديث. افتح تطبيق البريد لإرساله مباشرة إلى جميع المستلمين المحددين:',
      broadcastFailedNotice: 'تعذر الإرسال التلقائي الصامت؛ استخدم زر الإرسال الفوري لجميع المستلمين أدناه:',
      openEmailClientAll: 'فتح البريد للإرسال للجميع',
      gmailReadyBadge: 'Gmail متصل',
      gmailNotConnectedBadge: 'Gmail غير متصل',
      connectGmailBtn: 'ربط حساب Google Gmail',
      sendViaGmailBtn: 'إرسال عبر Gmail',
      gmailConfirmTitle: 'تأكيد وإرسال البريد عبر Gmail',
      gmailConfirmSubtitle: 'راجع المستلمين وعنوان الرسالة والنص قبل الإرسال مباشرةً من حساب Google Gmail الخاص بك.',
      gmailSenderLabel: 'الإرسال من حساب (Gmail)',
      gmailRecipientsLabel: 'المستلمون (To)',
      gmailConfirmSendBtn: 'تأكيد والإرسال عبر Gmail',
      gmailConnectAndSendBtn: 'ربط Gmail والإرسال',
      gmailSendingBtn: 'جاري الإرسال عبر Gmail...',
      gmailSentBanner: 'تم إرسال البريد الإلكتروني مباشرة عبر حساب Gmail الخاص بك.',
      gmailConnectHint: 'قم بربط حساب Google Gmail لإرسال رسائل البريد الإلكتروني الفعلية مباشرة من داخل المنصة.',
      toastGmailSentTitle: 'تم إرسال البريد عبر Gmail',
      notifyProjectAssignmentEmail: 'إرسال إشعار تعيين بالبريد',
    },
    pwa: {
      installBtn: 'تثبيت التطبيق',
      installShort: 'تثبيت',
      modalTitle: 'تثبيت تطبيق كيانات الأولى',
      modalSubtitle: 'شغّل منصة كيانات مباشرة من شاشة الجوال الرئيسية أو سطح المكتب مع دعم العمل دون اتصال.',
      iosTitle: 'آيفون / آيباد (متصفح Safari)',
      iosStep1: 'اضغط على أيقونة المشاركة (Share) في شريط أدوات Safari.',
      iosStep2: 'مرر للأسفل واختر "إضافة إلى الصفحة الرئيسية" (Add to Home Screen).',
      desktopTitle: 'أندرويد / Chrome / Edge للكمبيوتر',
      desktopStep1: 'اضغط على أيقونة التثبيت في شريط العنوان أو قائمة المتصفح (⋮).',
      desktopStep2: 'اختر "تثبيت التطبيق" (Install Kayanat Al Ola Co.) أو "إضافة للشاشة الرئيسية".',
      iframeHint: 'إذا كنت تستخدم المعاينة المدمجة، انسخ رابط التطبيق وافتحه مباشرة في المتصفح لتفعيله كتطبيق مستقل.',
      copyLinkBtn: 'نسخ رابط التطبيق',
      copiedLink: 'تم نسخ الرابط',
      offlineBanner: 'وضع عدم الاتصال — يتم عرض البيانات المحفوظة مؤقتاً.',
    },
  },
};
