import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileCheck,
  Image as ImageIcon,
  MapPin,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { OrderStatusBadge } from '../components/StatusBadge';
import { SignaturePad } from '../components/SignaturePad';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import { formatCurrency } from '../utils/quotes';
import type { ClientReview, JobOrder, OrderStatus, ServicePillar } from '../types/domain';

const PORTAL_STAGES: { key: OrderStatus; label: string }[] = [
  { key: 'PENDING_REVIEW', label: 'Submitted' },
  { key: 'SITE_SURVEY', label: 'Survey' },
  { key: 'QUOTED', label: 'Quoted' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

export const PortalPage: React.FC = () => {
  const { token = '' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    fetchPortalView,
    approveAndSignPortalQuote,
    recordPortalPayment,
    submitClientReview,
    submitJobOrder,
    settings,
  } = useAppData();
  const { pushToast } = useToast();

  const [order, setOrder] = useState<JobOrder | null>(null);
  const [loading, setLoading] = useState(true);

  // E-sign state
  const [signedByName, setSignedByName] = useState('');
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);

  // Payment state
  const [paying, setPaying] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');
  const [allowPublicDisplay, setAllowPublicDisplay] = useState(true);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [submittedReview, setSubmittedReview] = useState<ClientReview | null>(null);

  // Repeat service modal
  const [repeatModalOpen, setRepeatModalOpen] = useState(false);
  const [repeatService, setRepeatService] = useState<ServicePillar>('Network Solutions');
  const [repeatNotes, setRepeatNotes] = useState('');
  const [submittingRepeat, setSubmittingRepeat] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPortalView(token)
      .then((res) => {
        if (!active) return;
        setOrder(res);
        if (res?.contactName) setSignedByName(res.contactName);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, fetchPortalView]);

  // Handle Stripe redirect return if ?payment=success
  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    const pType = searchParams.get('type') === 'BALANCE' ? 'BALANCE' : 'DEPOSIT';
    if (paymentStatus === 'success' && order && !order.depositPaid && pType === 'DEPOSIT') {
      void recordPortalPayment(order.portalToken, order.depositAmount, 'DEPOSIT').then((u) => {
        setOrder(u);
        pushToast({ title: 'Payment Confirmed', tone: 'success' });
      });
    }
  }, [searchParams, order, recordPortalPayment, pushToast]);

  const currentStageIndex = useMemo(() => {
    if (!order) return 0;
    const idx = PORTAL_STAGES.findIndex((s) => s.key === order.status);
    return idx >= 0 ? idx : 0;
  }, [order]);

  const balanceRemaining = useMemo(() => {
    if (!order) return 0;
    return Math.max(0, Math.round(((order.quotedTotal || 0) - (order.totalPaid || 0)) * 100) / 100);
  }, [order]);

  const handleSignApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    if (!signedByName.trim()) {
      pushToast({ title: 'Enter your full legal name to sign.', tone: 'error' });
      return;
    }
    if (!signatureData) {
      pushToast({ title: 'Please draw your signature inside the pad.', tone: 'error' });
      return;
    }

    setSigning(true);
    try {
      const updated = await approveAndSignPortalQuote(
        order.portalToken,
        signedByName.trim(),
        signatureData
      );
      setOrder(updated);
      pushToast({
        title: 'Quote Approved & Signed',
        description: 'Your project is cleared for deposit and dispatch scheduling.',
        tone: 'success',
      });
    } catch (err: any) {
      pushToast({ title: 'Sign-off failed', description: err?.message, tone: 'error' });
    } finally {
      setSigning(false);
    }
  };

  const handlePayment = async (paymentType: 'DEPOSIT' | 'BALANCE', amount: number) => {
    if (!order || amount <= 0) return;
    setPaying(true);
    try {
      const res = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          referenceCode: order.referenceCode,
          portalToken: order.portalToken,
          amount,
          paymentType,
          clientEmail: order.email || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Payment checkout failed');

      if (data.mode === 'stripe' && data.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
        return;
      }

      const updated = await recordPortalPayment(order.portalToken, amount, paymentType);
      setOrder(updated);
      pushToast({
        title: `${paymentType === 'DEPOSIT' ? 'Deposit' : 'Final Balance'} Paid`,
        description: `${formatCurrency(amount)} recorded cleanly on ${order.referenceCode}.`,
        tone: 'success',
      });
    } catch (err: any) {
      pushToast({ title: 'Payment error', description: err?.message, tone: 'error' });
    } finally {
      setPaying(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    if (!revTitle.trim() || !revBody.trim()) {
      pushToast({ title: 'Please fill in headline and feedback.', tone: 'error' });
      return;
    }
    setSubmittingReview(true);
    try {
      const created = await submitClientReview({
        jobOrderId: order.id,
        portalToken: order.portalToken,
        clientId: order.clientId,
        reviewerName: order.contactName,
        companyName: order.companyName,
        city: order.city ? `${order.city}, PA` : 'Central PA',
        serviceCategory: order.services[0] || 'Network Solutions',
        rating,
        title: revTitle,
        body: revBody,
        allowPublicDisplay,
        source: 'PORTAL',
      });
      setSubmittedReview(created);
      setOrder({ ...order, reviewSubmitted: true });
      pushToast({
        title: created.rating >= 4 ? 'Review Submitted!' : 'Urgent Follow-Up Triggered',
        tone: created.rating >= 4 ? 'success' : 'info',
      });
    } catch (err: any) {
      pushToast({ title: 'Review failed', description: err?.message, tone: 'error' });
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleRepeatRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !repeatNotes.trim()) return;
    setSubmittingRepeat(true);
    try {
      const res = await submitJobOrder({
        contactName: order.contactName,
        companyName: order.companyName,
        email: order.email || 'client@centralpa.com',
        phone: order.phone || '(717) 555-0100',
        propertyType: order.propertyType || 'Commercial',
        address: order.address,
        city: order.city,
        county: order.county || 'Cumberland',
        services: [repeatService],
        servicePhase: 'Ongoing Support',
        timeline: 'Within 1-2 Weeks',
        description: `[Follow-up from ${order.referenceCode}] ${repeatNotes}`,
      });
      setRepeatModalOpen(false);
      setRepeatNotes('');
      pushToast({
        title: `Follow-up Ticket ${res.referenceCode} Created`,
        tone: 'success',
      });
      navigate(`/portal/${res.portalToken}`);
    } finally {
      setSubmittingRepeat(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090D] text-[#E2E8F0] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-12 text-center text-sm text-[#94A3B8]">
            Loading encrypted Client Portal...
          </div>
        ) : !order ? (
          <div className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-10 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-white">Client Portal Not Found</h1>
            <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
              Verify your magic portal token or request a new work order directly.
            </p>
            <div className="flex justify-center gap-3">
              <Link
                to="/"
                className="px-4 py-2 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-white"
              >
                Return Home
              </Link>
              <Link
                to="/request-job"
                className="px-4 py-2 rounded-lg bg-[#0070F3] text-xs font-medium text-white"
              >
                Request a Job
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Portal Header */}
            <section className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-[#38BDF8]">
                    {order.referenceCode}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {order.companyName || order.contactName}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#00A3FF]" />
                    {order.address}, {order.city}, PA
                  </span>
                  {order.scheduledDate && (
                    <span className="inline-flex items-center gap-1.5 text-emerald-300">
                      <Calendar className="w-3.5 h-3.5" />
                      Scheduled: {order.scheduledDate}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/api/coi-document"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] hover:bg-[#161C26] text-xs font-medium text-white transition-colors"
                >
                  <FileCheck className="w-4 h-4 text-[#00A3FF]" />
                  Download COI
                </a>
                <button
                  type="button"
                  onClick={() => setRepeatModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0070F3]/15 border border-[#0070F3]/40 hover:bg-[#0070F3]/25 text-xs font-medium text-[#7DD3FC] transition-colors"
                >
                  <PlusCircle className="w-4 h-4" />
                  Request Follow-Up / Support
                </button>
              </div>
            </section>

            {/* 6-Stage Progress Stepper */}
            <section className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6">
              {order.status === 'DECLINED' ? (
                <div className="text-sm text-rose-300">
                  This work order was marked Declined / Archived.{' '}
                  {order.declineReason ? `Note: ${order.declineReason}` : ''}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {PORTAL_STAGES.map((stage, idx) => {
                    const completed = idx < currentStageIndex || order.status === 'COMPLETED';
                    const active = idx === currentStageIndex && order.status !== 'COMPLETED';
                    return (
                      <div
                        key={stage.key}
                        className={`rounded-xl border p-3 ${
                          active
                            ? 'border-[#00A3FF] bg-[#0070F3]/15 text-white'
                            : completed
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                            : 'border-white/[0.06] bg-[#07090D] text-[#64748B]'
                        }`}
                      >
                        <div className="font-mono text-[11px] mb-1">0{idx + 1}</div>
                        <div className="text-xs font-semibold">{stage.label}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Quote & Payment Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <section className="lg:col-span-7 rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Scope &amp; Itemized Proposal
                  </h2>
                  <span className="text-xs font-mono text-[#38BDF8]">
                    {order.services.join(' · ')}
                  </span>
                </div>

                <p className="text-sm text-[#CBD5E1] leading-relaxed">{order.description}</p>

                {order.lineItems.length === 0 ? (
                  <div className="rounded-xl bg-[#07090D] border border-white/[0.06] p-5 text-xs text-[#94A3B8]">
                    Our engineer is reviewing your scope and preparing line-item pricing. Check
                    back shortly—we&apos;ll notify you as soon as your itemized quote is published.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                          <th className="py-2.5 pr-4 font-medium">Description</th>
                          <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                          <th className="py-2.5 px-3 font-medium text-right">Rate</th>
                          <th className="py-2.5 pl-3 font-medium text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {order.lineItems.map((item) => (
                          <tr key={item.id}>
                            <td className="py-3 pr-4">
                              <div className="font-medium text-white">{item.title}</div>
                              <div className="text-[11px] font-mono text-[#64748B]">
                                {item.category}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-[#CBD5E1]">
                              {item.quantity}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-[#CBD5E1]">
                              {formatCurrency(item.unitPrice)}
                            </td>
                            <td className="py-3 pl-3 text-right font-mono font-medium text-white">
                              {formatCurrency(item.quantity * item.unitPrice)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {order.quotedTotal > 0 && (
                  <div className="pt-4 border-t border-white/[0.08] grid grid-cols-3 gap-4 text-xs">
                    <div className="rounded-lg bg-[#07090D] p-3">
                      <div className="text-[#94A3B8]">Quoted Total</div>
                      <div className="font-mono text-base font-bold text-white mt-0.5">
                        {formatCurrency(order.quotedTotal)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#07090D] p-3">
                      <div className="text-[#94A3B8]">Total Paid</div>
                      <div className="font-mono text-base font-bold text-emerald-400 mt-0.5">
                        {formatCurrency(order.totalPaid)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#07090D] p-3">
                      <div className="text-[#94A3B8]">Balance Due</div>
                      <div className="font-mono text-base font-bold text-[#38BDF8] mt-0.5">
                        {formatCurrency(balanceRemaining)}
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* E-Sign & Payment Action Card */}
              <section className="lg:col-span-5 space-y-6">
                {/* E-Signature Block */}
                <div className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Quote Approval &amp; E-Signature
                  </h2>

                  {order.status === 'QUOTED' ? (
                    <form onSubmit={handleSignApprove} className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                          Authorized Signer Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={signedByName}
                          onChange={(e) => setSignedByName(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                        />
                      </div>

                      <SignaturePad onChange={setSignatureData} height={140} />

                      <button
                        type="submit"
                        disabled={signing}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        {signing ? 'Recording Approval...' : 'Approve & E-Sign Quote'}
                      </button>
                    </form>
                  ) : order.signedByName ? (
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-4 space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Approved &amp; Signed by {order.signedByName}
                      </div>
                      {order.signedAt && (
                        <div className="font-mono text-[#94A3B8]">
                          Timestamp: {new Date(order.signedAt).toLocaleString()}
                        </div>
                      )}
                      {order.clientSignatureData && (
                        <img
                          src={order.clientSignatureData}
                          alt="Client signature"
                          className="h-16 rounded border border-white/[0.08] bg-[#07090D] p-1"
                        />
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#94A3B8]">
                      Signature pad activates automatically once Twin Technologies publishes your
                      itemized quote.
                    </p>
                  )}
                </div>

                {/* Deposit & Balance Payment Block */}
                {order.quotedTotal > 0 && (
                  <div className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
                    <h2 className="font-display text-lg font-semibold text-white">
                      Online Deposit &amp; Billing
                    </h2>

                    {balanceRemaining <= 0 ? (
                      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 flex items-center gap-3 text-xs text-emerald-300">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span>Paid in full ({formatCurrency(order.totalPaid)}). Thank you!</span>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {!order.depositPaid && order.depositAmount > 0 && (
                          <button
                            type="button"
                            disabled={paying}
                            onClick={() => void handlePayment('DEPOSIT', order.depositAmount)}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#0070F3] hover:bg-[#0060D3] text-sm font-semibold text-white disabled:opacity-50"
                          >
                            <CreditCard className="w-4 h-4" />
                            {paying
                              ? 'Processing...'
                              : `Pay ${formatCurrency(order.depositAmount)} Project Deposit`}
                          </button>
                        )}
                        {order.depositPaid && balanceRemaining > 0 && (
                          <button
                            type="button"
                            disabled={paying}
                            onClick={() => void handlePayment('BALANCE', balanceRemaining)}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white disabled:opacity-50"
                          >
                            <CreditCard className="w-4 h-4" />
                            {paying
                              ? 'Processing...'
                              : `Pay Remaining Balance (${formatCurrency(balanceRemaining)})`}
                          </button>
                        )}
                        <p className="text-[11px] text-[#64748B]">
                          Secure checkout powered by Stripe (or instant sandbox settlement when
                          configured for preview).
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* Deliverables, Field Checklist & As-Built Vault */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  Technician Installation Checklist
                </h2>
                {order.tasks.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">
                    Installation tasks will appear here once dispatch schedules your technician.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {order.tasks.map((task) => (
                      <li
                        key={task.id}
                        className="flex items-start gap-2.5 rounded-lg bg-[#07090D] border border-white/[0.06] px-3.5 py-2.5 text-xs"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            task.isCompleted ? 'text-emerald-400' : 'text-[#475569]'
                          }`}
                        />
                        <span
                          className={
                            task.isCompleted ? 'text-white' : 'text-[#94A3B8]'
                          }
                        >
                          {task.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  As-Built Vault &amp; Site Photos
                </h2>
                {order.mediaAssets.length === 0 ? (
                  <div className="rounded-xl bg-[#07090D] border border-white/[0.06] p-5 text-xs text-[#94A3B8] flex items-center gap-3">
                    <ImageIcon className="w-5 h-5 text-[#64748B]" />
                    Closeout rack photos, Fluke test results, and port maps will appear here.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {order.mediaAssets.map((asset) => (
                      <div
                        key={asset.id}
                        className="rounded-xl overflow-hidden bg-[#07090D] border border-white/[0.08]"
                      >
                        <img
                          src={asset.fileUrl}
                          alt={asset.caption || asset.fileName}
                          className="w-full h-36 object-cover"
                        />
                        <div className="p-2.5 text-xs">
                          <div className="font-mono text-[10px] text-[#38BDF8]">
                            {asset.category}
                          </div>
                          <div className="text-[#CBD5E1] truncate">
                            {asset.caption || asset.fileName}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Post-Job Review & Smart Reputation Routing (Completed Projects) */}
            {order.status === 'COMPLETED' && (
              <section className="rounded-2xl bg-[#0F131A] border border-[#0070F3]/35 p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <p className="text-xs font-mono uppercase tracking-widest text-[#38BDF8]">
                    Post-Installation Feedback
                  </p>
                  <h2 className="font-display text-2xl font-bold text-white">
                    How Did Twin Technologies Perform on {order.referenceCode}?
                  </h2>
                </div>

                {submittedReview || order.reviewSubmitted ? (
                  <div className="rounded-xl bg-[#07090D] border border-white/[0.1] p-6 space-y-4">
                    {(!submittedReview || submittedReview.rating >= 4) ? (
                      <>
                        <div className="flex items-center gap-3 text-emerald-400">
                          <CheckCircle2 className="w-6 h-6" />
                          <h3 className="font-display text-lg font-semibold text-white">
                            Thank You for Your Feedback!
                          </h3>
                        </div>
                        <p className="text-sm text-[#CBD5E1]">
                          If you have 10 seconds, posting your review to Google helps other Central
                          PA businesses discover local direct technicians.
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {submittedReview && (
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard?.writeText(
                                  `${submittedReview.title}\n\n${submittedReview.body}`
                                );
                                pushToast({ title: 'Copied to Clipboard', tone: 'success' });
                              }}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-white"
                            >
                              <Copy className="w-4 h-4 text-[#00A3FF]" />
                              Copy Review Text
                            </button>
                          )}
                          <a
                            href={settings.googleReviewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-xs font-medium text-white"
                          >
                            Copy &amp; Post to Google Reviews
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-start gap-3 text-amber-300">
                        <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <div className="font-display text-lg font-semibold text-white">
                            Private Escalation Logged
                          </div>
                          <p className="text-sm text-[#CBD5E1]">
                            Your feedback was routed privately to our owner for immediate outreach
                            and remediation.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-4 max-w-2xl">
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className="p-1.5 rounded-lg bg-[#07090D] border border-white/[0.08]"
                        >
                          <Star
                            className={`w-6 h-6 ${
                              star <= rating ? 'fill-amber-400 text-amber-400' : 'text-[#475569]'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-xs font-mono text-amber-300">
                        {rating}/5 Stars
                      </span>
                    </div>

                    <input
                      type="text"
                      required
                      value={revTitle}
                      onChange={(e) => setRevTitle(e.target.value)}
                      placeholder="Short headline (e.g., Seamless Friday VoIP migration)"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                    />
                    <textarea
                      required
                      rows={3}
                      value={revBody}
                      onChange={(e) => setRevBody(e.target.value)}
                      placeholder="Share how the team performed on site..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                    />
                    <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                      <input
                        type="checkbox"
                        checked={allowPublicDisplay}
                        onChange={(e) => setAllowPublicDisplay(e.target.checked)}
                        className="accent-[#0070F3]"
                      />
                      Allow Twin Technologies to publish this testimonial
                    </label>
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-semibold text-white"
                    >
                      {submittingReview ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </form>
                )}
              </section>
            )}
          </div>
        )}
      </main>

      {/* Repeat Service / Support Modal */}
      {repeatModalOpen && order && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-[#0F131A] border border-white/[0.1] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                Request Support or Add-On Work
              </h3>
              <button
                type="button"
                onClick={() => setRepeatModalOpen(false)}
                aria-label="Close modal"
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRepeatRequest} className="space-y-4">
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">Service Needed</label>
                <select
                  value={repeatService}
                  onChange={(e) => setRepeatService(e.target.value as ServicePillar)}
                  className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                >
                  <option value="Network Solutions">Network Solutions</option>
                  <option value="Structured Cabling">Structured Cabling</option>
                  <option value="CCTV Systems">CCTV Systems</option>
                  <option value="VoIP Phone Systems">VoIP Phone Systems</option>
                  <option value="POS Systems">POS Systems</option>
                  <option value="Emergency Troubleshooting">Emergency Troubleshooting</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">Details</label>
                <textarea
                  required
                  rows={3}
                  value={repeatNotes}
                  onChange={(e) => setRepeatNotes(e.target.value)}
                  placeholder="Describe the new drop, camera add-on, or support issue..."
                  className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRepeatModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#161C26] text-xs text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRepeat}
                  className="px-4 py-2 rounded-lg bg-[#0070F3] text-xs font-semibold text-white"
                >
                  {submittingRepeat ? 'Submitting...' : 'Create Support Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};
