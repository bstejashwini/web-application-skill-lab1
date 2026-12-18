import React from 'react';
import {
  AlertTriangle,
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  FileCheck2,
  MinusCircle,
  Send,
  Users,
  XCircle,
} from 'lucide-react';
import { ApplicationStatus, DeadlineUrgency, EligibilityTier } from '../types';

export const EligibilityIndicator: React.FC<{ tier: EligibilityTier }> = ({
  tier,
}) => {
  if (tier === 'Eligible') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        Eligible
      </span>
    );
  }
  if (tier === 'Almost Eligible') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
        Almost Eligible
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
      <XCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
      Not Eligible
    </span>
  );
};

export const DeadlineIndicator: React.FC<{
  urgency: DeadlineUrgency;
  label: string;
}> = ({ urgency, label }) => {
  const tone =
    urgency === 'Overdue'
      ? 'text-red-700'
      : urgency === 'Critical'
        ? 'text-amber-700'
        : urgency === 'Upcoming'
          ? 'text-violet-700'
          : 'text-slate-600';

  const Icon =
    urgency === 'Overdue'
      ? XCircle
      : urgency === 'Critical'
        ? AlertTriangle
        : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium tabular-nums whitespace-nowrap ${tone}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {label}
    </span>
  );
};

export const ApplicationStageIndicator: React.FC<{
  status: ApplicationStatus;
}> = ({ status }) => {
  const config: Record<
    ApplicationStatus,
    { color: string; icon: React.ReactNode }
  > = {
    Saved: {
      color: 'text-slate-600',
      icon: <Bookmark className="h-3.5 w-3.5 shrink-0 text-slate-500" />,
    },
    Applied: {
      color: 'text-navy-800',
      icon: <Send className="h-3.5 w-3.5 shrink-0 text-navy-700" />,
    },
    Assessment: {
      color: 'text-violet-700',
      icon: <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-violet-600" />,
    },
    Interview: {
      color: 'text-amber-700',
      icon: <Users className="h-3.5 w-3.5 shrink-0 text-amber-600" />,
    },
    Offer: {
      color: 'text-emerald-700',
      icon: <Award className="h-3.5 w-3.5 shrink-0 text-emerald-600" />,
    },
    Rejected: {
      color: 'text-red-700',
      icon: <MinusCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />,
    },
  };

  const item = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${item.color}`}
    >
      {item.icon}
      {status}
    </span>
  );
};
