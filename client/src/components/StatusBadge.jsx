import React from 'react';
import { CheckCircle2, XCircle, Loader2, Clock } from 'lucide-react';

const STATUS_META = {
  QUEUED: { label: 'Queued', color: 'bg-slate-100 text-slate-700 border-slate-200', icon: Clock, spin: false },
  FETCHING_REPO: { label: 'Fetching Repo', color: 'bg-sky-50 text-sky-700 border-sky-200', icon: Loader2, spin: true },
  ANALYZING_STRUCTURE: { label: 'Analyzing Structure', color: 'bg-amber-50 text-amber-800 border-amber-200', icon: Loader2, spin: true },
  GENERATING_AI_INSIGHTS: { label: 'Generating Insights', color: 'bg-teal-50 text-teal-800 border-teal-200', icon: Loader2, spin: true },
  GENERATING_DOCS: { label: 'Building Docs', color: 'bg-teal-50 text-teal-800 border-teal-200', icon: Loader2, spin: true },
  COMPLETED: { label: 'Completed', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2, spin: false },
  FAILED: { label: 'Failed', color: 'bg-rose-50 text-rose-700 border-rose-200', icon: XCircle, spin: false },
};

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.QUEUED;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.color}`}
    >
      <Icon className={`h-3.5 w-3.5 ${meta.spin ? 'animate-spin' : ''}`} />
      {meta.label}
    </span>
  );
}
