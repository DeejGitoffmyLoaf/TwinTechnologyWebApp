import React, { useMemo, useState } from 'react';
import { z } from 'zod';
import { CheckCircle2, Copy, ExternalLink, ShieldAlert, Star } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useAppData } from '../context/AppDataContext';
import { computeAggregateRating } from '../utils/quotes';
import { useToast } from '../components/Toast';
import type { ClientReview } from '../types/domain';

const CATEGORIES = [
  'All',
  'Structured Cabling',
  'CCTV Systems',
  'VoIP Phone Systems',
  'POS Systems',
  'Network Solutions',
];

const reviewSchema = z.object({
  reviewerName: z.string().min(2, 'Please enter your name.'),
  companyName: z.string().optional(),
  city: z.string().min(2, 'Please enter your city (e.g., Mechanicsburg, PA).'),
  serviceCategory: z.string().min(2),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3, 'Please provide a short headline.'),
  body: z.string().min(12, 'Please share a few details about the installation or support.'),
  allowPublicDisplay: z.boolean(),
});

export const ReviewsPage: React.FC = () => {
  const { reviews, settings, submitClientReview } = useAppData();
  const { pushToast } = useToast();

  const [filter, setFilter] = useState('All');
  const [reviewerName, setReviewerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [city, setCity] = useState('');
  const [serviceCategory, setServiceCategory] = useState('Structured Cabling');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [allowPublicDisplay, setAllowPublicDisplay] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedReview, setSubmittedReview] = useState<ClientReview | null>(null);

  const published = useMemo(
    () => reviews.filter((r) => r.status === 'PUBLISHED'),
    [reviews]
  );
  const summary = useMemo(() => computeAggregateRating(reviews), [reviews]);

  const filtered = useMemo(() => {
    if (filter === 'All') return published;
    return published.filter((r) => r.serviceCategory === filter);
  }, [filter, published]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsed = reviewSchema.safeParse({
      reviewerName,
      companyName,
      city,
      serviceCategory,
      rating,
      title,
      body,
      allowPublicDisplay,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Please review the form fields.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitClientReview({
        ...parsed.data,
        source: 'PUBLIC_FORM',
      });
      setSubmittedReview(created);
      pushToast({
        title:
          created.rating >= 4
            ? 'Thank you for your 5-star feedback!'
            : 'Feedback Escalated to Leadership',
        description:
          created.rating >= 4
            ? 'Your review has been queued for verification.'
            : 'Our Central PA operations lead has been notified immediately.',
        tone: created.rating >= 4 ? 'success' : 'info',
      });
    } catch (err: any) {
      setFormError(err?.message || 'Unable to submit review right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyForGoogle = async () => {
    if (!submittedReview) return;
    try {
      await navigator.clipboard.writeText(`${submittedReview.title}\n\n${submittedReview.body}`);
      pushToast({
        title: 'Review Text Copied',
        description: 'Paste it right into our Google Business Profile window.',
        tone: 'success',
      });
    } catch {
      pushToast({
        title: 'Copy unavailable',
        description: 'Select your review text manually to copy.',
        tone: 'info',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#07090D] text-[#E2E8F0] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        {/* Header & Aggregate Scoreboard */}
        <section className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-widest text-[#00A3FF]">
              Central PA Client Reputation
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Verified Client Reviews &amp; Project Stories
            </h1>
            <p className="text-sm text-[#94A3B8]">
              Real installations completed across Harrisburg, Mechanicsburg, Hershey, Lancaster,
              York, Carlisle, and Lebanon.
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0 rounded-xl bg-[#07090D] border border-white/[0.08] px-6 py-4">
            <div>
              <div className="font-mono text-4xl font-bold text-white tabular-nums">
                {summary.average.toFixed(1)}
              </div>
              <div className="flex items-center gap-1 text-amber-400 mt-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <div className="text-xs text-[#94A3B8] mt-1">
                {summary.count} Verified Reviews
              </div>
            </div>
            <div className="space-y-1.5 text-xs font-mono text-[#94A3B8] min-w-[130px]">
              {([5, 4, 3] as const).map((star) => {
                const count = summary.distribution[star] || 0;
                const pct = summary.count > 0 ? Math.round((count / summary.count) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-2">
                    <span className="w-6">{star}★</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-5 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Filter Pills + Grid */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === cat
                      ? 'border-[#00A3FF]/60 bg-[#0070F3]/20 text-white'
                      : 'border-white/[0.08] bg-[#0F131A] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <a
              href="#submit"
              className="px-4 py-2 rounded-lg bg-[#0070F3] hover:bg-[#0060D3] text-xs font-medium text-white transition-colors"
            >
              Submit a Review
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((rev) => (
              <article
                key={rev.id}
                className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-amber-400" />
                      ))}
                    </div>
                    <span className="text-[11px] font-mono text-[#38BDF8]">
                      {rev.serviceCategory}
                    </span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-white">{rev.title}</h2>
                  <p className="text-sm text-[#CBD5E1] leading-relaxed">&ldquo;{rev.body}&rdquo;</p>
                  {rev.thumbnailUrl && (
                    <img
                      src={rev.thumbnailUrl}
                      alt={rev.title}
                      className="w-full h-36 object-cover rounded-lg border border-white/[0.06]"
                    />
                  )}
                  {rev.ownerReply && (
                    <div className="rounded-lg bg-[#07090D] border border-[#0070F3]/25 p-3 text-xs">
                      <div className="font-semibold text-[#38BDF8] mb-1">
                        Twin Technologies Owner Reply
                      </div>
                      <p className="text-[#94A3B8]">{rev.ownerReply}</p>
                    </div>
                  )}
                </div>
                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">{rev.reviewerName}</div>
                    <div className="text-[#94A3B8]">
                      {rev.companyName ? `${rev.companyName} · ` : ''}
                      {rev.city}
                    </div>
                  </div>
                  <span className="font-mono text-emerald-400 text-[11px]">Verified</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Submit Review Form */}
        <section id="submit" className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6 sm:p-8 max-w-3xl mx-auto w-full">
          <h2 className="font-display text-2xl font-bold text-white mb-2">
            Share Your Experience with Twin Technologies
          </h2>
          <p className="text-sm text-[#94A3B8] mb-6">
            Whether we installed Cat6 drops, cameras, VoIP handsets, POS terminals, or rescued a
            network outage, your feedback keeps our Central PA service sharp.
          </p>

          {submittedReview ? (
            <div className="rounded-xl bg-[#07090D] border border-white/[0.1] p-6 space-y-4">
              {submittedReview.rating >= 4 ? (
                <>
                  <div className="flex items-center gap-3 text-emerald-400">
                    <CheckCircle2 className="w-6 h-6 shrink-0" />
                    <h3 className="font-display text-lg font-semibold text-white">
                      Thank You! Your {submittedReview.rating}-Star Review Is Queued
                    </h3>
                  </div>
                  <p className="text-sm text-[#CBD5E1]">
                    Help other Central PA businesses find a local contractor directly by posting a
                    copy to our Google Business Profile.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleCopyForGoogle}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-white hover:bg-[#1E2634]"
                    >
                      <Copy className="w-4 h-4 text-[#00A3FF]" />
                      Copy Review Text
                    </button>
                    <a
                      href={settings.googleReviewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-xs font-medium text-white"
                    >
                      Post to Google Reviews
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3 text-amber-400">
                    <ShieldAlert className="w-6 h-6 shrink-0" />
                    <h3 className="font-display text-lg font-semibold text-white">
                      Direct Priority Escalation Logged
                    </h3>
                  </div>
                  <p className="text-sm text-[#CBD5E1]">
                    We take anything below 4 stars seriously. Your note has been routed privately
                    to our Central PA operations owner for immediate follow-up and resolution.
                  </p>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubmittedReview(null);
                  setTitle('');
                  setBody('');
                }}
                className="text-xs text-[#38BDF8] hover:underline"
              >
                Submit another review
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-2">
                  Overall Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1.5 rounded-lg bg-[#07090D] border border-white/[0.08] hover:border-amber-400/50 transition-colors"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating ? 'fill-amber-400 text-amber-400' : 'text-[#475569]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-mono text-amber-300">{rating}/5 Stars</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Jordan Alvarez"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Company / Property
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Susquehanna Logistics"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Central PA City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mechanicsburg, PA"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Service Category *
                  </label>
                  <select
                    value={serviceCategory}
                    onChange={(e) => setServiceCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Review Headline *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Clean rack remediation and fast turnaround"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Review Details *
                </label>
                <textarea
                  required
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Describe the project, punctuality, and system performance..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowPublicDisplay}
                  onChange={(e) => setAllowPublicDisplay(e.target.checked)}
                  className="rounded border-white/20 bg-[#07090D] accent-[#0070F3]"
                />
                Allow Twin Technologies to display this testimonial publicly after verification
              </label>

              {formError && <p className="text-xs text-rose-400">{formError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
              >
                {submitting ? 'Submitting Review...' : 'Submit Verified Review'}
              </button>
            </form>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
};
