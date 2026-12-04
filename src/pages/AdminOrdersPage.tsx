import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Columns3, Plus, Search, Table as TableIcon, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { OrderStatusBadge, PriorityBadge } from '../components/StatusBadge';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import { formatCurrency } from '../utils/quotes';
import type { OrderStatus, ServicePillar } from '../types/domain';

const STATUS_COLUMNS: { key: OrderStatus; label: string }[] = [
  { key: 'PENDING_REVIEW', label: 'Pending Review' },
  { key: 'SITE_SURVEY', label: 'Site Survey' },
  { key: 'QUOTED', label: 'Quoted' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

export const AdminOrdersPage: React.FC = () => {
  const { orders, createDirectJobOrder } = useAppData();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [contactName, setContactName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Mechanicsburg');
  const [county, setCounty] = useState('Cumberland');
  const [service, setService] = useState<ServicePillar>('Structured Cabling');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.referenceCode.toLowerCase().includes(q) ||
        o.contactName.toLowerCase().includes(q) ||
        (o.companyName || '').toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const handleCreateDirectOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !email.trim() || !address.trim()) return;
    setCreating(true);
    try {
      const created = await createDirectJobOrder({
        contactName,
        companyName,
        email,
        phone: phone || '(717) 555-0100',
        propertyType: 'Commercial / Office',
        address,
        city,
        county,
        services: [service],
        servicePhase: 'New Installation',
        timeline: 'Within 1-2 Weeks',
        description: description || 'Direct admin-created work order.',
      });
      setNewModalOpen(false);
      pushToast({ title: `Created ${created.referenceCode}`, tone: 'success' });
      navigate(`/admin/orders/${created.id}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <AdminLayout title="Work Orders & Quote Pipeline">
      <div className="space-y-6">
        {/* Controls Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search TT-2026, client, or city..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0F131A] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#0F131A] border border-white/[0.1] text-sm text-white"
            >
              <option value="ALL">All Statuses</option>
              {STATUS_COLUMNS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
              <option value="DECLINED">Declined</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-lg border border-white/[0.1] bg-[#0F131A] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                  viewMode === 'table' ? 'bg-[#0070F3] text-white' : 'text-[#94A3B8]'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                  viewMode === 'kanban' ? 'bg-[#0070F3] text-white' : 'text-[#94A3B8]'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                Kanban
              </button>
            </div>

            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-xs font-semibold text-white whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              New Direct Job Order
            </button>
          </div>
        </div>

        {/* Table View */}
        {viewMode === 'table' ? (
          <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                  <th className="py-3 px-4 font-medium">Reference</th>
                  <th className="py-3 px-4 font-medium">Client / Site</th>
                  <th className="py-3 px-4 font-medium">Services</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Quoted</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-[#161C26]/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-[#38BDF8] whitespace-nowrap">
                      <div>{o.referenceCode}</div>
                      <div className="mt-1">
                        <PriorityBadge priority={o.priority} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">
                        {o.companyName || o.contactName}
                      </div>
                      <div className="text-[#94A3B8]">
                        {o.address}, {o.city}, PA
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#CBD5E1]">{o.services.join(' · ')}</td>
                    <td className="py-3.5 px-4">
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-white">
                      {o.quotedTotal > 0 ? formatCurrency(o.quotedTotal) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <Link
                        to={`/admin/orders/${o.id}`}
                        className="px-2.5 py-1.5 rounded bg-[#161C26] border border-white/[0.1] text-white hover:border-[#00A3FF]"
                      >
                        Manage
                      </Link>
                      <Link
                        to={`/admin/orders/${o.id}/field`}
                        className="px-2.5 py-1.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                      >
                        Field
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Kanban View */
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
            {STATUS_COLUMNS.map((col) => {
              const items = filtered.filter((o) => o.status === col.key);
              return (
                <div
                  key={col.key}
                  className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-3 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-white px-1">
                    <span>{col.label}</span>
                    <span className="font-mono text-[#94A3B8]">{items.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {items.map((o) => (
                      <Link
                        key={o.id}
                        to={`/admin/orders/${o.id}`}
                        className="block rounded-lg bg-[#07090D] border border-white/[0.06] hover:border-[#00A3FF]/50 p-3 space-y-1.5 transition-colors"
                      >
                        <div className="font-mono text-[11px] text-[#38BDF8]">
                          {o.referenceCode}
                        </div>
                        <div className="text-xs font-semibold text-white truncate">
                          {o.companyName || o.contactName}
                        </div>
                        <div className="text-[11px] text-[#94A3B8] truncate">{o.city}, PA</div>
                        {o.quotedTotal > 0 && (
                          <div className="text-xs font-mono text-emerald-400">
                            {formatCurrency(o.quotedTotal)}
                          </div>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* New Direct Job Order Modal */}
      {newModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl bg-[#0F131A] border border-white/[0.1] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                Create Direct Work Order
              </h2>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                aria-label="Close modal"
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDirectOrder} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Contact Name *"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
                <input
                  placeholder="Company Name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
                <input
                  required
                  type="email"
                  placeholder="Email *"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
                <input
                  placeholder="Phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
              </div>
              <input
                required
                placeholder="Street Address *"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  required
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
                <input
                  required
                  placeholder="County"
                  value={county}
                  onChange={(e) => setCounty(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                />
                <select
                  value={service}
                  onChange={(e) => setService(e.target.value as ServicePillar)}
                  className="px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                >
                  <option value="Structured Cabling">Structured Cabling</option>
                  <option value="CCTV Systems">CCTV Systems</option>
                  <option value="VoIP Phone Systems">VoIP Phone Systems</option>
                  <option value="POS Systems">POS Systems</option>
                  <option value="Network Solutions">Network Solutions</option>
                  <option value="Emergency Troubleshooting">Emergency</option>
                </select>
              </div>
              <textarea
                rows={3}
                placeholder="Project scope & notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#161C26] text-xs text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-lg bg-[#0070F3] text-xs font-semibold text-white"
                >
                  {creating ? 'Creating...' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
