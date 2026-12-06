import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  try {
    const raw = fs.readFileSync(
      path.resolve(__dirname, 'firebase-applet-config.json'),
      'utf8'
    );
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return {};
  }
}

const firebaseConfig = loadFirebaseConfig();

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  isVerifiedAccount: boolean;
}

async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseUser | null> {
  if (!idToken || !firebaseConfig.apiKey) {
    return null;
  }
  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
      firebaseConfig.apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!resp.ok) {
    return null;
  }
  const data = (await resp.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      displayName?: string;
      emailVerified?: boolean;
      disabled?: boolean;
      providerUserInfo?: Array<{
        providerId?: string;
        email?: string;
      }>;
    }>;
  };
  const user = data.users?.[0];
  if (!user || !user.localId || user.disabled) {
    return null;
  }
  const resolvedEmail =
    (user.email || '').trim() ||
    (user.providerUserInfo?.find((p) => (p.email || '').trim())?.email || '').trim();
  const isMicrosoftAuth = Boolean(
    user.providerUserInfo?.some((p) => p.providerId === 'microsoft.com')
  );
  const emailVerified = Boolean(user.emailVerified);
  return {
    uid: user.localId,
    email: resolvedEmail,
    displayName: user.displayName || resolvedEmail || 'Engineer',
    emailVerified,
    isVerifiedAccount: emailVerified || (isMicrosoftAuth && Boolean(resolvedEmail)),
  };
}

interface CompactProject {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  client: string;
  location: string;
  manager: string;
  startDate: string;
  endDate: string;
  budgetSar: number;
  progress: number;
  status: string;
  activeWirs: number;
  openSubmittals: number;
}

interface CompactMilestone {
  id: string;
  projectId: string;
  wbsCode: string;
  titleEn: string;
  titleAr: string;
  startDate: string;
  endDate: string;
  progress: number;
  isCritical: boolean;
  status: string;
}

interface CompactTask {
  id: string;
  code: string;
  projectId: string;
  titleEn: string;
  titleAr: string;
  discipline: string;
  assignee: string;
  dueDate: string;
  priority: string;
  status: string;
}

interface CompactWir {
  id: string;
  refNo: string;
  projectId: string;
  titleEn: string;
  titleAr: string;
  discipline: string;
  zone: string;
  inspector: string;
  inspectionDate: string;
  status: string;
}

interface CompactMir {
  id: string;
  refNo: string;
  projectId: string;
  materialEn: string;
  materialAr: string;
  supplier: string;
  batchNo: string;
  quantity: string;
  receivedDate: string;
  status: string;
}

interface CompactSubmittal {
  id: string;
  refNo: string;
  projectId: string;
  titleEn: string;
  titleAr: string;
  csiDivision: string;
  revision: string;
  status: string;
}

interface CompactDrawing {
  id: string;
  drawingNo: string;
  projectId: string;
  titleEn: string;
  titleAr: string;
  discipline: string;
  stage: string;
  revision: string;
  status: string;
}

interface CompactDocument {
  id: string;
  docNo: string;
  projectId: string;
  titleEn: string;
  titleAr: string;
  category: string;
  revision: string;
  updatedDate: string;
}

interface CompactPermissions {
  canCreateProjects: boolean;
  canApproveRegisters: boolean;
  canManageTasks: boolean;
  canUploadDocuments: boolean;
  canPostNotes: boolean;
  canViewActivityLog?: boolean;
}

interface WorkspaceContextPayload {
  focusedProjectId?: string;
  engineerName?: string;
  pmsRole?: string;
  isAdmin?: boolean;
  permissions: CompactPermissions;
  projects: CompactProject[];
  milestones: CompactMilestone[];
  tasks: CompactTask[];
  wirs: CompactWir[];
  mirs: CompactMir[];
  submittals: CompactSubmittal[];
  drawings: CompactDrawing[];
  documents: CompactDocument[];
}

interface IncomingChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AgentToolStep {
  id: string;
  toolName: string;
  labelEn: string;
  labelAr: string;
  status: 'completed' | 'queued' | 'denied';
  detail: string;
}

interface AgentProposedAction {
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
}

const VALID_DISCIPLINES = new Set([
  'civil',
  'structural',
  'mep',
  'architectural',
  'hse',
]);

const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);

const VALID_TASK_STATUSES = new Set([
  'pending',
  'in_progress',
  'completed',
  'blocked',
]);

