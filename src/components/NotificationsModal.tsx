import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Settings,
  X,
} from 'lucide-react';
import {
  DeliveryChannelStatus,
  Language,
  Project,
  TaskNotification,
  UserNotificationPrefs,
  WorkTask,
} from '../types';
import { translations } from '../i18n';
import {
  buildTaskNotificationMessage,
  buildWhatsappDispatchUrl,
  normalizeWhatsappDigits,
} from '../utils/notificationLinks';

export type NotificationsTab = 'alerts' | 'preferences';

interface NotificationsModalProps {
  lang: Language;
  isOpen: boolean;
  initialTab: NotificationsTab;
  onClose: () => void;
  notifications: TaskNotification[];
  projects: Project[];
  tasks: WorkTask[];
  currentUserEmail: string;
  currentUserName: string;
  currentPrefs: UserNotificationPrefs;
  gatewayStatus: {
    whatsappConfigured: boolean;
  };
  onSavePrefs: (prefs: UserNotificationPrefs) => Promise<void>;
  onMarkRead: (id: string) => Promise<void>;
  onInspectTask: (task: WorkTask) => void;
}

export function NotificationsModal({
  lang,
  isOpen,
  initialTab,
  onClose,
  notifications,
  projects,
  tasks,
  currentUserEmail,
  currentUserName,
  currentPrefs,
  gatewayStatus,
  onSavePrefs,
  onMarkRead,
  onInspectTask,
}: NotificationsModalProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';

  const [tab, setTab] = useState<NotificationsTab>(initialTab);
  const [filterMode, setFilterMode] = useState<'mine' | 'all'>('mine');

  // Preferences state
  const [whatsappNumber, setWhatsappNumber] = useState(currentPrefs.whatsappNumber || '');
  const [whatsappEnabled, setWhatsappEnabled] = useState(currentPrefs.whatsappEnabled);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [prefsError, setPrefsError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setPrefsSaved(false);
    setPrefsError('');
    setWhatsappNumber(currentPrefs.whatsappNumber || '');
    setWhatsappEnabled(currentPrefs.whatsappEnabled);
  }, [isOpen, initialTab, currentPrefs]);

  const myIdentityEmails = useMemo(() => {
    const set = new Set<string>();
    if (currentUserEmail) set.add(currentUserEmail.trim().toLowerCase());
    if (currentPrefs.notificationEmail) {
      set.add(currentPrefs.notificationEmail.trim().toLowerCase());
    }
    return set;
  }, [currentUserEmail, currentPrefs.notificationEmail]);

  const myWhatsappDigits = normalizeWhatsappDigits(currentPrefs.whatsappNumber || '');

  const isNotificationForMe = (notif: TaskNotification) => {
    const emailMatch =
      (notif.assigneeEmail &&
        myIdentityEmails.has(notif.assigneeEmail.trim().toLowerCase())) ||
      Boolean(
        notif.recipientEmails?.some((e) =>
          myIdentityEmails.has(e.trim().toLowerCase())
        )
      );
    const notifWaDigits = normalizeWhatsappDigits(notif.assigneeWhatsapp || '');
    const waMatch = Boolean(myWhatsappDigits && notifWaDigits === myWhatsappDigits);
    const cleanUser = currentUserName.trim().toLowerCase();
    const cleanAssignee = (notif.assigneeName || '').trim().toLowerCase();
    const nameMatch = Boolean(
      cleanUser &&
        cleanAssignee &&
        (cleanAssignee === cleanUser ||
          cleanAssignee.includes(cleanUser) ||
          cleanUser.includes(cleanAssignee))
    );
    return emailMatch || waMatch || nameMatch;
  };

  const filteredNotifications = useMemo(() => {
    if (filterMode === 'all') return notifications;
    return notifications.filter((n) => isNotificationForMe(n));
  }, [notifications, filterMode, myIdentityEmails, myWhatsappDigits, currentUserName]);

  if (!isOpen) return null;

  const getDeliveryBadge = (status: DeliveryChannelStatus) => {
    if (status === 'sent') {
      return {
        label: t.notifications.statusSent,
        cls: 'bg-[#D5F5E3] text-[#00643A] border-[#00854D]/25',
      };
    }
    if (status === 'ready_link') {
      return {
        label: t.notifications.statusReadyLink,
        cls: 'bg-[#E2F0FA] text-[#004980] border-[#0068B3]/25',
      };
    }
    if (status === 'failed') {
      return {
        label: t.notifications.statusFailed,
        cls: 'bg-[#FFEAEF] text-[#B3263E] border-[#D83A52]/25',
      };
    }
    return {
      label: t.notifications.statusDisabled,
      cls: 'bg-[#FAF6FD] text-[#5E466E] border-[#DFC9EC]',
    };
  };

  const handlePrefsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPrefs) return;
    setPrefsError('');
    setPrefsSaved(false);

    const cleanWa = whatsappNumber.trim();

    if (whatsappEnabled && !normalizeWhatsappDigits(cleanWa)) {
      setPrefsError(
        isAr
          ? 'يرجى إدخال رقم واتساب صحيح مع رمز الدولة (مثال: +966501234567).'
          : 'Please enter a valid WhatsApp number with country code (e.g. +966501234567).'
      );
      return;
    }

    setSavingPrefs(true);
    try {
      await onSavePrefs({
        emailEnabled: false,
        whatsappEnabled,
        notificationEmail: currentPrefs.notificationEmail || currentUserEmail,
        whatsappNumber: cleanWa,
      });
      setPrefsSaved(true);
    } finally {
      setSavingPrefs(false);
    }
  };

  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E143D]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-modal-title"
    >
      <div className="w-full max-w-3xl bg-white border border-[#DFC9EC] rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#DFC9EC] flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-[#E2F0FA] text-[#0068B3] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="notifications-modal-title"
                className="text-base font-bold text-[#231F20] truncate"
              >
                {t.notifications.modalTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[#5E466E]">
                {t.notifications.modalSubtitle}
              </p>
            </div>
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

        {/* Navigation Tabs */}
        <div className="px-6 border-b border-[#DFC9EC] bg-[#F4ECF8] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setTab('alerts')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                tab === 'alerts'
                  ? 'border-[#0068B3] text-[#0068B3]'
                  : 'border-transparent text-[#5E466E] hover:text-[#231F20]'
              }`}
            >
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.notifications.tabAlerts}</span>
              <span className="px-1.5 py-0.5 text-[11px] font-mono-data tabular-nums bg-white border border-[#DFC9EC] rounded-[3px] text-[#231F20]">
                {notifications.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('preferences')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                tab === 'preferences'
                  ? 'border-[#0068B3] text-[#0068B3]'
                  : 'border-transparent text-[#5E466E] hover:text-[#231F20]'
              }`}
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.notifications.tabPreferences}</span>
            </button>
          </div>

          {tab === 'alerts' && (
            <div className="flex items-center gap-1 bg-white border border-[#C7A6DC] rounded-[4px] p-0.5">
              <button
                type="button"
                onClick={() => setFilterMode('mine')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                  filterMode === 'mine'
                    ? 'bg-[#0068B3] text-white'
                    : 'text-[#5E466E] hover:text-[#231F20]'
                }`}
              >
                {t.notifications.filterMine}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                  filterMode === 'all'
                    ? 'bg-[#0068B3] text-white'
                    : 'text-[#5E466E] hover:text-[#231F20]'
                }`}
              >
                {t.notifications.filterAll}
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {tab === 'alerts' ? (
            filteredNotifications.length === 0 ? (
              <div className="py-12 px-4 text-center border border-dashed border-[#C7A6DC] rounded-lg bg-[#F4ECF8]/60">
                <Bell className="w-8 h-8 text-[#9B74B5] mx-auto mb-3" aria-hidden="true" />
                <div className="text-sm font-semibold text-[#231F20]">
                  {t.notifications.noAlertsTitle}
                </div>
                <p className="mt-1 text-xs text-[#5E466E] max-w-md mx-auto leading-relaxed">
                  {t.notifications.noAlertsDesc}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredNotifications.map((notif) => {
                  const project = projects.find((p) => p.id === notif.projectId);
                  const matchedTask = tasks.find((tk) => tk.id === notif.taskId);
                  const msgPayload = buildTaskNotificationMessage({
                    lang,
                    taskCode: notif.taskCode,
                    taskTitle: notif.taskTitle[lang] || notif.taskTitle.en,
                    projectCode: project?.code || notif.projectCode,
                    priority: notif.priority,
                    dueDate: notif.dueDate,
                    assigneeName: notif.assigneeName,
                    assignedByName: notif.assignedByName,
                    appUrl,
                  });
                  const waUrl = buildWhatsappDispatchUrl(
                    notif.assigneeWhatsapp || currentPrefs.whatsappNumber || '',
                    msgPayload.body
                  );
                  const waBadge = getDeliveryBadge(notif.whatsappDeliveryStatus);

                  return (
                    <div
                      key={notif.id}
                      className={`p-4 rounded-lg border transition-colors ${
                        notif.readByRecipient
                          ? 'bg-white border-[#DFC9EC]'
                          : 'bg-[#F3F8FC] border-[#0068B3]/40'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono-data font-bold text-[#0068B3]">
                              {notif.taskCode}
                            </span>
                            <span className="text-[#9B74B5]">·</span>
                            <span className="font-mono-data text-[#5E466E]">
                              {project?.code || notif.projectCode}
                            </span>
                            <span className="text-[#9B74B5]">·</span>
                            <span className="font-mono-data tabular-nums text-[#5E466E]">
                              {t.tasks.dueLabel}: {notif.dueDate}
                            </span>
                            {!notif.readByRecipient && (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-[#0068B3] text-white rounded-[3px]">
                                {t.notifications.unreadLabel}
                              </span>
                            )}
                          </div>

                          <div className="text-sm font-semibold text-[#231F20]">
                            {notif.taskTitle[lang] || notif.taskTitle.en}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5E466E]">
                            <span>
                              {t.notifications.assignedTo}:{' '}
                              <strong className="font-semibold text-[#231F20]">
                                {notif.assigneeName}
                              </strong>
                            </span>
                            <span>
                              {t.notifications.assignedBy}:{' '}
                              <span className="text-[#231F20]">{notif.assignedByName}</span>
                            </span>
                            <span className="font-mono-data tabular-nums">
                              {notif.timestampIso.slice(0, 16).replace('T', ' ')}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {matchedTask && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onInspectTask(matchedTask);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0068B3] bg-white hover:bg-[#E2F0FA]/40 border border-[#C7A6DC] rounded-[4px] transition-colors whitespace-nowrap"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.notifications.openTask}</span>
                            </button>
                          )}

                          {!notif.readByRecipient ? (
                            <button
                              type="button"
                              onClick={() => void onMarkRead(notif.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#231F20] bg-white hover:bg-[#FAF6FD] border border-[#C7A6DC] rounded-[4px] transition-colors whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5 text-[#00854D]" aria-hidden="true" />
                              <span>{t.notifications.markRead}</span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#5E466E]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#00854D]" aria-hidden="true" />
                              <span>{t.notifications.markedRead}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* WhatsApp Delivery Channel & 1-Click Link */}
                      <div className="mt-3 pt-3 border-t border-[#DFC9EC] flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-[3px] border font-medium ${waBadge.cls}`}
                          >
                            <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>
                              WhatsApp: {waBadge.label}
                              {notif.assigneeWhatsapp ? ` (${notif.assigneeWhatsapp})` : ''}
                            </span>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-[#00854D] hover:bg-[#006B3E] rounded-[4px] transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.notifications.sendWhatsapp}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <form onSubmit={(e) => void handlePrefsSubmit(e)} className="space-y-5">
              {/* Gateway Status Banner */}
              <div className="p-4 rounded-lg border border-[#DFC9EC] bg-[#F4ECF8] space-y-2.5">
                <div className="text-xs font-semibold text-[#231F20]">
                  {t.notifications.gatewayStatusTitle}
                </div>
                <p className="text-xs text-[#5E466E] leading-relaxed">
                  {gatewayStatus.whatsappConfigured
                    ? t.notifications.gatewayAutoActive
                    : t.notifications.gatewayQuickLinkMode}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-[3px] border font-medium ${
                      gatewayStatus.whatsappConfigured
                        ? 'bg-[#D5F5E3] text-[#00643A] border-[#00854D]/25'
                        : 'bg-white text-[#5E466E] border-[#C7A6DC]'
                    }`}
                  >
                    <MessageCircle className="w-3 h-3" aria-hidden="true" />
                    <span>
                      {isAr ? 'خادم واتساب:' : 'WhatsApp API:'}{' '}
                      {gatewayStatus.whatsappConfigured
                        ? isAr
                          ? 'مفعّل'
                          : 'Active'
                        : isAr
                        ? 'رابط مباشر'
                        : '1-Click Link'}
                    </span>
                  </span>
                </div>
              </div>

              {prefsError && (
                <div className="px-3.5 py-2.5 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] border border-[#D83A52]/25 rounded-[4px]">
                  {prefsError}
                </div>
              )}

              {prefsSaved && (
                <div className="px-3.5 py-2.5 text-xs font-medium text-[#00643A] bg-[#D5F5E3] border border-[#00854D]/25 rounded-[4px] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.notifications.savedPrefsBanner}</span>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-[#231F20]">
                  {t.notifications.prefsTitle}
                </h3>
                <p className="text-xs text-[#5E466E] mt-0.5">
                  {t.notifications.prefsSubtitle}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.notifications.fieldWhatsapp}
                </label>
                <input
                  type="tel"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="+966501234567"
                  className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
                <p className="mt-1 text-[11px] text-[#5E466E]">
                  {t.notifications.whatsappHint}
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center gap-3 p-3 rounded-[4px] border border-[#DFC9EC] bg-[#F4ECF8]/50 hover:bg-[#FAF6FD] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={whatsappEnabled}
                    onChange={(e) => setWhatsappEnabled(e.target.checked)}
                    className="w-4 h-4 rounded border-[#C7A6DC] text-[#00854D] focus:ring-[#00854D]"
                  />
                  <MessageCircle className="w-4 h-4 text-[#00854D] shrink-0" aria-hidden="true" />
                  <span className="text-xs font-medium text-[#231F20]">
                    {t.notifications.toggleWhatsapp}
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#DFC9EC]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-[#231F20] bg-white border border-[#C7A6DC] hover:bg-[#FAF6FD] rounded-[4px] transition-colors"
                >
                  {t.actions.close}
                </button>
                <button
                  type="submit"
                  disabled={savingPrefs}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] disabled:opacity-60 rounded-[4px] transition-colors"
                >
                  {savingPrefs ? t.notifications.savingPrefs : t.notifications.savePrefs}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
