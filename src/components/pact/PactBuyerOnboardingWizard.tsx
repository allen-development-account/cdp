import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  PactAudiencePack,
  PactCampaignRecord,
  PactOutcomeType,
  PactSupplier,
} from '../../types/pact';
import {
  evaluateHistoricFeasibility,
  PactFeasibilityVerifier,
} from './PactFeasibilityVerifier';

interface GuaranteeWizardAnswers {
  buyerName: string;
  buyerRole: string;
  companyName: string;
  businessType: string;
  primaryGoal: string;
  selectedPackId: string;
  region: string;
  outcomeType: PactOutcomeType;
  targetVolume: number;
  durationDays: 14 | 30 | 60;
  attributionWindow: '7-day click / 1-day view' | '14-day click / 1-day view' | '1-day click';
  holdoutPct: 5 | 10;
  campaignName: string;
  deliveryTargets: string[];
  conversionSignal: string;
}

const BUSINESS_TYPES = [
  'Retail & E-Commerce',
  'Consumer Goods (CPG)',
  'Home & Real Estate',
  'Financial Services',
  'Travel & Hospitality',
  'Media & Agency',
];

const BUYER_GOALS: {
  label: string;
  hint: string;
  recommendedOutcome: PactOutcomeType;
  defaultVolume: number;
}[] = [
  {
    label: 'Find New Customers',
    hint: 'Reach shoppers who have never bought from your brand yet',
    recommendedOutcome: 'Reach Guarantee',
    defaultVolume: 42000,
  },
  {
    label: 'Bring Back Past Shoppers',
    hint: 'Re-engage active category buyers to drive repeat orders',
    recommendedOutcome: 'Conversion Guarantee',
    defaultVolume: 220,
  },
  {
    label: 'Promote Seasonal Offer',
    hint: 'Drive quick holiday, launch, or flash-sale purchases',
    recommendedOutcome: 'Conversion Guarantee',
    defaultVolume: 300,
  },
  {
    label: 'Grow Loyalty Sign-Ups',
    hint: 'Convert frequent shoppers into loyalty or rewards members',
    recommendedOutcome: 'Action Guarantee',
    defaultVolume: 5000,
  },
];

const OUTCOME_CARDS: {
  type: PactOutcomeType;
  title: string;
  subtitle: string;
  unitLabel: string;
  min: number;
  max: number;
  step: number;
  presets: number[];
  costPerUnit: number;
  makeGoodPerUnit: number;
}[] = [
  {
    type: 'Reach Guarantee',
    title: 'Verified Reach',
    subtitle: 'Guaranteed number of consent-safe profiles reached',
    unitLabel: 'verified profiles reached',
    min: 10000,
    max: 250000,
    step: 5000,
    presets: [25000, 50000, 100000, 165000],
    costPerUnit: 0.08,
    makeGoodPerUnit: 0.05,
  },
  {
    type: 'Action Guarantee',
    title: 'Customer Actions',
    subtitle: 'Guaranteed clicks, qualified leads, or loyalty sign-ups',
    unitLabel: 'qualified sign-ups',
    min: 1000,
    max: 20000,
    step: 500,
    presets: [2500, 5000, 10000, 15000],
    costPerUnit: 2.4,
    makeGoodPerUnit: 1.2,
  },
  {
    type: 'Conversion Guarantee',
    title: 'Attributed Purchases',
    subtitle: 'Guaranteed attributed orders or incremental sales uplift',
    unitLabel: 'attributed purchases',
    min: 50,
    max: 1000,
    step: 25,
    presets: [150, 220, 400, 750],
    costPerUnit: 54.0,
    makeGoodPerUnit: 24.0,
  },
];

const DESTINATION_OPTIONS = [
  'CDP Segments',
  'Live Storefront',
  'Meta Ads',
  'Google Ads',
  'Webhook / API',
  'Databricks Delta',
];

const CONVERSION_SIGNALS = [
  'Web SDK Purchase Event',
  'Server-Side CAPI Postback',
  'CDP Loyalty Webhook',
  'Ad Platform Verified Reach',
];

const DEMO_ANSWERS: GuaranteeWizardAnswers = {
  buyerName: 'Sarah Jenkins',
  buyerRole: 'Growth Marketing Lead',
  companyName: 'UrbanCart Retail',
  businessType: 'Retail & E-Commerce',
  primaryGoal: 'Find New Customers',
  selectedPackId: 'pack_weekend_grocery',
  region: 'United States',
  outcomeType: 'Reach Guarantee',
  targetVolume: 42000,
  durationDays: 30,
  attributionWindow: '7-day click / 1-day view',
  holdoutPct: 10,
  campaignName: 'UrbanCart — Q4 Guaranteed Shopper Reach',
  deliveryTargets: ['CDP Segments', 'Live Storefront', 'Meta Ads'],
  conversionSignal: 'Ad Platform Verified Reach',
};