const VALID_NAV_SECTIONS = new Set([
  'dashboard',
  'projects',
  'schedule',
  'tasks',
  'wir',
  'mir',
  'submittals',
  'drawings',
  'documents',
  'reports',
  'users',
  'audit',
]);

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function validateDateStr(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function getPortfolioSummary(ctx: WorkspaceContextPayload, projectId?: string) {
  const projects = projectId
    ? ctx.projects.filter((p) => p.id === projectId || p.code === projectId)
    : ctx.projects;
  const projectIds = new Set(projects.map((p) => p.id));
  const filterByProject = <T extends { projectId: string }>(arr: T[]) =>
    projectId ? arr.filter((item) => projectIds.has(item.projectId)) : arr;

  const milestones = filterByProject(ctx.milestones);
  const tasks = filterByProject(ctx.tasks);
  const wirs = filterByProject(ctx.wirs);
  const mirs = filterByProject(ctx.mirs);
  const submittals = filterByProject(ctx.submittals);
  const drawings = filterByProject(ctx.drawings);

  const avgProgress =
    projects.length > 0
      ? Math.round(
          projects.reduce((sum, p) => sum + (Number(p.progress) || 0), 0) /
            projects.length
        )
      : 0;

  const totalBudgetSar = projects.reduce(
    (sum, p) => sum + (Number(p.budgetSar) || 0),
    0
  );

  const approvedWirs = wirs.filter(
    (w) => w.status === 'approved' || w.status === 'approved_comments'
  ).length;
  const wirApprovalRate =
    wirs.length > 0 ? Math.round((approvedWirs / wirs.length) * 100) : 0;

  return {
    scope: projectId ? 'filtered_project' : 'full_portfolio',
    projectCount: projects.length,
    activeProjects: projects.filter((p) => p.status === 'active').length,
    atRiskProjects: projects.filter((p) => p.status === 'at_risk').length,
    planningProjects: projects.filter((p) => p.status === 'planning').length,
    completedProjects: projects.filter((p) => p.status === 'completed').length,
    averageProgressPercent: avgProgress,
    totalBudgetSar,
    wirApprovalRatePercent: wirApprovalRate,
    pendingReviews: {
      wirsUnderReview: wirs.filter((w) => w.status === 'under_review').length,
      mirsUnderReview: mirs.filter((m) => m.status === 'under_review').length,
      submittalsPendingOrRevise: submittals.filter(
        (s) => s.status === 'under_review' || s.status === 'revise_resubmit'
      ).length,
      drawingsPendingOrRevise: drawings.filter(
        (d) => d.status === 'under_review' || d.status === 'revise_resubmit'
      ).length,
    },
    tasksSummary: {
      total: tasks.length,
      inProgress: tasks.filter((t) => t.status === 'in_progress').length,
      pending: tasks.filter((t) => t.status === 'pending').length,
      blocked: tasks.filter((t) => t.status === 'blocked').length,
      completed: tasks.filter((t) => t.status === 'completed').length,
      highPriorityOpen: tasks.filter(
        (t) => t.priority === 'high' && t.status !== 'completed'
      ).length,
    },
    scheduleSummary: {
      totalMilestones: milestones.length,
      criticalMilestones: milestones.filter((m) => m.isCritical).length,
      delayedMilestones: milestones.filter((m) => m.status === 'delayed').length,
    },
    projects: projects.map((p) => ({
      id: p.id,
      code: p.code,
      nameEn: p.nameEn,
      nameAr: p.nameAr,
      status: p.status,
      progress: p.progress,
      endDate: p.endDate,
      budgetSar: p.budgetSar,
      manager: p.manager,
    })),
  };
}

function searchEngineeringRecords(
  ctx: WorkspaceContextPayload,
  args: Record<string, unknown>
) {
  const queryStr = clampStr(args.query, 120).toLowerCase();
  const recordType = clampStr(args.recordType, 30, 'all');
  const projectFilter = clampStr(args.projectId, 80);
  const statusFilter = clampStr(args.status, 40).toLowerCase();
  const disciplineFilter = clampStr(args.discipline, 40).toLowerCase();

  let resolvedProjectId = projectFilter;
  if (projectFilter) {
    const matched = ctx.projects.find(
      (p) =>
        p.id === projectFilter ||
        p.code.toLowerCase() === projectFilter.toLowerCase()
    );
    if (matched) resolvedProjectId = matched.id;
  }

  const matchesBase = (
    projectId: string,
    status: string,
    discipline: string | undefined,
    haystackParts: string[]
  ) => {
    if (resolvedProjectId && projectId !== resolvedProjectId) return false;
    if (statusFilter && status.toLowerCase() !== statusFilter) return false;
    if (
      disciplineFilter &&
      (!discipline || discipline.toLowerCase() !== disciplineFilter)
    ) {
      return false;
    }
    if (!queryStr) return true;
    const joined = haystackParts.join(' ').toLowerCase();
    return joined.includes(queryStr);
  };

  const results: Array<Record<string, unknown>> = [];

  if (recordType === 'all' || recordType === 'wir') {
    for (const w of ctx.wirs) {
      if (
        matchesBase(w.projectId, w.status, w.discipline, [
          w.refNo,
          w.titleEn,
          w.titleAr,
          w.zone,
          w.inspector,
        ])
      ) {
        results.push({ type: 'wir', ...w });
      }
    }
  }
  if (recordType === 'all' || recordType === 'mir') {
    for (const m of ctx.mirs) {
      if (
        matchesBase(m.projectId, m.status, undefined, [
          m.refNo,
          m.materialEn,
          m.materialAr,
          m.supplier,
          m.batchNo,
        ])
      ) {
        results.push({ type: 'mir', ...m });
      }
    }
  }
  if (recordType === 'all' || recordType === 'submittal') {
    for (const s of ctx.submittals) {
      if (
        matchesBase(s.projectId, s.status, undefined, [
          s.refNo,
          s.titleEn,
          s.titleAr,
          s.csiDivision,
        ])
      ) {
        results.push({ type: 'submittal', ...s });
      }
    }
  }
  if (recordType === 'all' || recordType === 'drawing') {
    for (const d of ctx.drawings) {
      if (
        matchesBase(d.projectId, d.status, d.discipline, [
          d.drawingNo,
          d.titleEn,
          d.titleAr,
          d.stage,
        ])
      ) {
        results.push({ type: 'drawing', ...d });
      }
    }
  }
  if (recordType === 'all' || recordType === 'task') {
    for (const t of ctx.tasks) {
      if (
        matchesBase(t.projectId, t.status, t.discipline, [
          t.code,
          t.titleEn,
          t.titleAr,
          t.assignee,
        ])
      ) {
        results.push({ type: 'task', ...t });
      }
    }
  }
  if (recordType === 'all' || recordType === 'milestone') {
    for (const ms of ctx.milestones) {
      if (
        matchesBase(ms.projectId, ms.status, undefined, [
          ms.wbsCode,
          ms.titleEn,
          ms.titleAr,
        ])
      ) {
        results.push({ type: 'milestone', ...ms });
      }
    }
  }
  if (recordType === 'all' || recordType === 'document') {
    for (const docItem of ctx.documents) {
      if (
        matchesBase(docItem.projectId, docItem.category, undefined, [
          docItem.docNo,
          docItem.titleEn,
          docItem.titleAr,
          docItem.category,
        ])
      ) {
        results.push({ type: 'document', ...docItem });
      }
    }
  }

  return {
    totalMatches: results.length,
    records: results.slice(0, 25),
  };
}

const agentFunctionDeclarations: FunctionDeclaration[] = [
  {
    name: 'get_portfolio_summary',
    description:
      'Retrieve live aggregated metrics across the entire Kayanat Al Ola Co. portfolio or a specific project, including progress, budgets, WIR approval rate, pending reviews, tasks, and critical/delayed milestones.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectId: {
          type: Type.STRING,
          description:
            'Optional project ID or project code (e.g. KYN-2026-01) to scope the summary to one project.',
        },
      },
    },
  },
  {
    name: 'search_engineering_records',
    description:
      'Search across WIRs, MIRs, Material Submittals, Drawings, Tasks, Schedule Milestones, and Controlled Documents by keyword, project, status, or discipline.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Keyword, reference code, or person name to search for.',
        },
        recordType: {
          type: Type.STRING,
          description:
            'Filter type: all, wir, mir, submittal, drawing, task, milestone, or document.',
        },
        projectId: {
          type: Type.STRING,
          description: 'Optional project ID or project code.',
        },
        status: {
          type: Type.STRING,
          description:
            'Optional status filter (e.g. under_review, revise_resubmit, rejected, approved, blocked, delayed, pending, in_progress).',
        },
        discipline: {
          type: Type.STRING,
          description:
            'Optional discipline: civil, structural, mep, architectural, or hse.',
        },
      },
    },
  },
  {
    name: 'create_work_task',
    description:
      'Draft a new bilingual engineering or site task to be saved in Kayanat Al Ola Co..',
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectId: {
          type: Type.STRING,
          description: 'Target project ID or project code.',
        },
        titleEn: {
          type: Type.STRING,
          description: 'Clear English task title.',
        },
        titleAr: {
          type: Type.STRING,
          description: 'Clear Arabic translation of the task title.',
        },
        discipline: {
          type: Type.STRING,
          description: 'One of: civil, structural, mep, architectural, hse.',
        },
        assignee: {
          type: Type.STRING,
          description: 'Assigned engineer or team role name.',
        },
        dueDate: {
          type: Type.STRING,
          description: 'Target due date in YYYY-MM-DD format.',
        },
        priority: {
          type: Type.STRING,
          description: 'One of: high, medium, low.',
        },
      },
      required: ['projectId', 'titleEn', 'titleAr', 'discipline', 'priority'],
    },
  },
  {
    name: 'submit_wir',
    description:
      'Draft a bilingual Work Inspection Request (WIR) for field QA/QC inspection.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectId: {
          type: Type.STRING,
          description: 'Target project ID or project code.',
        },
        titleEn: {
          type: Type.STRING,
          description: 'English inspection scope description.',
        },
        titleAr: {
          type: Type.STRING,
          description: 'Arabic inspection scope description.',
        },
        discipline: {
          type: Type.STRING,
          description: 'One of: civil, structural, mep, architectural, hse.',
        },
        zoneEn: {
          type: Type.STRING,
          description: 'Building / Zone / Level in English.',
        },
        zoneAr: {
          type: Type.STRING,
          description: 'Building / Zone / Level in Arabic.',
        },
        inspector: {
          type: Type.STRING,
          description: 'QA/QC inspector name.',
        },
        inspectionDate: {
          type: Type.STRING,
          description: 'Scheduled inspection date in YYYY-MM-DD format.',
        },
        remarksEn: {
          type: Type.STRING,
          description: 'Technical inspection remarks in English.',
        },
        remarksAr: {
          type: Type.STRING,
          description: 'Technical inspection remarks in Arabic.',
        },
      },
      required: ['projectId', 'titleEn', 'titleAr', 'discipline', 'zoneEn'],
    },
  },
  {
    name: 'submit_mir',
    description:
      'Draft a bilingual Material Inspection Request (MIR) for delivered site materials.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectId: {
          type: Type.STRING,
          description: 'Target project ID or project code.',
        },
        materialEn: {
          type: Type.STRING,
          description: 'English material description.',
        },
        materialAr: {
          type: Type.STRING,
          description: 'Arabic material description.',
        },
        supplier: {
          type: Type.STRING,
          description: 'Supplier / vendor name.',
        },
        batchNo: {
          type: Type.STRING,
          description: 'Delivery note or batch number.',
        },
        quantityEn: {
          type: Type.STRING,
          description: 'Delivered quantity with unit in English.',
        },
        quantityAr: {
          type: Type.STRING,
          description: 'Delivered quantity with unit in Arabic.',
        },
        inspector: {
          type: Type.STRING,
          description: 'QA/QC inspector name.',
        },
        remarksEn: {
          type: Type.STRING,
          description: 'Material verification remarks in English.',
        },
      },
      required: ['projectId', 'materialEn', 'materialAr', 'supplier'],
    },
  },
  {
    name: 'update_task_status',
    description:
      'Propose updating an existing work task status (pending, in_progress, completed, blocked).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskIdOrCode: {
          type: Type.STRING,
          description: 'Task ID or task code (e.g. TSK-101).',
        },
        nextStatus: {
          type: Type.STRING,
          description: 'One of: pending, in_progress, completed, blocked.',
        },
      },
      required: ['taskIdOrCode', 'nextStatus'],
    },
  },
  {
    name: 'navigate_workspace',
    description:
      'Offer a direct navigation shortcut to a specific Kayanat Al Ola Co. module.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        section: {
          type: Type.STRING,
          description:
            'One of: dashboard, projects, schedule, tasks, wir, mir, submittals, drawings, documents, reports, users, audit.',
        },
      },
      required: ['section'],
    },
  },
];

