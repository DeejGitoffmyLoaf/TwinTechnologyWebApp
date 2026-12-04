import React, { useMemo, useState } from 'react';
import { Plus, Repeat, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import { formatCurrency } from '../utils/quotes';
import type { RetainerPlan, ServicePillar } from '../types/domain';

export const AdminRetainersPage: React.FC = () => {
  const { retainers, clients, saveRetainer } = useAppData();
  const { pushToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const [planName, setPlanName] = useState('');
  const [monthlyAmount, setMonthlyAmount] = useState('450');
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'QUARTERLY' | 'ANNUAL'>('MONTHLY');
  const [service, setService] = useState<ServicePillar>('Network Solutions');
  const [notes, setNotes] = useState('');

  const mrrTotal = useMemo(
    () =>
      retainers
        .filter((r) => r.status === 'ACTIVE')
        .reduce((acc, r) => acc + (r.monthlyAmount || 0), 0),
    [retainers]
  );

  const handleAddRetainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planName.trim() || !clientId) return;
    const client = clients.find((c) => c.id === clientId);
    const plan: RetainerPlan = {
      id: `ret-${Date.now()}`,
      clientId,
      companyName: client?.companyName || client?.primaryContactName || 'Central PA Client',
      planName: planName.trim(),
      monthlyAmount: Math.max(0, Number(monthlyAmount) || 0),
      billingCycle,
      coveredServices: [service],
      status: 'ACTIVE',
      nextReviewDate: '2027-01-15',
      notes: notes.trim(),
    };
    await saveRetainer(plan);
    setModalOpen(false);
    setPlanName('');
    setNotes('');
    pushToast({ title: 'SLA Retainer Created', tone: 'success' });
  };

  return (
    <AdminLayout title="Recurring Maintenance & SLA Retainers">
      <div className="space-y-6">
        <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#94A3B8]">Total Active Monthly Recurring Revenue</div>
            <div className="font-mono text-3xl font-bold text-emerald-400 mt-1">
              {formatCurrency(mrrTotal)} / mo
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" />
            New SLA Retainer
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {retainers.map((r) => (
            <div
              key={r.id}
              className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono text-[#38BDF8]">
                  <Repeat className="w-3.5 h-3.5" />
                  {r.billingCycle}
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[11px] ${
                    r.status === 'ACTIVE'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-slate-500/15 text-slate-300'
                  }`}
                >
                  {r.status}
                </span>
              </div>

              <div>
                <h2 className="font-display text-base font-semibold text-white">{r.planName}</h2>
                <div className="text-xs text-[#94A3B8] mt-0.5">{r.companyName}</div>
              </div>

              <div className="font-mono text-2xl font-bold text-white">
                {formatCurrency(r.monthlyAmount)}
                <span className="text-xs font-normal text-[#94A3B8]"> / mo</span>
              </div>

              <div className="text-xs text-[#CBD5E1]">{r.coveredServices.join(' · ')}</div>
              {r.notes && <p className="text-xs text-[#94A3B8]">{r.notes}</p>}

              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs">
                <span className="text-[#64748B]">Next SLA Check: {r.nextReviewDate}</span>
                <button
                  type="button"
                  onClick={() =>
                    void saveRetainer({
                      ...r,
                      status: r.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                    })
                  }
                  className="text-[#38BDF8] hover:underline"
                >
                  {r.status === 'ACTIVE' ? 'Pause' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-[#0F131A] border border-white/[0.1] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Add SLA Retainer</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddRetainer} className="space-y-3">
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName || c.primaryContactName}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Retainer Plan Name *"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={0}
                  value={monthlyAmount}
                  onChange={(e) => setMonthlyAmount(e.target.value)}
                  placeholder="Monthly USD"
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm font-mono text-white"
                />
                <select
                  value={billingCycle}
                  onChange={(e) =>
                    setBillingCycle(e.target.value as 'MONTHLY' | 'QUARTERLY' | 'ANNUAL')
                  }
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                >
                  <option value="MONTHLY">MONTHLY</option>
                  <option value="QUARTERLY">QUARTERLY</option>
                  <option value="ANNUAL">ANNUAL</option>
                </select>
              </div>
              <select
                value={service}
                onChange={(e) => setService(e.target.value as ServicePillar)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              >
                <option value="Network Solutions">Network Solutions</option>
                <option value="CCTV Systems">CCTV Systems</option>
                <option value="VoIP Phone Systems">VoIP Phone Systems</option>
                <option value="POS Systems">POS Systems</option>
                <option value="Structured Cabling">Structured Cabling</option>
              </select>
              <textarea
                rows={2}
                placeholder="SLA terms and hardware covered..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#161C26] text-xs text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0070F3] text-xs font-semibold text-white"
                >
                  Create Retainer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
