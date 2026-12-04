import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Plus, Search, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import type { ClientRecord, ClientType } from '../types/domain';

export const AdminClientsPage: React.FC = () => {
  const { clients, orders, retainers, saveClient } = useAppData();
  const { pushToast } = useToast();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ClientType>('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [companyName, setCompanyName] = useState('');
  const [primaryContactName, setPrimaryContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [clientType, setClientType] = useState<ClientType>('COMMERCIAL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (typeFilter !== 'ALL' && c.clientType !== typeFilter) return false;
      if (!q) return true;
      return (
        (c.companyName || '').toLowerCase().includes(q) ||
        c.primaryContactName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    });
  }, [clients, search, typeFilter]);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryContactName.trim() || !email.trim()) return;
    const now = new Date().toISOString();
    const next: ClientRecord = {
      id: `client-${Date.now()}`,
      companyName: companyName.trim() || undefined,
      primaryContactName: primaryContactName.trim(),
      email: email.trim(),
      phone: phone.trim() || '(717) 555-0100',
      billingAddress: billingAddress.trim() || 'Central PA',
      clientType,
      leadSource: 'Direct Admin Entry',
      sites: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveClient(next);
    setModalOpen(false);
    setCompanyName('');
    setPrimaryContactName('');
    setEmail('');
    pushToast({ title: 'Client Added to CRM', tone: 'success' });
  };

  return (
    <AdminLayout title="Central PA Clients CRM">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, contact, or email..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0F131A] border border-white/[0.1] text-sm text-white"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | ClientType)}
              className="px-3 py-2 rounded-lg bg-[#0F131A] border border-white/[0.1] text-sm text-white"
            >
              <option value="ALL">All Types</option>
              <option value="COMMERCIAL">Commercial</option>
              <option value="RESIDENTIAL">Residential</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" />
            Add Client Account
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((client) => {
            const clientOrders = orders.filter((o) => o.clientId === client.id);
            const activeRetainer = retainers.find(
              (r) => r.clientId === client.id && r.status === 'ACTIVE'
            );
            return (
              <Link
                key={client.id}
                to={`/admin/clients/${client.id}`}
                className="rounded-xl bg-[#0F131A] border border-white/[0.08] hover:border-[#0070F3]/45 p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#38BDF8]">
                      {client.clientType}
                    </span>
                    {activeRetainer && (
                      <span className="text-[11px] font-mono text-emerald-400">
                        SLA ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Building2 className="w-5 h-5 text-[#00A3FF] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="font-display text-base font-semibold text-white">
                        {client.companyName || client.primaryContactName}
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        {client.primaryContactName} · {client.phone}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[#CBD5E1] line-clamp-2">
                    {client.internalNotes || client.billingAddress}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#00A3FF]" />
                    {client.sites.length} Site(s)
                  </span>
                  <span className="font-mono text-white">
                    {clientOrders.length} Work Order(s)
                  </span>
                </div>
              </Link>
            );
          })}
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
              <h2 className="font-display text-lg font-semibold text-white">New Client Account</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateClient} className="space-y-3">
              <input
                placeholder="Company Name (optional for residential)"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <input
                required
                placeholder="Primary Contact Name *"
                value={primaryContactName}
                onChange={(e) => setPrimaryContactName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <input
                required
                type="email"
                placeholder="Email *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <input
                placeholder="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <input
                placeholder="Billing Address"
                value={billingAddress}
                onChange={(e) => setBillingAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <select
                value={clientType}
                onChange={(e) => setClientType(e.target.value as ClientType)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              >
                <option value="COMMERCIAL">Commercial</option>
                <option value="RESIDENTIAL">Residential</option>
              </select>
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
                  Save Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
