import React from 'react';
import type { OrderStatus, PriorityLevel, ReviewStatus } from '../types/domain';

const ORDER_STATUS_META: Record<OrderStatus, { label: string; classes: string; dot: string }> = {
  PENDING_REVIEW: {
    label: 'Pending Review',
    classes: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
  },
  SITE_SURVEY: {
    label: 'Site Survey',
    classes: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
    dot: 'bg-sky-400',
  },
  QUOTED: {
    label: 'Quoted',
    classes: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25',
    dot: 'bg-cyan-400',
  },
  APPROVED: {
    label: 'Approved',
    classes: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-400',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    classes: 'bg-[#0070F3]/15 text-[#38BDF8] border-[#0070F3]/35',
    dot: 'bg-[#00A3FF]',
  },
  COMPLETED: {
    label: 'Completed',
    classes: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  DECLINED: {
    label: 'Declined',
    classes: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
    dot: 'bg-rose-400',
  },
};

export const OrderStatusBadge: React.FC<{ status: OrderStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const meta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.PENDING_REVIEW;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${meta.classes} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: PriorityLevel }> = ({ priority }) => {
  if (priority === 'EMERGENCY') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-rose-500/35 bg-rose-500/15 text-rose-300 text-[11px] font-mono font-medium uppercase tracking-wider whitespace-nowrap">
        Emergency
      </span>
    );
  }
  if (priority === 'URGENT') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-300 text-[11px] font-mono font-medium uppercase tracking-wider whitespace-nowrap">
        Urgent
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-white/[0.08] bg-white/[0.03] text-[#94A3B8] text-[11px] font-mono uppercase tracking-wider whitespace-nowrap">
      Normal
    </span>
  );
};

const REVIEW_STATUS_META: Record<ReviewStatus, { label: string; classes: string }> = {
  PUBLISHED: {
    label: 'Published',
    classes: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  },
  PENDING: {
    label: 'Pending Approval',
    classes: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  },
  PRIVATE_ESCALATION: {
    label: 'Private Escalation',
    classes: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  },
  ARCHIVED: {
    label: 'Archived',
    classes: 'bg-slate-500/10 text-slate-400 border-slate-500/25',
  },
};

export const ReviewStatusBadge: React.FC<{ status: ReviewStatus }> = ({ status }) => {
  const meta = REVIEW_STATUS_META[status] ?? REVIEW_STATUS_META.PENDING;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
};
