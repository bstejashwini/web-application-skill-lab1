import React, { useState } from 'react';
import { ApplicationStatus, EligibilityTier } from '../types';

interface EligibilityChartProps {
  eligible: number;
  almost: number;
  notEligible: number;
  onFilterSelect: (tier: EligibilityTier) => void;
}

export const EligibilityDonutChart: React.FC<EligibilityChartProps> = ({
  eligible,
  almost,
  notEligible,
  onFilterSelect,
}) => {
  const [hovered, setHovered] = useState<EligibilityTier | null>(null);
  const total = eligible + almost + notEligible;

  const segments: {
    label: EligibilityTier;
    count: number;
    color: string;
    trackBg: string;
  }[] = [
    {
      label: 'Eligible',
      count: eligible,
      color: '#6D28D9',
      trackBg: 'bg-violet-600',
    },
    {
      label: 'Almost Eligible',
      count: almost,
      color: '#0B1437',
      trackBg: 'bg-[#0B1437]',
    },
    {
      label: 'Not Eligible',
      count: notEligible,
      color: '#CBD5E1',
      trackBg: 'bg-slate-300',
    },
  ];

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeFraction = 0;

  const activeSegment = segments.find((s) => s.label === hovered);
  const centerValue = activeSegment
    ? activeSegment.count
    : eligible;
  const centerCaption = activeSegment
    ? activeSegment.label
    : 'Eligible';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Eligibility Breakdown
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Profile match across {total} tracked roles
          </p>
        </div>
        <span className="font-mono text-xs font-medium text-violet-700 tabular-nums">
          {total > 0 ? Math.round((eligible / total) * 100) : 0}% ready
        </span>
      </div>

      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 140 140"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label="Eligibility distribution donut chart"
          >
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#F1F5F9"
              strokeWidth="16"
            />
            {total > 0 &&
              segments.map((seg) => {
                const fraction = seg.count / total;
                const dashLength = fraction * circumference;
                const dashOffset = -cumulativeFraction * circumference;
                cumulativeFraction += fraction;
                if (seg.count === 0) return null;

                return (
                  <circle
                    key={seg.label}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={hovered === seg.label ? '19' : '16'}
                    strokeDasharray={`${dashLength} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setHovered(seg.label)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onFilterSelect(seg.label)}
                  />
                );
              })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {centerValue}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              {centerCaption}
            </span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-3">
          {segments.map((seg) => {
            const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
            return (
              <button
                key={seg.label}
                type="button"
                onMouseEnter={() => setHovered(seg.label)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onFilterSelect(seg.label)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-violet-600"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                  <span
                    className={`h-2.5 w-2.5 rounded-xs ${seg.trackBg}`}
                    aria-hidden="true"
                  />
                  {seg.label}
                </span>
                <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                  {seg.count} ({pct}%)
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface PipelineChartProps {
  counts: Record<ApplicationStatus, number>;
  onStageClick: (stage: ApplicationStatus) => void;
}

const STAGE_ORDER: {
  stage: ApplicationStatus;
  barClass: string;
}[] = [
  { stage: 'Saved', barClass: 'bg-slate-400' },
  { stage: 'Applied', barClass: 'bg-[#1D2F6F]' },
  { stage: 'Assessment', barClass: 'bg-violet-500' },
  { stage: 'Interview', barClass: 'bg-violet-700' },
  { stage: 'Offer', barClass: 'bg-emerald-600' },
  { stage: 'Rejected', barClass: 'bg-red-500' },
];

export const ApplicationPipelineChart: React.FC<PipelineChartProps> = ({
  counts,
  onStageClick,
}) => {
  const values = Object.values(counts);
  const maxCount = Math.max(1, ...values);
  const totalApps = values.reduce((acc, v) => acc + v, 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Application Pipeline
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Stage distribution across {totalApps} tracked submissions
          </p>
        </div>
        <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
          {counts.Interview + counts.Offer} active finals
        </span>
      </div>

      <div className="mt-5 space-y-3">
        {STAGE_ORDER.map(({ stage, barClass }) => {
          const val = counts[stage] || 0;
          const widthPct = val === 0 ? 0 : Math.max(8, Math.round((val / maxCount) * 100));

          return (
            <button
              key={stage}
              type="button"
              onClick={() => onStageClick(stage)}
              className="group grid w-full grid-cols-[96px_1fr_32px] items-center gap-3 rounded-md py-1 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-violet-600"
            >
              <span className="text-xs font-medium text-slate-700 group-hover:text-slate-900">
                {stage}
              </span>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${barClass} transition-all duration-300`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
              <span className="text-right font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {val}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
