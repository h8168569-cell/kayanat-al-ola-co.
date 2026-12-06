import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Layers,
  Loader2,
  PackageCheck,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import {
  AgentChatMessage,
  AgentProposedAction,
  Discipline,
  DocumentItem,
  DrawingItem,
  Language,
  MIRItem,
  NavSection,
  Project,
  ScheduleMilestone,
  SubmittalItem,
  TaskPriority,
  TaskStatus,
  UserMember,
  UserPermissions,
  WIRItem,
  WorkTask,
} from '../types';
import { translations } from '../i18n';

interface AIAgentViewProps {
  lang: Language;
  currentUser: User;
  engineerName?: string;
  pmsRole?: UserMember['role'];
  isAdmin: boolean;
  permissions: UserPermissions;
  projects: Project[];
  milestones: ScheduleMilestone[];
  tasks: WorkTask[];
  wirs: WIRItem[];
  mirs: MIRItem[];
  submittals: SubmittalItem[];
  drawings: DrawingItem[];
  documents: DocumentItem[];
  onAddTask: (item: WorkTask) => Promise<void>;
  onAddWir: (item: WIRItem) => Promise<void>;
  onAddMir: (item: MIRItem) => Promise<void>;
  onUpdateTaskStatus: (id: string, nextStatus: TaskStatus) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

function renderInlineFormatting(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#231F20]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-[#FAF6FD] border border-[#DFC9EC] font-mono-data text-[12px] text-[#0068B3]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function SafeAgentMarkdown({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: Array<
    | { kind: 'heading'; text: string }
    | { kind: 'bullet'; items: string[] }
    | { kind: 'paragraph'; text: string }
  > = [];

  let currentBullets: string[] = [];

  const flushBullets = () => {
    if (currentBullets.length > 0) {
      blocks.push({ kind: 'bullet', items: currentBullets });
      currentBullets = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushBullets();
      continue;
    }
    if (/^#{1,3}\s+/.test(line)) {
      flushBullets();
      blocks.push({ kind: 'heading', text: line.replace(/^#{1,3}\s+/, '') });
      continue;
    }
    if (/^[-*•]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      currentBullets.push(line.replace(/^([-*•]|\d+\.)\s+/, ''));
      continue;
    }
    flushBullets();
    blocks.push({ kind: 'paragraph', text: line });
  }
  flushBullets();

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[#231F20]">
      {blocks.map((block, idx) => {
        if (block.kind === 'heading') {
          return (
            <h4
              key={idx}
              className="text-sm font-bold text-[#231F20] pt-1"
            >
              {renderInlineFormatting(block.text)}
            </h4>
          );
        }
        if (block.kind === 'bullet') {
          return (
            <ul key={idx} className="space-y-1.5 ps-4 list-disc marker:text-[#0068B3]">
              {block.items.map((item, bIdx) => (
                <li key={bIdx}>{renderInlineFormatting(item)}</li>
              ))}
            </ul>
          );
        }
        return <p key={idx}>{renderInlineFormatting(block.text)}</p>;
      })}
    </div>
  );
}

export function AIAgentView({
  lang,
  currentUser,
  engineerName,
  pmsRole,
  isAdmin,
  permissions,
  projects,
  milestones,
  tasks,
  wirs,
  mirs,
  submittals,
  drawings,
  documents,
  onAddTask,
  onAddWir,
  onAddMir,
  onUpdateTaskStatus,
  onNavigate,
}: AIAgentViewProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [focusedProjectId, setFocusedProjectId] = useState<string>('all');
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const pendingReviewsCount = useMemo(() => {
    return (
      wirs.filter((w) => w.status === 'under_review').length +
      mirs.filter((m) => m.status === 'under_review').length +
      submittals.filter(
        (s) => s.status === 'under_review' || s.status === 'revise_resubmit'
      ).length +
      drawings.filter(
        (d) => d.status === 'under_review' || d.status === 'revise_resubmit'
      ).length
    );
  }, [wirs, mirs, submittals, drawings]);

  const openTasksCount = useMemo(
    () => tasks.filter((item) => item.status !== 'completed').length,
    [tasks]
  );

  const buildWorkspaceContext = () => ({
    focusedProjectId: focusedProjectId === 'all' ? undefined : focusedProjectId,
    engineerName:
      engineerName || currentUser.displayName || currentUser.email || 'Engineer',
    pmsRole,
    isAdmin,
    permissions,
    projects: projects.map((p) => ({
      id: p.id,
      code: p.code,
      nameEn: p.name.en,
      nameAr: p.name.ar,
      client: p.client[lang],
      location: p.location[lang],
      manager: p.manager[lang],
      startDate: p.startDate,
      endDate: p.endDate,
      progress: p.progress,
      status: p.status,
      activeWirs: p.activeWirs,
      openSubmittals: p.openSubmittals,
    })),
    milestones: milestones.map((m) => ({
      id: m.id,
      projectId: m.projectId,
      wbsCode: m.wbsCode,
      titleEn: m.title.en,
      titleAr: m.title.ar,
      startDate: m.startDate,
      endDate: m.endDate,
      progress: m.progress,
      isCritical: m.isCritical,
      status: m.status,
    })),
    tasks: tasks.map((tk) => ({
      id: tk.id,
      code: tk.code,
      projectId: tk.projectId,
      titleEn: tk.title.en,
      titleAr: tk.title.ar,
      discipline: tk.discipline,
      assignee: tk.assignee[lang],
      dueDate: tk.dueDate,
      priority: tk.priority,
      status: tk.status,
    })),
    wirs: wirs.map((w) => ({
      id: w.id,
      refNo: w.refNo,
      projectId: w.projectId,
      titleEn: w.title.en,
      titleAr: w.title.ar,
      discipline: w.discipline,
      zone: w.zone[lang],
      inspector: w.inspector[lang],
      inspectionDate: w.inspectionDate,
      status: w.status,
    })),
    mirs: mirs.map((m) => ({
      id: m.id,
      refNo: m.refNo,
      projectId: m.projectId,
      materialEn: m.material.en,
      materialAr: m.material.ar,
      supplier: m.supplier[lang],
      batchNo: m.batchNo,
      quantity: m.quantity[lang],
      receivedDate: m.receivedDate,
      status: m.status,
    })),
    submittals: submittals.map((s) => ({
      id: s.id,
      refNo: s.refNo,
      projectId: s.projectId,
      titleEn: s.title.en,
      titleAr: s.title.ar,
      csiDivision: s.csiDivision,
      revision: s.revision,
      status: s.status,
    })),
    drawings: drawings.map((d) => ({
      id: d.id,
      drawingNo: d.drawingNo,
      projectId: d.projectId,
      titleEn: d.title.en,
      titleAr: d.title.ar,
      discipline: d.discipline,
      stage: d.stage,
      revision: d.revision,
      status: d.status,
    })),
    documents: documents.map((docItem) => ({
      id: docItem.id,
      docNo: docItem.docNo,
      projectId: docItem.projectId,
      titleEn: docItem.title.en,
      titleAr: docItem.title.ar,
      category: docItem.category,
      revision: docItem.revision,
      updatedDate: docItem.updatedDate,
    })),
  });

  const handleSendMessage = async (overrideText?: string) => {
    const trimmed = (overrideText ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg: AgentChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestampIso: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!overrideText) setInput('');
    setSending(true);

    try {
      const idToken = await currentUser.getIdToken();
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          lang,
          messages: nextHistory
            .filter((m) => !m.isError)
            .map((m) => ({ role: m.role, content: m.content })),
          workspaceContext: buildWorkspaceContext(),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
        toolSteps?: AgentChatMessage['toolSteps'];
        proposedActions?: AgentProposedAction[];
      };

      if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status})`);
      }

      const assistantMsg: AgentChatMessage = {
        id: `ast_${Date.now()}`,
        role: 'assistant',
        content: data.reply || '',
        timestampIso: new Date().toISOString(),
        toolSteps: data.toolSteps || [],
        proposedActions: (data.proposedActions || []).map((a) => ({
          ...a,
          executionState: 'pending',
        })),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errText =
        err instanceof Error ? err.message : 'Unable to reach AI Agent.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: errText,
          timestampIso: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const updateActionState = (
    messageId: string,
    actionId: string,
    patch: Partial<AgentProposedAction>
  ) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId || !msg.proposedActions) return msg;
        return {
          ...msg,
          proposedActions: msg.proposedActions.map((act) =>
            act.id === actionId ? { ...act, ...patch } : act
          ),
        };
      })
    );
  };

  const handleExecuteAction = async (
    messageId: string,
    action: AgentProposedAction
  ) => {
    if (!action.permitted || action.executionState === 'executing') return;

    if (action.type === 'navigate_workspace') {
      const section = String(action.payload.section || 'dashboard') as NavSection;
      updateActionState(messageId, action.id, {
        executionState: 'executed',
        executedRef: section.toUpperCase(),
      });
      onNavigate(section);
      return;
    }

    updateActionState(messageId, action.id, {
      executionState: 'executing',
      executionError: undefined,
    });

    try {
      const today = new Date().toISOString().slice(0, 10);
      const p = action.payload;

      const resolvePermittedProjectId = (rawProjectId: unknown): string => {
        const candidate = String(rawProjectId || '');
        if (candidate && projects.some((prj) => prj.id === candidate)) {
          return candidate;
        }
        const fallback = projects[0]?.id || '';
        if (!fallback) {
          throw new Error(t.permissions.noProjectsAssignedEmpty);
        }
        return fallback;
      };

      if (action.type === 'create_work_task') {
        const code = `TSK-${100 + tasks.length + 1}`;
        const assignee = String(p.assignee || engineerName || 'Site Engineer');
        const newTask: WorkTask = {
          id: `tsk-${Date.now()}`,
          code,
          projectId: resolvePermittedProjectId(p.projectId),
          title: {
            en: String(p.titleEn || 'Engineering Task'),
            ar: String(p.titleAr || p.titleEn || 'مهمة هندسية'),
          },
          discipline: (String(p.discipline || 'civil') as Discipline),
          assignee: { en: assignee, ar: assignee },
          dueDate: String(p.dueDate || today),
          priority: (String(p.priority || 'medium') as TaskPriority),
          status: 'pending',
        };
        await onAddTask(newTask);
        updateActionState(messageId, action.id, {
          executionState: 'executed',
          executedRef: code,
        });
      } else if (action.type === 'submit_wir') {
        const refNo = `WIR-2026-${String(wirs.length + 40).padStart(3, '0')}`;
        const inspector = String(p.inspector || engineerName || 'QA/QC Inspector');
        const newWir: WIRItem = {
          id: `wir-${Date.now()}`,
          refNo,
          projectId: resolvePermittedProjectId(p.projectId),
          title: {
            en: String(p.titleEn || 'Work Inspection Request'),
            ar: String(p.titleAr || p.titleEn || 'طلب فحص أعمال'),
          },
          discipline: (String(p.discipline || 'civil') as Discipline),
          zone: {
            en: String(p.zoneEn || 'Zone A'),
            ar: String(p.zoneAr || p.zoneEn || 'المنطقة أ'),
          },
          inspector: { en: inspector, ar: inspector },
          submittedDate: today,
          inspectionDate: String(p.inspectionDate || today),
          status: 'under_review',
          remarks: {
            en: String(p.remarksEn || 'Submitted via Kayanat AI Agent.'),
            ar: String(p.remarksAr || 'تم التقديم عبر الوكيل الهندسي الذكي.'),
          },
        };
        await onAddWir(newWir);
        updateActionState(messageId, action.id, {
          executionState: 'executed',
          executedRef: refNo,
        });
      } else if (action.type === 'submit_mir') {
        const refNo = `MIR-2026-${String(mirs.length + 30).padStart(3, '0')}`;
        const supplier = String(p.supplier || 'Approved Vendor');
        const inspector = String(p.inspector || engineerName || 'QA/QC Inspector');
        const newMir: MIRItem = {
          id: `mir-${Date.now()}`,
          refNo,
          projectId: resolvePermittedProjectId(p.projectId),
          material: {
            en: String(p.materialEn || 'Site Material'),
            ar: String(p.materialAr || p.materialEn || 'مواد موقع'),
          },
          supplier: { en: supplier, ar: supplier },
          batchNo: String(p.batchNo || `DN-${Date.now().toString().slice(-4)}`),
          quantity: {
            en: String(p.quantityEn || '1 Lot'),
            ar: String(p.quantityAr || p.quantityEn || 'دفعة واحدة'),
          },
          receivedDate: today,
          inspector: { en: inspector, ar: inspector },
          status: 'under_review',
          remarks: {
            en: String(p.remarksEn || 'Submitted via Kayanat AI Agent.'),
            ar: String(p.remarksEn || 'تم التسجيل عبر الوكيل الهندسي الذكي.'),
          },
        };
        await onAddMir(newMir);
        updateActionState(messageId, action.id, {
          executionState: 'executed',
          executedRef: refNo,
        });
      } else if (action.type === 'update_task_status') {
        const taskId = String(p.taskId || '');
        const nextStatus = String(p.nextStatus || 'in_progress') as TaskStatus;
        if (!taskId) throw new Error('Task identifier missing.');
        await onUpdateTaskStatus(taskId, nextStatus);
        updateActionState(messageId, action.id, {
          executionState: 'executed',
          executedRef: String(p.taskCode || taskId),
        });
      }
    } catch (err) {
      updateActionState(messageId, action.id, {
        executionState: 'error',
        executionError:
          err instanceof Error ? err.message : 'Failed to execute action.',
      });
    }
  };

  const getTargetSectionForAction = (action: AgentProposedAction): NavSection => {
    if (action.type === 'create_work_task' || action.type === 'update_task_status') {
      return 'tasks';
    }
    if (action.type === 'submit_wir') return 'wir';
    if (action.type === 'submit_mir') return 'mir';
    return String(action.payload.section || 'dashboard') as NavSection;
  };

  const getActionIcon = (type: AgentProposedAction['type']) => {
    switch (type) {
      case 'submit_wir':
        return ClipboardCheck;
      case 'submit_mir':
        return PackageCheck;
      case 'create_work_task':
      case 'update_task_status':
        return Layers;
      case 'navigate_workspace':
      default:
        return Compass;
    }
  };

  return (
    <div className="space-y-5">
      {/* Kayanat AI Copilot Header */}
      <section className="rounded-lg bg-white border border-[#DFC9EC] overflow-hidden shadow-[0_1px_2px_rgba(111,53,142,0.03)]">
        <div className="h-1.5 w-full grid grid-cols-3" aria-hidden="true">
          <div className="bg-[#6F358E]" />
          <div className="bg-[#F29B1E]" />
          <div className="bg-[#0068B3]" />
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6F358E]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.agent.badge}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#231F20]">
                {t.agent.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#5E466E] max-w-3xl leading-relaxed">
                {t.agent.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <select
                value={focusedProjectId}
                onChange={(e) => setFocusedProjectId(e.target.value)}
                aria-label={t.common.project}
                className="px-3 py-2 text-xs font-medium bg-[#F4ECF8] text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              >
                <option value="all">{t.agent.scopeAll}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name[lang]}
                  </option>
                ))}
              </select>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#231F20] bg-white hover:bg-[#FAF6FD] border border-[#C7A6DC] rounded-[4px] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#5E466E]" aria-hidden="true" />
                  <span>{t.agent.clearChat}</span>
                </button>
              )}
            </div>
          </div>

          {/* Live Context Strip */}
          <div className="mt-4 pt-4 border-t border-[#DFC9EC] flex flex-wrap items-center gap-5 text-xs text-[#5E466E]">
            <div className="flex items-center gap-2">
              <span className="font-mono-data font-bold text-[#231F20]">
                {projects.length}
              </span>
              <span>{t.agent.contextBadgeProjects}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-data font-bold text-[#965400]">
                {pendingReviewsCount}
              </span>
              <span>{t.agent.contextBadgePending}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-data font-bold text-[#0068B3]">
                {openTasksCount}
              </span>
              <span>{t.agent.contextBadgeTasks}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Agent Workspace */}
      <section className="bg-white border border-[#DFC9EC] rounded-lg shadow-[0_1px_2px_rgba(111,53,142,0.03)] flex flex-col min-h-[540px] max-h-[calc(100vh-290px)]">
        {/* Conversation Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#F4ECF8]/60">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col justify-center items-center text-center py-8 px-2">
              <div className="w-12 h-12 rounded-lg bg-[#E2F0FA]/70 border border-[#0068B3]/20 text-[#0068B3] flex items-center justify-center mb-4">
                <Bot className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#231F20]">
                {t.agent.emptyTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#5E466E] max-w-xl mt-1.5 leading-relaxed">
                {t.agent.emptyDesc}
              </p>

              <div className="w-full max-w-3xl mt-6 text-start">
                <div className="text-xs font-semibold text-[#5E466E] mb-2.5">
                  {t.agent.quickPromptsTitle}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {t.agent.quickPrompts.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleSendMessage(item.prompt)}
                      className="text-start p-3.5 rounded-lg border border-[#DFC9EC] bg-white hover:bg-[#E2F0FA]/35 hover:border-[#0068B3] transition-colors group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#231F20] group-hover:text-[#0068B3]">
                          {item.label}
                        </span>
                        <ArrowIcon className="w-3.5 h-3.5 text-[#5E466E] group-hover:text-[#0068B3] shrink-0" />
                      </div>
                      <p className="text-xs text-[#5E466E] mt-1 line-clamp-2">
                        {item.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-2xl rounded-lg bg-[#0068B3] text-white px-4 py-3 text-sm leading-relaxed shadow-[0_1px_2px_rgba(111,53,142,0.08)]">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                      msg.isError
                        ? 'bg-[#FFEAEF] border-[#D83A52]/30 text-[#D83A52]'
                        : 'bg-[#E2F0FA]/70 border-[#0068B3]/25 text-[#0068B3]'
                    }`}
                  >
                    {msg.isError ? (
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Bot className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-3">
                    {/* Proof-of-work tool execution trace */}
                    {msg.toolSteps && msg.toolSteps.length > 0 && (
                      <div className="rounded-lg bg-white border border-[#DFC9EC] p-3">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5E466E] mb-2">
                          <Terminal className="w-3.5 h-3.5 text-[#0068B3]" />
                          <span>{t.agent.toolsUsed}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {msg.toolSteps.map((step) => (
                            <div
                              key={step.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#FAF6FD] border border-[#DFC9EC] text-[11px] text-[#231F20]"
                            >
                              <Wrench
                                className={`w-3 h-3 shrink-0 ${
                                  step.status === 'denied'
                                    ? 'text-[#D83A52]'
                                    : 'text-[#0068B3]'
                                }`}
                              />
                              <span className="font-medium">
                                {isAr ? step.labelAr : step.labelEn}
                              </span>
                              <span className="text-[#C7A6DC]">·</span>
                              <span className="font-mono-data text-[#5E466E]">
                                {step.detail}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Assistant Response */}
                    <div
                      className={`rounded-lg border p-4 ${
                        msg.isError
                          ? 'bg-[#FFEAEF] border-[#D83A52]/30 text-[#D83A52] text-sm'
                          : 'bg-white border-[#DFC9EC]'
                      }`}
                    >
                      {msg.isError ? (
                        <p>{msg.content}</p>
                      ) : (
                        <SafeAgentMarkdown content={msg.content} />
                      )}
                    </div>

                    {/* Interactive Workspace Action Cards */}
                    {msg.proposedActions && msg.proposedActions.length > 0 && (
                      <div className="space-y-2.5">
                        {msg.proposedActions.map((action) => {
                          const ActionIcon = getActionIcon(action.type);
                          const isExecuted = action.executionState === 'executed';
                          const isExecuting = action.executionState === 'executing';
                          const targetSection = getTargetSectionForAction(action);

                          return (
                            <div
                              key={action.id}
                              className={`rounded-lg border p-4 transition-colors ${
                                isExecuted
                                  ? 'bg-[#E6F5EE] border-[#00854D]/30'
                                  : 'bg-white border-[#DFC9EC]'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="w-9 h-9 rounded-[4px] bg-[#FAF6FD] border border-[#DFC9EC] text-[#0068B3] flex items-center justify-center shrink-0">
                                    <ActionIcon className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-medium text-[#5E466E]">
                                      {t.agent.proposedActionsTitle}
                                    </div>
                                    <div className="text-sm font-semibold text-[#231F20] mt-0.5">
                                      {isAr ? action.titleAr : action.titleEn}
                                    </div>
                                    {Boolean(action.payload.projectCode) && (
                                      <div className="text-xs text-[#5E466E] font-mono-data mt-0.5">
                                        {String(action.payload.projectCode)}
                                        {Boolean(action.payload.discipline)
                                          ? ` · ${String(action.payload.discipline).toUpperCase()}`
                                          : ''}
                                        {Boolean(action.payload.priority)
                                          ? ` · ${String(action.payload.priority).toUpperCase()}`
                                          : ''}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {!action.permitted ? (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#FFEAEF] border border-[#D83A52]/25 text-xs font-medium text-[#D83A52]">
                                      <ShieldAlert className="w-3.5 h-3.5" />
                                      <span>{t.agent.permissionBlocked}</span>
                                    </span>
                                  ) : isExecuted ? (
                                    <>
                                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#00854D] text-white text-xs font-semibold">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>
                                          {t.agent.executedBadge}{' '}
                                          {action.executedRef
                                            ? `(${action.executedRef})`
                                            : ''}
                                        </span>
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => onNavigate(targetSection)}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] text-xs font-medium text-[#231F20]"
                                      >
                                        <span>{t.agent.openSection}</span>
                                        <ArrowIcon className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isExecuting}
                                      onClick={() =>
                                        handleExecuteAction(msg.id, action)
                                      }
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-60 text-white text-xs font-medium transition-colors"
                                    >
                                      {isExecuting ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Play className="w-3.5 h-3.5" />
                                      )}
                                      <span>
                                        {isExecuting
                                          ? t.agent.executingAction
                                          : action.type === 'navigate_workspace'
                                          ? t.agent.openSection
                                          : t.agent.executeAction}
                                      </span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              {!action.permitted &&
                                (action.permissionReasonEn ||
                                  action.permissionReasonAr) && (
                                  <p className="text-xs text-[#D83A52] mt-2">
                                    {isAr
                                      ? action.permissionReasonAr
                                      : action.permissionReasonEn}
                                  </p>
                                )}

                              {action.executionError && (
                                <p className="text-xs text-[#D83A52] mt-2">
                                  {action.executionError}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-center gap-3 text-xs text-[#5E466E]">
              <div className="w-8 h-8 rounded-lg bg-[#E2F0FA]/70 border border-[#0068B3]/25 text-[#0068B3] flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <span className="font-medium">{t.agent.thinking}</span>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Message Composer */}
        <div className="border-t border-[#DFC9EC] p-3 sm:p-4 bg-white rounded-b-lg">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-end gap-2.5"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              rows={2}
              maxLength={3500}
              placeholder={t.agent.inputPlaceholder}
              className="flex-1 resize-none rounded-[4px] border border-[#C7A6DC] bg-[#F4ECF8] px-3.5 py-2.5 text-sm text-[#231F20] placeholder:text-[#5E466E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center gap-2 px-4 py-2.5 h-[42px] rounded-[4px] bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-medium transition-colors shrink-0"
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{t.agent.send}</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