const BLANK_ANSWERS: GuaranteeWizardAnswers = {
  buyerName: '',
  buyerRole: '',
  companyName: '',
  businessType: 'Retail & E-Commerce',
  primaryGoal: '',
  selectedPackId: '',
  region: 'United States',
  outcomeType: 'Reach Guarantee',
  targetVolume: 42000,
  durationDays: 30,
  attributionWindow: '7-day click / 1-day view',
  holdoutPct: 10,
  campaignName: '',
  deliveryTargets: ['CDP Segments'],
  conversionSignal: 'Web SDK Purchase Event',
};

export interface PactGuaranteeCompletionPayload {
  pack: PactAudiencePack;
  campaignName: string;
  totalBudget: number;
  dataCostPaid: number;
  supplierSharePct: number;
  adMiddlemanFeePct: number;
  workingMediaSpend: number;
  buyerCompany: string;
  outcomeType: PactOutcomeType;
  targetVolume: number;
  unitLabel: string;
  durationDays: 14 | 30 | 60;
  makeGoodRateUsd: number;
  attributionWindow: string;
  holdoutPct: number;
  destination: string;
  conversionSignal: string;
  eligibleProfilesActivated: number;
  guaranteeClause: string;
}

interface PactBuyerOnboardingWizardProps {
  demoDataOn: boolean;
  packs: PactAudiencePack[];
  suppliers: PactSupplier[];
  campaigns: PactCampaignRecord[];
  onCompleteOnboarding: (params: PactGuaranteeCompletionPayload) => string | void;
  onOpenCdpSegments: () => void;
  onOpenActivePacts: (campaignId?: string) => void;
  onOpenAdminPanel: () => void;
}

