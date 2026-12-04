import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  ExternalLink,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { CentralPaMap } from '../components/CentralPaMap';
import { OrderStatusBadge, PriorityBadge } from '../components/StatusBadge';
import { useAppData } from '../context/AppDataContext';
import { computeAggregateRating, formatCurrency } from '../utils/quotes';

interface GroundingPlace {
  title: string;
  uri: string;
  placeId?: string;
}

export const AdminDashboardPage: React.FC = () => {
  const { orders, reviews, retainers } = useAppData();
  const navigate = useNavigate();

  const [groundingQuery, setGroundingQuery] = useState(
    'Electrical & low-voltage supply houses near Mechanicsburg PA'
  );
  const [groundingLoading, setGroundingLoading] = useState(false);
  const [groundingError, setGroundingError] = useState('');
  const [groundingResult, setGroundingResult] = useState<{
    text: string;
    places: GroundingPlace[];
  } | null>(null);

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'PENDING_REVIEW' || o.status === 'SITE_SURVEY'),
    [orders]
  );
  const quotedPipeline = useMemo(
    () =>
      orders
        .filter((o) => ['QUOTED', 'APPROVED', 'IN_PROGRESS'].includes(o.status))
        .reduce((acc, o) => acc + (o.quotedTotal || 0), 0),
    [orders]
  );
  const activeJobs = useMemo(
    () => orders.filter((o) => o.status === 'APPROVED' || o.status === 'IN_PROGRESS'),
    [orders]
  );
  const escalations = useMemo(
    () => reviews.filter((r) => r.status === 'PRIVATE_ESCALATION'),
    [reviews]
  );
  const pendingReviews = useMemo(
    () => reviews.filter((r) => r.status === 'PENDING'),
    [reviews]
  );
  const ratingSummary = useMemo(() => computeAggregateRating(reviews), [reviews]);
  const mrr = useMemo(
    () =>
      retainers
        .filter((r) => r.status === 'ACTIVE')
        .reduce((acc, r) => acc + (r.monthlyAmount || 0), 0),
    [retainers]
  );

  const runMapsGrounding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groundingQuery.trim()) return;
    setGroundingLoading(true);
    setGroundingError('');
    try {
      const res = await fetch('/api/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: groundingQuery.trim(), lat: 40.2361, lng: -76.9794 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Maps grounding unavailable');
      setGroundingResult({ text: data.text || '', places: data.places || [] });
    } catch (err: any) {
      setGroundingError(err?.message || 'Unable to reach Gemini Maps Grounding.');
    } finally {
      setGroundingLoading(false);
    }
  };

  return (
    <AdminLayout title="Operations Command Center">
      <div className="space-y-8">
        {/* KPI Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5">
            <div className="text-xs text-[#94A3B8]">Pending Intake / Survey</div>
            <div className="font-mono text-3xl font-bold text-white mt-2">
              {pendingOrders.length}
            </div>
            <div className="text-xs text-amber-300 mt-1">
              {orders.filter((o) => o.priority === 'EMERGENCY').length} Emergency Priority
            </div>
          </div>

          <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5">
            <div className="text-xs text-[#94A3B8]">Active Pipeline Value</div>
            <div className="font-mono text-3xl font-bold text-[#38BDF8] mt-2">
              {formatCurrency(quotedPipeline)}
            </div>
            <div className="text-xs text-[#94A3B8] mt-1">
              {activeJobs.length} Approved / In-Progress Jobs
            </div>
          </div>

          <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5">
            <div className="text-xs text-[#94A3B8]">Recurring SLA MRR</div>
            <div className="font-mono text-3xl font-bold text-emerald-400 mt-2">
              {formatCurrency(mrr)}
            </div>
            <div className="text-xs text-[#94A3B8] mt-1">
              {retainers.filter((r) => r.status === 'ACTIVE').length} Active Retainers
            </div>
          </div>

          <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5">
            <div className="text-xs text-[#94A3B8]">Reputation &amp; Escalations</div>
            <div className="flex items-center gap-2 mt-2">
              <span className="font-mono text-3xl font-bold text-white">
                {ratingSummary.average.toFixed(1)}
              </span>
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
            </div>
            <div className="text-xs text-rose-300 mt-1">
              {escalations.length} Private Escalation · {pendingReviews.length} Pending Review
            </div>
          </div>
        </section>

        {/* Action Queue & Upcoming Schedule */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                Priority Action Queue
              </h2>
              <Link to="/admin/orders" className="text-xs text-[#38BDF8] hover:underline">
                View All Orders
              </Link>
            </div>

            {escalations.length > 0 && (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3.5 flex items-center justify-between gap-4">
                <div className="flex items-start gap-2.5 text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-rose-200">
                      {escalations.length} Private Client Escalation Needs Follow-Up
                    </div>
                    <div className="text-rose-200/80">
                      {escalations[0].companyName || escalations[0].reviewerName} ({escalations[0].rating}★) — {escalations[0].title}
                    </div>
                  </div>
                </div>
                <Link
                  to="/admin/reviews"
                  className="px-3 py-1.5 rounded-md bg-rose-500/20 border border-rose-500/40 text-xs font-medium text-rose-200 whitespace-nowrap"
                >
                  Resolve
                </Link>
              </div>
            )}

            <div className="divide-y divide-white/[0.06]">
              {pendingOrders.map((o) => (
                <div
                  key={o.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#38BDF8]">{o.referenceCode}</span>
                      <PriorityBadge priority={o.priority} />
                      <OrderStatusBadge status={o.status} />
                    </div>
                    <div className="text-sm font-medium text-white truncate mt-1">
                      {o.companyName || o.contactName} — {o.city}, PA
                    </div>
                    <div className="text-xs text-[#94A3B8] truncate">{o.services.join(' · ')}</div>
                  </div>
                  <Link
                    to={`/admin/orders/${o.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161C26] border border-white/[0.1] hover:border-[#00A3FF]/50 text-xs font-medium text-white shrink-0"
                  >
                    Scope &amp; Quote
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Field Schedule */}
          <div className="lg:col-span-5 rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-white">
              Scheduled Dispatch &amp; Field Mode
            </h2>
            <div className="space-y-3">
              {orders
                .filter((o) => o.scheduledDate && o.status !== 'COMPLETED' && o.status !== 'DECLINED')
                .map((o) => (
                  <div
                    key={o.id}
                    className="rounded-lg bg-[#07090D] border border-white/[0.06] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[#38BDF8]">
                        <Calendar className="w-3.5 h-3.5" />
                        {o.scheduledDate}
                      </span>
                      <OrderStatusBadge status={o.status} />
                    </div>
                    <div className="text-sm font-medium text-white">
                      {o.companyName || o.contactName}
                    </div>
                    <div className="text-xs text-[#94A3B8]">
                      {o.address}, {o.city}, PA
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <Link
                        to={`/admin/orders/${o.id}`}
                        className="text-xs text-[#CBD5E1] hover:text-white underline"
                      >
                        Order Details
                      </Link>
                      <span className="text-white/20">·</span>
                      <Link
                        to={`/admin/orders/${o.id}/field`}
                        className="text-xs text-emerald-400 hover:underline font-medium"
                      >
                        Launch Field Closeout
                      </Link>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </section>

        {/* Central PA Dispatch Map + Gemini Maps Grounding Assistant */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                Central PA Job Site Dispatch Map
              </h2>
              <span className="text-xs font-mono text-[#94A3B8]">Click any site pin</span>
            </div>
            <CentralPaMap
              mode="orders"
              orders={orders}
              heightClass="h-[380px]"
              onSelectOrder={(o) => navigate(`/admin/orders/${o.id}`)}
            />
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00A3FF]" />
              <h2 className="font-display text-base font-semibold text-white">
                Maps Grounding Dispatch Assistant
              </h2>
            </div>
            <p className="text-xs text-[#94A3B8]">
              Locate nearby Central PA electrical supply houses, hardware distributors, or site
              corridor landmarks grounded in live Google Maps data.
            </p>

            <form onSubmit={runMapsGrounding} className="flex gap-2">
              <input
                type="text"
                value={groundingQuery}
                onChange={(e) => setGroundingQuery(e.target.value)}
                placeholder="Find Cat6/supply houses near Harrisburg PA..."
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#00A3FF]"
              />
              <button
                type="submit"
                disabled={groundingLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0070F3] hover:bg-[#0060D3] text-xs font-medium text-white shrink-0 disabled:opacity-50"
              >
                <Search className="w-3.5 h-3.5" />
                {groundingLoading ? 'Searching...' : 'Ask Maps'}
              </button>
            </form>

            {groundingError && <p className="text-xs text-rose-400">{groundingError}</p>}

            {groundingResult && (
              <div className="space-y-3 rounded-lg bg-[#07090D] border border-white/[0.06] p-4 text-xs">
                <p className="text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                  {groundingResult.text}
                </p>
                {groundingResult.places.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
                    <div className="font-mono text-[11px] text-[#38BDF8]">
                      Verified Google Maps Places
                    </div>
                    {groundingResult.places.map((p, idx) => (
                      <a
                        key={idx}
                        href={p.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 text-[#CBD5E1] hover:text-white py-1"
                      >
                        <span className="truncate">{p.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#00A3FF] shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};
