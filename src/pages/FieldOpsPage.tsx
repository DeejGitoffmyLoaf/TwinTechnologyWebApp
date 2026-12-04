import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  MapPin,
  Navigation,
  Plus,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { OrderStatusBadge } from '../components/StatusBadge';
import { SignaturePad } from '../components/SignaturePad';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import type { JobOrder, MediaAsset, WorkOrderTask } from '../types/domain';

export const FieldOpsPage: React.FC = () => {
  const { id = '' } = useParams();
  const { orders, updateJobOrder } = useAppData();
  const { pushToast } = useToast();

  const sourceOrder = useMemo(() => orders.find((o) => o.id === id), [orders, id]);
  const [draft, setDraft] = useState<JobOrder | null>(null);
  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [signerName, setSignerName] = useState('');
  const [sigData, setSigData] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (sourceOrder) {
      setDraft(sourceOrder);
      setSignerName(sourceOrder.signedByName || sourceOrder.contactName);
    }
  }, [sourceOrder]);

  if (!draft) {
    return (
      <AdminLayout title="Field Closeout">
        <div className="p-6 text-sm text-[#94A3B8]">Work order not found.</div>
      </AdminLayout>
    );
  }

  const toggleTask = (taskId: string) => {
    const nextTasks: WorkOrderTask[] = draft.tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            isCompleted: !t.isCompleted,
            completedAt: !t.isCompleted ? new Date().toISOString() : undefined,
          }
        : t
    );
    setDraft({ ...draft, tasks: nextTasks });
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskLabel.trim()) return;
    const task: WorkOrderTask = {
      id: `t-${Date.now()}`,
      label: newTaskLabel.trim(),
      isCompleted: false,
      sortOrder: draft.tasks.length + 1,
    };
    setDraft({ ...draft, tasks: [...draft.tasks, task] });
    setNewTaskLabel('');
  };

  const uploadCloseoutPhoto = async (
    files: FileList | null,
    category: MediaAsset['category']
  ) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const file = files[0];
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/uploads', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Upload failed');
      const asset: MediaAsset = {
        id: `m-${Date.now()}`,
        fileUrl: data.fileUrl,
        fileName: data.fileName,
        fileType: data.fileType,
        category,
        showInClientPortal: true,
        showInPortfolio: category === 'AFTER' || category === 'CLOSEOUT',
        caption: `${category} photo captured in field`,
        uploadedAt: new Date().toISOString(),
      };
      setDraft({ ...draft, mediaAssets: [...draft.mediaAssets, asset] });
      pushToast({ title: `${category} Photo Attached`, tone: 'success' });
    } catch (err: any) {
      pushToast({ title: 'Upload failed', description: err?.message, tone: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const toggleShowInPortal = (assetId: string) => {
    setDraft({
      ...draft,
      mediaAssets: draft.mediaAssets.map((m) =>
        m.id === assetId ? { ...m, showInClientPortal: !m.showInClientPortal } : m
      ),
    });
  };

  const handleCompleteJob = async () => {
    setSaving(true);
    try {
      const updated: JobOrder = {
        ...draft,
        status: 'COMPLETED',
        signedByName: signerName.trim() || draft.contactName,
        clientSignatureData: sigData || draft.clientSignatureData,
        signedAt: new Date().toISOString(),
      };
      await updateJobOrder(updated);
      setDraft(updated);
      pushToast({
        title: `Job ${updated.referenceCode} Completed!`,
        description: 'As-Built photos & sign-off synced to Client Portal.',
        tone: 'success',
      });
    } finally {
      setSaving(false);
    }
  };

  const mapsDirUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${draft.address}, ${draft.city}, PA`
  )}`;

  return (
    <AdminLayout title={`Field Closeout · ${draft.referenceCode}`}>
      <div className="max-w-2xl mx-auto space-y-5">
        <Link
          to={`/admin/orders/${draft.id}`}
          className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Full Order View
        </Link>

        {/* Briefing Card */}
        <section className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-[#38BDF8]">
              {draft.referenceCode}
            </span>
            <OrderStatusBadge status={draft.status} />
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            {draft.companyName || draft.contactName}
          </h2>
          <p className="text-xs text-[#CBD5E1] flex items-start gap-1.5">
            <MapPin className="w-4 h-4 text-[#00A3FF] shrink-0 mt-0.5" />
            <span>
              {draft.address}, {draft.city}, PA
            </span>
          </p>
          <p className="text-xs text-[#94A3B8] leading-relaxed">{draft.description}</p>

          <a
            href={mapsDirUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#0070F3] hover:bg-[#0060D3] text-sm font-semibold text-white"
          >
            <Navigation className="w-4 h-4" />
            Launch Google Maps Navigation
          </a>
        </section>

        {/* Field Checklist */}
        <section className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">
            On-Site Installation Checklist
          </h3>
          <div className="space-y-2">
            {draft.tasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTask(t.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg border text-left text-sm transition-colors ${
                  t.isCompleted
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-white'
                    : 'border-white/[0.08] bg-[#07090D] text-[#CBD5E1]'
                }`}
              >
                <CheckCircle2
                  className={`w-5 h-5 shrink-0 ${
                    t.isCompleted ? 'text-emerald-400' : 'text-[#475569]'
                  }`}
                />
                <span className={t.isCompleted ? 'line-through text-[#94A3B8]' : ''}>
                  {t.label}
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={addTask} className="flex gap-2">
            <input
              type="text"
              value={newTaskLabel}
              onChange={(e) => setNewTaskLabel(e.target.value)}
              placeholder="Add field task..."
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-[#161C26] border border-white/[0.1] text-white"
              aria-label="Add checklist task"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </section>

        {/* Closeout Photos */}
        <section className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">
            Before / After / Closeout Photos
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-lg border border-dashed border-white/[0.18] bg-[#07090D] text-xs text-white cursor-pointer">
              <Camera className="w-4 h-4 text-amber-300" />
              {uploading ? 'Uploading...' : 'Add BEFORE Photo'}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => void uploadCloseoutPhoto(e.target.files, 'BEFORE')}
              />
            </label>
            <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-lg border border-dashed border-[#00A3FF]/40 bg-[#07090D] text-xs text-[#7DD3FC] cursor-pointer">
              <Camera className="w-4 h-4 text-[#00A3FF]" />
              {uploading ? 'Uploading...' : 'Add AFTER / Closeout'}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => void uploadCloseoutPhoto(e.target.files, 'AFTER')}
              />
            </label>
          </div>

          {draft.mediaAssets.length > 0 && (
            <div className="space-y-2">
              {draft.mediaAssets.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-[#07090D] border border-white/[0.06] p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={m.fileUrl}
                      alt={m.fileName}
                      className="w-12 h-12 rounded object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-[#38BDF8]">{m.category}</div>
                      <div className="text-white truncate">{m.fileName}</div>
                    </div>
                  </div>
                  <label className="flex items-center gap-1.5 text-[11px] text-[#CBD5E1] shrink-0">
                    <input
                      type="checkbox"
                      checked={m.showInClientPortal}
                      onChange={() => toggleShowInPortal(m.id)}
                      className="accent-[#0070F3]"
                    />
                    Portal
                  </label>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* On-Site Manager Sign-Off */}
        <section className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">
            On-Site Completion Sign-Off
          </h3>
          <input
            type="text"
            value={signerName}
            onChange={(e) => setSignerName(e.target.value)}
            placeholder="On-site manager name"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
          />
          <SignaturePad onChange={setSigData} height={140} label="Capture finger or stylus sign-off" />

          <div className="flex gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void updateJobOrder(draft).then(() =>
                  pushToast({ title: 'Field Progress Saved', tone: 'success' })
                )
              }
              className="flex-1 py-3 rounded-lg bg-[#161C26] border border-white/[0.1] text-sm font-medium text-white"
            >
              Save Progress
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleCompleteJob()}
              className="flex-1 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white"
            >
              {saving ? 'Completing...' : 'Complete Job & Sync'}
            </button>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};
