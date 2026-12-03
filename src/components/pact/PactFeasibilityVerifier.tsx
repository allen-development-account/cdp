import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  History,
  Layers,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  PactAudiencePack,
  PactCampaignRecord,
  PactOutcomeType,
} from '../../types/pact';

export type FeasibilityVerdict = 'feasible' | 'tight' | 'infeasible';

export interface FeasibilityAnalysis {
  verdict: FeasibilityVerdict;
  maxFeasibleCapacity: number;
  recommendedTarget: number;
  utilizationPct: number;
  projectedLow: number;
  projectedHigh: number;
  channelMultiplier: number;
  historicRefCampaignName: string;
  historicRefRateLabel: string;
  missingHighLiftChannels: string[];
  expandedCapacityWithBoost: number;
  diagnosisSummary: string;
}

const CHANNEL_LIFT: Record<string, number> = {
  'CDP Segments': 1.0,
  'Meta Ads': 0.32,
  'Google Ads': 0.28,
  'Live Storefront': 0.18,
  'Webhook / API': 0.12,
  'Databricks Delta': 0.1,
};

export function evaluateHistoricFeasibility(params: {
  outcomeType: PactOutcomeType;
  targetVolume: number;
  durationDays: 14 | 30 | 60;
  matchPreviewCount: number;
  selectedPack: PactAudiencePack;
  deliveryTargets: string[];
  conversionSignal: string;
  historicCampaigns: PactCampaignRecord[];
}): FeasibilityAnalysis {
  const {
    outcomeType,
    targetVolume,
    durationDays,
    matchPreviewCount,
    selectedPack,
    deliveryTargets,
    conversionSignal,
    historicCampaigns,
  } = params;

  const channelMultiplier = deliveryTargets.reduce((sum, ch) => {
    if (ch === 'CDP Segments') return sum;
    return sum + (CHANNEL_LIFT[ch] ?? 0.12);
  }, 1.0);

  const effectivePool = Math.round(matchPreviewCount * channelMultiplier);

  const matchingHistoric =
    historicCampaigns.find((c) => c.outcomeType === outcomeType) || historicCampaigns[0];

  const signalQualityFactor =
    conversionSignal === 'Server-Side CAPI Postback'
      ? 1.06
      : conversionSignal === 'CDP Loyalty Webhook'
      ? 1.02
      : conversionSignal === 'Web SDK Purchase Event'
      ? 1.0
      : 0.94;

  let maxFeasibleCapacity = 0;
  let recommendedTarget = 0;
  let historicRefRateLabel = '91.4% verified historic delivery';

  if (outcomeType === 'Reach Guarantee') {
    const durFactor = durationDays === 14 ? 0.85 : durationDays === 60 ? 1.18 : 1.0;
    const rawMax = effectivePool * durFactor * 0.94;
    maxFeasibleCapacity = Math.max(10000, Math.round(rawMax / 1000) * 1000);
    recommendedTarget = Math.max(10000, Math.round((maxFeasibleCapacity * 0.85) / 5000) * 5000);
    historicRefRateLabel = matchingHistoric
      ? `${Math.round(((matchingHistoric.actualVolume ?? 228500) / (matchingHistoric.targetVolume ?? 250000)) * 100)}% historic reach attainment (${matchingHistoric.durationDays ?? 14}d)`
      : '91% historic reach attainment across verified packs';
  } else if (outcomeType === 'Action Guarantee') {
    const durFactor = durationDays === 14 ? 0.65 : durationDays === 60 ? 1.45 : 1.0;
    const packBoost = selectedPack.category === 'Loyalty & High-Spend' ? 1.18 : 1.0;
    const rawMax = effectivePool * 0.055 * durFactor * packBoost * signalQualityFactor;
    maxFeasibleCapacity = Math.max(1000, Math.round(rawMax / 100) * 100);
    recommendedTarget = Math.max(1000, Math.round((maxFeasibleCapacity * 0.84) / 500) * 500);
    historicRefRateLabel = matchingHistoric
      ? `${Math.round(((matchingHistoric.actualVolume ?? 4380) / (matchingHistoric.targetVolume ?? 5000)) * 100)}% sign-up pacing (${matchingHistoric.durationDays ?? 30}d)`
      : '87% historic action attainment';
  } else {
    const durFactor = durationDays === 14 ? 0.62 : durationDays === 60 ? 1.48 : 1.0;
    const packBoost =
      selectedPack.category === 'Loyalty & High-Spend' || selectedPack.category === 'Home & Movers'
        ? 1.12
        : 1.0;
    const rawMax = effectivePool * 0.0032 * durFactor * packBoost * signalQualityFactor;
    maxFeasibleCapacity = Math.max(50, Math.round(rawMax / 10) * 10);
    recommendedTarget = Math.max(50, Math.round((maxFeasibleCapacity * 0.85) / 25) * 25);
    historicRefRateLabel = matchingHistoric
      ? `${Math.round(((matchingHistoric.actualVolume ?? 118) / (matchingHistoric.targetVolume ?? 220)) * 100)}% conversion baseline (${matchingHistoric.conversionSignal ?? 'Web SDK'})`
      : '78% historic conversion attainment';
  }

  const utilizationPct =
    maxFeasibleCapacity > 0 ? Math.round((targetVolume / maxFeasibleCapacity) * 100) : 999;

  const verdict: FeasibilityVerdict =
    utilizationPct <= 88 ? 'feasible' : utilizationPct <= 105 ? 'tight' : 'infeasible';

  const projectedLow = Math.round(Math.min(targetVolume * 1.02, maxFeasibleCapacity * 0.86));
  const projectedHigh = Math.round(maxFeasibleCapacity * 1.04);

  const highLiftCandidates = ['Meta Ads', 'Google Ads', 'Live Storefront'];
  const missingHighLiftChannels = highLiftCandidates.filter(
    (ch) => !deliveryTargets.includes(ch)
  );

  const boostedMultiplier = [...deliveryTargets, ...missingHighLiftChannels].reduce(
    (sum, ch) => (ch === 'CDP Segments' ? sum : sum + (CHANNEL_LIFT[ch] ?? 0.12)),
    1.0
  );
  const expandedCapacityWithBoost = Math.round(
    maxFeasibleCapacity * (boostedMultiplier / Math.max(1, channelMultiplier)) * (durationDays < 60 ? 1.18 : 1.0)
  );

  const historicRefCampaignName =
    matchingHistoric?.campaignName || 'Holiday Loyalty Double-Points Push';

  const diagnosisSummary =
    verdict === 'feasible'
      ? `Target (${targetVolume.toLocaleString()}) sits at ${utilizationPct}% of your historic ${durationDays}-day capacity (${maxFeasibleCapacity.toLocaleString()}) — comfortably backed by past PACT delivery.`
      : verdict === 'tight'
      ? `Target (${targetVolume.toLocaleString()}) reaches ${utilizationPct}% of historic capacity (${maxFeasibleCapacity.toLocaleString()}). Feasible, though pacing leaves a slim margin for signal latency.`
      : `Target (${targetVolume.toLocaleString()}) exceeds historic ${durationDays}-day capacity (${maxFeasibleCapacity.toLocaleString()}) by ${(targetVolume - maxFeasibleCapacity).toLocaleString()} units based on ${matchPreviewCount.toLocaleString()} eligible profiles.`;

  return {
    verdict,
    maxFeasibleCapacity,
    recommendedTarget,
    utilizationPct,
    projectedLow,
    projectedHigh,
    channelMultiplier,
    historicRefCampaignName,
    historicRefRateLabel,
    missingHighLiftChannels,
    expandedCapacityWithBoost,
    diagnosisSummary,
  };
}

