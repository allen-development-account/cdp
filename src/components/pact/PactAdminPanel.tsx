import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  DollarSign,
  Filter,
  Layers,
  Lock,
  Package,
  PackagePlus,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  PactAudiencePack,
  PactCampaignRecord,
  PactPackCategory,
  PactReturnStatus,
  PactSupplier,
} from '../../types/pact';
import { AddSupplierModal, BuyDeliverModal, PackagePackModal } from './PactModals';

const PACK_CATEGORIES: ('All' | PactPackCategory)[] = [
  'All',
  'Shoppers & Retail',
  'Home & Movers',
  'Loyalty & High-Spend',
  'Tech & Electronics',
  'Travel & Dining',
];

function evaluateReturnStatus(netReturn: number, totalBudget: number): PactReturnStatus {
  const ratio = totalBudget > 0 ? netReturn / totalBudget : 0;
  if (ratio >= 0.4) return 'Worth It';
  if (ratio >= 0) return 'Watch Cost';
  return 'Low Return';
}

interface PactAdminPanelProps {
  suppliers: PactSupplier[];
  packs: PactAudiencePack[];
  campaigns: PactCampaignRecord[];
  onAddSupplier: (supplier: PactSupplier) => void;
  onCreatePack: (pack: PactAudiencePack) => void;
  onConfirmBuyAndDeliver: (params: {
    pack: PactAudiencePack;
    campaignName: string;
    totalBudget: number;
    dataCostPaid: number;
    supplierSharePct: number;
    adMiddlemanFeePct: number;
    workingMediaSpend: number;
  }) => void;
  onBackToBuyerWizard: () => void;
}

