import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  DollarSign,
  Layers,
  Lock,
  PackagePlus,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  PactAudiencePack,
  PactConsentStatus,
  PactPackCategory,
  PactPricingModel,
  PactSourceType,
  PactSupplier,
} from '../../types/pact';

interface AddSupplierModalProps {
  onClose: () => void;
  onAdd: (supplier: PactSupplier) => void;
}

export const AddSupplierModal: React.FC<AddSupplierModalProps> = ({ onClose, onAdd }) => {
  const [name, setName] = useState('');
  const [sourceType, setSourceType] = useState<PactSourceType>('Store App');
  const [rawRecords, setRawRecords] = useState('180000');
  const [consentVerified, setConsentVerified] = useState(true);
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [revenueSharePct, setRevenueSharePct] = useState(60);

  const rawCount = Math.max(1000, Number(rawRecords) || 0);
  const cleanRatio = consentVerified ? (removeDuplicates ? 0.86 : 0.93) : 0.62;
  const cleanCount = Math.round(rawCount * cleanRatio);
  const consentStatus: PactConsentStatus = consentVerified ? 'Verified' : 'Needs Review';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      id: `sup_${Date.now().toString(36)}`,
      name: name.trim(),
      sourceType,
      rawRecordsIn: rawCount,
      consentCheck: consentStatus,
      consentNote: consentVerified
        ? 'Permission & opt-outs checked before entering supply pool'
        : 'Pending final partner permission sign-off',
      cleanRecordsReady: cleanCount,
      revenueSharePct: Math.min(85, Math.max(20, revenueSharePct)),
      addedAt: new Date().toISOString().slice(0, 10),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-[#D0D7DE] shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between bg-[#F8FAFC]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EBF3FE] text-[#1473E6] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1E2229]">Add Data Supplier Feed</h3>
              <p className="text-xs text-[#64748B]">Check permission rules and add clean records into iDataProvider</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1E2229] hover:bg-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">Supplier Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., GreenGrocer Rewards App"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6] text-[#1E2229]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Source Type</label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as PactSourceType)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6] text-[#1E2229] bg-white"
              >
                <option value="Store App">Store App</option>
                <option value="Loyalty Program">Loyalty Program</option>
                <option value="Property & Home Records">Property &amp; Home Records</option>
                <option value="Web & App Signals">Web &amp; App Signals</option>
                <option value="Retail Card Feed">Retail Card Feed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Raw Records In</label>
              <input
                type="number"
                min={1000}
                step={1000}
                value={rawRecords}
                onChange={(e) => setRawRecords(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6] text-[#1E2229]"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
            <div className="text-xs font-semibold text-[#1E2229]">Rules &amp; Clean-Up Check</div>
            <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={consentVerified}
                onChange={(e) => setConsentVerified(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#1473E6]"
              />
              <span>Customer ad permission / opt-in check passed</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={removeDuplicates}
                onChange={(e) => setRemoveDuplicates(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#1473E6]"
              />
              <span>Remove duplicate profiles &amp; opt-out records automatically</span>
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#334155]">Supplier Revenue Share %</label>
              <span className="text-xs font-bold text-[#1473E6]">{revenueSharePct}% to supplier · {100 - revenueSharePct}% to iDataProvider</span>
            </div>
            <input
              type="range"
              min={30}
              max={80}
              value={revenueSharePct}
              onChange={(e) => setRevenueSharePct(Number(e.target.value))}
              className="w-full accent-[#1473E6]"
            />
          </div>

          <div className="rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] p-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-[#1E40AF]">Clean Records Ready After Rules Check</div>
              <div className="text-xs text-[#3B82F6]">Out of {rawCount.toLocaleString()} raw records</div>
            </div>
            <div className="text-lg font-bold text-[#1D4ED8]">{cleanCount.toLocaleString()}</div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E9F0]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1473E6] hover:bg-[#0D66D0] rounded-lg shadow-xs cursor-pointer"
            >
              Run Check &amp; Add Supplier
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface PackagePackModalProps {
  suppliers: PactSupplier[];
  onClose: () => void;
  onCreatePack: (pack: PactAudiencePack) => void;
}

export const PackagePackModal: React.FC<PackagePackModalProps> = ({
  suppliers,
  onClose,
  onCreatePack,
}) => {
  const [selectedSupplierIds, setSelectedSupplierIds] = useState<string[]>(
    suppliers.slice(0, 2).map((s) => s.id)
  );
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PactPackCategory>('Shoppers & Retail');
  const [description, setDescription] = useState('');
  const [pricingModel, setPricingModel] = useState<PactPricingModel>('Flat Fee');
  const [price, setPrice] = useState('2100');

  const maxAvailableClean = useMemo(() => {
    const chosen = suppliers.filter((s) => selectedSupplierIds.includes(s.id));
    if (chosen.length === 0) return 0;
    const sum = chosen.reduce((acc, s) => acc + s.cleanRecordsReady, 0);
    return Math.round(sum * 0.48);
  }, [suppliers, selectedSupplierIds]);

  const [audienceCount, setAudienceCount] = useState<string>('150000');

  const toggleSupplier = (id: string) => {
    setSelectedSupplierIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || selectedSupplierIds.length === 0) return;
    const chosen = suppliers.filter((s) => selectedSupplierIds.includes(s.id));
    const parsedAudience = Math.max(5000, Number(audienceCount) || maxAvailableClean || 50000);
    const parsedPrice = Math.max(1, Number(price) || (pricingModel === 'Flat Fee' ? 1500 : 3.5));

    onCreatePack({
      id: `pack_${Date.now().toString(36)}`,
      name: name.trim(),
      category,
      description:
        description.trim() ||
        `Privacy-safe audience built from ${chosen.map((s) => s.name).join(' and ')}.`,
      supplierIds: chosen.map((s) => s.id),
      supplierNames: chosen.map((s) => s.name),
      audienceCount: parsedAudience,
      pricingModel,
      price: parsedPrice,
      privacyStatus: 'Consent Verified · Privacy-Safe',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-[#D0D7DE] shadow-2xl w-full max-w-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between bg-[#F8FAFC] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EBF3FE] text-[#1473E6] flex items-center justify-center">
              <PackagePlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1E2229]">Package New iDataProvider Pack</h3>
              <p className="text-xs text-[#64748B]">Group clean supplier signals into a ready-to-buy audience pack</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1E2229] hover:bg-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              1. Pick Clean Supplier Inputs ({selectedSupplierIds.length} selected)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
              {suppliers.map((sup) => {
                const checked = selectedSupplierIds.includes(sup.id);
                return (
                  <label
                    key={sup.id}
                    className={`flex items-start gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#1473E6] bg-[#EFF6FF]'
                        : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSupplier(sup.id)}
                      className="mt-0.5 rounded border-[#CBD5E1] text-[#1473E6]"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1E2229] truncate">{sup.name}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {sup.cleanRecordsReady.toLocaleString()} clean records
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">2. Pack Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Weekend Sports & Fitness Buyers"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PactPackCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6] bg-white"
              >
                <option value="Shoppers & Retail">Shoppers &amp; Retail</option>
                <option value="Home & Movers">Home &amp; Movers</option>
                <option value="Loyalty & High-Spend">Loyalty &amp; High-Spend</option>
                <option value="Travel & Dining">Travel &amp; Dining</option>
                <option value="Tech & Electronics">Tech &amp; Electronics</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">Plain-English Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain who is in this pack in simple words..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Audience Count</label>
              <input
                type="number"
                min={5000}
                step={5000}
                value={audienceCount}
                onChange={(e) => setAudienceCount(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
              />
              <span className="text-[10px] text-[#64748B]">Suggested max: {maxAvailableClean.toLocaleString()}</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Pricing Model</label>
              <select
                value={pricingModel}
                onChange={(e) => {
                  const next = e.target.value as PactPricingModel;
                  setPricingModel(next);
                  setPrice(next === 'Flat Fee' ? '2100' : '4.00');
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6] bg-white"
              >
                <option value="Flat Fee">Flat Fee ($)</option>
                <option value="CPM">Cost per 1,000 Ads (CPM)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                {pricingModel === 'Flat Fee' ? 'Flat Price ($)' : 'CPM Price ($)'}
              </label>
              <input
                type="number"
                min={0.5}
                step={pricingModel === 'Flat Fee' ? 50 : 0.25}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
              />
            </div>
          </div>

          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 flex items-center gap-2 text-xs text-emerald-800">
            <Lock className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>
              <strong>Privacy-Safe Packaging:</strong> Buyers get a usable audience pack inside their CDP — names, emails, and raw personal rows stay hidden.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E9F0]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedSupplierIds.length === 0 || !name.trim()}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-50 rounded-lg shadow-xs cursor-pointer"
            >
              Publish Audience Pack
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface BuyDeliverModalProps {
  pack: PactAudiencePack;
  suppliers: PactSupplier[];
  onClose: () => void;
  onConfirmBuy: (params: {
    pack: PactAudiencePack;
    campaignName: string;
    totalBudget: number;
    dataCostPaid: number;
    supplierSharePct: number;
    adMiddlemanFeePct: number;
    workingMediaSpend: number;
  }) => void;
}

export const BuyDeliverModal: React.FC<BuyDeliverModalProps> = ({
  pack,
  suppliers,
  onClose,
  onConfirmBuy,
}) => {
  const [campaignName, setCampaignName] = useState(`${pack.name.split(' ').slice(0, 3).join(' ')} Campaign`);
  const [adBudgetInput, setAdBudgetInput] = useState('12000');

  const totalBudget = Math.max(1000, Number(adBudgetInput) || 12000);
  const adMiddlemanFeePct = 15;
  const adMiddlemanFee = Math.round(totalBudget * (adMiddlemanFeePct / 100));

  // If Flat Fee, upfront data cost is the flat price; if CPM, estimate data cost from budget (~$12 media CPM assumption)
  const upfrontDataCost =
    pack.pricingModel === 'Flat Fee'
      ? Math.round(pack.price)
      : Math.round(((totalBudget - adMiddlemanFee) / 14) * pack.price);

  const workingMediaSpend = Math.max(500, totalBudget - upfrontDataCost - adMiddlemanFee);

  const avgSupplierSharePct = useMemo(() => {
    const matched = suppliers.filter((s) => pack.supplierIds.includes(s.id));
    if (matched.length === 0) return 60;
    return Math.round(matched.reduce((acc, s) => acc + s.revenueSharePct, 0) / matched.length);
  }, [suppliers, pack.supplierIds]);

  const supplierDollar = Math.round(upfrontDataCost * (avgSupplierSharePct / 100));
  const iDataProviderDollar = Math.max(0, upfrontDataCost - supplierDollar);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignName.trim()) return;
    onConfirmBuy({
      pack,
      campaignName: campaignName.trim(),
      totalBudget,
      dataCostPaid: upfrontDataCost,
      supplierSharePct: avgSupplierSharePct,
      adMiddlemanFeePct,
      workingMediaSpend,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-[#D0D7DE] shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between bg-[#F8FAFC]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EBF3FE] text-[#1473E6] flex items-center justify-center">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1E2229]">Buy &amp; Deliver Audience Pack to CDP</h3>
              <p className="text-xs text-[#64748B]">See the exact data price upfront before activating</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1E2229] hover:bg-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#1E2229]">{pack.name}</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shrink-0">
                <ShieldCheck className="w-3 h-3" />
                Privacy-Safe
              </span>
            </div>
            <p className="text-xs text-[#475569]">{pack.description}</p>
            <div className="flex items-center gap-4 pt-1 text-xs text-[#334155]">
              <span>
                <strong>Audience Size:</strong> {pack.audienceCount.toLocaleString()} people
              </span>
              <span>
                <strong>Price:</strong>{' '}
                {pack.pricingModel === 'Flat Fee'
                  ? `$${pack.price.toLocaleString()} flat`
                  : `$${pack.price.toFixed(2)} per 1,000 ads`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Campaign Name</label>
              <input
                type="text"
                required
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Total Ad Budget ($)</label>
              <input
                type="number"
                min={1000}
                step={500}
                value={adBudgetInput}
                onChange={(e) => setAdBudgetInput(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3.5 space-y-2">
            <div className="text-xs font-bold text-[#1E3A8A] flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5" />
              Upfront PACT Budget Preview
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white rounded-lg p-2 border border-[#DBEAFE]">
                <div className="text-[11px] text-[#64748B]">Data Fee</div>
                <div className="text-sm font-bold text-[#1473E6]">${upfrontDataCost.toLocaleString()}</div>
                <div className="text-[10px] text-[#64748B]">
                  ${supplierDollar.toLocaleString()} supplier · ${iDataProviderDollar.toLocaleString()} iDataProvider
                </div>
              </div>
              <div className="bg-white rounded-lg p-2 border border-[#DBEAFE]">
                <div className="text-[11px] text-[#64748B]">Ad / Middleman</div>
                <div className="text-sm font-bold text-[#D97706]">${adMiddlemanFee.toLocaleString()}</div>
                <div className="text-[10px] text-[#64748B]">{adMiddlemanFeePct}% platform fee</div>
              </div>
              <div className="bg-white rounded-lg p-2 border border-[#DBEAFE]">
                <div className="text-[11px] text-[#64748B]">Working Media</div>
                <div className="text-sm font-bold text-[#059669]">${workingMediaSpend.toLocaleString()}</div>
                <div className="text-[10px] text-[#64748B]">Actual ad spend</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E9F0]">
            <div className="flex items-center gap-1.5 text-[11px] text-[#475569]">
              <Layers className="w-3.5 h-3.5 text-[#1473E6]" />
              <span>Creates a ready-to-use segment in CDP</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1473E6] hover:bg-[#0D66D0] rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Buy &amp; Deliver to CDP</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
