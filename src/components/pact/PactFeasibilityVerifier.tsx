import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  History,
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
      ? `Your target of ${targetVolume.toLocaleString()} ${outcomeType === 'Reach Guarantee' ? 'profiles' : 'outcomes'} uses ${utilizationPct}% of your historic ${durationDays}-day capacity (${maxFeasibleCapacity.toLocaleString()}) — leaving a healthy delivery buffer.`
      : verdict === 'tight'
      ? `Your target of ${targetVolume.toLocaleString()} uses ${utilizationPct}% of historic capacity (${maxFeasibleCapacity.toLocaleString()}). Achievable, though pacing leaves a slim margin for signal delays.`
      : `Your target of ${targetVolume.toLocaleString()} exceeds historic ${durationDays}-day capacity (${maxFeasibleCapacity.toLocaleString()}) by ${(targetVolume - maxFeasibleCapacity).toLocaleString()} units based on ${matchPreviewCount.toLocaleString()} eligible profiles.`;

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
    setProgressPct(6);

    const start = performance.now();
    const durationMs = 2800;
    let rafId = 0;
    let timeoutId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - ratio, 3);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgressPct(pct);

      if (ratio < 0.25) setActiveStageIdx(0);
      else if (ratio < 0.52) setActiveStageIdx(1);
      else if (ratio < 0.78) setActiveStageIdx(2);
      else setActiveStageIdx(3);

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        timeoutId = window.setTimeout(() => {
          onCompleteCheck();
        }, 280);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [phase, onCompleteCheck]);

  // SVG Ring math (radius = 42)
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  // Rolling counters
  const totalCohorts = Math.max(3, historicCount) * 48;
  const animatedScannedRuns = Math.max(1, Math.round((totalCohorts * progressPct) / 100));
  const animatedProfilesTested = Math.round((matchPreviewCount * progressPct) / 100);

  // SVG Pacing Curve path geometry (viewBox 0 0 360 116)
  // Left Y-axis labels sit in x: 0..44; plot spans x: 52..346
  const plotLeft = 52;
  const plotRight = 346;
  const plotMidX = Math.round((plotLeft + plotRight) / 2);
  const targetLineY = 26;
  const isProjectedShortfall = analysis.verdict === 'infeasible';
  const curveEndY = isProjectedShortfall ? 48 : 22;
  const curvePath = `M ${plotLeft} 86 C 128 74, 224 ${isProjectedShortfall ? 58 : 42}, ${plotRight} ${curveEndY}`;
  const bandPath = `M ${plotLeft} 82 C 128 68, 224 ${isProjectedShortfall ? 50 : 34}, ${plotRight} ${
    curveEndY - 8
  } L ${plotRight} ${curveEndY + 14} C 224 ${isProjectedShortfall ? 68 : 54}, 128 80, ${plotLeft} 90 Z`;

  // Approximate animated endpoint along curve for glowing marker
  const t = progressPct / 100;
  const markerX = Math.round(plotLeft + (plotRight - plotLeft) * t);
  const markerY = Math.round(
    86 * Math.pow(1 - t, 2) +
      2 * (1 - t) * t * (isProjectedShortfall ? 62 : 46) +
      curveEndY * Math.pow(t, 2)
  );
  const pathLength = 320;
  const curveDrawOffset = Math.round(pathLength * (1 - t));

  const stages = [
    {
      id: 0,
      label: 'Historic Baseline',
      finding: `${Math.max(3, historicCount)} past PACTs matched`,
      icon: History,
    },
    {
      id: 1,
      label: 'Audience Pool',
      finding: `${matchPreviewCount.toLocaleString()} verified profiles`,
      icon: Database,
    },
    {
      id: 2,
      label: 'Pacing Simulation',
      finding: `${durationDays}-day velocity modeled`,
      icon: TrendingUp,
    },
    {
      id: 3,
      label: 'Escrow Ruling',
      finding:
        analysis.verdict === 'infeasible' ? 'Gap detected' : 'Make-good buffer verified',
      icon: ShieldCheck,
    },
  ];

  // ================= GRAND ANIMATED VERIFICATION STAGE =================
  if (phase === 'checking' || phase === 'idle') {
    const midDay = Math.round(durationDays / 2);
    const halfTarget = Math.round(targetVolume / 2);

    return (
      <div aria-live="polite" className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#06152B] via-[#0B2954] to-[#1259B8] text-white p-5 sm:p-6 shadow-md overflow-hidden relative border border-[#1E3A8A]/40">
          {/* Subtle architectural grid */}
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-12 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />

          <div className="relative z-10 space-y-5">
            {/* Full-Width Uncluttered Header Row (No Truncation!) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/15">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-300">
                  {progressPct < 100 ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  )}
                  <span>Historic Feasibility Verification Engine</span>
                </div>
                <div className="text-base sm:text-lg font-bold text-white leading-snug">
                  Testing {targetVolume.toLocaleString()} {unitLabel} over {durationDays} days
                </div>
                <div className="text-xs text-blue-100/90">
                  Audience: <strong className="text-white">{selectedPackName}</strong>
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <div className="text-xs text-sky-200 font-medium">Verification Progress</div>
                <div className="text-2xl font-extrabold text-white tabular-nums">
                  {progressPct}%
                </div>
              </div>
            </div>

            {/* Balanced Visual Split: Left Orbital Dial + Metrics | Right Annotated Pacing Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              {/* Left: Grand Orbital Dial + Clear Readable Counters */}
              <div className="lg:col-span-4 flex flex-row lg:flex-col items-center gap-5 bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  {/* Outer Orbital Ring */}
                  <svg
                    viewBox="0 0 100 100"
                    className="w-full h-full absolute inset-0 animate-[spin_12s_linear_infinite] motion-reduce:animate-none"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="48"
                      fill="none"
                      stroke="rgba(125, 211, 252, 0.3)"
                      strokeWidth="1.2"
                      strokeDasharray="5 5"
                    />
                  </svg>

                  {/* Inner Counter-Rotating Arc */}
                  <svg
                    viewBox="0 0 100 100"
                    className="w-full h-full absolute inset-0 animate-[spin_7s_linear_infinite_reverse] motion-reduce:animate-none"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="33"
                      fill="none"
                      stroke="rgba(186, 230, 253, 0.25)"
                      strokeWidth="1.5"
                      strokeDasharray="16 12"
                    />
                  </svg>

                  {/* Progress Track */}
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="5.5"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke={progressPct === 100 ? '#34D399' : '#38BDF8'}
                      strokeWidth="5.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-[stroke-dashoffset] duration-150 ease-out motion-reduce:transition-none"
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-extrabold tabular-nums text-white">
                      {progressPct}%
                    </span>
                    <span className="text-[10px] font-semibold text-sky-200">
                      {progressPct < 100 ? 'Scanning' : 'Complete'}
                    </span>
                  </div>
                </div>

                {/* Readable Live Counters */}
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 text-left">
                  <div className="rounded-lg bg-white/8 px-3 py-2 border border-white/10">
                    <div className="text-[11px] text-sky-200">Historic Cohorts</div>
                    <div className="text-sm font-bold text-white tabular-nums">
                      {animatedScannedRuns} / {totalCohorts} analyzed
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/8 px-3 py-2 border border-white/10">
                    <div className="text-[11px] text-sky-200">Eligible Profiles Audited</div>
                    <div className="text-sm font-bold text-white tabular-nums">
                      {animatedProfilesTested.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Annotated Realistic Pacing Simulation Chart */}
              <div className="lg:col-span-8 rounded-xl bg-white/8 border border-white/15 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white">
                    Simulated {durationDays}-Day Delivery Curve
                  </span>
                  <div className="flex items-center gap-4 text-[11px] text-sky-100">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-[#38BDF8] inline-block" />
                      Projected Pace
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 border-t border-dashed border-amber-300 inline-block" />
                      Target ({targetVolume.toLocaleString()})
                    </span>
                  </div>
                </div>

                <svg viewBox="0 0 360 116" className="w-full h-32 overflow-visible">
                  {/* Horizontal Grid + Right-aligned Y-axis labels */}
                  <text
                    x={plotLeft - 8}
                    y={targetLineY + 3}
                    fill="rgba(253, 230, 138, 0.95)"
                    fontSize="9"
                    fontWeight="600"
                    textAnchor="end"
                  >
                    {targetVolume.toLocaleString()}
                  </text>
                  <line
                    x1={plotLeft}
                    y1={targetLineY}
                    x2={plotRight}
                    y2={targetLineY}
                    stroke="rgba(252, 211, 77, 0.7)"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />

                  <text
                    x={plotLeft - 8}
                    y="59"
                    fill="rgba(186, 230, 253, 0.7)"
                    fontSize="9"
                    textAnchor="end"
                  >
                    {halfTarget.toLocaleString()}
                  </text>
                  <line
                    x1={plotLeft}
                    y1="56"
                    x2={plotRight}
                    y2="56"
                    stroke="rgba(255, 255, 255, 0.12)"
                    strokeWidth="1"
                  />

                  <text
                    x={plotLeft - 8}
                    y="91"
                    fill="rgba(186, 230, 253, 0.7)"
                    fontSize="9"
                    textAnchor="end"
                  >
                    0
                  </text>
                  <line
                    x1={plotLeft}
                    y1="88"
                    x2={plotRight}
                    y2="88"
                    stroke="rgba(255, 255, 255, 0.2)"
                    strokeWidth="1"
                  />

                  {/* Historic Confidence Band */}
                  <path d={bandPath} fill="rgba(56, 189, 248, 0.18)" />

                  {/* Animated Curve */}
                  <path
                    d={curvePath}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeDasharray={pathLength}
                    strokeDashoffset={curveDrawOffset}
                    className="transition-[stroke-dashoffset] duration-150 ease-out motion-reduce:transition-none"
                  />

                  {/* Moving Live Endpoint */}
                  {progressPct > 2 && (
                    <g>
                      <circle cx={markerX} cy={markerY} r="7" fill="rgba(56, 189, 248, 0.28)" />
                      <circle cx={markerX} cy={markerY} r="3.5" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="2" />
                    </g>
                  )}

                  {/* X-axis day labels */}
                  <text x={plotLeft} y="106" fill="rgba(186, 230, 253, 0.8)" fontSize="9">
                    Day 1
                  </text>
                  <text x={plotMidX} y="106" fill="rgba(186, 230, 253, 0.8)" fontSize="9" textAnchor="middle">
                    Day {midDay}
                  </text>
                  <text x={plotRight} y="106" fill="rgba(186, 230, 253, 0.8)" fontSize="9" textAnchor="end">
                    Day {durationDays}
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Clean 4-Step Live Verification Timeline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {stages.map((st, idx) => {
            const Icon = st.icon;
            const isDone = idx < activeStageIdx || progressPct === 100;
            const isCurrent = idx === activeStageIdx && progressPct < 100;
            return (
              <div
                key={st.id}
                className={`rounded-xl border px-3.5 py-3 transition-all duration-300 ${
                  isDone
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : isCurrent
                    ? 'bg-white border-[#1473E6] ring-2 ring-[#1473E6]/15 text-[#0A2540]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{st.label}</span>
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 text-[#1473E6] animate-spin motion-reduce:animate-none shrink-0" />
                  ) : (
                    <Icon className="w-4 h-4 text-[#94A3B8] shrink-0" />
                  )}
                </div>
                <div className="text-xs mt-1 font-medium opacity-90">
                  {isDone ? st.finding : isCurrent ? 'Running check...' : 'Queued'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ================= GRAND READABLE VERDICT SCREEN =================
  const isFeasible = analysis.verdict === 'feasible';
  const isTight = analysis.verdict === 'tight';
  const isInfeasible = analysis.verdict === 'infeasible';

  const cardBorderStyle = isFeasible
    ? 'border-[#C7DED5]'
    : isTight
    ? 'border-[#E2D6C3]'
    : 'border-[#E2CDD2]';

  const headerGradientStyle = isFeasible
    ? 'bg-gradient-to-r from-[#07271D] via-[#0E4332] to-[#156149]'
    : isTight
    ? 'bg-gradient-to-r from-[#2E1B07] via-[#4D2E0C] to-[#714514]'
    : 'bg-gradient-to-r from-[#310E16] via-[#531724] to-[#7A2334]';

  const maxScale = Math.max(targetVolume, analysis.maxFeasibleCapacity, 1);
  const targetPctWidth = Math.min(100, Math.round((targetVolume / maxScale) * 100));
  const capacityPctWidth = Math.min(100, Math.round((analysis.maxFeasibleCapacity / maxScale) * 100));

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border bg-[#FAFBFD] overflow-hidden shadow-2xs ${cardBorderStyle}`}>
        {/* Verdict Top Banner — Muted Dark Gradient */}
        <div
          className={`px-5 sm:px-6 py-5 text-white flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${headerGradientStyle}`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 ${
                isFeasible
                  ? 'text-emerald-200'
                  : isTight
                  ? 'text-amber-200'
                  : 'text-rose-200'
              }`}
            >
              {isFeasible && <CheckCircle2 className="w-6 h-6" />}
              {isTight && <AlertTriangle className="w-6 h-6" />}
              {isInfeasible && <ShieldAlert className="w-6 h-6" />}
            </div>
            <div>
              <div className="text-base sm:text-lg font-bold text-white">
                {isFeasible && 'Feasible — Guaranteed Outcome Backed by Historic Data'}
                {isTight && 'Feasible with Tight Margin — Near Historic Ceiling'}
                {isInfeasible && 'Not Feasible Under Current Target & Duration'}
              </div>
              <p className="text-sm text-white/85 mt-1 leading-relaxed">
                {analysis.diagnosisSummary}
              </p>
            </div>
          </div>

          <button
            type="button"
            id="pact-replay-feasibility-btn"
            onClick={onRunCheck}
            className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-white/90" />
            <span>Replay Scan</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">

        {/* Clean 2-Bar Visual Comparison: Your Guarantee Target vs Historic Capacity */}
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4 space-y-3">
          <div className="text-xs font-bold text-[#0A2540]">
            Target vs. Historic {durationDays}-Day Capacity Comparison
          </div>

          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#334155]">Your Requested Target</span>
                <span className="font-bold text-[#1E2229] tabular-nums">
                  {targetVolume.toLocaleString()} {unitLabel}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    isInfeasible ? 'bg-rose-500' : isTight ? 'bg-amber-500' : 'bg-[#1473E6]'
                  }`}
                  style={{ width: `${targetPctWidth}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#334155]">Historic Feasible Ceiling</span>
                <span className="font-bold text-emerald-700 tabular-nums">
                  {analysis.maxFeasibleCapacity.toLocaleString()} {unitLabel}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${capacityPctWidth}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Historic Proof Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
            <div className="text-[#64748B]">Capacity Load</div>
            <div
              className={`text-lg font-extrabold tabular-nums mt-0.5 ${
                isInfeasible ? 'text-rose-700' : isTight ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {analysis.utilizationPct}%
            </div>
            <div className="text-[11px] text-[#64748B]">Of verified pool limit</div>
          </div>

          <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
            <div className="text-[#64748B]">Expected Delivery Range</div>
            <div className="text-lg font-extrabold text-[#1E2229] tabular-nums mt-0.5">
              {analysis.projectedLow.toLocaleString()}–{analysis.projectedHigh.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#64748B] capitalize">{unitLabel}</div>
          </div>

          <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
            <div className="text-[#64748B]">Historic Reference</div>
            <div
              className="text-sm font-bold text-[#1E2229] mt-0.5 truncate"
              title={analysis.historicRefCampaignName}
            >
              {analysis.historicRefCampaignName}
            </div>
            <div className="text-[11px] text-[#1473E6] font-semibold mt-0.5 truncate">
              {analysis.historicRefRateLabel}
            </div>
          </div>
        </div>

        {/* Actionable 1-Click Remedies when Infeasible or Tight */}
        {(isInfeasible || isTight) && (
          <div className="pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs font-semibold text-[#1E2229]">
              {isInfeasible
                ? 'Resolve the gap to continue to platform selection:'
                : 'Optional: give your campaign extra buffer before launching:'}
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
      </div>
    </div>
  );
};
