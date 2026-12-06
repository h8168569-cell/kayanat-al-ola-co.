import {
  AlertTriangle,
  Check,
  Clock,
  FileCheck2,
  Minus,
  RotateCcw,
  X,
} from 'lucide-react';
import { Language } from '../types';
import { translations } from '../i18n';

type AnyStatus =
  | 'active'
  | 'planning'
  | 'at_risk'
  | 'completed'
  | 'approved'
  | 'approved_comments'
  | 'under_review'
  | 'revise_resubmit'
  | 'rejected'
  | 'in_progress'
  | 'pending'
  | 'blocked'
  | 'upcoming'
  | 'delayed';

interface StatusIndicatorProps {
  status: AnyStatus;
  lang: Language;
  variant?: 'inline' | 'cell';
}

export function StatusIndicator({
  status,
  lang,
  variant = 'inline',
}: StatusIndicatorProps) {
  const label = translations[lang].statuses[status];

  const getConfig = () => {
    switch (status) {
      case 'approved':
      case 'completed':
      case 'active':
        return {
          textClass: 'text-[#00703C]',
          cellClass: 'bg-[#00854D] text-white',
          icon: <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'approved_comments':
        return {
          textClass: 'text-[#006B68]',
          cellClass: 'bg-[#007A78] text-white',
          icon: <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'in_progress':
        return {
          textClass: 'text-[#00528E]',
          cellClass: 'bg-[#0068B3] text-white',
          icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'under_review':
        return {
          textClass: 'text-[#965400]',
          cellClass: 'bg-[#F29B1E] text-[#231F20]',
          icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'at_risk':
      case 'revise_resubmit':
      case 'delayed':
        return {
          textClass: 'text-[#592775]',
          cellClass: 'bg-[#6F358E] text-white',
          icon: <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'rejected':
      case 'blocked':
        return {
          textClass: 'text-[#B82038]',
          cellClass: 'bg-[#D83A52] text-white',
          icon: <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
      case 'planning':
      case 'pending':
      case 'upcoming':
      default:
        return {
          textClass: 'text-[#4E4A56]',
          cellClass: 'bg-[#5E466E] text-white',
          icon: <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        };
    }
  };

  const { textClass, cellClass, icon } = getConfig();

  if (variant === 'cell') {
    return (
      <span
        className={`w-full min-w-[132px] h-8 px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-[3px] whitespace-nowrap transition-opacity hover:opacity-95 ${cellClass}`}
      >
        {icon}
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${textClass}`}>
      {icon}
      <span>{label}</span>
    </span>
  );
}

interface PriorityIndicatorProps {
  priority: 'high' | 'medium' | 'low';
  lang: Language;
  variant?: 'inline' | 'cell';
}

export function PriorityIndicator({
  priority,
  lang,
  variant = 'inline',
}: PriorityIndicatorProps) {
  const label = translations[lang].priorities[priority];

  if (variant === 'cell') {
    if (priority === 'high') {
      return (
        <span className="w-full min-w-[96px] h-8 px-2.5 inline-flex items-center justify-center gap-1 text-xs font-medium rounded-[3px] bg-[#231F20] text-white whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 text-[#FF642E] shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    }
    if (priority === 'medium') {
      return (
        <span className="w-full min-w-[96px] h-8 px-2.5 inline-flex items-center justify-center text-xs font-medium rounded-[3px] bg-[#2982C7] text-white whitespace-nowrap">
          {label}
        </span>
      );
    }
    return (
      <span className="w-full min-w-[96px] h-8 px-2.5 inline-flex items-center justify-center text-xs font-medium rounded-[3px] bg-[#5E466E] text-white whitespace-nowrap">
        {label}
      </span>
    );
  }

  if (priority === 'high') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B82038] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (priority === 'medium') {
    return <span className="text-xs font-semibold text-[#00528E] whitespace-nowrap">{label}</span>;
  }
  return <span className="text-xs font-medium text-[#5E466E] whitespace-nowrap">{label}</span>;
}
