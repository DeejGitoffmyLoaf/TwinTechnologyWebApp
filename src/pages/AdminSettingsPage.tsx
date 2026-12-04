import React, { useState } from 'react';
import { Database, Plus, Save } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import { formatCurrency } from '../utils/quotes';
import type { LineItemCategory, ServiceCatalogItem } from '../types/domain';

export const AdminSettingsPage: React.FC = () => {
  const {
    settings,
    catalog,
    isAdmin,
    saveAppSettings,
    saveCatalogItem,
    seedFirestoreDemoData,
  } = useAppData();
  const { pushToast } = useToast();

  const [googleReviewUrl, setGoogleReviewUrl] = useState(settings.googleReviewUrl);
  const [companyPhone, setCompanyPhone] = useState(settings.companyPhone);
  const [companyEmail, setCompanyEmail] = useState(settings.companyEmail);
  const [defaultDepositPercent, setDefaultDepositPercent] = useState(
    String(settings.defaultDepositPercent)
  );

  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemCategory, setItemCategory] = useState<LineItemCategory>('LABOR');
  const [itemPrice, setItemPrice] = useState('250');
  const [itemCost, setItemCost] = useState('100');
  const [seeding, setSeeding] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAppSettings({
      googleReviewUrl: googleReviewUrl.trim(),
      companyPhone: companyPhone.trim(),
      companyEmail: companyEmail.trim(),
      defaultDepositPercent: Math.max(0, Math.min(100, Number(defaultDepositPercent) || 50)),
    });
    pushToast({ title: 'Company Settings Saved', tone: 'success' });
  };

  const handleAddCatalogItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const item: ServiceCatalogItem = {
      id: `cat-${Date.now()}`,
      name: itemName.trim(),
      description: itemDesc.trim(),
      category: itemCategory,
      defaultUnitPrice: Math.max(0, Number(itemPrice) || 0),
      defaultUnitCost: Math.max(0, Number(itemCost) || 0),
    };
    await saveCatalogItem(item);
    setItemName('');
    setItemDesc('');
    pushToast({ title: 'Catalog Item Added', tone: 'success' });
  };

  const handleSeedFirestore = async () => {
    setSeeding(true);
    try {
      await seedFirestoreDemoData();
      pushToast({
        title: 'Firestore Demo Data Synced',
        description: 'Clients, work orders, portals, reviews, retainers, and catalog synced.',
        tone: 'success',
      });
    } catch (err: any) {
      pushToast({ title: 'Seed failed', description: err?.message, tone: 'error' });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <AdminLayout title="Service Catalog & Company Settings">
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Company Settings */}
          <section className="lg:col-span-5 rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Dispatch &amp; Reputation Settings
            </h2>
            <form onSubmit={handleSaveSettings} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#94A3B8] mb-1">Google Business Review Link</label>
                <input
                  type="url"
                  value={googleReviewUrl}
                  onChange={(e) => setGoogleReviewUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
                />
              </div>
              <div>
                <label className="block text-[#94A3B8] mb-1">Dispatch Phone</label>
                <input
                  type="text"
                  value={companyPhone}
                  onChange={(e) => setCompanyPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
                />
              </div>
              <div>
                <label className="block text-[#94A3B8] mb-1">Dispatch Email</label>
                <input
                  type="email"
                  value={companyEmail}
                  onChange={(e) => setCompanyEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
                />
              </div>
              <div>
                <label className="block text-[#94A3B8] mb-1">Default Deposit (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={defaultDepositPercent}
                  onChange={(e) => setDefaultDepositPercent(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] font-mono text-white"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0070F3] text-xs font-semibold text-white"
              >
                <Save className="w-3.5 h-3.5" />
                Save Settings
              </button>
            </form>

            {isAdmin && (
              <div className="pt-4 border-t border-white/[0.08] space-y-2">
                <div className="text-xs font-semibold text-white">Firestore Database Tools</div>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedFirestore()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF] text-xs text-[#CBD5E1]"
                >
                  <Database className="w-3.5 h-3.5 text-[#00A3FF]" />
                  {seeding ? 'Syncing Firestore...' : 'Sync / Reseed Demo Dataset to Firestore'}
                </button>
              </div>
            )}
          </section>

          {/* Service Catalog */}
          <section className="lg:col-span-7 rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Quoting Line-Item Catalog ({catalog.length})
            </h2>

            <form
              onSubmit={handleAddCatalogItem}
              className="rounded-lg bg-[#07090D] border border-white/[0.06] p-4 space-y-3"
            >
              <div className="text-xs font-semibold text-[#38BDF8]">Add Reusable Catalog Item</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Item Name *"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="px-3 py-2 rounded bg-[#0F131A] border border-white/[0.1] text-xs text-white"
                />
                <select
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value as LineItemCategory)}
                  className="px-3 py-2 rounded bg-[#0F131A] border border-white/[0.1] text-xs text-white"
                >
                  <option value="LABOR">LABOR</option>
                  <option value="HARDWARE">HARDWARE</option>
                  <option value="MATERIAL">MATERIAL</option>
                  <option value="TRAVEL">TRAVEL</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={itemCost}
                  onChange={(e) => setItemCost(e.target.value)}
                  placeholder="Unit Cost"
                  className="px-3 py-2 rounded bg-[#0F131A] border border-white/[0.1] text-xs font-mono text-amber-300"
                />
                <input
                  type="number"
                  min={0}
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  placeholder="Unit Price"
                  className="px-3 py-2 rounded bg-[#0F131A] border border-white/[0.1] text-xs font-mono text-white"
                />
              </div>
              <input
                placeholder="Description..."
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#0F131A] border border-white/[0.1] text-xs text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Catalog Item
              </button>
            </form>

            <div className="divide-y divide-white/[0.06] max-h-96 overflow-y-auto pr-1">
              {catalog.map((item) => (
                <div key={item.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <div className="font-semibold text-white">{item.name}</div>
                    <div className="text-[#94A3B8] mt-0.5">{item.description}</div>
                  </div>
                  <div className="text-right font-mono shrink-0">
                    <div className="text-white">{formatCurrency(item.defaultUnitPrice)}</div>
                    <div className="text-[11px] text-amber-300">
                      Cost: {formatCurrency(item.defaultUnitCost)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
};
