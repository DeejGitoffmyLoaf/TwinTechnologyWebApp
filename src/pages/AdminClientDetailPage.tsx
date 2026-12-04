import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Plus, UserPlus, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { OrderStatusBadge } from '../components/StatusBadge';
import { WorkspaceConfirmModal } from '../components/WorkspaceConfirmModal';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import { syncClientToGoogleContacts } from '../lib/workspace';
import { formatCurrency } from '../utils/quotes';
import type { ClientSite } from '../types/domain';

export const AdminClientDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const {
    clients,
    orders,
    retainers,
    accessToken,
    signInGoogle,
    saveClientSite,
    createDirectJobOrder,
  } = useAppData();
  const { pushToast } = useToast();

  const client = useMemo(() => clients.find((c) => c.id === id), [clients, id]);
  const clientOrders = useMemo(() => orders.filter((o) => o.clientId === id), [orders, id]);
  const clientRetainers = useMemo(
    () => retainers.filter((r) => r.clientId === id),
    [retainers, id]
  );

  const [siteModalOpen, setSiteModalOpen] = useState(false);
  const [siteName, setSiteName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Mechanicsburg');
  const [county, setCounty] = useState('Cumberland');
  const [accessInstructions, setAccessInstructions] = useState('');
  const [infrastructureNotes, setInfrastructureNotes] = useState('');

  const [confirmSyncOpen, setConfirmSyncOpen] = useState(false);
  const [syncingContact, setSyncingContact] = useState(false);

  if (!client) {
    return (
      <AdminLayout title="Client Not Found">
        <div className="p-6 text-sm text-[#94A3B8]">
          Client not found.{' '}
          <Link to="/admin/clients" className="text-[#38BDF8] underline">
            Return to CRM
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const handleAddSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteName.trim() || !address.trim()) return;
    const site: ClientSite = {
      id: `site-${Date.now()}`,
      clientId: client.id,
      siteName: siteName.trim(),
      address: address.trim(),
      city: city.trim(),
      county: county.trim(),
      state: 'PA',
      zip: '',
      lat: 40.23,
      lng: -76.9,
      accessInstructions: accessInstructions.trim(),
      infrastructureNotes: infrastructureNotes.trim(),
    };
    await saveClientSite(client.id, site);
    setSiteModalOpen(false);
    setSiteName('');
    setAddress('');
    pushToast({ title: 'Client Site Added', tone: 'success' });
  };

  const handleQuickOrder = async () => {
    const primarySite = client.sites[0];
    const created = await createDirectJobOrder({
      clientId: client.id,
      siteId: primarySite?.id,
      contactName: client.primaryContactName,
      companyName: client.companyName,
      email: client.email,
      phone: client.phone,
      propertyType: client.clientType === 'COMMERCIAL' ? 'Commercial / Office' : 'Residential',
      address: primarySite?.address || client.billingAddress,
      city: primarySite?.city || 'Mechanicsburg',
      county: primarySite?.county || 'Cumberland',
      services: ['Network Solutions'],
      servicePhase: 'Ongoing Support',
      timeline: 'Within 1-2 Weeks',
      description: `Follow-up work order for ${client.companyName || client.primaryContactName}.`,
    });
    pushToast({ title: `Created ${created.referenceCode}`, tone: 'success' });
    navigate(`/admin/orders/${created.id}`);
  };

  const handleSyncContact = async () => {
    if (!accessToken) {
      await signInGoogle().catch(() => {});
      return;
    }
    setSyncingContact(true);
    try {
      const res = await syncClientToGoogleContacts(accessToken, {
        name: client.primaryContactName,
        email: client.email,
        phone: client.phone,
        company: client.companyName,
      });
      pushToast({ title: res.summary, tone: 'success' });
      setConfirmSyncOpen(false);
    } catch (err: any) {
      pushToast({ title: 'Contact Sync Error', description: err?.message, tone: 'error' });
    } finally {
      setSyncingContact(false);
    }
  };

  return (
    <AdminLayout title={client.companyName || client.primaryContactName}>
      <div className="space-y-6">
        <Link
          to="/admin/clients"
          className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Clients
        </Link>

        {/* Client Header */}
        <section className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-mono text-[#38BDF8]">
              {client.clientType} · {client.leadSource}
            </span>
            <h2 className="font-display text-2xl font-bold text-white">
              {client.companyName || client.primaryContactName}
            </h2>
            <div className="text-xs text-[#94A3B8]">
              {client.primaryContactName} · {client.email} · {client.phone}
            </div>
            {client.internalNotes && (
              <p className="text-xs text-[#CBD5E1] pt-2 max-w-2xl">{client.internalNotes}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (!accessToken) {
                  pushToast({
                    title: 'Connect Google Workspace first',
                    tone: 'info',
                  });
                  void signInGoogle().catch(() => {});
                  return;
                }
                setConfirmSyncOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs font-medium text-white"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#00A3FF]" />
              Sync Google Contact
            </button>
            <button
              type="button"
              onClick={() => void handleQuickOrder()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-xs font-semibold text-white"
            >
              <Plus className="w-4 h-4" />
              New Work Order
            </button>
          </div>
        </section>

        {/* Sites & Infrastructure Notes */}
        <section className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              Physical Sites &amp; Infrastructure Notes ({client.sites.length})
            </h3>
            <button
              type="button"
              onClick={() => setSiteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Site
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {client.sites.map((site) => (
              <div
                key={site.id}
                className="rounded-lg bg-[#07090D] border border-white/[0.06] p-4 space-y-2 text-xs"
              >
                <div className="flex items-center gap-2 font-semibold text-white">
                  <MapPin className="w-4 h-4 text-[#00A3FF]" />
                  {site.siteName}
                </div>
                <div className="text-[#94A3B8]">
                  {site.address}, {site.city}, {site.county} County, {site.state}
                </div>
                {site.accessInstructions && (
                  <div className="text-[#CBD5E1]">
                    <span className="text-[#64748B]">Access:</span> {site.accessInstructions}
                  </div>
                )}
                {site.infrastructureNotes && (
                  <div className="text-[#CBD5E1]">
                    <span className="text-[#64748B]">Infra:</span> {site.infrastructureNotes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Work Order History & Retainers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-white">
              Work Order History ({clientOrders.length})
            </h3>
            <div className="space-y-2.5">
              {clientOrders.map((o) => (
                <Link
                  key={o.id}
                  to={`/admin/orders/${o.id}`}
                  className="flex items-center justify-between rounded-lg bg-[#07090D] border border-white/[0.06] hover:border-[#00A3FF]/50 p-3 text-xs"
                >
                  <div>
                    <div className="font-mono text-[#38BDF8]">{o.referenceCode}</div>
                    <div className="text-white font-medium mt-0.5">{o.services.join(' · ')}</div>
                  </div>
                  <div className="text-right space-y-1">
                    <OrderStatusBadge status={o.status} />
                    <div className="font-mono text-[#CBD5E1]">
                      {o.quotedTotal > 0 ? formatCurrency(o.quotedTotal) : 'Pending'}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-white">
              SLA Retainers ({clientRetainers.length})
            </h3>
            {clientRetainers.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">No recurring SLA retainers on this account.</p>
            ) : (
              <div className="space-y-3">
                {clientRetainers.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg bg-[#07090D] border border-white/[0.06] p-4 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{r.planName}</span>
                      <span className="font-mono text-emerald-400">
                        {formatCurrency(r.monthlyAmount)}/mo
                      </span>
                    </div>
                    <div className="text-[#94A3B8]">{r.notes}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Add Site Modal */}
      {siteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-[#0F131A] border border-white/[0.1] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Add Client Site</h3>
              <button
                type="button"
                onClick={() => setSiteModalOpen(false)}
                aria-label="Close modal"
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSite} className="space-y-3">
              <input
                required
                placeholder="Site Name (e.g., Lancaster Annex) *"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <input
                required
                placeholder="Street Address *"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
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
              </div>
              <textarea
                rows={2}
                placeholder="Access / gate code instructions..."
                value={accessInstructions}
                onChange={(e) => setAccessInstructions(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs text-white"
              />
              <textarea
                rows={2}
                placeholder="IDF/MDF rack & ISP notes..."
                value={infrastructureNotes}
                onChange={(e) => setInfrastructureNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSiteModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#161C26] text-xs text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0070F3] text-xs font-semibold text-white"
                >
                  Save Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <WorkspaceConfirmModal
        open={confirmSyncOpen}
        title="Sync Client to Google Contacts"
        description={`Create a Google Contact entry for ${client.primaryContactName} (${client.email}).`}
        confirmLabel="Sync Contact"
        isSubmitting={syncingContact}
        onConfirm={() => void handleSyncContact()}
        onCancel={() => setConfirmSyncOpen(false)}
      />
    </AdminLayout>
  );
};