interface PactFeasibilityVerifierProps {
  phase: 'idle' | 'checking' | 'result';
  analysis: FeasibilityAnalysis;
  targetVolume: number;
  unitLabel: string;
  durationDays: 14 | 30 | 60;
  matchPreviewCount: number;
  selectedPackName: string;
  historicCount: number;
  onRunCheck: () => void;
  onCompleteCheck: () => void;
  onApplyFeasibleTarget: (newTarget: number) => void;
  onExtendDuration: (newDuration: 60) => void;
}

const CHECK_STAGES = [
  {
    id: 0,
    label: 'Historic Baseline',
    detail: 'Scanning past PACT outcomes & supplier logs',
    icon: History,
  },
  {
    id: 1,
    label: 'Pool & Match Depth',
    detail: 'Validating consent-safe profile ceiling',
    icon: Database,
  },
  {
    id: 2,
    label: 'Velocity Curve',
    detail: 'Simulating daily delivery pacing curve',
    icon: TrendingUp,
  },
  {
    id: 3,
    label: 'Escrow Ruling',
    detail: 'Computing make-good reserve confidence',
    icon: ShieldCheck,
  },
];

export const PactFeasibilityVerifier: React.FC<PactFeasibilityVerifierProps> = ({
  phase,
  analysis,
  targetVolume,
  unitLabel,
  durationDays,
  matchPreviewCount,
  selectedPackName,
  historicCount,
  onRunCheck,
  onCompleteCheck,
  onApplyFeasibleTarget,
  onExtendDuration,
}) => {
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [progressPct, setProgressPct] = useState(0);

  useEffect(() => {
    if (phase !== 'checking') {
      return;
    }

    setActiveStageIdx(0);
    setProgressPct(8);

    // Smooth numeric progress tick over ~2.6s
    const start = performance.now();
    const durationMs = 2600;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - ratio, 3);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgressPct(pct);

      if (ratio < 0.28) setActiveStageIdx(0);
      else if (ratio < 0.56) setActiveStageIdx(1);
      else if (ratio < 0.84) setActiveStageIdx(2);
      else setActiveStageIdx(3);

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          onCompleteCheck();
        }, 220);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [phase, onCompleteCheck]);

  // SVG Ring math (radius = 38, circumference ≈ 238.76)
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  // Rolling counters during animation
  const animatedScannedRuns = Math.max(
    1,
    Math.round(((Math.max(3, historicCount) * 48) * progressPct) / 100)
  );
  const animatedProfilesTested = Math.round((matchPreviewCount * progressPct) / 100);
  const curveDrawOffset = Math.round(280 * (1 - progressPct / 100));

  // ================= FANCY ANIMATED TRANSACTION STAGE =================
  if (phase === 'checking' || phase === 'idle') {
    return (
      <div aria-live="polite" className="space-y-4">
        {/* Fancy Orbital & Pacing Simulation Stage */}
        <div className="rounded-2xl bg-gradient-to-br from-[#07162C] via-[#0B2C5C] to-[#1473E6] text-white p-5 sm:p-6 shadow-sm overflow-hidden relative">
          {/* Subtle CSS Grid Lines */}
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            {/* Left: Animated Orbital Gauge */}
            <div className="md:col-span-5 flex items-center gap-4">
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                {/* Outer Rotating Dashed Orbit */}
                <svg
                  viewBox="0 0 100 100"
                  className="w-full h-full absolute inset-0 animate-[spin_10s_linear_infinite] motion-reduce:animate-none"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    fill="none"
                    stroke="rgba(125, 211, 252, 0.35)"
                    strokeWidth="1.5"
                    strokeDasharray="6 6"
                  />
                </svg>

                {/* Inner Counter-Rotating Radar Arc */}
                <svg
                  viewBox="0 0 100 100"
                  className="w-full h-full absolute inset-0 animate-[spin_6s_linear_infinite_reverse] motion-reduce:animate-none"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="31"
                    fill="none"
                    stroke="rgba(186, 230, 253, 0.3)"
                    strokeWidth="1.5"
                    strokeDasharray="18 14"
                  />
                </svg>

                {/* Progress Ring */}
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-150 ease-out motion-reduce:transition-none"
                  />
                </svg>

                {/* Center Percentage */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-extrabold tracking-tight tabular-nums text-white">
                    {progressPct}%
                  </span>
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-sky-200">
                    Verifying
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
                  <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                  <span>Historic Verification Engine</span>
                </div>
                <div className="text-base font-bold text-white leading-snug">
                  Testing {targetVolume.toLocaleString()} {unitLabel}
                </div>
                <div className="text-xs text-blue-100 truncate">
                  {selectedPackName} · {durationDays}-day horizon
                </div>
              </div>
            </div>

            {/* Right: Live Drawing Historic Pacing Simulation SVG + Rolling Telemetry */}
            <div className="md:col-span-7 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-sky-100">
                <span className="font-semibold">Simulated {durationDays}-Day Pacing Curve</span>
                <span className="tabular-nums text-sky-200">
                  Target: {targetVolume.toLocaleString()}
                </span>
              </div>

              {/* Animated SVG Chart */}
              <svg viewBox="0 0 260 64" className="w-full h-16 overflow-visible">
                {/* Target Threshold Line */}
                <line
                  x1="0"
                  y1="16"
                  x2="260"
                  y2="16"
                  stroke="rgba(125, 211, 252, 0.45)"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
                {/* Historic Confidence Corridor */}
                <path
                  d="M0 58 C 60 50, 120 34, 260 12 L 260 28 C 130 42, 70 54, 0 60 Z"
                  fill="rgba(56, 189, 248, 0.16)"
                />
                {/* Animated Pacing Curve */}
                <path
                  d="M0 58 C 55 51, 115 36, 175 24 C 210 18, 235 16, 260 14"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="280"
                  strokeDashoffset={curveDrawOffset}
                  className="transition-[stroke-dashoffset] duration-150 ease-out motion-reduce:transition-none"
                />
              </svg>

              {/* Rolling Counters */}
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-white/15 text-[11px]">
                <div>
                  <div className="text-sky-200/80">Historic Runs</div>
                  <div className="font-bold text-white tabular-nums">
                    {animatedScannedRuns} cohorts
                  </div>
                </div>
                <div>
                  <div className="text-sky-200/80">Profiles Scanned</div>
                  <div className="font-bold text-white tabular-nums">
                    {animatedProfilesTested.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-sky-200/80">Active Check</div>
                  <div className="font-bold text-sky-200 truncate">
                    {CHECK_STAGES[activeStageIdx]?.label}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Sequential Animated Verification Pipeline Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {CHECK_STAGES.map((st, idx) => {
            const Icon = st.icon;
            const isDone = idx < activeStageIdx;
            const isCurrent = idx === activeStageIdx;
            return (
              <div
                key={st.id}
                className={`rounded-xl border p-3 transition-all duration-300 ${
                  isDone
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : isCurrent
                    ? 'bg-white border-[#1473E6] ring-2 ring-[#1473E6]/15 text-[#0A2540]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-bold">{st.label}</span>
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 text-[#1473E6] animate-spin motion-reduce:animate-none shrink-0" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                  )}
                </div>
                <p className="text-[11px] leading-snug opacity-85">{st.detail}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ================= VERDICT STAGE (FEASIBLE / TIGHT / INFEASIBLE) =================
  const isFeasible = analysis.verdict === 'feasible';
  const isTight = analysis.verdict === 'tight';
  const isInfeasible = analysis.verdict === 'infeasible';

  const containerStyle = isFeasible
    ? 'border-emerald-200 bg-emerald-50/50'
    : isTight
    ? 'border-amber-200 bg-amber-50/60'
    : 'border-rose-200 bg-rose-50/60';

  const barRatio = Math.min(
    100,
    Math.round((targetVolume / Math.max(1, analysis.maxFeasibleCapacity)) * 100)
  );

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-5 space-y-4 ${containerStyle}`}>
        {/* Verdict Header + Replay Animation Button */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 shrink-0">
              {isFeasible && <CheckCircle2 className="w-6 h-6 text-emerald-600" />}
              {isTight && <AlertTriangle className="w-6 h-6 text-amber-600" />}
              {isInfeasible && <ShieldAlert className="w-6 h-6 text-rose-600" />}
            </div>
            <div>
              <div
                className={`text-base font-bold ${
                  isFeasible
                    ? 'text-emerald-950'
                    : isTight
                    ? 'text-amber-950'
                    : 'text-rose-950'
                }`}
              >
                {isFeasible && 'Feasible — Guaranteed Outcome Backed by Historic Data'}
                {isTight && 'Feasible with Tight Margin — Near Historic Ceiling'}
                {isInfeasible && 'Not Feasible Under Current Target & Duration'}
              </div>
              <p className="text-xs text-[#334155] mt-1 leading-relaxed">
                {analysis.diagnosisSummary}
              </p>
            </div>
          </div>

          <button
            type="button"
            id="pact-replay-feasibility-btn"
            onClick={onRunCheck}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#1473E6]" />
            <span>Replay Scan Animation</span>
          </button>
        </div>

        {/* Quantitative Historic Evidence Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
            <div className="text-[11px] text-[#64748B]">Requested Guarantee</div>
            <div className="text-lg font-extrabold text-[#1E2229] tabular-nums mt-0.5">
              {targetVolume.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#64748B] capitalize">
              {unitLabel} · {durationDays} days
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
            <div className="text-[11px] text-[#64748B]">Historic Feasible Ceiling</div>
            <div
              className={`text-lg font-extrabold tabular-nums mt-0.5 ${
                isInfeasible ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {analysis.maxFeasibleCapacity.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#64748B] tabular-nums">
              From ~{matchPreviewCount.toLocaleString()} eligible profiles
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
            <div className="text-[11px] text-[#64748B]">Historic Reference PACT</div>
            <div
              className="text-xs font-bold text-[#1E2229] mt-1 truncate"
              title={analysis.historicRefCampaignName}
            >
              {analysis.historicRefCampaignName}
            </div>
            <div className="text-[11px] text-[#1473E6] font-semibold mt-0.5 truncate">
              {analysis.historicRefRateLabel}
            </div>
          </div>
        </div>

        {/* Visual Load Gauge */}
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#334155] tabular-nums">
            <span>Target vs. Historic Capacity Load</span>
            <span
              className={
                isInfeasible
                  ? 'text-rose-700 font-bold'
                  : isTight
                  ? 'text-amber-700 font-bold'
                  : 'text-emerald-700 font-bold'
              }
            >
              {analysis.utilizationPct}% of historic ceiling
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#EFF3F8] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isInfeasible ? 'bg-rose-500' : isTight ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${barRatio}%` }}
            />
          </div>
        </div>

        {/* Actionable 1-Click Fixes if Infeasible or Tight */}
        {(isInfeasible || isTight) && (
          <div className="pt-2 border-t border-black/10 flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs font-semibold text-[#1E2229]">
              {isInfeasible
                ? 'Resolve the historic gap below to proceed to platform selection:'
                : 'Optional: add extra pacing buffer before platform selection:'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                id="pact-apply-feasible-target-btn"
                onClick={() => onApplyFeasibleTarget(analysis.recommendedTarget)}
                className="px-3.5 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Adjust Target to {analysis.recommendedTarget.toLocaleString()}</span>
              </button>

              {isInfeasible && durationDays < 60 && (
                <button
                  type="button"
                  id="pact-extend-duration-btn"
                  onClick={() => onExtendDuration(60)}
                  className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-[#1E2229] border border-[#CBD5E1] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Extend Duration to 60 Days
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4 Completed Checkpoints Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {CHECK_STAGES.map((st) => (
          <div
            key={st.id}
            className="rounded-lg bg-[#FAFBFD] border border-[#E2E8F0] px-3 py-2 flex items-center gap-2 text-xs text-[#334155]"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="font-semibold truncate">{st.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
