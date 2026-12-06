import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Download,
  FileText,
  MessagesSquare,
  Paperclip,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ChatChannelType,
  ChatMessage,
  Language,
  PmsRole,
  Project,
} from '../types';
import { translations } from '../i18n';
import {
  downloadAttachmentFile,
  formatFileSize,
  isSafePreviewImage,
  readFileForFirestore,
} from '../utils/fileAttachment';

interface PendingChatAttachment {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  inlineData: string;
}

interface TeamChatPanelProps {
  lang: Language;
  projects: Project[];
  activeWorkspaceProjectId?: string;
  messages: ChatMessage[];
  currentUserUid: string;
  currentUserRole: PmsRole;
  canPostNotes: boolean;
  canUploadDocuments: boolean;
  isAdmin: boolean;
  onSendMessage: (input: {
    channelType: ChatChannelType;
    projectId: string;
    projectCode: string;
    message: string;
    attachment?: PendingChatAttachment;
  }) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
}

function getMessageMillis(msg: ChatMessage): number {
  const created = msg.createdAt as { toMillis?: () => number } | undefined;
  if (created && typeof created.toMillis === 'function') {
    return created.toMillis();
  }
  const parsed = Date.parse(msg.timestampIso || '');
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMessageTime(iso: string, lang: Language): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return iso.slice(0, 16);
  }
}