function resolveProject(
  ctx: WorkspaceContextPayload,
  rawIdOrCode: unknown
): CompactProject | undefined {
  const key = clampStr(rawIdOrCode, 100).toLowerCase();
  if (!key) {
    return ctx.focusedProjectId
      ? ctx.projects.find((p) => p.id === ctx.focusedProjectId)
      : ctx.projects[0];
  }
  return (
    ctx.projects.find(
      (p) => p.id.toLowerCase() === key || p.code.toLowerCase() === key
    ) || ctx.projects[0]
  );
}

function resolveProjectId(
  ctx: WorkspaceContextPayload,
  rawIdOrCode: unknown
): string {
  return resolveProject(ctx, rawIdOrCode)?.id || ctx.projects[0]?.id || '';
}

function buildSystemInstruction(
  ctx: WorkspaceContextPayload,
  lang: 'en' | 'ar',
  verifiedUser: VerifiedFirebaseUser
): string {
  const todayIso = new Date().toISOString().slice(0, 10);
  const projectListSummary = ctx.projects
    .slice(0, 20)
    .map(
      (p) =>
        `- ${p.code} (id="${p.id}"): ${p.nameEn} / ${p.nameAr} | status=${p.status} | progress=${p.progress}% | end=${p.endDate}`
    )
    .join('\n');

  return [
    `You are the Kayanat Engineering AI Agent inside Kayanat Al Ola Co. (Kayanat Al Ola For Projects, Saudi construction & engineering project management).`,
    `Current date: ${todayIso}.`,
    `Active engineer: ${ctx.engineerName || verifiedUser.displayName} (${verifiedUser.email}), role=${ctx.pmsRole || 'engineer'}, isAdmin=${Boolean(ctx.isAdmin)}.`,
    `Preferred UI language: ${lang === 'ar' ? 'Arabic (العربية)' : 'English'}. Reply in the language the user writes in (default to ${lang === 'ar' ? 'Arabic' : 'English'}).`,
    `User permissions: canManageTasks=${ctx.permissions.canManageTasks}, canApproveRegisters=${ctx.permissions.canApproveRegisters}, canCreateProjects=${ctx.permissions.canCreateProjects}, canUploadDocuments=${ctx.permissions.canUploadDocuments}.`,
    ctx.focusedProjectId
      ? `Focused project ID: ${ctx.focusedProjectId}`
      : `Scope: Full company portfolio (${ctx.projects.length} projects).`,
    `Projects in workspace:\n${projectListSummary || '(No projects yet)'}`,
    `Guidelines:`,
    `1. Always ground answers strictly in live workspace data using get_portfolio_summary and search_engineering_records before citing metrics, references (WIR/MIR/Submittal/Drawing/Task codes), or project statuses.`,
    `2. When the user asks to create a task, WIR, or MIR, or update a task status, call the matching tool (create_work_task, submit_wir, submit_mir, update_task_status) with accurate bilingual English and Arabic fields and the exact projectId.`,
    `3. Write responses clearly for construction project directors, QA/QC managers, and site engineers using concise bullet points and exact reference codes.`,
    `4. Never fabricate reference numbers or project data that is not present in tool results.`,
  ].join('\n');
}

