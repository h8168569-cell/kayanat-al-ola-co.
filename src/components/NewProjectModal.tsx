import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { Language, Project, ProjectStatus } from '../types';
import { translations } from '../i18n';

interface NewProjectModalProps {
  lang: Language;
  isOpen: boolean;
  editingProject?: Project | null;
  onClose: () => void;
  onCreateProject: (project: Project) => Promise<void> | void;
  onUpdateProject?: (project: Project) => Promise<void> | void;
  onRequestDeleteProject?: (project: Project) => void;
  nextIndex: number;
}

export function NewProjectModal({
  lang,
  isOpen,
  editingProject = null,
  onClose,
  onCreateProject,
  onUpdateProject,
  onRequestDeleteProject,
  nextIndex,
}: NewProjectModalProps) {
  const t = translations[lang];

  const [code, setCode] = useState(`KYN-RYD-${110 + nextIndex}`);
  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [client, setClient] = useState('');
  const [location, setLocation] = useState('');
  const [manager, setManager] = useState('');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2028-06-30');
  const [progress, setProgress] = useState('18');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [activeWirs, setActiveWirs] = useState('0');
  const [openSubmittals, setOpenSubmittals] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSubmitting(false);

    if (editingProject) {
      setCode(editingProject.code);
      setNameEn(editingProject.name.en);
      setNameAr(editingProject.name.ar === editingProject.name.en ? '' : editingProject.name.ar);
      setClient(editingProject.client[lang] || editingProject.client.en);
      setLocation(editingProject.location[lang] || editingProject.location.en);
      setManager(editingProject.manager[lang] || editingProject.manager.en);
      setStartDate(editingProject.startDate);
      setEndDate(editingProject.endDate);
      setProgress(String(editingProject.progress));
      setStatus(editingProject.status);
      setActiveWirs(String(editingProject.activeWirs));
      setOpenSubmittals(String(editingProject.openSubmittals));
    } else {
      setCode(`KYN-RYD-${110 + nextIndex}`);
      setNameEn('');
      setNameAr('');
      setClient('');
      setLocation('');
      setManager('');
      setStartDate('2026-12-01');
      setEndDate('2028-06-30');
      setProgress('18');
      setStatus('active');
      setActiveWirs('0');
      setOpenSubmittals('0');
    }
  }, [isOpen, editingProject, nextIndex, lang]);

  if (!isOpen) return null;

  const isEditing = Boolean(editingProject);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!nameEn.trim() || !client.trim() || !location.trim()) {
      setError(
        lang === 'en'
          ? 'Please complete project title, client, and location.'
          : 'يرجى إكمال اسم المشروع والعميل والموقع.'
      );
      return;
    }

    const numericProgress = isEditing
      ? Math.min(100, Math.max(0, Math.round(Number(progress) || 0)))
      : status === 'completed'
      ? 100
      : status === 'planning'
      ? 5
      : 18;
    const cleanManager = manager.trim();

    const payload: Project = {
      id: editingProject ? editingProject.id : `prj-${Date.now()}`,
      code: code.trim() || `KYN-NEW-${110 + nextIndex}`,
      name: {
        en: nameEn.trim(),
        ar: nameAr.trim() || nameEn.trim(),
      },
      client: {
        en: client.trim(),
        ar: client.trim(),
      },
      location: {
        en: location.trim(),
        ar: location.trim(),
      },
      manager: {
        en: cleanManager || (lang === 'en' ? 'Eng. Tariq Al-Qahtani' : 'م. طارق القحطاني'),
        ar: cleanManager || 'م. طارق القحطاني',
      },
      startDate,
      endDate,
      budgetSar: editingProject ? editingProject.budgetSar : 0,
      progress: numericProgress,
      status,
      activeWirs: Math.max(0, Math.round(Number(activeWirs) || 0)),
      openSubmittals: Math.max(0, Math.round(Number(openSubmittals) || 0)),
    };

    setSubmitting(true);
    try {
      if (editingProject && onUpdateProject) {
        await onUpdateProject(payload);
      } else {
        await onCreateProject(payload);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E143D]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-project-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-[#DFC9EC] rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DFC9EC]">
          <div>
            <h2 id="new-project-modal-title" className="text-base font-bold text-[#231F20]">
              {isEditing ? t.projects.editModalTitle : t.projects.modalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#5E466E]">
              {isEditing ? t.projects.editModalSubtitle : t.common.prototypeMemoryNote}
            </p>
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
                {t.projects.fieldCode}
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.projects.fieldStatus}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              >
                <option value="active">{t.statuses.active}</option>
                <option value="planning">{t.statuses.planning}</option>
                <option value="at_risk">{t.statuses.at_risk}</option>
                <option value="completed">{t.statuses.completed}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
              {t.projects.fieldNameEn} *
            </label>
            <input
              type="text"
              required
              placeholder={
                lang === 'en'
                  ? 'e.g. Riyadh Diplomatic Quarter Annex'
                  : 'مثال: ملحق الحي الدبلوماسي بالرياض'
              }
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
              {t.projects.fieldNameAr}
            </label>
            <input
              type="text"
              dir="rtl"
              placeholder="مثال: مشروع تطوير المبنى الإداري"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.projects.fieldClient} *
              </label>
              <input
                type="text"
                required
                placeholder={lang === 'en' ? 'e.g. Royal Commission' : 'مثال: الهيئة الملكية'}
                value={client}
                onChange={(e) => setClient(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.projects.fieldLocation} *
              </label>
              <input
                type="text"
                required
                placeholder={lang === 'en' ? 'e.g. Riyadh — North' : 'مثال: الرياض — الشمال'}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
              {t.projects.fieldManager}
            </label>
            <input
              type="text"
              placeholder={lang === 'en' ? 'Eng. Tariq Al-Qahtani' : 'م. طارق القحطاني'}
              value={manager}
              onChange={(e) => setManager(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.projects.fieldStartDate}
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                {t.projects.fieldEndDate}
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-data bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
              />
            </div>
          </div>

          {isEditing && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#DFC9EC]">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.projects.fieldProgress}
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={progress}
                  onChange={(e) => setProgress(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-data tabular-nums bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.projects.fieldActiveWirs}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={activeWirs}
                  onChange={(e) => setActiveWirs(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-data tabular-nums bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] mb-1.5">
                  {t.projects.fieldOpenSubmittals}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={openSubmittals}
                  onChange={(e) => setOpenSubmittals(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-data tabular-nums bg-white text-[#231F20] border border-[#C7A6DC] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0068B3] focus:border-[#0068B3]"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DFC9EC]">
            <div>
              {isEditing && editingProject && onRequestDeleteProject && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => onRequestDeleteProject(editingProject)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D83A52] bg-[#FFEAEF] hover:bg-[#FFD6DF] border border-[#D83A52]/25 rounded-[4px] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.actions.removeProject}</span>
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
                {isEditing ? t.actions.save : t.actions.create}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
