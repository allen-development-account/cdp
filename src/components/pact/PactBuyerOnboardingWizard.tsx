import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  DollarSign,
  Layers,
  Lock,
  Package,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import {
  PactAudiencePack,
  PactPackCategory,
  PactPricingModel,
  PactSupplier,
} from '../../types/pact';

interface BuyerOnboardingAnswers {
  buyerName: string;
  buyerRole: string;
  companyName: string;
  businessType: string;
  primaryGoal: string;
  wantedCategories: PactPackCategory[];
  audienceSizeTier: 'starter' | 'growth' | 'scale';
  region: string;
  preferredPricing: PactPricingModel;
  campaignBudget: number;
  maxMiddlemanPct: number;
  requireOptInConsent: boolean;
  privacySafeOnly: boolean;
  autoBlockHighFees: boolean;
  selectedPackId: string;
  campaignName: string;
  deliveryTargets: string[];
}

const DEMO_ANSWERS: BuyerOnboardingAnswers = {
  buyerName: 'Sarah Jenkins',
  buyerRole: 'Growth Marketing Lead',
  companyName: 'UrbanCart Retail',
  businessType: 'Retail & E-Commerce',
  primaryGoal: 'Find New Customers',
  wantedCategories: ['Shoppers & Retail', 'Loyalty & High-Spend'],
  audienceSizeTier: 'growth',
  region: 'United States',
  preferredPricing: 'Flat Fee',
  campaignBudget: 12000,
  maxMiddlemanPct: 15,
  requireOptInConsent: true,
  privacySafeOnly: true,
  autoBlockHighFees: true,
  selectedPackId: 'pack_weekend_grocery',
  campaignName: 'UrbanCart — Q4 New Shopper Growth',
  deliveryTargets: ['CDP Segments', 'Meta Ads', 'Google Ads'],
};

const BLANK_ANSWERS: BuyerOnboardingAnswers = {
  buyerName: '',
  buyerRole: '',
  companyName: '',
  businessType: '',
  primaryGoal: '',
  wantedCategories: [],
  audienceSizeTier: 'growth',
  region: 'United States',
  preferredPricing: 'Flat Fee',
  campaignBudget: 10000,
  maxMiddlemanPct: 15,
  requireOptInConsent: true,
  privacySafeOnly: true,
  autoBlockHighFees: true,
  selectedPackId: '',
  campaignName: '',
  deliveryTargets: ['CDP Segments'],
};

const BUSINESS_TYPES = [
  'Retail & E-Commerce',
  'Consumer Goods (CPG)',
  'Home & Real Estate',
  'Financial Services',
  'Travel & Hospitality',
  'Media & Agency',
];

const BUYER_GOALS = [
  { label: 'Find New Customers', hint: 'Reach people who have never bought from you yet' },
  { label: 'Bring Back Past Shoppers', hint: 'Re-engage active buyers in your category' },
  { label: 'Promote Seasonal Offer', hint: 'Drive quick holiday or flash-sale purchases' },
  { label: 'Grow Loyalty Sign-Ups', hint: 'Target frequent shoppers likely to join rewards' },
];

const PACK_INTEREST_OPTIONS: {
  category: PactPackCategory;
  title: string;
  hint: string;
}[] = [
  {
    category: 'Shoppers & Retail',
    title: 'Weekly Shoppers & Retail Browsers',
    hint: 'People actively buying groceries, clothing, or everyday essentials',
  },
  {
    category: 'Loyalty & High-Spend',
    title: 'Loyalty & High-Spend Members',
    hint: 'Repeat shoppers in top spending tiers who respond well to offers',
  },
  {
    category: 'Home & Movers',
    title: 'Recent Home Buyers & Movers',
    hint: 'Households moving into a new home who need furniture and appliances',
  },
  {
    category: 'Tech & Electronics',
    title: 'Tech & Gadget Upgraders',
    hint: 'Shoppers comparing laptops, TVs, and smart home devices',
  },
  {
    category: 'Travel & Dining',
    title: 'Travel & Dining Enthusiasts',
    hint: 'Frequent travelers, diners, and weekend experience seekers',
  },
];

const DELIVERY_CHANNELS = ['CDP Segments', 'Meta Ads', 'Google Ads', 'Amazon DSP', 'LinkedIn Ads'];