export const PactBuyerOnboardingWizard: React.FC<PactBuyerOnboardingWizardProps> = ({
  demoDataOn,
  packs,
  suppliers,
  campaigns,
  onCompleteOnboarding,
  onOpenCdpSegments,
  onOpenActivePacts,
  onOpenAdminPanel,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [isCompleted, setIsCompleted] = useState(false);
  const [createdCampaignId, setCreatedCampaignId] = useState<string | undefined>(undefined);
  const [showSlaAccordion, setShowSlaAccordion] = useState(false);
  const [feasibilityPhase, setFeasibilityPhase] = useState<'idle' | 'checking' | 'result'>('idle');

  const [answers, setAnswers] = useState<GuaranteeWizardAnswers>(
    demoDataOn ? DEMO_ANSWERS : BLANK_ANSWERS
  );

  useEffect(() => {
    setIsCompleted(false);
    setStep(1);
    setShowSlaAccordion(false);
    setFeasibilityPhase('idle');
    setAnswers(demoDataOn ? DEMO_ANSWERS : BLANK_ANSWERS);
  }, [demoDataOn]);

  const selectedPack = useMemo(() => {
    return packs.find((p) => p.id === answers.selectedPackId) || packs[0] || null;
  }, [packs, answers.selectedPackId]);

  const outcomeConfig = useMemo(() => {
    return OUTCOME_CARDS.find((c) => c.type === answers.outcomeType) || OUTCOME_CARDS[0];
  }, [answers.outcomeType]);

  const matchPreviewCount = useMemo(() => {
    if (!selectedPack) return 0;
    const regionMultiplier =
      answers.region === 'United States'
        ? 0.29
        : answers.region === 'Europe (GDPR)'
        ? 0.22
        : answers.region === 'India'
        ? 0.24
        : 0.34;
    const raw = Math.round(selectedPack.audienceCount * regionMultiplier);
    return Math.max(12000, Math.round(raw / 1000) * 1000);
  }, [selectedPack, answers.region]);

  const guaranteeEconomics = useMemo(() => {
    const durationMultiplier =
      answers.durationDays === 14 ? 1.05 : answers.durationDays === 60 ? 0.92 : 1.0;
    const rawCost = Math.round(
      answers.targetVolume * outcomeConfig.costPerUnit * durationMultiplier
    );
    const totalBudget = Math.max(2500, Math.round(rawCost / 100) * 100);
    const middlemanPct = 12;
    const middlemanFee = Math.round(totalBudget * (middlemanPct / 100));
    const dataFee = selectedPack
      ? selectedPack.pricingModel === 'Flat Fee'
        ? Math.min(Math.round(totalBudget * 0.35), Math.round(selectedPack.price))
        : Math.round(totalBudget * 0.18)
      : Math.round(totalBudget * 0.2);
    const workingMedia = Math.max(500, totalBudget - dataFee - middlemanFee);

    const matchedSuppliers = selectedPack
      ? suppliers.filter((s) => selectedPack.supplierIds.includes(s.id))
      : [];
    const supplierSharePct =
      matchedSuppliers.length > 0
        ? Math.round(
            matchedSuppliers.reduce((acc, s) => acc + s.revenueSharePct, 0) /
              matchedSuppliers.length
          )
        : 60;

    const unitCost = totalBudget / Math.max(1, answers.targetVolume);
    const makeGoodRate = outcomeConfig.makeGoodPerUnit;

    return {
      totalBudget,
      dataFee,
      middlemanPct,
      middlemanFee,
      workingMedia,
      supplierSharePct,
      unitCost,
      makeGoodRate,
    };
  }, [answers.targetVolume, answers.durationDays, outcomeConfig, selectedPack, suppliers]);

  const plainEnglishClause = useMemo(() => {
    const rateLabel =
      outcomeConfig.makeGoodPerUnit < 1
        ? `$${Math.round(outcomeConfig.makeGoodPerUnit * 1000)}/1k profiles`
        : `$${outcomeConfig.makeGoodPerUnit.toFixed(2)}/unit`;
    return `Guaranteed: ${answers.targetVolume.toLocaleString()} ${outcomeConfig.unitLabel} within ${answers.durationDays} days. Shortfalls auto-credit at ${rateLabel}.`;
  }, [answers.targetVolume, answers.durationDays, outcomeConfig]);

  const handleSelectGoal = (goal: (typeof BUYER_GOALS)[number]) => {
    setAnswers((prev) => ({
      ...prev,
      primaryGoal: goal.label,
      outcomeType: goal.recommendedOutcome,
      targetVolume: goal.defaultVolume,
    }));
  };

  const handleSelectOutcome = (card: (typeof OUTCOME_CARDS)[number]) => {
    setAnswers((prev) => ({
      ...prev,
      outcomeType: card.type,
      targetVolume: card.presets[1],
      conversionSignal:
        card.type === 'Reach Guarantee'
          ? 'Ad Platform Verified Reach'
          : card.type === 'Action Guarantee'
          ? 'CDP Loyalty Webhook'
          : 'Web SDK Purchase Event',
    }));
  };

  const toggleDestination = (dest: string) => {
    setAnswers((prev) => {
      if (dest === 'CDP Segments') return prev;
      const exists = prev.deliveryTargets.includes(dest);
      return {
        ...prev,
        deliveryTargets: exists
          ? prev.deliveryTargets.filter((d) => d !== dest)
          : [...prev.deliveryTargets, dest],
      };
    });
  };

  const feasibilityAnalysis = useMemo(() => {
    if (!selectedPack) return null;
    return evaluateHistoricFeasibility({
      outcomeType: answers.outcomeType,
      targetVolume: answers.targetVolume,
      durationDays: answers.durationDays,
      matchPreviewCount,
      selectedPack,
      deliveryTargets: answers.deliveryTargets,
      conversionSignal: answers.conversionSignal,
      historicCampaigns: campaigns,
    });
  }, [
    selectedPack,
    answers.outcomeType,
    answers.targetVolume,
    answers.durationDays,
    matchPreviewCount,
    answers.deliveryTargets,
    answers.conversionSignal,
    campaigns,
  ]);

  const handleCompleteFeasibilityCheck = useCallback(() => {
    setFeasibilityPhase('result');
  }, []);

  const handleApplyFeasibleTarget = (newTarget: number) => {
    setAnswers((prev) => ({ ...prev, targetVolume: newTarget }));
    setFeasibilityPhase('checking');
  };

  const handleExtendDuration = (newDuration: 60) => {
    setAnswers((prev) => ({ ...prev, durationDays: newDuration }));
    setFeasibilityPhase('checking');
  };

  const goToStep5Feasibility = () => {
    const fallbackName =
      answers.campaignName.trim() ||
      `${answers.companyName || 'My Brand'} — ${answers.outcomeType}`;
    setAnswers((prev) => ({
      ...prev,
      selectedPackId: prev.selectedPackId || selectedPack?.id || '',
      campaignName: fallbackName,
    }));
    setFeasibilityPhase('checking');
    setStep(5);
  };

  const canProceedStep1 =
    answers.companyName.trim().length > 0 && answers.businessType.length > 0;
  const canProceedStep2 = answers.primaryGoal.length > 0;
  const canProceedStep3 = Boolean(selectedPack);
  const canProceedStep4 = answers.targetVolume > 0;
  const isFeasibilityPassing =
    feasibilityPhase === 'result' &&
    feasibilityAnalysis !== null &&
    feasibilityAnalysis.verdict !== 'infeasible';
  const canActivateStep6 =
    Boolean(selectedPack) && answers.campaignName.trim().length > 0 && isFeasibilityPassing;

  const handleActivatePact = () => {
    if (!selectedPack) return;
    const newId = onCompleteOnboarding({
      pack: selectedPack,
      campaignName: answers.campaignName.trim(),
      totalBudget: guaranteeEconomics.totalBudget,
      dataCostPaid: guaranteeEconomics.dataFee,
      supplierSharePct: guaranteeEconomics.supplierSharePct,
      adMiddlemanFeePct: guaranteeEconomics.middlemanPct,
      workingMediaSpend: guaranteeEconomics.workingMedia,
      buyerCompany: answers.companyName.trim() || 'UrbanCart Retail',
      outcomeType: answers.outcomeType,
      targetVolume: answers.targetVolume,
      unitLabel: outcomeConfig.unitLabel,
      durationDays: answers.durationDays,
      makeGoodRateUsd: guaranteeEconomics.makeGoodRate,
      attributionWindow: answers.attributionWindow,
      holdoutPct: answers.holdoutPct,
      destination: answers.deliveryTargets.join(' · '),
      conversionSignal: answers.conversionSignal,
      eligibleProfilesActivated: matchPreviewCount,
      guaranteeClause: plainEnglishClause,
    });
    if (typeof newId === 'string') setCreatedCampaignId(newId);
    setIsCompleted(true);
  };

  const wizardSteps = [
    { num: 1 as const, label: 'About You' },
    { num: 2 as const, label: 'Goal' },
    { num: 3 as const, label: 'Audience' },
    { num: 4 as const, label: 'Guarantee' },
    { num: 5 as const, label: 'Feasibility' },
    { num: 6 as const, label: 'Launch' },
  ];

  // ================= COMPLETION VIEW =================
  if (isCompleted && selectedPack) {
    return (
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E1E5EA] shadow-sm p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Outcome-Guaranteed PACT Activated
          </div>
          <h2 className="text-2xl font-bold text-[#1E2229]">
            Live Guarantee Active for {answers.companyName || answers.buyerName}!
          </h2>
          <p className="text-sm text-[#475569] max-w-xl mx-auto">{plainEnglishClause}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-xl mx-auto pt-2">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
            <div className="text-[11px] text-[#64748B]">Guaranteed Target</div>
            <div className="text-lg font-bold text-[#1473E6] tabular-nums">
              {answers.targetVolume.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#64748B]">{outcomeConfig.unitLabel}</div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
            <div className="text-[11px] text-[#64748B]">Committed Budget</div>
            <div className="text-lg font-bold text-[#1E2229] tabular-nums">
              ${guaranteeEconomics.totalBudget.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#64748B]">{answers.durationDays}-day escrow</div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
            <div className="text-[11px] text-[#64748B]">Destinations</div>
            <div className="text-xs font-bold text-[#1E2229] mt-1">
              {answers.deliveryTargets.join(', ')}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          <button
            type="button"
            onClick={() => onOpenActivePacts(createdCampaignId)}
            className="px-4 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <TrendingUp className="w-4 h-4" />
            <span>Open Live Outcome Tracker</span>
          </button>
          <button
            type="button"
            onClick={onOpenCdpSegments}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#334155] border border-[#CBD5E1] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-4 h-4 text-[#1473E6]" />
            <span>Open CDP Segment</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCompleted(false);
              setStep(1);
            }}
            className="px-4 py-2.5 text-xs font-semibold text-[#64748B] hover:text-[#1E2229] cursor-pointer"
          >
            Create Another PACT
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* HERO BANNER + CLEAN 6-STEP PROGRESS STRIP */}
      <div className="bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
        <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] px-6 py-5 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-200 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Outcome-Guaranteed Data Exchange · PACT</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Set Up Your Guaranteed Data PACT
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 mt-1">
                Answer one quick step at a time—we&apos;ll verify historic feasibility before you launch.
              </p>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-center shrink-0">
              <div className="text-[11px] text-blue-100">Progress</div>
              <div className="text-lg font-bold text-white tabular-nums">Step {step} of 6</div>
            </div>
          </div>
        </div>

        {/* Clean 6-Step Non-Truncated Stepper */}
        <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#E5E9F0]">
          <div className="grid grid-cols-3 lg:grid-cols-6 gap-2">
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
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      isCurrent
                        ? 'bg-[#1473E6] text-white'
                        : isPast
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-[#64748B]'
                    }`}
                  >
                    {isPast ? <Check className="w-3 h-3" /> : s.num}
                  </span>
                  <span className="text-xs font-semibold whitespace-nowrap">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2-COLUMN WORKSPACE: LEFT (~65%) FOCUSED STEP + RIGHT (~35%) PROGRESSIVE SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (~65%) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
          {/* ================= STEP 1: ABOUT YOU ================= */}
          {step === 1 && (
            <div className="p-6 sm:p-7 space-y-6">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                  Step 1 · About You
                </div>
                <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                  Who is setting up this data pact?
                </h2>
                <p className="text-xs text-[#64748B] mt-1">
                  Start with your team details and industry. We&apos;ll tailor the rest step by step.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                    Company / Brand Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={answers.companyName}
                    onChange={(e) => setAnswers((p) => ({ ...p, companyName: e.target.value }))}
                    placeholder="e.g., UrbanCart Retail"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                    Business Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={answers.businessType}
                    onChange={(e) => setAnswers((p) => ({ ...p, businessType: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:border-[#1473E6]"
                  >
                    {BUSINESS_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={answers.buyerName}
                    onChange={(e) => setAnswers((p) => ({ ...p, buyerName: e.target.value }))}
                    placeholder="e.g., Sarah Jenkins"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                    Your Role
                  </label>
                  <input
                    type="text"
                    value={answers.buyerRole}
                    onChange={(e) => setAnswers((p) => ({ ...p, buyerRole: e.target.value }))}
                    placeholder="e.g., Growth Marketing Lead"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-between">
                <span className="text-xs font-medium text-[#64748B]">Step 1 of 6</span>
                <button
                  type="button"
                  disabled={!canProceedStep1}
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Next: Choose Goal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 2: CAMPAIGN GOAL ================= */}
          {step === 2 && (
            <div className="p-6 sm:p-7 space-y-6">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                  Step 2 · Campaign Goal
                </div>
                <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                  What is your main goal for this data pact?
                </h2>
                <p className="text-xs text-[#64748B] mt-1">
                  Pick one primary objective—we&apos;ll pre-select the best outcome guarantee in Step 4.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {BUYER_GOALS.map((goal) => {
                  const selected = answers.primaryGoal === goal.label;
                  return (
                    <button
                      key={goal.label}
                      type="button"
                      onClick={() => handleSelectGoal(goal)}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#EFF6FF] border-[#1473E6] ring-1 ring-[#1473E6]/20'
                          : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-bold ${
                            selected ? 'text-[#1473E6]' : 'text-[#1E2229]'
                          }`}
                        >
                          {goal.label}
                        </span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#1473E6] shrink-0" />}
                      </div>
                      <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">{goal.hint}</p>
                    </button>
                  );
                })}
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
                  className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Next: Choose Audience</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 3: AUDIENCE & REGION ================= */}
          {step === 3 && (
            <div className="p-6 sm:p-7 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                    Step 3 · Audience &amp; Region
                  </div>
                  <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                    Pick a consent-verified audience pack
                  </h2>
                </div>

                <div className="sm:w-52">
                  <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                    Target Region
                  </label>
                  <select
                    value={answers.region}
                    onChange={(e) => setAnswers((p) => ({ ...p, region: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:border-[#1473E6]"
                  >
                    <option value="United States">United States</option>
                    <option value="Europe (GDPR)">Europe (GDPR Compliant)</option>
                    <option value="India">India</option>
                    <option value="Global Multi-Region">Global Multi-Region</option>
                  </select>
                </div>
              </div>

              {packs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center space-y-2.5">
                  <div className="text-sm font-bold text-[#1E2229]">No Data Packs Available</div>
                  <p className="text-xs text-[#64748B]">
                    Turn Demo Data On in the header or create a pack in the Backend Admin Panel.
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
                <div className="space-y-2.5">
                  {packs.map((pack) => {
                    const active = selectedPack?.id === pack.id;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, selectedPackId: pack.id }))}
                        className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#EFF6FF] border-[#1473E6] ring-1 ring-[#1473E6]/20'
                            : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="text-sm font-bold text-[#1E2229]">
                              {pack.name}
                            </div>
                            <p className="text-xs text-[#475569]">{pack.description}</p>
                          </div>
                          <div className="shrink-0 text-left sm:text-right">
                            <span className="text-xs font-bold text-[#1473E6] tabular-nums inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5" />
                              {pack.audienceCount.toLocaleString()}
                            </span>
                            <div className="text-[11px] text-[#64748B]">{pack.category}</div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Quiet Inline Match Preview */}
              {selectedPack && (
                <div className="flex items-center justify-between text-xs px-1 text-[#334155]">
                  <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      ~{matchPreviewCount.toLocaleString()} consent-verified profiles ready in{' '}
                      {answers.region}
                    </span>
                  </span>
                  <span className="text-[#64748B]">Hashed Email · XDM Enforced</span>
                </div>
              )}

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
                  onClick={() => setStep(4)}
                  className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Next: Set Guarantee</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 4: GUARANTEE & TARGET ================= */}
          {step === 4 && (
            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                  Step 4 · Guarantee &amp; Target
                </div>
                <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                  Choose what outcome you want guaranteed
                </h2>
              </div>

              {/* 3 Clean Outcome Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {OUTCOME_CARDS.map((card) => {
                  const selected = answers.outcomeType === card.type;
                  return (
                    <button
                      key={card.type}
                      type="button"
                      onClick={() => handleSelectOutcome(card)}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#EFF6FF] border-[#1473E6] ring-1 ring-[#1473E6]/20'
                          : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-sm font-bold ${
                            selected ? 'text-[#1473E6]' : 'text-[#1E2229]'
                          }`}
                        >
                          {card.title}
                        </span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#1473E6] shrink-0" />}
                      </div>
                      <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{card.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              {/* Target Volume + Duration */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#0A2540]">Target Volume</div>
                    <div className="text-[11px] text-[#64748B] capitalize">
                      {outcomeConfig.unitLabel}
                    </div>
                  </div>
                  <div className="text-xl font-extrabold text-[#1473E6] tabular-nums">
                    {answers.targetVolume.toLocaleString()}
                  </div>
                </div>

                <input
                  type="range"
                  min={outcomeConfig.min}
                  max={outcomeConfig.max}
                  step={outcomeConfig.step}
                  value={answers.targetVolume}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, targetVolume: Number(e.target.value) }))
                  }
                  className="w-full accent-[#1473E6]"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {outcomeConfig.presets.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, targetVolume: val }))}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer tabular-nums ${
                          answers.targetVolume === val
                            ? 'bg-[#1473E6] text-white border-[#1473E6]'
                            : 'bg-white text-[#475569] border-[#CBD5E1]'
                        }`}
                      >
                        {val.toLocaleString()}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#475569] mr-1">Duration:</span>
                    {([14, 30, 60] as const).map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, durationDays: days }))}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer tabular-nums ${
                          answers.durationDays === days
                            ? 'bg-[#1E2229] text-white border-[#1E2229]'
                            : 'bg-white text-[#475569] border-[#CBD5E1]'
                        }`}
                      >
                        {days}d
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Clean Single Cost & Protection Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                <div>
                  <span className="text-[#64748B]">Estimated Budget: </span>
                  <strong className="text-sm text-[#1E2229] tabular-nums">
                    ${guaranteeEconomics.totalBudget.toLocaleString()}
                  </strong>
                  <span className="text-[#64748B] tabular-nums">
                    {' '}
                    (~${guaranteeEconomics.unitCost.toFixed(2)}/outcome)
                  </span>
                </div>
                <div className="text-emerald-700 font-semibold">
                  Protected by automatic pro-rata make-good credits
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
                  onClick={goToStep5Feasibility}
                  className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Next: Verify Feasibility</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 5: DEDICATED HISTORIC FEASIBILITY CHECK ================= */}
          {step === 5 && selectedPack && feasibilityAnalysis && (
            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                  Step 5 · Historic Feasibility Check
                </div>
                <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                  Verifying your target against historic past PACT data
                </h2>
              </div>

              <PactFeasibilityVerifier
                phase={feasibilityPhase}
                analysis={feasibilityAnalysis}
                targetVolume={answers.targetVolume}
                unitLabel={outcomeConfig.unitLabel}
                durationDays={answers.durationDays}
                matchPreviewCount={matchPreviewCount}
                selectedPackName={selectedPack.name}
                historicCount={campaigns.length}
                onRunCheck={() => setFeasibilityPhase('checking')}
                onCompleteCheck={handleCompleteFeasibilityCheck}
                onApplyFeasibleTarget={handleApplyFeasibleTarget}
                onExtendDuration={handleExtendDuration}
              />

              <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-between gap-3">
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
                  disabled={!isFeasibilityPassing}
                  onClick={() => setStep(6)}
                  className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {feasibilityPhase === 'checking'
                      ? 'Verifying Historic Data...'
                      : 'Next: Select Platforms & Launch'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 6: PLATFORMS & LAUNCH ================= */}
          {step === 6 && selectedPack && (
            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1473E6]">
                  Step 6 · Platforms &amp; Launch
                </div>
                <h2 className="text-lg font-bold text-[#1E2229] mt-0.5">
                  Choose where to activate and launch your PACT
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                    Campaign Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={answers.campaignName}
                    onChange={(e) => setAnswers((p) => ({ ...p, campaignName: e.target.value }))}
                    placeholder="e.g., Q4 Guaranteed Customer Growth"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] focus:outline-none focus:border-[#1473E6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                    Conversion Signal Source
                  </label>
                  <select
                    value={answers.conversionSignal}
                    onChange={(e) => setAnswers((p) => ({ ...p, conversionSignal: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:border-[#1473E6]"
                  >
                    {CONVERSION_SIGNALS.map((sig) => (
                      <option key={sig} value={sig}>
                        {sig}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0A2540] mb-2">
                  Activation Platforms
                </label>
                <div className="flex flex-wrap gap-2">
                  {DESTINATION_OPTIONS.map((dest) => {
                    const active = answers.deliveryTargets.includes(dest);
                    return (
                      <button
                        key={dest}
                        type="button"
                        onClick={() => toggleDestination(dest)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#EFF6FF] text-[#1473E6] border-[#1473E6]'
                            : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#94A3B8]'
                        }`}
                      >
                        {dest}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean Single-Row Budget Transparency Summary */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[#64748B]">Working Media: </span>
                  <strong className="text-emerald-700 tabular-nums">
                    ${guaranteeEconomics.workingMedia.toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Data Fee: </span>
                  <strong className="text-[#1473E6] tabular-nums">
                    ${guaranteeEconomics.dataFee.toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Fee Cap: </span>
                  <strong className="text-[#1E2229] tabular-nums">
                    {guaranteeEconomics.middlemanPct}%
                  </strong>
                </div>
              </div>

              {/* COLLAPSED-BY-DEFAULT ACCORDION: Attribution & SLA Exclusions */}
              <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowSlaAccordion((v) => !v)}
                  className="w-full px-4 py-3 bg-[#F8FAFC] hover:bg-slate-100 flex items-center justify-between text-xs font-bold text-[#1E2229] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-[#1473E6]" />
                    <span>Attribution &amp; SLA Terms</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#64748B] font-medium">
                    <span>{answers.attributionWindow} · {answers.holdoutPct}% holdout</span>
                    {showSlaAccordion ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {showSlaAccordion && (
                  <div className="p-4 bg-white border-t border-[#E2E8F0] space-y-3 text-xs text-[#475569]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-[#1E2229] mb-1">
                          Attribution Window
                        </label>
                        <select
                          value={answers.attributionWindow}
                          onChange={(e) =>
                            setAnswers((p) => ({
                              ...p,
                              attributionWindow: e.target.value as GuaranteeWizardAnswers['attributionWindow'],
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        >
                          <option value="7-day click / 1-day view">7-day click / 1-day view</option>
                          <option value="14-day click / 1-day view">14-day click / 1-day view</option>
                          <option value="1-day click">1-day click (Strict)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-[#1E2229] mb-1">
                          Holdout Baseline
                        </label>
                        <select
                          value={answers.holdoutPct}
                          onChange={(e) =>
                            setAnswers((p) => ({
                              ...p,
                              holdoutPct: Number(e.target.value) as 5 | 10,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        >
                          <option value={10}>10% Randomized Holdout</option>
                          <option value={5}>5% Randomized Holdout</option>
                        </select>
                      </div>
                    </div>
                    <p className="leading-relaxed">
                      Conversion signal endpoints must remain active within a 24-hour heartbeat SLA. Automated pro-rata make-good credits settle if verified pacing trails by &gt;10% with healthy Stage 1 data delivery.
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="px-4 py-2 bg-white hover:bg-slate-100 text-[#334155] border border-[#CBD5E1] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={!canActivateStep6}
                  onClick={handleActivatePact}
                  className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-45 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Rocket className="w-4 h-4" />
                  <span>Activate Guaranteed PACT</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (~35%): PROGRESSIVE SUMMARY CARD (NO NESTED BOX CLUTTER, REVEALS GRADUALLY) */}
        <div className="lg:col-span-4 lg:sticky lg:top-5 bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
          <div className="bg-[#EFF6FF] border-b border-[#DBEAFE] px-5 py-3.5">
            <div className="text-sm font-bold text-[#0A2540]">Your PACT Summary</div>
            <div className="text-[11px] text-[#475569]">Builds automatically as you go</div>
          </div>

          <div className="px-5 py-4 divide-y divide-[#EEF2F6]">
            {/* 1. Buyer & Brand */}
            <div className="pb-3.5 space-y-0.5">
              <div className="text-[11px] font-semibold text-[#64748B]">1. Buyer &amp; Brand</div>
              <div className="text-sm font-bold text-[#1E2229]">
                {answers.companyName.trim() || 'Not entered yet'}
              </div>
              <div className="text-xs text-[#64748B]">
                {[answers.buyerName.trim(), answers.businessType].filter(Boolean).join(' · ')}
              </div>
            </div>

            {/* 2. Goal (shown once step >= 2 or goal chosen) */}
            <div className="py-3.5 space-y-0.5">
              <div className="text-[11px] font-semibold text-[#64748B]">2. Campaign Goal</div>
              {step >= 2 && answers.primaryGoal ? (
                <div className="text-sm font-bold text-[#1E2229]">{answers.primaryGoal}</div>
              ) : (
                <div className="text-xs text-[#94A3B8]">
                  {step === 2 ? 'Select a goal on the left' : 'Pending Step 2'}
                </div>
              )}
            </div>

            {/* 3. Audience (revealed from Step 3 onward) */}
            <div className="py-3.5 space-y-0.5">
              <div className="text-[11px] font-semibold text-[#64748B]">3. Audience &amp; Region</div>
              {step >= 3 && selectedPack ? (
                <>
                  <div className="text-sm font-bold text-[#1E2229]">{selectedPack.name}</div>
                  <div className="text-xs text-[#475569] tabular-nums">
                    ~{matchPreviewCount.toLocaleString()} profiles · {answers.region}
                  </div>
                </>
              ) : (
                <div className="text-xs text-[#94A3B8]">Pending Step 3</div>
              )}
            </div>

            {/* 4. Guarantee Target (revealed from Step 4 onward) */}
            <div className="py-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-[#64748B]">4. Outcome Guarantee</div>
              {step >= 4 ? (
                <>
                  <div className="text-sm font-bold text-[#1473E6] tabular-nums">
                    {answers.targetVolume.toLocaleString()} {outcomeConfig.unitLabel}
                  </div>
                  <div className="text-xs text-[#475569] tabular-nums">
                    {answers.durationDays} days · Est. budget ${guaranteeEconomics.totalBudget.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-[#64748B] pt-1 leading-relaxed">
                    {plainEnglishClause}
                  </p>
                </>
              ) : (
                <div className="text-xs text-[#94A3B8]">Pending Step 4</div>
              )}
            </div>

            {/* 5. Historic Feasibility (revealed from Step 5 onward) */}
            <div className="py-3.5 space-y-0.5">
              <div className="text-[11px] font-semibold text-[#64748B]">5. Historic Feasibility</div>
              {step >= 5 && feasibilityPhase === 'result' && feasibilityAnalysis ? (
                <div
                  className={`text-xs font-bold tabular-nums ${
                    feasibilityAnalysis.verdict === 'infeasible'
                      ? 'text-rose-700'
                      : feasibilityAnalysis.verdict === 'tight'
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {feasibilityAnalysis.verdict === 'infeasible'
                    ? 'Adjustment required'
                    : `Verified Feasible (${feasibilityAnalysis.utilizationPct}% capacity)`}
                </div>
              ) : step === 5 && feasibilityPhase === 'checking' ? (
                <div className="text-xs font-semibold text-[#1473E6]">
                  Scanning historic campaigns...
                </div>
              ) : (
                <div className="text-xs text-[#94A3B8]">Pending Step 5</div>
              )}
            </div>

            {/* 6. Platforms (revealed on Step 6) */}
            <div className="py-3.5 space-y-0.5">
              <div className="text-[11px] font-semibold text-[#64748B]">6. Activation Platforms</div>
              {step === 6 ? (
                <div className="text-xs font-semibold text-[#1E2229]">
                  {answers.deliveryTargets.join(' · ')}
                </div>
              ) : (
                <div className="text-xs text-[#94A3B8]">Pending Step 6</div>
              )}
            </div>

            {/* Quiet Unboxed Compliance Line */}
            <div className="pt-3.5 flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>XDM Schema &amp; Consent Enforced</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