export function TeamChatPanel({
  lang,
  projects,
  activeWorkspaceProjectId = 'all',
  messages,
  currentUserUid,
  currentUserRole,
  canPostNotes,
  canUploadDocuments,
  isAdmin,
  onSendMessage,
  onDeleteMessage,
}: TeamChatPanelProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';

  const [mobileChannel, setMobileChannel] = useState<ChatChannelType>('common');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    if (activeWorkspaceProjectId && activeWorkspaceProjectId !== 'all') {
      return activeWorkspaceProjectId;
    }
    return projects[0]?.id || '';
  });

  const [commonDraft, setCommonDraft] = useState('');
  const [commonAttachment, setCommonAttachment] = useState<PendingChatAttachment | null>(
    null
  );
  const [commonSending, setCommonSending] = useState(false);
  const [commonError, setCommonError] = useState<string | null>(null);

  const [projectDraft, setProjectDraft] = useState('');
  const [projectAttachment, setProjectAttachment] =
    useState<PendingChatAttachment | null>(null);
  const [projectSending, setProjectSending] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const commonFileInputRef = useRef<HTMLInputElement>(null);
  const projectFileInputRef = useRef<HTMLInputElement>(null);
  const commonEndRef = useRef<HTMLDivElement>(null);
  const projectEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      activeWorkspaceProjectId &&
      activeWorkspaceProjectId !== 'all' &&
      projects.some((p) => p.id === activeWorkspaceProjectId)
    ) {
      setSelectedProjectId(activeWorkspaceProjectId);
    } else if (
      projects.length > 0 &&
      !projects.some((p) => p.id === selectedProjectId)
    ) {
      setSelectedProjectId(projects[0].id);
    } else if (projects.length === 0 && selectedProjectId !== '') {
      setSelectedProjectId('');
    }
  }, [activeWorkspaceProjectId, projects, selectedProjectId]);

  const activeChatProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const commonMessages = useMemo(
    () =>
      messages
        .filter((m) => m.channelType === 'common')
        .sort((a, b) => getMessageMillis(a) - getMessageMillis(b)),
    [messages]
  );

  const projectMessages = useMemo(
    () =>
      selectedProjectId
        ? messages
            .filter(
              (m) =>
                m.channelType === 'project' && m.projectId === selectedProjectId
            )
            .sort((a, b) => getMessageMillis(a) - getMessageMillis(b))
        : [],
    [messages, selectedProjectId]
  );

  useEffect(() => {
    commonEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [commonMessages.length]);

  useEffect(() => {
    projectEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [projectMessages.length, selectedProjectId]);

  const handlePickFile = async (
    channel: ChatChannelType,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canUploadDocuments) return;
    if (channel === 'common') {
      setCommonError(null);
    } else {
      setProjectError(null);
    }
    try {
      const prepared = await readFileForFirestore(file);
      if (channel === 'common') {
        setCommonAttachment(prepared);
      } else {
        setProjectAttachment(prepared);
      }
    } catch {
      const msg = isAr
        ? 'تعذر قراءة الملف المحدد.'
        : 'Unable to read the selected file.';
      if (channel === 'common') {
        setCommonError(msg);
      } else {
        setProjectError(msg);
      }
    }
  };

  const handleSubmitChannel = async (channel: ChatChannelType) => {
    if (!canPostNotes) return;
    if (channel === 'common') {
      const text = commonDraft.trim();
      if ((!text && !commonAttachment) || commonSending) return;
      setCommonSending(true);
      setCommonError(null);
      try {
        await onSendMessage({
          channelType: 'common',
          projectId: 'common',
          projectCode: 'COMMON',
          message:
            text ||
            (commonAttachment ? `Shared file: ${commonAttachment.fileName}` : ''),
          attachment: commonAttachment || undefined,
        });
        setCommonDraft('');
        setCommonAttachment(null);
      } catch (err) {
        setCommonError(
          err instanceof Error
            ? err.message
            : isAr
            ? 'تعذر إرسال الرسالة.'
            : 'Unable to send message.'
        );
      } finally {
        setCommonSending(false);
      }
      return;
    }

    if (!activeChatProject) return;
    const text = projectDraft.trim();
    if ((!text && !projectAttachment) || projectSending) return;
    setProjectSending(true);
    setProjectError(null);
    try {
      await onSendMessage({
        channelType: 'project',
        projectId: activeChatProject.id,
        projectCode: activeChatProject.code,
        message:
          text ||
          (projectAttachment ? `Shared file: ${projectAttachment.fileName}` : ''),
        attachment: projectAttachment || undefined,
      });
      setProjectDraft('');
      setProjectAttachment(null);
    } catch (err) {
      setProjectError(
        err instanceof Error
          ? err.message
          : isAr
          ? 'تعذر إرسال رسالة المشروع.'
          : 'Unable to send project message.'
      );
    } finally {
      setProjectSending(false);
    }
  };

  const handleDelete = async (messageId: string) => {
    if (deletingId) return;
    setDeletingId(messageId);
    try {
      await onDeleteMessage(messageId);
    } finally {
      setDeletingId(null);
    }
  };

  const renderMessageList = (
    list: ChatMessage[],
    emptyLabel: string,
    endRef: React.RefObject<HTMLDivElement | null>,
    showProjectCode: boolean
  ) => {
    if (list.length === 0) {
      return (
        <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6 py-10 text-[#5E466E]">
          <MessagesSquare className="w-8 h-8 text-[#C7A6DC] mb-2" aria-hidden="true" />
          <p className="text-xs max-w-xs leading-relaxed">{emptyLabel}</p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {list.map((msg) => {
          const isMine = msg.senderUid === currentUserUid;
          const canDelete = isMine || isAdmin;
          const hasDownloadableData = Boolean(msg.attachmentInlineData);
          const showPreview = isSafePreviewImage(
            msg.attachmentMimeType,
            msg.attachmentInlineData
          );
          const roleLabel =
            t.roles[msg.senderRole] || t.roles[currentUserRole] || msg.senderRole;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`w-full max-w-[92%] rounded-lg border px-3.5 py-2.5 shadow-[0_1px_2px_rgba(111,53,142,0.03)] ${
                  isMine
                    ? 'bg-[#E2F0FA]/55 border-[#0068B3]/30'
                    : 'bg-[#FAF6FD] border-[#DFC9EC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="text-xs font-semibold text-[#231F20] truncate max-w-[180px]">
                      {msg.senderName}
                    </span>
                    <span className="px-1.5 py-0.5 text-[10px] font-medium bg-white border border-[#DFC9EC] text-[#5E466E] rounded-[3px]">
                      {roleLabel}
                    </span>
                    {isMine && (
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#0068B3] text-white rounded-[3px]">
                        {t.chat.youBadge}
                      </span>
                    )}
                    {showProjectCode && msg.projectCode && (
                      <span className="px-1.5 py-0.5 text-[10px] font-mono-data font-bold bg-[#F4ECF8] text-[#6F358E] border border-[#C7A6DC] rounded-[3px]">
                        {msg.projectCode}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-mono-data text-[#5E466E]">
                      {formatMessageTime(msg.timestampIso, lang)}
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={deletingId === msg.id}
                        onClick={() => void handleDelete(msg.id)}
                        title={t.chat.deleteMessage}
                        aria-label={t.chat.deleteMessage}
                        className="p-1 text-[#5E466E] hover:text-[#D83A52] hover:bg-white rounded transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {msg.message && (
                  <p className="mt-1.5 text-xs sm:text-[13px] text-[#231F20] whitespace-pre-wrap break-words leading-relaxed">
                    {msg.message}
                  </p>
                )}

                {msg.attachmentName && (
                  <div className="mt-2 pt-2 border-t border-[#DFC9EC]/70 space-y-2">
                    {showPreview && (
                      <img
                        src={msg.attachmentInlineData}
                        alt={msg.attachmentName}
                        className="max-h-44 rounded border border-[#DFC9EC] object-contain bg-white"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2 bg-white border border-[#DFC9EC] rounded-[5px] px-2.5 py-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText
                          className="w-4 h-4 text-[#0068B3] shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#231F20] truncate">
                            {msg.attachmentName}
                          </div>
                          <div className="text-[10px] font-mono-data text-[#5E466E]">
                            {formatFileSize(msg.attachmentSizeBytes)}
                            {!hasDownloadableData && ` · ${t.chat.metadataOnly}`}
                          </div>
                        </div>
                      </div>

                      {hasDownloadableData && (
                        <button
                          type="button"
                          onClick={() =>
                            void downloadAttachmentFile({
                              fileName: msg.attachmentName,
                              mimeType: msg.attachmentMimeType,
                              inlineData: msg.attachmentInlineData,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#0068B3] bg-[#E2F0FA]/60 hover:bg-[#E2F0FA] border border-[#0068B3]/30 rounded-[4px] transition-colors shrink-0"
                        >
                          <Download className="w-3 h-3" aria-hidden="true" />
                          <span>{t.chat.downloadAttachment}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
    );
  };

  const renderComposer = (channel: ChatChannelType) => {
    const isCommon = channel === 'common';
    const draft = isCommon ? commonDraft : projectDraft;
    const setDraft = isCommon ? setCommonDraft : setProjectDraft;
    const attachment = isCommon ? commonAttachment : projectAttachment;
    const setAttachment = isCommon ? setCommonAttachment : setProjectAttachment;
    const sending = isCommon ? commonSending : projectSending;
    const error = isCommon ? commonError : projectError;
    const fileInputRef = isCommon ? commonFileInputRef : projectFileInputRef;
    const disabledByProject = !isCommon && !activeChatProject;
    const canSend =
      canPostNotes &&
      !disabledByProject &&
      !sending &&
      (Boolean(draft.trim()) || Boolean(attachment));

    if (!canPostNotes) {
      return (
        <div className="px-4 py-3 border-t border-[#DFC9EC] bg-[#FAF6FD] text-xs text-[#5E466E]">
          {t.chat.noPermission}
        </div>
      );
    }

    return (
      <div className="p-3 sm:p-4 border-t border-[#DFC9EC] bg-[#FAF6FD] space-y-2.5">
        {error && (
          <div className="px-2.5 py-1.5 text-xs text-[#A31C30] bg-[#FFE8EC] border border-[#D83A52]/30 rounded-[4px]">
            {error}
          </div>
        )}

        {attachment && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-[#C7A6DC] rounded-[5px]">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-[#0068B3] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#231F20] truncate">
                  {attachment.fileName}
                </div>
                <div className="text-[10px] font-mono-data text-[#5E466E]">
                  {formatFileSize(attachment.fileSizeBytes)}
                  {!attachment.inlineData && ` · ${t.chat.metadataOnly}`}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              aria-label={t.actions.close}
              className="p-1 text-[#5E466E] hover:text-[#231F20] rounded"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
          {canUploadDocuments && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                onChange={(e) => void handlePickFile(channel, e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={disabledByProject || sending}
                onClick={() => fileInputRef.current?.click()}
                title={`${t.chat.attachFile} (${t.chat.sizeHint})`}
                aria-label={t.chat.attachFile}
                className="inline-flex items-center justify-center w-9 h-9 bg-white hover:bg-[#F4ECF8] border border-[#C7A6DC] rounded-[6px] text-[#5E466E] hover:text-[#0068B3] transition-colors shrink-0 disabled:opacity-50"
              >
                <Paperclip className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}

          <textarea
            rows={2}
            disabled={disabledByProject || sending}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (canSend) {
                  void handleSubmitChannel(channel);
                }
              }
            }}
            placeholder={
              isCommon ? t.chat.placeholderCommon : t.chat.placeholderProject
            }
            className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm bg-white border border-[#C7A6DC] rounded-[6px] text-[#231F20] placeholder:text-[#5E466E]/60 focus:outline-none focus:ring-2 focus:ring-[#0068B3] resize-none disabled:bg-[#F4ECF8]"
          />

          <button
            type="button"
            disabled={!canSend}
            onClick={() => void handleSubmitChannel(channel)}
            className={`inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-medium text-white rounded-[6px] transition-colors shrink-0 disabled:opacity-50 ${
              isCommon
                ? 'bg-[#6F358E] hover:bg-[#5B2A75]'
                : 'bg-[#0068B3] hover:bg-[#00528E]'
            }`}
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{sending ? t.chat.sending : t.chat.send}</span>
          </button>
        </div>

        {canUploadDocuments && (
          <div className="text-[10px] text-[#5E466E]">{t.chat.sizeHint}</div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DFC9EC] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6F358E] mb-1">
            <MessagesSquare className="w-4 h-4" aria-hidden="true" />
            <span>{t.nav.chat}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#231F20]">
            {t.chat.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#5E466E] mt-0.5">
            {t.chat.subtitle}
          </p>
        </div>

        {/* Mobile Channel Switcher */}
        <div className="lg:hidden grid grid-cols-2 gap-1.5 p-1 bg-white border border-[#DFC9EC] rounded-[6px]">
          <button
            type="button"
            onClick={() => setMobileChannel('common')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap ${
              mobileChannel === 'common'
                ? 'bg-[#6F358E] text-white'
                : 'text-[#5E466E] hover:bg-[#FAF6FD]'
            }`}
          >
            {t.chat.commonTabTitle} ({commonMessages.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileChannel('project')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap ${
              mobileChannel === 'project'
                ? 'bg-[#0068B3] text-white'
                : 'text-[#5E466E] hover:bg-[#FAF6FD]'
            }`}
          >
            {t.chat.projectTabTitle} ({projectMessages.length})
          </button>
        </div>
      </div>

      {/* Dual Chat Boxes Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Box 1: Common Chat Box */}
        <section
          aria-label={t.chat.commonTabTitle}
          className={`flex-col bg-white border border-[#DFC9EC] rounded-lg shadow-[0_1px_2px_rgba(111,53,142,0.04)] overflow-hidden h-[620px] ${
            mobileChannel === 'common' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="h-[3px] w-full bg-[#6F358E] shrink-0" aria-hidden="true" />
          <header className="px-4 py-3 border-b border-[#DFC9EC] bg-[#FAF6FD] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-[6px] bg-[#6F358E] text-white flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#231F20] truncate">
                  {t.chat.commonTabTitle}
                </h2>
                <p className="text-[11px] text-[#5E466E] truncate">
                  {t.chat.commonTabDesc}
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 text-[11px] font-mono-data font-bold tabular-nums bg-white border border-[#C7A6DC] text-[#6F358E] rounded-[4px] shrink-0">
              {commonMessages.length}
            </span>
          </header>

          <div className="flex-1 overflow-y-auto p-4 bg-white">
            {renderMessageList(
              commonMessages,
              t.chat.emptyCommon,
              commonEndRef,
              false
            )}
          </div>

          {renderComposer('common')}
        </section>

        {/* Box 2: Project Chat Box */}
        <section
          aria-label={t.chat.projectTabTitle}
          className={`flex-col bg-white border border-[#DFC9EC] rounded-lg shadow-[0_1px_2px_rgba(111,53,142,0.04)] overflow-hidden h-[620px] ${
            mobileChannel === 'project' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="h-[3px] w-full bg-[#0068B3] shrink-0" aria-hidden="true" />
          <header className="px-4 py-3 border-b border-[#DFC9EC] bg-[#FAF6FD] space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-[6px] bg-[#0068B3] text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#231F20] truncate">
                    {t.chat.projectTabTitle}
                  </h2>
                  <p className="text-[11px] text-[#5E466E] truncate">
                    {t.chat.projectTabDesc}
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 text-[11px] font-mono-data font-bold tabular-nums bg-white border border-[#C7A6DC] text-[#0068B3] rounded-[4px] shrink-0">
                {projectMessages.length}
              </span>
            </div>

            {projects.length > 0 ? (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="project-chat-select"
                  className="text-[11px] font-semibold text-[#5E466E] whitespace-nowrap shrink-0"
                >
                  {t.chat.selectProjectLabel}:
                </label>
                <select
                  id="project-chat-select"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-[#C7A6DC] rounded-[5px] text-[#231F20] focus:outline-none focus:ring-2 focus:ring-[#0068B3]"
                >
                  {projects.map((prj) => (
                    <option key={prj.id} value={prj.id}>
                      {prj.code} — {prj.name[lang]}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="text-xs text-[#965400] bg-[#FFF3DD] border border-[#F29B1E]/40 rounded-[4px] px-2.5 py-1.5">
                {t.chat.noProjectsAvailable}
              </div>
            )}
          </header>

          <div className="flex-1 overflow-y-auto p-4 bg-white">
            {renderMessageList(
              projectMessages,
              activeChatProject ? t.chat.emptyProject : t.chat.noProjectsAvailable,
              projectEndRef,
              true
            )}
          </div>

          {renderComposer('project')}
        </section>
      </div>
    </div>
  );
}