interface PactBuyerOnboardingWizardProps {
  demoDataOn: boolean;
  packs: PactAudiencePack[];
  suppliers: PactSupplier[];
  onCompleteOnboarding: (params: {
    pack: PactAudiencePack;
    campaignName: string;
    totalBudget: number;
    dataCostPaid: number;
    supplierSharePct: number;
    adMiddlemanFeePct: number;
    workingMediaSpend: number;
  }) => void;
  onOpenCdpSegments: () => void;
  onOpenAdminPanel: () => void;
}

export const PactBuyerOnboardingWizard: React.FC<PactBuyerOnboardingWizardProps> = ({
  demoDataOn,
  packs,
  suppliers,
  onCompleteOnboarding,
  onOpenCdpSegments,
  onOpenAdminPanel,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [isCompleted, setIsCompleted] = useState(false);
  const [answers, setAnswers] = useState<BuyerOnboardingAnswers>(
    demoDataOn ? DEMO_ANSWERS : BLANK_ANSWERS
  );

  // Sync when user toggles Demo Data On/Off
  useEffect(() => {
    setIsCompleted(false);
    setStep(1);
    setAnswers(demoDataOn ? DEMO_ANSWERS : BLANK_ANSWERS);
  }, [demoDataOn]);

  const toggleCategory = (cat: PactPackCategory) => {
    setAnswers((prev) => ({
      ...prev,
      wantedCategories: prev.wantedCategories.includes(cat)
        ? prev.wantedCategories.filter((c) => c !== cat)
        : [...prev.wantedCategories, cat],
    }));
  };

  const toggleDeliveryTarget = (target: string) => {
    setAnswers((prev) => {
      if (target === 'CDP Segments') return prev; // always keep CDP Segments active
      const exists = prev.deliveryTargets.includes(target);
      return {
        ...prev,
        deliveryTargets: exists
          ? prev.deliveryTargets.filter((t) => t !== target)
          : [...prev.deliveryTargets, target],
      };
    });
  };

  // Match packs dynamically based on Steps 1-3 answers
  const matchedPacks = useMemo(() => {
    return [...packs]
      .map((pack) => {
        let score = 0;
        if (answers.wantedCategories.includes(pack.category)) score += 50;
        if (pack.pricingModel === answers.preferredPricing) score += 25;
        if (
          (answers.audienceSizeTier === 'starter' && pack.audienceCount <= 180000) ||
          (answers.audienceSizeTier === 'growth' && pack.audienceCount >= 140000 && pack.audienceCount <= 300000) ||
          (answers.audienceSizeTier === 'scale' && pack.audienceCount >= 250000)
        ) {
          score += 15;
        }
        return { pack, score };
      })
      .sort((a, b) => b.score - a.score);
  }, [packs, answers.wantedCategories, answers.preferredPricing, answers.audienceSizeTier]);

  const selectedPack = useMemo(() => {
    return (
      packs.find((p) => p.id === answers.selectedPackId) ||
      matchedPacks[0]?.pack ||
      null
    );
  }, [packs, answers.selectedPackId, matchedPacks]);

  // Ensure default campaign name & pack ID populate cleanly when moving to Step 4
  const goToStep4 = () => {
    const bestPackId = answers.selectedPackId || matchedPacks[0]?.pack.id || '';
    const defaultCampName =
      answers.campaignName.trim() ||
      `${answers.companyName || 'My Brand'} — ${answers.primaryGoal || 'Audience Campaign'}`;
    setAnswers((prev) => ({
      ...prev,
      selectedPackId: bestPackId,
      campaignName: defaultCampName,
    }));
    setStep(4);
  };

  // Upfront PACT Cost & Payout math for Step 5
  const costPreview = useMemo(() => {
    if (!selectedPack) return null;
    const budget = Math.max(1000, answers.campaignBudget || 10000);
    const middlemanPct = answers.maxMiddlemanPct;
    const middlemanFee = Math.round(budget * (middlemanPct / 100));

    const dataFee =
      selectedPack.pricingModel === 'Flat Fee'
        ? Math.round(selectedPack.price)
        : Math.round(((budget - middlemanFee) / 14) * selectedPack.price);

    const workingMedia = Math.max(500, budget - dataFee - middlemanFee);

    const matchedSuppliers = suppliers.filter((s) => selectedPack.supplierIds.includes(s.id));
    const supplierSharePct =
      matchedSuppliers.length > 0
        ? Math.round(
            matchedSuppliers.reduce((acc, s) => acc + s.revenueSharePct, 0) / matchedSuppliers.length
          )
        : 60;

    const supplierPayout = Math.round(dataFee * (supplierSharePct / 100));
    const iDataProviderShare = Math.max(0, dataFee - supplierPayout);

    return {
      budget,
      dataFee,
      supplierSharePct,
      supplierPayout,
      iDataProviderShare,
      middlemanPct,
      middlemanFee,
      workingMedia,
      dataPct: Math.round((dataFee / budget) * 100),
      workingPct: Math.max(0, 100 - Math.round((dataFee / budget) * 100) - middlemanPct),
    };
  }, [selectedPack, answers.campaignBudget, answers.maxMiddlemanPct, suppliers]);

  const canProceedStep1 =
    answers.companyName.trim().length > 0 &&
    answers.businessType.length > 0 &&
    answers.primaryGoal.length > 0;

  const canProceedStep2 = answers.wantedCategories.length > 0;
  const canProceedStep3 = answers.campaignBudget >= 1000;
  const canProceedStep4 = Boolean(selectedPack) && answers.campaignName.trim().length > 0;

  const handleFinish = () => {
    if (!selectedPack || !costPreview) return;
    onCompleteOnboarding({
      pack: selectedPack,
      campaignName: answers.campaignName.trim(),
      totalBudget: costPreview.budget,
      dataCostPaid: costPreview.dataFee,
      supplierSharePct: costPreview.supplierSharePct,
      adMiddlemanFeePct: costPreview.middlemanPct,
      workingMediaSpend: costPreview.workingMedia,
    });
    setIsCompleted(true);
  };

  const wizardSteps = [
    { num: 1 as const, label: 'About You' },
    { num: 2 as const, label: 'Data Packs Needed' },
    { num: 3 as const, label: 'Budget & Privacy' },
    { num: 4 as const, label: 'Pick Matched Pack' },
    { num: 5 as const, label: 'Review & Deliver' },
  ];

  // Completion Screen
  if (isCompleted && selectedPack && costPreview) {
    return (
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E1E5EA] shadow-sm p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-0.5 rounded-full">
            Pact Confirmed &amp; Delivered
          </span>
          <h2 className="text-2xl font-bold text-[#1E2229]">
            You&apos;re All Set, {answers.buyerName || answers.companyName}!
          </h2>
          <p className="text-sm text-[#475569] max-w-xl mx-auto">
            <strong>{selectedPack.name}</strong> ({selectedPack.audienceCount.toLocaleString()} privacy-safe people) has been delivered to your CDP Segments for{' '}
            <strong>{answers.campaignName}</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-xl mx-auto pt-2">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
            <div className="text-[11px] text-[#64748B]">Upfront Data Fee</div>
            <div className="text-lg font-bold text-[#1473E6]">${costPreview.dataFee.toLocaleString()}</div>
            <div className="text-[11px] text-[#64748B]">Tracked in PACT</div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
            <div className="text-[11px] text-[#64748B]">Working Ad Spend</div>
            <div className="text-lg font-bold text-emerald-700">${costPreview.workingMedia.toLocaleString()}</div>
            <div className="text-[11px] text-[#64748B]">Actual media budget</div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
            <div className="text-[11px] text-[#64748B]">Delivered To</div>
            <div className="text-sm font-bold text-[#1E2229] mt-0.5">
              {answers.deliveryTargets.join(', ')}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          <button
            type="button"
            onClick={onOpenCdpSegments}
            className="px-4 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span>Open Delivered Segment in CDP</span>
          </button>
          <button
            type="button"
            onClick={onOpenAdminPanel}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#334155] border border-[#CBD5E1] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <DollarSign className="w-4 h-4 text-[#1473E6]" />
            <span>View Cost &amp; Payouts in Admin Panel</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCompleted(false);
              setStep(1);
            }}
            className="px-4 py-2.5 text-xs font-semibold text-[#64748B] hover:text-[#1E2229] cursor-pointer"
          >
            Start Another Buyer Onboarding
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Clean Onboarding Banner + Step Progress */}
      <div className="bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
        <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] px-6 py-5 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-200" />
                <span>Data Buyer Onboarding · PACT</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Set Up Your Data Pact in 5 Simple Steps
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 mt-1">
                Tell us about your business and what audience signals you need. We&apos;ll match the right privacy-safe packs and show exact costs upfront.
              </p>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-center shrink-0">
              <div className="text-[11px] text-blue-100">Current Progress</div>
              <div className="text-lg font-bold text-white">Step {step} of 5</div>
            </div>
          </div>
        </div>

        {/* Clean Horizontal Stepper */}
        <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E5E9F0]">
          <div className="grid grid-cols-5 gap-2">
            {wizardSteps.map((s) => {
              const isCurrent = step === s.num;
              const isPast = step > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => {
                    if (isPast) setStep(s.num);
                  }}
                  disabled={!isPast && !isCurrent}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition-all ${
                    isCurrent
                      ? 'bg-white border border-[#1473E6] shadow-2xs text-[#1473E6] cursor-default'
                      : isPast
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 cursor-pointer hover:bg-emerald-100/70'
                      : 'bg-white/60 border border-[#E2E8F0] text-[#94A3B8] cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      isCurrent
                        ? 'bg-[#1473E6] text-white'
                        : isPast
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-[#64748B]'
                    }`}
                  >
                    {isPast ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </span>
                  <span className="text-xs font-semibold truncate hidden sm:inline">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* STEP CONTENT CARD — ONLY 1 STEP SHOWN AT A TIME */}
      <div className="bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
        {/* ================= STEP 1: ABOUT YOU & GOAL ================= */}
        {step === 1 && (
          <div className="p-6 sm:p-7 space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                Step 1 · Buyer Details
              </div>
              <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                Tell us who is buying data and your main goal
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                This helps us tailor the right audience packs and fee transparency rules for your team.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-base font-bold text-[#0A2540] mb-1.5">
                  Your Name
                </label>
                <input
                  type="text"
                  value={answers.buyerName}
                  onChange={(e) => setAnswers((p) => ({ ...p, buyerName: e.target.value }))}
                  placeholder="e.g., Sarah Jenkins"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
                />
              </div>
              <div>
                <label className="block text-base font-bold text-[#0A2540] mb-1.5">
                  Your Role
                </label>
                <input
                  type="text"
                  value={answers.buyerRole}
                  onChange={(e) => setAnswers((p) => ({ ...p, buyerRole: e.target.value }))}
                  placeholder="e.g., Growth Marketing Lead"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
                />
              </div>
              <div>
                <label className="block text-base font-bold text-[#0A2540] mb-1.5">
                  Company / Brand Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={answers.companyName}
                  onChange={(e) => setAnswers((p) => ({ ...p, companyName: e.target.value }))}
                  placeholder="e.g., UrbanCart Retail"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-base font-bold text-[#0A2540] mb-2">
                What best describes your business? <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {BUSINESS_TYPES.map((type) => {
                  const selected = answers.businessType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, businessType: type }))}
                      className={`px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#EFF6FF] border-[#1473E6] text-[#1473E6] ring-1 ring-[#1473E6]/20'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] hover:bg-slate-100'
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{type}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-base font-bold text-[#0A2540] mb-2">
                What is your main goal for this data pact? <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BUYER_GOALS.map((goal) => {
                  const selected = answers.primaryGoal === goal.label;
                  return (
                    <button
                      key={goal.label}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, primaryGoal: goal.label }))}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#EFF6FF] border-[#1473E6] ring-1 ring-[#1473E6]/20'
                          : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold ${selected ? 'text-[#1473E6]' : 'text-[#1E2229]'}`}>
                          {goal.label}
                        </span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#1473E6]" />}
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-1">{goal.hint}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-between">
              <span className="text-xs text-[#64748B]">Step 1 of 5</span>
              <button
                type="button"
                disabled={!canProceedStep1}
                onClick={() => setStep(2)}
                className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next: Choose Data Pack Needs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 2: WHAT DATA PACKS YOU WANT ================= */}
        {step === 2 && (
          <div className="p-6 sm:p-7 space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                Step 2 · Audience Signals
              </div>
              <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                What kind of buyers do you want in your data packs?
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Select one or more audience interests below, plus your preferred size and region.
              </p>
            </div>

            <div>
              <label className="block text-base font-bold text-[#0A2540] mb-2">
                Select audience types you want ({answers.wantedCategories.length} selected){' '}
                <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PACK_INTEREST_OPTIONS.map((opt) => {
                  const selected = answers.wantedCategories.includes(opt.category);
                  return (
                    <button
                      key={opt.category}
                      type="button"
                      onClick={() => toggleCategory(opt.category)}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#EFF6FF] border-[#1473E6] ring-1 ring-[#1473E6]/20'
                          : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${selected ? 'text-[#1473E6]' : 'text-[#1E2229]'}`}>
                          {opt.title}
                        </span>
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border ${
                            selected
                              ? 'bg-[#1473E6] border-[#1473E6] text-white'
                              : 'border-[#CBD5E1] bg-white'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-1">{opt.hint}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-base font-bold text-[#0A2540] mb-2">
                  Target Audience Size Needed
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'starter' as const, label: 'Starter', range: '50k – 150k' },
                    { id: 'growth' as const, label: 'Growth', range: '150k – 300k' },
                    { id: 'scale' as const, label: 'Scale', range: '300k+ people' },
                  ].map((sz) => {
                    const active = answers.audienceSizeTier === sz.id;
                    return (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, audienceSizeTier: sz.id }))}
                        className={`p-2.5 rounded-xl border text-center cursor-pointer ${
                          active
                            ? 'bg-[#EFF6FF] border-[#1473E6] text-[#1473E6]'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155]'
                        }`}
                      >
                        <div className="text-xs font-bold">{sz.label}</div>
                        <div className="text-[10px] opacity-80">{sz.range}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-base font-bold text-[#0A2540] mb-2">
                  Primary Target Region
                </label>
                <select
                  value={answers.region}
                  onChange={(e) => setAnswers((p) => ({ ...p, region: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6] bg-white"
                >
                  <option value="United States">United States</option>
                  <option value="India">India</option>
                  <option value="Europe (GDPR)">Europe (GDPR Compliant)</option>
                  <option value="Global Multi-Region">Global Multi-Region</option>
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-[#334155] border border-[#CBD5E1] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={!canProceedStep2}
                onClick={() => setStep(3)}
                className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next: Budget &amp; Privacy Rules</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 3: BUDGET, PRICING & PRIVACY ================= */}
        {step === 3 && (
          <div className="p-6 sm:p-7 space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                Step 3 · Pricing &amp; Transparency Rules
              </div>
              <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                Set your budget, fee limits, and privacy rules
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                PACT enforces these rules so you never overpay middlemen or use unverified data.
              </p>
            </div>

            <div>
              <label className="block text-base font-bold text-[#0A2540] mb-2">
                How do you prefer to pay for audience data?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    model: 'Flat Fee' as const,
                    title: 'Flat Fee Pack',
                    desc: 'Pay one predictable upfront price for full campaign use.',
                  },
                  {
                    model: 'CPM' as const,
                    title: 'Cost per 1,000 Ads (CPM)',
                    desc: 'Pay only based on how many ad impressions you actually run.',
                  },
                ].map((item) => {
                  const selected = answers.preferredPricing === item.model;
                  return (
                    <button
                      key={item.model}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, preferredPricing: item.model }))}
                      className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                        selected
                          ? 'bg-[#EFF6FF] border-[#1473E6] ring-1 ring-[#1473E6]/20'
                          : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold ${selected ? 'text-[#1473E6]' : 'text-[#1E2229]'}`}>
                          {item.title}
                        </span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#1473E6]" />}
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-1">{item.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-base font-bold text-[#0A2540] mb-1.5">
                  Planned Total Campaign Budget ($)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={answers.campaignBudget}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, campaignBudget: Number(e.target.value) || 0 }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[5000, 12000, 25000, 50000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, campaignBudget: amt }))}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                        answers.campaignBudget === amt
                          ? 'bg-[#1473E6] text-white border-[#1473E6]'
                          : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                      }`}
                    >
                      ${amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-base font-bold text-[#0A2540]">
                    Max Ad / Middleman Fee Limit
                  </label>
                  <span className="text-sm font-bold text-[#1473E6]">{answers.maxMiddlemanPct}% max</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={25}
                  value={answers.maxMiddlemanPct}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, maxMiddlemanPct: Number(e.target.value) }))
                  }
                  className="w-full accent-[#1473E6] mt-2"
                />
                <p className="text-[11px] text-[#64748B] mt-1.5">
                  Keeps at least <strong>{100 - answers.maxMiddlemanPct}%</strong> of your budget for data + actual ads.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
              <div className="text-base font-bold text-[#0A2540] flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#1473E6]" />
                <span>Privacy &amp; Cost Safeguards</span>
              </div>
              <label className="flex items-center gap-2.5 text-sm font-medium text-[#1E2229] cursor-pointer">
                <input
                  type="checkbox"
                  checked={answers.requireOptInConsent}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, requireOptInConsent: e.target.checked }))
                  }
                  className="rounded border-[#CBD5E1] text-[#1473E6]"
                />
                <span>Only include records with verified customer opt-in permission</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm font-medium text-[#1E2229] cursor-pointer">
                <input
                  type="checkbox"
                  checked={answers.privacySafeOnly}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, privacySafeOnly: e.target.checked }))
                  }
                  className="rounded border-[#CBD5E1] text-[#1473E6]"
                />
                <span>Privacy-Safe Delivery only (never expose names, emails, or phone numbers)</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm font-medium text-[#1E2229] cursor-pointer">
                <input
                  type="checkbox"
                  checked={answers.autoBlockHighFees}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, autoBlockHighFees: e.target.checked }))
                  }
                  className="rounded border-[#CBD5E1] text-[#1473E6]"
                />
                <span>Alert me in PACT if middleman fees exceed my {answers.maxMiddlemanPct}% limit</span>
              </label>
            </div>

            <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-[#334155] border border-[#CBD5E1] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={!canProceedStep3}
                onClick={goToStep4}
                className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next: See Matched Data Packs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 4: PICK MATCHED PACK & DELIVERY ================= */}
        {step === 4 && (
          <div className="p-6 sm:p-7 space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                Step 4 · Recommended iDataProvider Packs
              </div>
              <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                Pick a matched audience pack and where to deliver it
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Ranked based on your goals ({answers.primaryGoal}) and preferred signals.
              </p>
            </div>

            {matchedPacks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center space-y-2.5">
                <div className="text-sm font-bold text-[#1E2229]">No Data Packs Available Yet</div>
                <p className="text-xs text-[#64748B]">
                  Turn Demo Data On at the top or open the Backend Admin Panel to package a new iDataProvider pack.
                </p>
                <button
                  type="button"
                  onClick={onOpenAdminPanel}
                  className="px-4 py-2 bg-[#1473E6] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Open Backend Admin Panel
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {matchedPacks.slice(0, 4).map(({ pack, score }, idx) => {
                  const isSelected = selectedPack?.id === pack.id;
                  const isTopMatch = idx === 0 && score >= 50;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, selectedPackId: pack.id }))}
                      className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#EFF6FF]/70 border-[#1473E6] ring-2 ring-[#1473E6]/15'
                          : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#1E2229]">{pack.name}</span>
                            {isTopMatch && (
                              <span className="text-[10px] font-bold bg-[#1473E6] text-white px-2 py-0.5 rounded-full">
                                Best Match
                              </span>
                            )}
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" />
                              Privacy-Safe
                            </span>
                          </div>
                          <p className="text-xs text-[#475569]">{pack.description}</p>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          <div className="text-sm font-bold text-[#1473E6]">
                            {pack.pricingModel === 'Flat Fee'
                              ? `$${pack.price.toLocaleString()} flat`
                              : `$${pack.price.toFixed(2)} / 1k ads`}
                          </div>
                          <div className="text-[11px] text-[#64748B] flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            <span>{pack.audienceCount.toLocaleString()} people</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-base font-bold text-[#0A2540] mb-1.5">
                  Campaign Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={answers.campaignName}
                  onChange={(e) => setAnswers((p) => ({ ...p, campaignName: e.target.value }))}
                  placeholder="e.g., Holiday Shoppers Growth"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
                />
              </div>

              <div>
                <label className="block text-base font-bold text-[#0A2540] mb-1.5">
                  Deliver Pack Into
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DELIVERY_CHANNELS.map((ch) => {
                    const active = answers.deliveryTargets.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => toggleDeliveryTarget(ch)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          active
                            ? 'bg-[#EFF6FF] text-[#1473E6] border-[#1473E6]'
                            : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-[#334155] border border-[#CBD5E1] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={!canProceedStep4}
                onClick={() => setStep(5)}
                className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next: Review Costs &amp; Confirm</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 5: REVIEW & DELIVER ================= */}
        {step === 5 && selectedPack && costPreview && (
          <div className="p-6 sm:p-7 space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                Step 5 · Final Review &amp; Cost Transparency
              </div>
              <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                Review your Data Pact before delivering to your CDP
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Every fee is shown upfront so you know how much goes to data, platforms, and real ads.
              </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 space-y-2">
                <div className="text-base font-bold text-[#0A2540] flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-[#1473E6]" />
                  <span>Buyer &amp; Goal Summary</span>
                </div>
                <div className="space-y-1 text-sm text-[#334155]">
                  <div><strong>Company:</strong> {answers.companyName} ({answers.businessType})</div>
                  <div><strong>Goal:</strong> {answers.primaryGoal} · {answers.region}</div>
                  <div><strong>Campaign:</strong> {answers.campaignName}</div>
                  <div><strong>Deliver To:</strong> {answers.deliveryTargets.join(', ')}</div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 space-y-2">
                <div className="text-base font-bold text-[#0A2540] flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#1473E6]" />
                  <span>Selected Audience Pack</span>
                </div>
                <div className="space-y-1 text-sm text-[#334155]">
                  <div><strong>Pack:</strong> {selectedPack.name}</div>
                  <div><strong>Audience Size:</strong> {selectedPack.audienceCount.toLocaleString()} people</div>
                  <div><strong>Privacy Check:</strong> {selectedPack.privacyStatus}</div>
                  <div>
                    <strong>Pricing:</strong>{' '}
                    {selectedPack.pricingModel === 'Flat Fee'
                      ? `$${selectedPack.price.toLocaleString()} flat`
                      : `$${selectedPack.price.toFixed(2)} CPM`}
                  </div>
                </div>
              </div>
            </div>

            {/* Transparent PACT Cost Split */}
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-[#0A2540]">
                  Upfront PACT Budget Split (${costPreview.budget.toLocaleString()} Total)
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  No Hidden Markups
                </span>
              </div>

              <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-200">
                <div style={{ width: `${costPreview.dataPct}%` }} className="bg-[#1473E6] h-full" />
                <div style={{ width: `${costPreview.middlemanPct}%` }} className="bg-amber-500 h-full" />
                <div style={{ width: `${costPreview.workingPct}%` }} className="bg-emerald-500 h-full" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-white rounded-lg p-3 border border-[#DBEAFE]">
                  <div className="text-[#1473E6] font-semibold">Data Fee ({costPreview.dataPct}%)</div>
                  <div className="text-base font-bold text-[#1E2229]">${costPreview.dataFee.toLocaleString()}</div>
                  <div className="text-[11px] text-[#64748B]">
                    ${costPreview.supplierPayout.toLocaleString()} to data suppliers · ${costPreview.iDataProviderShare.toLocaleString()} to iDataProvider
                  </div>
                </div>
                <div className="bg-white rounded-lg p-3 border border-amber-200">
                  <div className="text-amber-700 font-semibold">Ad / Middleman ({costPreview.middlemanPct}%)</div>
                  <div className="text-base font-bold text-[#1E2229]">${costPreview.middlemanFee.toLocaleString()}</div>
                  <div className="text-[11px] text-[#64748B]">Within your {answers.maxMiddlemanPct}% fee cap</div>
                </div>
                <div className="bg-white rounded-lg p-3 border border-emerald-200">
                  <div className="text-emerald-700 font-semibold">Working Media ({costPreview.workingPct}%)</div>
                  <div className="text-base font-bold text-emerald-700">${costPreview.workingMedia.toLocaleString()}</div>
                  <div className="text-[11px] text-[#64748B]">Actual money reaching your audience</div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-[#334155] border border-[#CBD5E1] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Rocket className="w-4 h-4" />
                <span>Confirm Pact &amp; Deliver to CDP</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