function sanitizeWorkspaceContext(raw: unknown): WorkspaceContextPayload {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    unknown
  >;
  const permsObj = (
    obj.permissions && typeof obj.permissions === 'object' ? obj.permissions : {}
  ) as Record<string, unknown>;

  const sliceArr = <T>(val: unknown, max = 120): T[] =>
    Array.isArray(val) ? (val.slice(0, max) as T[]) : [];

  return {
    focusedProjectId: clampStr(obj.focusedProjectId, 100) || undefined,
    engineerName: clampStr(obj.engineerName, 120) || undefined,
    pmsRole: clampStr(obj.pmsRole, 60) || undefined,
    isAdmin: Boolean(obj.isAdmin),
    permissions: {
      canCreateProjects: Boolean(permsObj.canCreateProjects),
      canApproveRegisters: Boolean(permsObj.canApproveRegisters),
      canManageTasks: Boolean(permsObj.canManageTasks),
      canUploadDocuments: Boolean(permsObj.canUploadDocuments),
      canPostNotes: Boolean(permsObj.canPostNotes),
      canViewActivityLog: Boolean(permsObj.canViewActivityLog),
    },
    projects: sliceArr<CompactProject>(obj.projects, 50),
    milestones: sliceArr<CompactMilestone>(obj.milestones, 150),
    tasks: sliceArr<CompactTask>(obj.tasks, 150),
    wirs: sliceArr<CompactWir>(obj.wirs, 150),
    mirs: sliceArr<CompactMir>(obj.mirs, 150),
    submittals: sliceArr<CompactSubmittal>(obj.submittals, 150),
    drawings: sliceArr<CompactDrawing>(obj.drawings, 150),
    documents: sliceArr<CompactDocument>(obj.documents, 100),
  };
}

