import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, MessageSquare, Plus, Star, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { ReviewStatusBadge } from '../components/StatusBadge';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import type { ReviewSource, ReviewStatus } from '../types/domain';

const TABS: { key: 'ALL' | ReviewStatus; label: string }[] = [
  { key: 'ALL', label: 'All Reviews' },
  { key: 'PENDING', label: 'Pending Approval' },
  { key: 'PRIVATE_ESCALATION', label: 'Private Escalations' },
  { key: 'PUBLISHED', label: 'Published' },
  { key: 'ARCHIVED', label: 'Archived' },
];

export const AdminReviewsPage: React.FC = () => {
  const { reviews, moderateReview, importLegacyReview } = useAppData();
  const { pushToast } = useToast();

  const [activeTab, setActiveTab] = useState<'ALL' | ReviewStatus>('ALL');
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  const [importOpen, setImportOpen] = useState(false);
  const [impName, setImpName] = useState('');
  const [impCompany, setImpCompany] = useState('');
  const [impCity, setImpCity] = useState('Harrisburg, PA');
  const [impCategory, setImpCategory] = useState('Structured Cabling');
  const [impRating, setImpRating] = useState(5);
  const [impTitle, setImpTitle] = useState('');
  const [impBody, setImpBody] = useState('');
  const [impSource, setImpSource] = useState<ReviewSource>('GOOGLE_IMPORT');

  const filtered = useMemo(() => {
    if (activeTab === 'ALL') return reviews;
    return reviews.filter((r) => r.status === activeTab);
  }, [reviews, activeTab]);

  const handleSaveReply = async (reviewId: string) => {
    if (!replyDraft.trim()) return;
    await moderateReview(reviewId, {
      ownerReply: replyDraft.trim(),
      ownerRepliedAt: new Date().toISOString(),
    });
    setReplyTargetId(null);
    setReplyDraft('');
    pushToast({ title: 'Owner Reply Saved', tone: 'success' });
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!impName.trim() || !impTitle.trim() || !impBody.trim()) return;
    await importLegacyReview({
      reviewerName: impName.trim(),
      companyName: impCompany.trim() || undefined,
      city: impCity.trim(),
      serviceCategory: impCategory,
      rating: impRating,
      title: impTitle.trim(),
      body: impBody.trim(),
      allowPublicDisplay: true,
      status: 'PUBLISHED',
      isFeatured: false,
      source: impSource,
    });
    setImportOpen(false);
    setImpName('');
    setImpTitle('');
    setImpBody('');
    pushToast({ title: 'Legacy Review Imported & Published', tone: 'success' });
  };

  return (
    <AdminLayout title="Reputation & Reviews Moderation">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${
                  activeTab === t.key
                    ? 'border-[#00A3FF] bg-[#0070F3]/20 text-white'
                    : 'border-white/[0.08] bg-[#0F131A] text-[#94A3B8] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" />
            Import Legacy Review
          </button>
        </div>

        <div className="space-y-4">
          {filtered.map((rev) => (
            <article
              key={rev.id}
              className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <ReviewStatusBadge status={rev.status} />
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs font-mono text-[#38BDF8]">{rev.serviceCategory}</span>
                  <span className="text-[11px] font-mono text-[#64748B]">{rev.source}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {rev.status !== 'PUBLISHED' && (
                    <button
                      type="button"
                      onClick={() =>
                        void moderateReview(rev.id, { status: 'PUBLISHED' }).then(() =>
                          pushToast({ title: 'Review Approved & Published', tone: 'success' })
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Publish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void moderateReview(rev.id, { isFeatured: !rev.isFeatured }).then(() =>
                        pushToast({
                          title: rev.isFeatured ? 'Removed from Featured' : 'Marked Featured',
                          tone: 'info',
                        })
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border ${
                      rev.isFeatured
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                        : 'bg-[#07090D] border-white/[0.1] text-[#94A3B8]'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    {rev.isFeatured ? 'Featured' : 'Feature'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTargetId(rev.id);
                      setReplyDraft(rev.ownerReply || '');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#161C26] border border-white/[0.1] text-white"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Reply
                  </button>
                  {rev.status !== 'ARCHIVED' && (
                    <button
                      type="button"
                      onClick={() =>
                        void moderateReview(rev.id, { status: 'ARCHIVED' }).then(() =>
                          pushToast({ title: 'Review Archived', tone: 'info' })
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/10 border border-rose-500/25 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Archive
                    </button>
                  )}
                </div>
              </div>

              <div>
                <h2 className="font-display text-base font-semibold text-white">{rev.title}</h2>
                <p className="text-sm text-[#CBD5E1] mt-1">&ldquo;{rev.body}&rdquo;</p>
                <div className="text-xs text-[#94A3B8] mt-2">
                  {rev.reviewerName}
                  {rev.companyName ? ` · ${rev.companyName}` : ''} · {rev.city}
                </div>
              </div>

              {rev.ownerReply && replyTargetId !== rev.id && (
                <div className="rounded-lg bg-[#07090D] border border-[#0070F3]/25 p-3 text-xs">
                  <div className="font-semibold text-[#38BDF8] mb-1">Owner Reply</div>
                  <div className="text-[#CBD5E1]">{rev.ownerReply}</div>
                </div>
              )}

              {replyTargetId === rev.id && (
                <div className="rounded-lg bg-[#07090D] border border-white/[0.1] p-3 space-y-2">
                  <textarea
                    rows={2}
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder="Write official Twin Technologies owner reply..."
                    className="w-full px-3 py-2 rounded bg-[#0F131A] border border-white/[0.1] text-xs text-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReplyTargetId(null)}
                      className="px-3 py-1 rounded bg-[#161C26] text-xs text-[#CBD5E1]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveReply(rev.id)}
                      className="px-3 py-1 rounded bg-[#0070F3] text-xs font-semibold text-white"
                    >
                      Save Reply
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>

      {/* Import Legacy Review Modal */}
      {importOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-[#0F131A] border border-white/[0.1] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                Import Legacy / Google Review
              </h3>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                aria-label="Close modal"
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleImportSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Reviewer Name *"
                  value={impName}
                  onChange={(e) => setImpName(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
                <input
                  placeholder="Company"
                  value={impCompany}
                  onChange={(e) => setImpCompany(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
                <input
                  required
                  placeholder="City, PA *"
                  value={impCity}
                  onChange={(e) => setImpCity(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
                <select
                  value={impSource}
                  onChange={(e) => setImpSource(e.target.value as ReviewSource)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                >
                  <option value="GOOGLE_IMPORT">Google Import</option>
                  <option value="LEGACY_IMPORT">Field Nation / Legacy</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={impCategory}
                  onChange={(e) => setImpCategory(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                >
                  <option value="Structured Cabling">Structured Cabling</option>
                  <option value="CCTV Systems">CCTV Systems</option>
                  <option value="VoIP Phone Systems">VoIP Phone Systems</option>
                  <option value="POS Systems">POS Systems</option>
                  <option value="Network Solutions">Network Solutions</option>
                </select>
                <select
                  value={impRating}
                  onChange={(e) => setImpRating(Number(e.target.value))}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                >
                  <option value={5}>5 Stars</option>
                  <option value={4}>4 Stars</option>
                  <option value={3}>3 Stars</option>
                </select>
              </div>
              <input
                required
                placeholder="Headline *"
                value={impTitle}
                onChange={(e) => setImpTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <textarea
                required
                rows={3}
                placeholder="Review quote..."
                value={impBody}
                onChange={(e) => setImpBody(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#161C26] text-xs text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0070F3] text-xs font-semibold text-white"
                >
                  Import &amp; Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