export const PactAdminPanel: React.FC<PactAdminPanelProps> = ({
  suppliers,
  packs,
  campaigns,
  onAddSupplier,
  onCreatePack,
  onConfirmBuyAndDeliver,
  onBackToBuyerWizard,
}) => {
  const [adminTab, setAdminTab] = useState<'supply' | 'packaging' | 'sale' | 'payout'>('supply');
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [showPackagePack, setShowPackagePack] = useState(false);
  const [buyingPack, setBuyingPack] = useState<PactAudiencePack | null>(null);
  const [packSearch, setPackSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | PactPackCategory>('All');

  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(campaigns[0]?.id || '');
  const [simulateMode, setSimulateMode] = useState(false);
  const [simBudget, setSimBudget] = useState<number>(campaigns[0]?.totalBudget || 12000);
  const [simMiddlemanPct, setSimMiddlemanPct] = useState<number>(campaigns[0]?.adMiddlemanFeePct || 15);
  const [simSalesRevenue, setSimSalesRevenue] = useState<number>(campaigns[0]?.salesRevenue || 24000);

  const totalCleanRecords = useMemo(
    () => suppliers.reduce((sum, s) => sum + s.cleanRecordsReady, 0),
    [suppliers]
  );

  const avgSupplierShare = useMemo(() => {
    if (suppliers.length === 0) return 0;
    return Math.round(suppliers.reduce((sum, s) => sum + s.revenueSharePct, 0) / suppliers.length);
  }, [suppliers]);

  const filteredPacks = useMemo(() => {
    return packs.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const q = packSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.supplierNames.some((n) => n.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [packs, selectedCategory, packSearch]);

  const activeCampaign = useMemo(() => {
    if (campaigns.length === 0) return null;
    return campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0];
  }, [campaigns, selectedCampaignId]);

  const selectCampaignForInspection = (camp: PactCampaignRecord) => {
    setSelectedCampaignId(camp.id);
    setSimBudget(camp.totalBudget);
    setSimMiddlemanPct(camp.adMiddlemanFeePct);
    setSimSalesRevenue(camp.salesRevenue);
  };

  const breakdown = useMemo(() => {
    if (!activeCampaign) return null;
    const budget = simulateMode ? simBudget : activeCampaign.totalBudget;
    const middlemanPct = simulateMode ? simMiddlemanPct : activeCampaign.adMiddlemanFeePct;
    const sales = simulateMode ? simSalesRevenue : activeCampaign.salesRevenue;

    const dataFee =
      activeCampaign.pricingModel === 'Flat Fee'
        ? activeCampaign.dataCostPaid
        : Math.round(
            activeCampaign.dataCostPaid * (budget / Math.max(1, activeCampaign.totalBudget))
          );

    const middlemanFee = Math.round(budget * (middlemanPct / 100));
    const workingMedia = Math.max(0, budget - dataFee - middlemanFee);

    const supplierPayout = Math.round(dataFee * (activeCampaign.supplierSharePct / 100));
    const iDataProviderShare = Math.max(0, dataFee - supplierPayout);

    const netReturn = sales - budget;
    const status = evaluateReturnStatus(netReturn, budget);

    const dataPct = budget > 0 ? Math.round((dataFee / budget) * 100) : 0;
    const middlemanPctOfBudget = budget > 0 ? Math.round((middlemanFee / budget) * 100) : 0;
    const workingPct = Math.max(0, 100 - dataPct - middlemanPctOfBudget);

    return {
      budget,
      dataFee,
      supplierPayout,
      iDataProviderShare,
      middlemanFee,
      workingMedia,
      sales,
      netReturn,
      status,
      dataPct,
      middlemanPctOfBudget,
      workingPct,
    };
  }, [activeCampaign, simulateMode, simBudget, simMiddlemanPct, simSalesRevenue]);

  return (
    <div className="space-y-5">
      {/* Admin Header Strip */}
      <div className="bg-white rounded-xl border border-[#E1E5EA] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-[#334155] px-2 py-0.5 rounded">
              Backend Admin Panel
            </span>
            <span className="text-xs text-[#64748B]">
              Manage supplier feeds, iDataProvider packaging, and PACT payouts
            </span>
          </div>
          <h2 className="text-lg font-bold text-[#1E2229] mt-1">
            iDataProvider &amp; PACT Operations Console
          </h2>
        </div>

        <button
          type="button"
          onClick={onBackToBuyerWizard}
          className="px-3.5 py-2 bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Buyer Onboarding</span>
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="bg-white rounded-xl border border-[#E1E5EA] p-2 grid grid-cols-2 lg:grid-cols-4 gap-2 shadow-2xs">
        {[
          { id: 'supply' as const, label: 'Supply Side', count: suppliers.length, icon: <Database className="w-4 h-4" /> },
          { id: 'packaging' as const, label: 'Packaging Side', count: packs.length, icon: <Package className="w-4 h-4" /> },
          { id: 'sale' as const, label: 'Pack Catalog', count: packs.length, icon: <Send className="w-4 h-4" /> },
          { id: 'payout' as const, label: 'PACT Cost & Payout', count: campaigns.length, icon: <DollarSign className="w-4 h-4" /> },
        ].map((tab) => {
          const active = adminTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAdminTab(tab.id)}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#1473E6] text-white shadow-xs'
                  : 'bg-[#F8FAFC] text-[#334155] hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                {tab.icon}
                <span>{tab.label}</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  active ? 'bg-white/20 text-white' : 'bg-white text-[#475569] border border-[#E2E8F0]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SUPPLY SIDE */}
      {adminTab === 'supply' && (
        <section className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#1E2229]">Data Suppliers &amp; Rules Check</h3>
              <p className="text-xs text-[#64748B]">
                {suppliers.length} connected feeds · {totalCleanRecords.toLocaleString()} clean records · Avg {avgSupplierShare}% supplier payout
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSupplier(true)}
              className="px-3.5 py-2 bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Supplier Feed</span>
            </button>
          </div>

          {suppliers.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#64748B] space-y-3">
              <div>No supplier feeds added yet. Add one or toggle Demo Data On at the top.</div>
              <button
                type="button"
                onClick={() => setShowAddSupplier(true)}
                className="px-4 py-2 bg-[#1473E6] text-white rounded-lg font-semibold cursor-pointer"
              >
                + Add Supplier Feed
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                    <th className="py-3 px-4">Supplier Name</th>
                    <th className="py-3 px-4">Source Type</th>
                    <th className="py-3 px-4 text-right">Raw Records In</th>
                    <th className="py-3 px-4">Permission / Consent Check</th>
                    <th className="py-3 px-4 text-right">Clean Records Ready</th>
                    <th className="py-3 px-4 text-right">Supplier Revenue Share %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F6] text-xs">
                  {suppliers.map((sup) => (
                    <tr key={sup.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1E2229]">{sup.name}</div>
                        <div className="text-[11px] text-[#64748B]">{sup.consentNote}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-[#334155] font-medium">
                          {sup.sourceType}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-[#475569]">
                        {sup.rawRecordsIn.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{sup.consentCheck}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#1E2229]">
                        {sup.cleanRecordsReady.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="font-bold text-[#1473E6]">{sup.revenueSharePct}%</span>
                        <span className="text-[11px] text-[#64748B] ml-1">to supplier</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: PACKAGING SIDE */}
      {adminTab === 'packaging' && (
        <section className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#1E2229]">iDataProvider Audience Packs</h3>
              <p className="text-xs text-[#64748B]">
                Group clean supplier signals into ready-to-buy packs with transparent upfront pricing.
              </p>
            </div>
            <button
              type="button"
              disabled={suppliers.length === 0}
              onClick={() => setShowPackagePack(true)}
              className="px-3.5 py-2 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <PackagePlus className="w-3.5 h-3.5" />
              <span>Package Audience Pack</span>
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 px-4 py-3 flex items-center gap-3 text-xs text-emerald-900">
              <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                <strong>Privacy-Safe Packaging:</strong> Buyers never receive raw personal lists. Only verified, consent-checked audience packs reach buyer campaigns.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {packs.map((pack) => (
                <div key={pack.id} className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#1473E6] bg-[#EFF6FF] px-2 py-0.5 rounded">
                        {pack.category}
                      </span>
                      <span className="text-[11px] font-semibold text-[#334155]">
                        {pack.pricingModel === 'Flat Fee' ? 'Flat Fee' : 'CPM'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#1E2229]">{pack.name}</div>
                    <div className="text-[11px] text-[#64748B]">
                      <strong>Sources:</strong> {pack.supplierNames.join(' + ')}
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-[#E5E9F0] flex items-center justify-between text-xs">
                    <span>
                      Audience: <strong>{pack.audienceCount.toLocaleString()}</strong>
                    </span>
                    <span className="font-bold text-[#1473E6]">
                      {pack.pricingModel === 'Flat Fee' ? `$${pack.price.toLocaleString()} flat` : `$${pack.price.toFixed(2)} CPM`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: CATALOG / DIRECT SALE */}
      {adminTab === 'sale' && (
        <section className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E9F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#1E2229]">Pack Catalog &amp; Direct CDP Delivery</h3>
              <p className="text-xs text-[#64748B]">Admin catalog view of all active iDataProvider packs.</p>
            </div>
            <div className="relative w-full lg:w-72">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={packSearch}
                onChange={(e) => setPackSearch(e.target.value)}
                placeholder="Search packs..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
              />
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] mr-1">
                <Filter className="w-3.5 h-3.5" />
                <span>Filter:</span>
              </span>
              {PACK_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    selectedCategory === cat ? 'bg-[#1473E6] text-white' : 'bg-[#F1F5F9] text-[#475569]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPacks.map((pack) => (
                <div key={pack.id} className="rounded-xl border border-[#D8E0E8] bg-white p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1473E6]">
                        {pack.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <ShieldCheck className="w-3 h-3" />
                        Verified
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-[#1E2229]">{pack.name}</h4>
                    <p className="text-xs text-[#475569]">{pack.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBuyingPack(pack)}
                    className="w-full py-2 px-3 bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Buy &amp; Deliver to CDP</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: PACT COST & PAYOUT */}
      {adminTab === 'payout' && (
        <section className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#1E2229]">PACT Cost, Payout &amp; Return Tracker</h3>
              <p className="text-xs text-[#64748B]">Inspect budget splits, supplier payouts, and simulate campaign outcomes.</p>
            </div>
            {activeCampaign && (
              <button
                type="button"
                onClick={() => {
                  const next = !simulateMode;
                  setSimulateMode(next);
                  if (next) {
                    setSimBudget(activeCampaign.totalBudget);
                    setSimMiddlemanPct(activeCampaign.adMiddlemanFeePct);
                    setSimSalesRevenue(activeCampaign.salesRevenue);
                  }
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                  simulateMode
                    ? 'bg-[#1473E6] text-white border-[#1473E6]'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{simulateMode ? 'Simulating Results (On)' : 'Simulate Results'}</span>
              </button>
            )}
          </div>

          {!activeCampaign || !breakdown ? (
            <div className="p-10 text-center text-xs text-[#64748B]">
              No campaigns tracked yet. Complete the Buyer Onboarding Wizard or toggle Demo Data On.
            </div>
          ) : (
            <div className="p-5 space-y-5">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-[#64748B] uppercase">Selected Campaign</div>
                    <div className="text-sm font-bold text-[#1E2229]">{activeCampaign.campaignName}</div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border self-start ${
                      breakdown.status === 'Worth It'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : breakdown.status === 'Watch Cost'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {breakdown.status}
                  </span>
                </div>

                <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-200">
                  <div style={{ width: `${breakdown.dataPct}%` }} className="bg-[#1473E6] h-full" />
                  <div style={{ width: `${breakdown.middlemanPctOfBudget}%` }} className="bg-amber-500 h-full" />
                  <div style={{ width: `${breakdown.workingPct}%` }} className="bg-emerald-500 h-full" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="bg-white rounded-lg border border-[#DBEAFE] p-3">
                    <div className="text-[#1473E6] font-semibold">Data Fee</div>
                    <div className="text-base font-bold text-[#1E2229]">${breakdown.dataFee.toLocaleString()}</div>
                    <div className="text-[11px] text-[#64748B] mt-1">
                      ${breakdown.supplierPayout.toLocaleString()} supplier · ${breakdown.iDataProviderShare.toLocaleString()} iDataProvider
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-amber-200 p-3">
                    <div className="text-amber-700 font-semibold">Ad / Middleman Fees</div>
                    <div className="text-base font-bold text-[#1E2229]">${breakdown.middlemanFee.toLocaleString()}</div>
                    <div className="text-[11px] text-[#64748B] mt-1">{breakdown.middlemanPctOfBudget}% of budget</div>
                  </div>
                  <div className="bg-white rounded-lg border border-emerald-200 p-3">
                    <div className="text-emerald-700 font-semibold">Working Media</div>
                    <div className="text-base font-bold text-[#1E2229]">${breakdown.workingMedia.toLocaleString()}</div>
                    <div className="text-[11px] text-[#64748B] mt-1">{breakdown.workingPct}% buys actual ads</div>
                  </div>
                  <div className="bg-white rounded-lg border border-[#E2E8F0] p-3">
                    <div className="text-[#475569] font-semibold flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5 text-[#1473E6]" />
                      <span>Net Return</span>
                    </div>
                    <div className={`text-base font-bold ${breakdown.netReturn >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {breakdown.netReturn >= 0 ? '+' : '-'}${Math.abs(breakdown.netReturn).toLocaleString()}
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-1">Sales: ${breakdown.sales.toLocaleString()}</div>
                  </div>
                </div>

                {simulateMode && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                    <div className="bg-white rounded-lg p-3 border border-[#DBEAFE]">
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span>Budget</span>
                        <span>${simBudget.toLocaleString()}</span>
                      </div>
                      <input type="range" min={4000} max={40000} step={500} value={simBudget} onChange={(e) => setSimBudget(Number(e.target.value))} className="w-full accent-[#1473E6]" />
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-[#DBEAFE]">
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span>Middleman Fee %</span>
                        <span>{simMiddlemanPct}%</span>
                      </div>
                      <input type="range" min={5} max={35} step={1} value={simMiddlemanPct} onChange={(e) => setSimMiddlemanPct(Number(e.target.value))} className="w-full accent-amber-500" />
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-[#DBEAFE]">
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span>Sales Revenue</span>
                        <span>${simSalesRevenue.toLocaleString()}</span>
                      </div>
                      <input type="range" min={2000} max={65000} step={500} value={simSalesRevenue} onChange={(e) => setSimSalesRevenue(Number(e.target.value))} className="w-full accent-emerald-600" />
                    </div>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E5E9F0]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                      <th className="py-3 px-4">Campaign &amp; Pack</th>
                      <th className="py-3 px-4 text-right">Data Cost</th>
                      <th className="py-3 px-4 text-right">Ad Spend</th>
                      <th className="py-3 px-4 text-right">Sales</th>
                      <th className="py-3 px-4 text-right">Net Return</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F6] text-xs">
                    {campaigns.map((camp) => {
                      const isSelected = camp.id === activeCampaign.id;
                      const b = isSelected && simulateMode ? breakdown.budget : camp.totalBudget;
                      const dc = isSelected && simulateMode ? breakdown.dataFee : camp.dataCostPaid;
                      const s = isSelected && simulateMode ? breakdown.sales : camp.salesRevenue;
                      const net = s - b;
                      const st = evaluateReturnStatus(net, b);
                      return (
                        <tr
                          key={camp.id}
                          onClick={() => selectCampaignForInspection(camp)}
                          className={`cursor-pointer ${isSelected ? 'bg-[#EFF6FF]/70' : 'hover:bg-[#F8FAFC]'}`}
                        >
                          <td className="py-3 px-4">
                            <div className="font-bold text-[#1E2229]">{camp.campaignName}</div>
                            <div className="text-[11px] text-[#64748B]">{camp.packName}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-[#1473E6]">${dc.toLocaleString()}</td>
                          <td className="py-3 px-4 text-right">${(b - dc).toLocaleString()}</td>
                          <td className="py-3 px-4 text-right font-bold">${s.toLocaleString()}</td>
                          <td className={`py-3 px-4 text-right font-bold ${net >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                            {net >= 0 ? '+' : '-'}${Math.abs(net).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                st === 'Worth It'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : st === 'Watch Cost'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {st}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {showAddSupplier && (
        <AddSupplierModal onClose={() => setShowAddSupplier(false)} onAdd={onAddSupplier} />
      )}
      {showPackagePack && (
        <PackagePackModal suppliers={suppliers} onClose={() => setShowPackagePack(false)} onCreatePack={onCreatePack} />
      )}
      {buyingPack && (
        <BuyDeliverModal
          pack={buyingPack}
          suppliers={suppliers}
          onClose={() => setBuyingPack(null)}
          onConfirmBuy={(params) => {
            onConfirmBuyAndDeliver(params);
            setBuyingPack(null);
            setAdminTab('payout');
          }}
        />
      )}
    </div>
  );
};