function extractErrorDetails(err: unknown): {
  status: number;
  message: string;
} {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (
    rawMessage.includes('403') ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID')
  ) {
    return {
      status: 403,
      message:
        'Gemini API authorization failed. Please verify the GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'AI request quota exceeded (429). Please retry in a moment or check your billing quota in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('404') || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Requested AI model could not be found: ${rawMessage}`,
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Unexpected error calling AI agent.',
  };
}

function normalizeWhatsappDigits(raw: string): string {
  let digits = raw.trim().replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length < 7 || digits.length > 15) return '';
  return digits;
}

function getSafeAppUrl(): string {
  const raw = (process.env.APP_URL || '').trim();
  if (!raw || raw === 'MY_APP_URL') return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

async function createAppServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/notifications/status', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const verifiedUser = await verifyFirebaseIdToken(token);
    if (!verifiedUser || !verifiedUser.isVerifiedAccount) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const whatsappConfigured = Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
        process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
    );

    res.json({
      whatsappConfigured,
    });
  });

  app.post('/api/notifications/task-assigned', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const verifiedUser = await verifyFirebaseIdToken(token);
    if (!verifiedUser || !verifiedUser.isVerifiedAccount) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      lang?: unknown;
      taskCode?: unknown;
      taskTitle?: unknown;
      projectCode?: unknown;
      priority?: unknown;
      dueDate?: unknown;
      assigneeName?: unknown;
      assigneeWhatsapp?: unknown;
      notifyWhatsapp?: unknown;
    };

    const lang = body.lang === 'ar' ? 'ar' : 'en';
    const taskCode = clampStr(body.taskCode, 40, 'TSK');
    const taskTitle = clampStr(body.taskTitle, 240, 'Engineering Task');
    const projectCode = clampStr(body.projectCode, 40, 'KYN');
    const priority =
      body.priority === 'high' || body.priority === 'low' ? body.priority : 'medium';
    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.dueDate || ''))
      ? String(body.dueDate)
      : new Date().toISOString().slice(0, 10);
    const assigneeName = clampStr(body.assigneeName, 150, 'Engineer');
    const whatsappDigits = normalizeWhatsappDigits(
      clampStr(body.assigneeWhatsapp, 30, '')
    );
    const notifyWhatsapp = Boolean(body.notifyWhatsapp) && Boolean(whatsappDigits);
    const assignedByName = clampStr(verifiedUser.displayName || verifiedUser.email, 150, 'Kayanat Al Ola Co.');
    const safeAppUrl = getSafeAppUrl();

    const priorityLabel =
      lang === 'ar'
        ? priority === 'high'
          ? 'عالية'
          : priority === 'low'
          ? 'منخفضة'
          : 'متوسطة'
        : priority === 'high'
        ? 'High'
        : priority === 'low'
        ? 'Low'
        : 'Medium';

    const plainText =
      lang === 'ar'
        ? [
            `السلام عليكم ${assigneeName} وفريق العمل،`,
            ``,
            `تم تسجيل / إسناد مهمة هندسية جديدة في منصة كيانات الأولى للمشاريع:`,
            `• رمز المهمة: ${taskCode}`,
            `• العنوان: ${taskTitle}`,
            `• المشروع: ${projectCode}`,
            `• المكلف بالمهمة: ${assigneeName}`,
            `• الأولوية: ${priorityLabel}`,
            `• تاريخ الاستحقاق: ${dueDate}`,
            `• أُسندت بواسطة: ${assignedByName}`,
            ...(safeAppUrl ? ['', `فتح المنصة: ${safeAppUrl}`] : []),
          ].join('\n')
        : [
            `Hello ${assigneeName} & Team,`,
            ``,
            `A new engineering task has been assigned in Kayanat Al Ola PMS:`,
            `• Task Code: ${taskCode}`,
            `• Title: ${taskTitle}`,
            `• Project: ${projectCode}`,
            `• Assigned To: ${assigneeName}`,
            `• Priority: ${priorityLabel}`,
            `• Due Date: ${dueDate}`,
            `• Assigned By: ${assignedByName}`,
            ...(safeAppUrl ? ['', `Open Workspace: ${safeAppUrl}`] : []),
          ].join('\n');

    const waLink = whatsappDigits
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(plainText)}`
      : null;

    let whatsappDeliveryStatus: 'sent' | 'ready_link' | 'disabled' | 'failed' = notifyWhatsapp
      ? 'ready_link'
      : 'disabled';

    const waToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
    const waPhoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
    if (notifyWhatsapp && waToken && /^\d{5,30}$/.test(waPhoneId)) {
      try {
        const waResp = await fetch(
          `https://graph.facebook.com/v20.0/${waPhoneId}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${waToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              recipient_type: 'individual',
              to: whatsappDigits,
              type: 'text',
              text: { preview_url: false, body: plainText },
            }),
          }
        );
        whatsappDeliveryStatus = waResp.ok ? 'sent' : 'failed';
      } catch {
        whatsappDeliveryStatus = 'failed';
      }
    }

    res.json({
      whatsappDeliveryStatus,
      waLink,
      whatsappConfigured: Boolean(waToken && /^\d{5,30}$/.test(waPhoneId)),
    });
  });

  app.post('/api/agent/chat', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

    const verifiedUser = await verifyFirebaseIdToken(token);
    if (!verifiedUser) {
      res.status(401).json({
        error: 'Authentication required. Please sign in to use the AI Agent.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error:
          'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      messages?: unknown;
      lang?: unknown;
      workspaceContext?: unknown;
    };

    const lang: 'en' | 'ar' = body.lang === 'ar' ? 'ar' : 'en';
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Messages array is required.' });
      return;
    }

    const incomingMessages: IncomingChatMessage[] = [];
    for (const item of body.messages.slice(-16)) {
      if (!item || typeof item !== 'object') continue;
      const msg = item as { role?: unknown; content?: unknown };
      const role = msg.role === 'assistant' ? 'assistant' : 'user';
      const content = clampStr(msg.content, 4000);
      if (content) {
        incomingMessages.push({ role, content });
      }
    }

    if (incomingMessages.length === 0) {
      res.status(400).json({ error: 'At least one non-empty message is required.' });
      return;
    }

    const ctx = sanitizeWorkspaceContext(body.workspaceContext);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const contents: Content[] = incomingMessages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const toolSteps: AgentToolStep[] = [];
    const proposedActions: AgentProposedAction[] = [];

    const tools = [{ functionDeclarations: agentFunctionDeclarations }];
    const systemInstruction = buildSystemInstruction(ctx, lang, verifiedUser);

    try {
      let finalReply = '';
      const maxTurns = 4;

      for (let turn = 0; turn < maxTurns; turn += 1) {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
            tools,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });

        const candidateContent = response.candidates?.[0]?.content;
        const functionCalls = response.functionCalls;

        if (!functionCalls || functionCalls.length === 0) {
          finalReply = (response.text || '').trim();
          break;
        }

        if (candidateContent) {
          contents.push(candidateContent);
        }

        const responseParts: NonNullable<Content['parts']> = [];

        for (const call of functionCalls) {
          const callName = call.name || '';
          const args = (
            call.args && typeof call.args === 'object' ? call.args : {}
          ) as Record<string, unknown>;
          const stepId = `step_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

          if (callName === 'get_portfolio_summary') {
            const summary = getPortfolioSummary(
              ctx,
              clampStr(args.projectId, 100) || undefined
            );
            toolSteps.push({
              id: stepId,
              toolName: callName,
              labelEn: 'Analyzed live portfolio metrics',
              labelAr: 'تحليل مؤشرات محفظة المشاريع',
              status: 'completed',
              detail: `${summary.projectCount} projects · ${summary.averageProgressPercent}% avg progress`,
            });
            responseParts.push({
              functionResponse: {
                id: call.id,
                name: callName,
                response: { result: summary },
              },
            });
          } else if (callName === 'search_engineering_records') {
            const found = searchEngineeringRecords(ctx, args);
            toolSteps.push({
              id: stepId,
              toolName: callName,
              labelEn: 'Searched engineering registers',
              labelAr: 'البحث في السجلات الهندسية',
              status: 'completed',
              detail: `${found.totalMatches} matching records`,
            });
            responseParts.push({
              functionResponse: {
                id: call.id,
                name: callName,
                response: { result: found },
              },
            });
          } else if (callName === 'create_work_task') {
            const project = resolveProject(ctx, args.projectId);
            const projectId = project?.id || resolveProjectId(ctx, args.projectId);
            const rawDiscipline = clampStr(args.discipline, 30, 'civil').toLowerCase();
            const discipline = VALID_DISCIPLINES.has(rawDiscipline)
              ? rawDiscipline
              : 'civil';
            const rawPriority = clampStr(args.priority, 20, 'medium').toLowerCase();
            const priority = VALID_PRIORITIES.has(rawPriority)
              ? rawPriority
              : 'medium';
            const titleEn = clampStr(args.titleEn, 240, 'Engineering follow-up task');
            const titleAr = clampStr(args.titleAr, 240, titleEn);
            const assignee = clampStr(
              args.assignee,
              120,
              ctx.engineerName || verifiedUser.displayName
            );
            const today = new Date().toISOString().slice(0, 10);
            const dueDate = validateDateStr(args.dueDate, today);
            const hasProject = Boolean(projectId);
            const permitted =
              hasProject && Boolean(ctx.isAdmin || ctx.permissions.canManageTasks);

            proposedActions.push({
              id: stepId,
              type: 'create_work_task',
              titleEn: `Create Task: ${titleEn}`,
              titleAr: `إنشاء مهمة: ${titleAr}`,
              permitted,
              permissionReasonEn: permitted
                ? undefined
                : !hasProject
                ? 'No projects are assigned to your account yet.'
                : 'Your account needs Manage Tasks permission to save tasks.',
              permissionReasonAr: permitted
                ? undefined
                : !hasProject
                ? 'لا توجد مشاريع مخصصة لحسابك حالياً.'
                : 'يتطلب حسابك صلاحية إدارة المهام لحفظ المهمة.',
              payload: {
                projectId,
                projectCode: project?.code || projectId,
                titleEn,
                titleAr,
                discipline,
                assignee,
                dueDate,
                priority,
              },
            });
            toolSteps.push({
              id: stepId,
              toolName: callName,
              labelEn: permitted
                ? 'Drafted bilingual task action'
                : 'Task creation blocked by permissions',
              labelAr: permitted
                ? 'إعداد مسودة مهمة هندسية'
                : 'تعذر إنشاء المهمة لعدم توفر الصلاحية',
              status: permitted ? 'queued' : 'denied',
              detail: `${project?.code || projectId || 'N/A'} · ${titleEn}`,
            });
            responseParts.push({
              functionResponse: {
                id: call.id,
                name: callName,
                response: {
                  queuedForApproval: permitted,
                  permitted,
                  projectCode: project?.code || projectId,
                  titleEn,
                  titleAr,
                },
              },
            });
          } else if (callName === 'submit_wir') {
            const project = resolveProject(ctx, args.projectId);
            const projectId = project?.id || resolveProjectId(ctx, args.projectId);
            const rawDiscipline = clampStr(args.discipline, 30, 'civil').toLowerCase();
            const discipline = VALID_DISCIPLINES.has(rawDiscipline)
              ? rawDiscipline
              : 'civil';
            const titleEn = clampStr(
              args.titleEn,
              240,
              'Site quality inspection request'
            );
            const titleAr = clampStr(args.titleAr, 240, titleEn);
            const zoneEn = clampStr(args.zoneEn, 140, 'Zone A - Main Structure');
            const zoneAr = clampStr(args.zoneAr, 140, zoneEn);
            const inspector = clampStr(
              args.inspector,
              120,
              ctx.engineerName || verifiedUser.displayName
            );
            const today = new Date().toISOString().slice(0, 10);
            const inspectionDate = validateDateStr(args.inspectionDate, today);
            const remarksEn = clampStr(
              args.remarksEn,
              400,
              'Prepared via Kayanat Engineering AI Agent.'
            );
            const remarksAr = clampStr(
              args.remarksAr,
              400,
              'تم الإعداد عبر الوكيل الهندسي الذكي.'
            );
            const permitted = Boolean(projectId);

            proposedActions.push({
              id: stepId,
              type: 'submit_wir',
              titleEn: `Draft WIR: ${titleEn}`,
              titleAr: `مسودة طلب فحص (WIR): ${titleAr}`,
              permitted,
              permissionReasonEn: permitted
                ? undefined
                : 'No projects are assigned to your account yet.',
              permissionReasonAr: permitted
                ? undefined
                : 'لا توجد مشاريع مخصصة لحسابك حالياً.',
              payload: {
                projectId,
                projectCode: project?.code || projectId,
                titleEn,
                titleAr,
                discipline,
                zoneEn,
                zoneAr,
                inspector,
                inspectionDate,
                remarksEn,
                remarksAr,
              },
            });
            toolSteps.push({
              id: stepId,
              toolName: callName,
              labelEn: permitted
                ? 'Drafted Work Inspection Request (WIR)'
                : 'WIR blocked: no assigned project',
              labelAr: permitted
                ? 'إعداد مسودة طلب فحص أعمال (WIR)'
                : 'تعذر إعداد الطلب لعدم تخصيص مشروع',
              status: permitted ? 'queued' : 'denied',
              detail: `${project?.code || projectId || 'N/A'} · ${zoneEn}`,
            });
            responseParts.push({
              functionResponse: {
                id: call.id,
                name: callName,
                response: {
                  queuedForApproval: permitted,
                  permitted,
                  projectCode: project?.code || projectId,
                  titleEn,
                },
              },
            });
          } else if (callName === 'submit_mir') {
            const project = resolveProject(ctx, args.projectId);
            const projectId = project?.id || resolveProjectId(ctx, args.projectId);
            const materialEn = clampStr(args.materialEn, 240, 'Site delivered material');
            const materialAr = clampStr(args.materialAr, 240, materialEn);
            const supplier = clampStr(args.supplier, 140, 'Approved Vendor');
            const batchNo = clampStr(args.batchNo, 80, `DN-${Date.now().toString().slice(-5)}`);
            const quantityEn = clampStr(args.quantityEn, 80, '1 Lot');
            const quantityAr = clampStr(args.quantityAr, 80, quantityEn);
            const inspector = clampStr(
              args.inspector,
              120,
              ctx.engineerName || verifiedUser.displayName
            );
            const remarksEn = clampStr(
              args.remarksEn,
              400,
              'Prepared via Kayanat Engineering AI Agent.'
            );
            const permitted = Boolean(projectId);

            proposedActions.push({
              id: stepId,
              type: 'submit_mir',
              titleEn: `Draft MIR: ${materialEn}`,
              titleAr: `مسودة طلب فحص مواد (MIR): ${materialAr}`,
              permitted,
              permissionReasonEn: permitted
                ? undefined
                : 'No projects are assigned to your account yet.',
              permissionReasonAr: permitted
                ? undefined
                : 'لا توجد مشاريع مخصصة لحسابك حالياً.',
              payload: {
                projectId,
                projectCode: project?.code || projectId,
                materialEn,
                materialAr,
                supplier,
                batchNo,
                quantityEn,
                quantityAr,
                inspector,
                remarksEn,
              },
            });
            toolSteps.push({
              id: stepId,
              toolName: callName,
              labelEn: permitted
                ? 'Drafted Material Inspection Request (MIR)'
                : 'MIR blocked: no assigned project',
              labelAr: permitted
                ? 'إعداد مسودة طلب فحص مواد (MIR)'
                : 'تعذر إعداد الطلب لعدم تخصيص مشروع',
              status: permitted ? 'queued' : 'denied',
              detail: `${project?.code || projectId || 'N/A'} · ${materialEn}`,
            });
            responseParts.push({
              functionResponse: {
                id: call.id,
                name: callName,
                response: {
                  queuedForApproval: permitted,
                  permitted,
                  projectCode: project?.code || projectId,
                  materialEn,
                },
              },
            });
          } else if (callName === 'update_task_status') {
            const key = clampStr(args.taskIdOrCode, 100).toLowerCase();
            const nextStatusRaw = clampStr(args.nextStatus, 30).toLowerCase();
            const nextStatus = VALID_TASK_STATUSES.has(nextStatusRaw)
              ? nextStatusRaw
              : 'in_progress';
            const matchedTask = ctx.tasks.find(
              (t) => t.id.toLowerCase() === key || t.code.toLowerCase() === key
            );
            const isCompletedLocked =
              matchedTask?.status === 'completed' && !ctx.isAdmin;
            const permitted =
              Boolean(matchedTask) &&
              Boolean(ctx.isAdmin || ctx.permissions.canManageTasks) &&
              !isCompletedLocked;

            proposedActions.push({
              id: stepId,
              type: 'update_task_status',
              titleEn: matchedTask
                ? `Update ${matchedTask.code} → ${nextStatus}`
                : `Task "${clampStr(args.taskIdOrCode, 40)}" not found`,
              titleAr: matchedTask
                ? `تحديث حالة ${matchedTask.code} إلى ${nextStatus}`
                : `لم يتم العثور على المهمة`,
              permitted,
              permissionReasonEn: !matchedTask
                ? 'Task not found in current workspace.'
                : isCompletedLocked
                ? 'Completed tasks can only be modified by an administrator.'
                : !ctx.permissions.canManageTasks && !ctx.isAdmin
                ? 'Requires Manage Tasks permission.'
                : undefined,
              permissionReasonAr: !matchedTask
                ? 'المهمة غير موجودة في مساحة العمل.'
                : isCompletedLocked
                ? 'المهام المكتملة لا يمكن تعديلها إلا من قبل المسؤول.'
                : !ctx.permissions.canManageTasks && !ctx.isAdmin
                ? 'يتطلب صلاحية إدارة المهام.'
                : undefined,
              payload: {
                taskId: matchedTask?.id || '',
                taskCode: matchedTask?.code || clampStr(args.taskIdOrCode, 40),
                titleEn: matchedTask?.titleEn || '',
                titleAr: matchedTask?.titleAr || '',
                currentStatus: matchedTask?.status || '',
                nextStatus,
              },
            });
            toolSteps.push({
              id: stepId,
              toolName: callName,
              labelEn: permitted
                ? `Prepared status update for ${matchedTask?.code}`
                : 'Task status update unavailable',
              labelAr: permitted
                ? `إعداد تحديث حالة المهمة ${matchedTask?.code}`
                : 'تعذر تحديث حالة المهمة',
              status: permitted ? 'queued' : 'denied',
              detail: matchedTask ? `${matchedTask.code} -> ${nextStatus}` : key,
            });
            responseParts.push({
              functionResponse: {
                id: call.id,
                name: callName,
                response: {
                  found: Boolean(matchedTask),
                  permitted,
                  taskCode: matchedTask?.code || null,
                  nextStatus,
                },
              },
            });
          } else if (callName === 'navigate_workspace') {
            const rawSection = clampStr(args.section, 40, 'dashboard').toLowerCase();
            const section = VALID_NAV_SECTIONS.has(rawSection)
              ? rawSection
              : 'dashboard';
            const canOpenAudit = Boolean(
              ctx.isAdmin ||
                ctx.pmsRole === 'ceo' ||
                ctx.pmsRole === 'project_director' ||
                ctx.permissions.canViewActivityLog
            );
            const permitted = section !== 'audit' || canOpenAudit;
            proposedActions.push({
              id: stepId,
              type: 'navigate_workspace',
              titleEn: `Open ${section.toUpperCase()} module`,
              titleAr: `الانتقال إلى قسم ${section}`,
              permitted,
              permissionReasonEn: permitted
                ? undefined
                : 'Activity Log is restricted to PM, CEO, or Admin accounts.',
              permissionReasonAr: permitted
                ? undefined
                : 'سجل النشاط مقصور على مدير المشاريع والرئيس التنفيذي أو المسؤول.',
              payload: { section },
            });
            toolSteps.push({
              id: stepId,
              toolName: callName,
              labelEn: permitted
                ? `Prepared navigation to ${section}`
                : `Navigation to ${section} restricted`,
              labelAr: permitted
                ? `إعداد رابط الانتقال إلى ${section}`
                : `تم تقييد الانتقال إلى ${section}`,
              status: permitted ? 'queued' : 'denied',
              detail: section,
            });
            responseParts.push({
              functionResponse: {
                id: call.id,
                name: callName,
                response: { ready: permitted, permitted, section },
              },
            });
          }
        }

        contents.push({
          role: 'user',
          parts: responseParts,
        });
      }

      if (!finalReply) {
        finalReply =
          lang === 'ar'
            ? 'تم مراجعة بيانات مساحة العمل وإعداد الإجراءات المطلوبة أدناه.'
            : 'I have reviewed your live workspace records and prepared the requested items below.';
      }

      res.json({
        reply: finalReply,
        toolSteps,
        proposedActions,
      });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    app.get('/@vite-plugin-pwa/pwa-entry-point-loaded', (_req: Request, res: Response) => {
      res.type('application/javascript').send('export default function registerDevSW() {}\n');
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-hmr-client-ws',
          enforce: 'post',
          transform(code, id) {
            if (
              id.endsWith('/vite/dist/client/client.mjs') ||
              id.endsWith('\\vite\\dist\\client\\client.mjs')
            ) {
              return code
                .replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket disabled */'
                )
                .replace(
                  'else throw new SendBeforeConnectError("send was called before connect");',
                  'else return;'
                );
            }
          },
        },
      ],
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kayanat Al Ola Co. server listening on http://0.0.0.0:${PORT}`);
  });
}

createAppServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
