import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  FileCheck2,
  History,
  Lock,
  Plus,
  Receipt,
  RotateCcw,
  Send,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react';
import { PactSettlementState, useCDP } from '../../context/CDPContext';
import { PactOutcomeStats } from '../../schemas/goldenSchemaV1';
import { PactAttainmentStatus, PactCampaignRecord } from '../../types/pact';

interface PactActiveTrackerViewProps {
  campaigns: PactCampaignRecord[];
  selectedCampaignId: string | null;
  onSelectCampaign: (id: string | null) => void;
  onStartNewPact: () => void;
}

function getNormalizedCampaign(
  c: PactCampaignRecord,
  liveStat?: PactOutcomeStats,
  settlement?: PactSettlementState
) {
  const outcomeType = c.outcomeType ?? 'Conversion Guarantee';
  const targetVolume = c.targetVolume ?? Math.max(50, Math.round(c.conversionsCount * 1.15));
  const liveVerifiedCount = liveStat?.verifiedCount || 0;
  const liveConsentRejectedCount = liveStat?.consentRejectedCount || 0;
  const liveQuarantinedCount = liveStat?.quarantinedCount || 0;
  const liveLateCount = liveStat?.lateWithinWindowCount || 0;
  const baseActualVolume = c.actualVolume ?? c.conversionsCount;
  const actualVolume = baseActualVolume + liveVerifiedCount;
  const durationDays = c.durationDays ?? 30;
  const attributionState = settlement?.attributionState || c.attributionState || 'Provisional';
  const daysRemaining = attributionState === 'Finalized' ? 0 : (c.daysRemaining ?? 12);
  const lateEventsCount = (c.lateEventsCount || 0) + liveLateCount;
  const attainmentPct =
    targetVolume > 0 ? Math.min(130, Math.round((actualVolume / targetVolume) * 100)) : 100;
  const elapsedPct =
    attributionState === 'Finalized'
      ? 100
      : durationDays > 0
      ? Math.max(10, Math.min(100, Math.round(((durationDays - daysRemaining) / durationDays) * 100)))
      : 50;

  const status: PactAttainmentStatus =
    c.attainmentStatus ??
    (attainmentPct + 12 >= elapsedPct ? 'On Track' : attainmentPct + 25 >= elapsedPct ? 'Needs Attention' : 'At Risk');

  const unitLabel = c.unitLabel ?? 'verified conversions';
  const makeGoodRateUsd = c.makeGoodRateUsd ?? 18.0;
  const makeGoodCreditUsd = settlement ? settlement.makeGoodCreditUsd : (c.makeGoodCreditUsd ?? 0);
  const attributionWindow = c.attributionWindow ?? '7-day click / 1-day view';
  const holdoutPct = c.holdoutPct ?? 10;
  const destination = c.destination ?? 'CDP Segments · Meta Ads';
  const conversionSignal = c.conversionSignal ?? 'Web SDK Purchase Event';
  const freshnessLabel = c.freshnessLabel ?? 'Synced 15m ago';
  const baseConsentPassRatePct = c.consentPassRatePct ?? 99.1;
  const liveConsentTotal = liveVerifiedCount + liveConsentRejectedCount;
  const consentPassRatePct =
    liveConsentTotal > 0
      ? Number(
          (
            (baseConsentPassRatePct * 100 + liveVerifiedCount * 100) /
            (100 + liveConsentTotal)
          ).toFixed(1)
        )
      : baseConsentPassRatePct;
  const eligibleProfilesActivated = c.eligibleProfilesActivated ?? 142000;
  const statusReason =
    attributionState === 'Finalized'
      ? settlement && settlement.shortfallUnits > 0
        ? `Attribution window closed · $${settlement.makeGoodCreditUsd.toLocaleString()} make-good finalized (${settlement.shortfallUnits.toLocaleString()} unit shortfall)`
        : 'Attribution window closed · Target met cleanly with zero shortfall'
      : c.statusReason ??
        (status === 'On Track'
          ? `Pacing ahead of expected ${elapsedPct}% time-elapsed curve`
          : 'Conversion postback delayed 4h on downstream signal endpoint');
  const guaranteeClause =
    c.guaranteeClause ??
    `Guaranteed: ${targetVolume.toLocaleString()} ${unitLabel} within ${durationDays} days. Shortfalls auto-credit at $${makeGoodRateUsd.toFixed(2)}/unit.`;

  const baseAuditEvents = c.auditEvents ?? [
    {
      id: `aud_${c.id}_1`,
      timestamp: `${c.launchedAt} 09:30`,
      actor: 'XDM Consent Engine',
      event: 'PACT Activated & Verified',
      detail: `${eligibleProfilesActivated.toLocaleString()} consent-verified profiles synced to ${destination}.`,
    },
  ];
  const liveAuditEvents = (liveStat?.recentEvents || []).map((ev, idx) => ({
    id: `aud_live_${ev.event_id}_${idx}`,
    timestamp: ev.timestamp.replace('T', ' ').slice(0, 16),
    actor: `Golden Schema ${ev.schema_version}`,
    event:
      ev.verification_status === 'verified'
        ? `${ev.event_type} Verified`
        : `${ev.event_type} Consent Blocked`,
    detail: `user_key ${ev.user_key} · $${ev.value_usd.toFixed(2)} · consent_verified=${String(ev.consent_verified)}`,
  }));
  const settlementAudit = settlement
    ? [
        {
          id: `aud_settle_${c.id}`,
          timestamp: settlement.finalizedAt?.replace('T', ' ').slice(0, 16) || 'Finalized',
          actor: 'PACT Settlement Engine',
          event: 'Attribution Window Finalized',
          detail: `Verified ${settlement.verifiedOutcomeVolume.toLocaleString()} / ${settlement.targetVolume.toLocaleString()} · Make-good settled: $${settlement.makeGoodCreditUsd.toLocaleString()}.`,
        },
      ]
    : [];
  const auditEvents = [...settlementAudit, ...liveAuditEvents, ...baseAuditEvents];

  const baseLedger = c.makeGoodLedger ?? [
    {
      id: `mg_${c.id}_1`,
      date: c.launchedAt,
      trigger: 'Initial Guarantee Escrow Active',
      shortfallUnits: 0,
      creditRateUsd: makeGoodRateUsd,
      creditIssuedUsd: makeGoodCreditUsd,
      status: makeGoodCreditUsd > 0 ? 'Auto-Credited' : 'Protected',
    },
  ];
  const makeGoodLedger = settlement
    ? [
        {
          id: `mg_final_${c.id}`,
          date: settlement.finalizedAt?.slice(0, 10) || new Date().toISOString().slice(0, 10),
          trigger: 'Final Window Settlement',
          shortfallUnits: settlement.shortfallUnits,
          creditRateUsd: settlement.makeGoodRateUsd,
          creditIssuedUsd: settlement.makeGoodCreditUsd,
          status: (settlement.shortfallUnits > 0 ? 'Auto-Credited' : 'Protected') as 'Auto-Credited' | 'Protected',
        },
        ...baseLedger,
      ]
    : baseLedger;

  return {
    ...c,
    outcomeType,
    targetVolume,
    baseActualVolume,
    actualVolume,
    durationDays,
    daysRemaining,
    attributionState,
    lateEventsCount,
    attainmentPct,
    elapsedPct,
    status,
    unitLabel,
    makeGoodRateUsd,
    makeGoodCreditUsd,
    attributionWindow,
    holdoutPct,
    destination,
    conversionSignal,
    freshnessLabel,
    consentPassRatePct,
    eligibleProfilesActivated,
    liveVerifiedCount,
    liveConsentRejectedCount,
    liveQuarantinedCount,
    statusReason,
    guaranteeClause,
    auditEvents,
    makeGoodLedger,
    finalizedAt: settlement?.finalizedAt || c.finalizedAt,
  };
}

function StatusBadge({ status }: { status: PactAttainmentStatus }) {
  if (status === 'On Track') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3 h-3" />
        On Track
      </span>
    );
  }
  if (status === 'Needs Attention') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3 h-3" />
        Needs Attention
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap shrink-0">
      <AlertTriangle className="w-3 h-3" />
      At Risk
    </span>
  );
}

function AttributionStateBadge({ state }: { state: 'Provisional' | 'Finalized' }) {
  if (state === 'Finalized') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shrink-0">
        <Lock className="w-3 h-3" />
        Finalized
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-[#475569] border border-[#CBD5E1] whitespace-nowrap shrink-0">
      <Clock className="w-3 h-3" />
      Provisional
    </span>
  );
}

export const PactActiveTrackerView: React.FC<PactActiveTrackerViewProps> = ({
  campaigns,
  selectedCampaignId,
  onSelectCampaign,
  onStartNewPact,
}) => {
  const {
    goldenHealth,
    pactOutcomes,
    pactSettlements,
    submitPactOutcome,
    simulateLatePactEvent,
    finalizePactWindow,
    replayFromLakehouse,
  } = useCDP();
  const [remedyTab, setRemedyTab] = useState<'rules' | 'audit' | 'makegood'>('rules');
  const [showPostbackTester, setShowPostbackTester] = useState(false);
  const [postbackLoading, setPostbackLoading] = useState<'valid' | 'invalid' | 'late' | 'finalize' | 'replay' | null>(null);
  const [postbackResult, setPostbackResult] = useState<any>(null);

  const normalizedCampaigns = useMemo(
    () => campaigns.map((c) => getNormalizedCampaign(c, pactOutcomes[c.id], pactSettlements[c.id])),
    [campaigns, pactOutcomes, pactSettlements]
  );

  const selectedCampaign = useMemo(
    () => normalizedCampaigns.find((c) => c.id === selectedCampaignId) || null,
    [normalizedCampaigns, selectedCampaignId]
  );

  const kpis = useMemo(() => {
    const count = normalizedCampaigns.length;
    const totalBudget = normalizedCampaigns.reduce((s, c) => s + c.totalBudget, 0);
    const avgAttainment =
      count > 0
        ? Math.round(normalizedCampaigns.reduce((s, c) => s + c.attainmentPct, 0) / count)
        : 0;
    const totalMakeGoodIssued = normalizedCampaigns.reduce(
      (s, c) => s + c.makeGoodCreditUsd,
      0
    );
    const onTrackCount = normalizedCampaigns.filter((c) => c.status === 'On Track').length;
    return { count, totalBudget, avgAttainment, totalMakeGoodIssued, onTrackCount };
  }, [normalizedCampaigns]);

  // ================= DETAIL VIEW: LIVE OUTCOME TRACKER =================
  if (selectedCampaign) {
    const expectedPaceUnits = Math.round(
      (selectedCampaign.targetVolume * selectedCampaign.elapsedPct) / 100
    );
    const paceDeltaUnits = selectedCampaign.actualVolume - expectedPaceUnits;
    const isBottleneckDownstream =
      selectedCampaign.consentPassRatePct >= 95 && selectedCampaign.status !== 'On Track';

    return (
      <div className="space-y-5">
        {/* Back Breadcrumb Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectCampaign(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Active PACTs ({normalizedCampaigns.length})</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <span>Launched {selectedCampaign.launchedAt}</span>
            <span>·</span>
            <span className="font-semibold text-[#1E2229]">{selectedCampaign.outcomeType}</span>
          </div>
        </div>

        {/* Hero Guarantee Banner: Immediately answers "Am I getting what I paid for?" */}
        <div className="bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
          <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] px-6 py-5 text-white">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-200">
                  Live Outcome Tracker · Am I getting what I paid for?
                </div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {selectedCampaign.campaignName}
                </h2>
                <p className="text-xs text-blue-100">
                  {selectedCampaign.packName} · {selectedCampaign.destination}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-left">
                  <div className="text-[11px] text-blue-100 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Time Remaining</span>
                  </div>
                  <div className="text-base font-bold text-white tabular-nums">
                    {selectedCampaign.daysRemaining} of {selectedCampaign.durationDays} days
                  </div>
                </div>
                <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-left">
                  <div className="text-[11px] text-blue-100">Committed Spend</div>
                  <div className="text-base font-bold text-white tabular-nums">
                    ${selectedCampaign.totalBudget.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Big Progress Gauge + Status Reason */}
          <div className="p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge status={selectedCampaign.status} />
                  <AttributionStateBadge state={selectedCampaign.attributionState} />
                  <span className="text-sm font-semibold text-[#1E2229]">
                    {selectedCampaign.statusReason}
                  </span>
                </div>
                <p className="text-xs text-[#64748B]">{selectedCampaign.guaranteeClause}</p>
              </div>

              <div className="text-left md:text-right shrink-0">
                <div className="text-2xl font-extrabold text-[#1E2229] tabular-nums">
                  {selectedCampaign.actualVolume.toLocaleString()}{' '}
                  <span className="text-sm font-semibold text-[#64748B]">
                    / {selectedCampaign.targetVolume.toLocaleString()} {selectedCampaign.unitLabel}
                  </span>
                </div>
                <div className="text-xs font-bold text-[#1473E6] tabular-nums">
                  {selectedCampaign.attainmentPct}% of guaranteed target attained
                </div>
              </div>
            </div>

            {/* Dual-track progress gauge (Actual vs Expected Time Pace Marker) */}
            <div className="relative pt-1">
              <div className="h-3.5 w-full rounded-full bg-[#EFF3F8] overflow-hidden border border-[#E1E5EA]">
                <div
                  className={`h-full rounded-full transition-all ${
                    selectedCampaign.status === 'On Track'
                      ? 'bg-emerald-500'
                      : selectedCampaign.status === 'Needs Attention'
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.min(100, selectedCampaign.attainmentPct)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
                <span>0% Start</span>
                <span>
                  Expected pace at Day {selectedCampaign.durationDays - selectedCampaign.daysRemaining}:{' '}
                  <strong className="text-[#1E2229]">
                    {expectedPaceUnits.toLocaleString()} ({selectedCampaign.elapsedPct}%)
                  </strong>
                </span>
                <span>100% Target ({selectedCampaign.targetVolume.toLocaleString()})</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Detail Body: Left = Simple 2-Stage Funnel, Right = Contract & Remedy Drawer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT (~65%): Simple 2-Stage Funnel Visual */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#1E2229]">
                  2-Stage Guarantee Delivery Funnel
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Isolates data delivery health from downstream conversion measurement in one view.
                </p>
              </div>
              {isBottleneckDownstream ? (
                <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                  Diagnosis: Data delivery healthy · Bottleneck is downstream conversion signal
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                  Diagnosis: Both Stage 1 data &amp; Stage 2 outcomes healthy
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative">
              {/* Stage 1: Platform & Provider */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1473E6]">
                    Stage 1 · Platform &amp; Provider
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" />
                    Healthy
                  </span>
                </div>

                <div>
                  <div className="text-sm font-bold text-[#1E2229] flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#1473E6]" />
                    <span>Eligible Data Activated</span>
                  </div>
                  <div className="text-2xl font-extrabold text-[#1E2229] mt-2 tabular-nums">
                    {selectedCampaign.eligibleProfilesActivated.toLocaleString()}
                  </div>
                  <div className="text-xs text-[#64748B]">Consent-verified profiles synced</div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E5E9F0]">
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2.5">
                    <div className="text-[11px] text-[#64748B]">Data Freshness</div>
                    <div className="text-xs font-bold text-[#1E2229] mt-0.5">
                      {selectedCampaign.freshnessLabel}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2.5">
                    <div className="text-[11px] text-[#64748B]">Consent Pass Rate</div>
                    <div className="text-xs font-bold text-emerald-700 mt-0.5 tabular-nums">
                      {selectedCampaign.consentPassRatePct}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Stage 2: Outcome */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1473E6]">
                    Stage 2 · Verified Outcome
                  </span>
                  <StatusBadge status={selectedCampaign.status} />
                </div>

                <div>
                  <div className="text-sm font-bold text-[#1E2229] flex items-center gap-2">
                    <Target className="w-4 h-4 text-[#1473E6]" />
                    <span>Guaranteed Outcomes Verified</span>
                  </div>
                  <div className="text-2xl font-extrabold text-[#1E2229] mt-2 tabular-nums">
                    {selectedCampaign.actualVolume.toLocaleString()}{' '}
                    <span className="text-xs font-semibold text-[#64748B]">
                      / {selectedCampaign.targetVolume.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-xs text-[#64748B] capitalize">{selectedCampaign.unitLabel}</div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E5E9F0]">
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2.5">
                    <div className="text-[11px] text-[#64748B]">Pacing vs. Target Curve</div>
                    <div
                      className={`text-xs font-bold mt-0.5 tabular-nums ${
                        paceDeltaUnits >= 0 ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {paceDeltaUnits >= 0 ? `+${paceDeltaUnits.toLocaleString()}` : paceDeltaUnits.toLocaleString()} units
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2.5">
                    <div className="text-[11px] text-[#64748B]">Signal Source</div>
                    <div className="text-xs font-bold text-[#1E2229] mt-0.5 truncate">
                      {selectedCampaign.conversionSignal}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pacing vs Target Curve Visual Bars */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#1E2229] flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#1473E6]" />
                  <span>Outcome Pacing vs. Linear Guarantee Curve</span>
                </span>
                <span className="text-[#64748B] tabular-nums">
                  Attribution: {selectedCampaign.attributionWindow} · Holdout: {selectedCampaign.holdoutPct}%
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-3 text-xs">
                  <span className="w-28 text-[#475569] font-medium shrink-0">Actual Delivered</span>
                  <div className="flex-1 h-2.5 bg-white rounded-full border border-[#E2E8F0] overflow-hidden">
                    <div
                      className="h-full bg-[#1473E6] rounded-full"
                      style={{ width: `${Math.min(100, selectedCampaign.attainmentPct)}%` }}
                    />
                  </div>
                  <span className="w-12 text-right font-bold text-[#1E2229] tabular-nums">
                    {selectedCampaign.attainmentPct}%
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="w-28 text-[#475569] font-medium shrink-0">Target Pace Curve</span>
                  <div className="flex-1 h-2.5 bg-white rounded-full border border-[#E2E8F0] overflow-hidden">
                    <div
                      className="h-full bg-slate-400 rounded-full"
                      style={{ width: `${Math.min(100, selectedCampaign.elapsedPct)}%` }}
                    />
                  </div>
                  <span className="w-12 text-right font-bold text-[#64748B] tabular-nums">
                    {selectedCampaign.elapsedPct}%
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#E5E9F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] tabular-nums">
                <span>
                  Golden Schema {goldenHealth.schemaVersion} ·{' '}
                  <strong className="text-emerald-700">{goldenHealth.passRatePct}% valid</strong> ·{' '}
                  <strong className="text-[#1E2229]">{selectedCampaign.liveQuarantinedCount}</strong> quarantined (campaign) ·{' '}
                  <strong className="text-[#1E2229]">{selectedCampaign.liveConsentRejectedCount}</strong> unverified-consent blocked
                </span>
                <span>
                  Platform DLQ: <strong className="text-[#1E2229]">{goldenHealth.totalQuarantined}</strong> · Consent Eligible:{' '}
                  <strong className="text-emerald-700">{goldenHealth.consentEligibilityPct}%</strong>
                </span>
              </div>
            </div>

            {/* Collapsible Attribution Settlement, Late-Arrival & Golden Schema Diagnostics */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setShowPostbackTester((prev) => !prev)}
                aria-expanded={showPostbackTester}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1E2229]">
                    Attribution Window Controls, Late-Arrival Simulation &amp; Diagnostics
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">
                    {selectedCampaign.lateEventsCount} late-arriving postbacks · {selectedCampaign.liveQuarantinedCount} quarantined · Status: {selectedCampaign.attributionState}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1473E6] whitespace-nowrap shrink-0">
                  <span>{showPostbackTester ? 'Hide' : 'Expand'}</span>
                  {showPostbackTester ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {showPostbackTester && (
                <div className="px-4 pb-4 pt-3 border-t border-[#E5E9F0] bg-[#FAFBFD] space-y-3">
                  {/* Settlement & Late Arrival Demo Controls */}
                  <div className="flex flex-wrap items-center gap-2 pb-2.5 border-b border-[#E5E9F0]">
                    <button
                      type="button"
                      disabled={postbackLoading !== null}
                      onClick={async () => {
                        setPostbackLoading('late');
                        try {
                          const res = await simulateLatePactEvent({
                            pactId: selectedCampaign.id,
                            eventType: 'Purchase',
                            delayMinutes: 360,
                            amount: 165,
                          });
                          setPostbackResult({ ...res, _kind: 'late' });
                        } finally {
                          setPostbackLoading(null);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[#1E2229] hover:bg-slate-50 disabled:opacity-60 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#1473E6]" />
                      <span>{postbackLoading === 'late' ? 'Simulating...' : 'Simulate Late-Arriving Outcome (-6h)'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={postbackLoading !== null || selectedCampaign.attributionState === 'Finalized'}
                      onClick={async () => {
                        setPostbackLoading('finalize');
                        try {
                          const res = await finalizePactWindow({
                            pactId: selectedCampaign.id,
                            targetVolume: selectedCampaign.targetVolume,
                            baseActualVolume: selectedCampaign.baseActualVolume,
                            makeGoodRateUsd: selectedCampaign.makeGoodRateUsd,
                          });
                          setPostbackResult({ ...res, _kind: 'finalize' });
                        } finally {
                          setPostbackLoading(null);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>
                        {selectedCampaign.attributionState === 'Finalized'
                          ? 'Attribution Window Finalized'
                          : postbackLoading === 'finalize'
                          ? 'Finalizing...'
                          : 'Close Attribution Window & Finalize Make-Good'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={postbackLoading !== null}
                      onClick={async () => {
                        setPostbackLoading('replay');
                        try {
                          const res = await replayFromLakehouse({
                            mode: 'dlq',
                            pactId: selectedCampaign.id,
                          });
                          setPostbackResult({ ...res, _kind: 'replay' });
                        } finally {
                          setPostbackLoading(null);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[#334155] hover:bg-slate-50 disabled:opacity-60 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#1473E6]" />
                      <span>{postbackLoading === 'replay' ? 'Replaying...' : 'Safe Idempotent Replay (DLQ)'}</span>
                    </button>
                  </div>

                  {/* Golden Schema Postback Normalization & Quarantine Testers */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={postbackLoading !== null}
                      onClick={async () => {
                        setPostbackLoading('valid');
                        try {
                          const res = await submitPactOutcome({
                            pact_id: selectedCampaign.id,
                            event_type: 'PactOutcomeVerified',
                            user_email: 'Shopper.Verified@Example.com ',
                            timestamp: Math.floor(Date.now() / 1000),
                            order_total: '$149.50',
                            consent: { gdpr: true, third_party_ad_sharing: true },
                            x_partner_channel: 'pact_demo_postback',
                          });
                          setPostbackResult(res);
                        } finally {
                          setPostbackLoading(null);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{postbackLoading === 'valid' ? 'Sending...' : 'Send Messy Valid Postback'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={postbackLoading !== null}
                      onClick={async () => {
                        setPostbackLoading('invalid');
                        try {
                          const res = await submitPactOutcome({
                            pact_id: selectedCampaign.id,
                            event_type: 'INVALID_PACT_SIGNAL',
                            timestamp: 'not-a-valid-date',
                            order_total: -50,
                            user_email: 'bad-email-format',
                          });
                          setPostbackResult(res);
                        } finally {
                          setPostbackLoading(null);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 disabled:opacity-60 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>
                        {postbackLoading === 'invalid' ? 'Quarantining...' : 'Send Malformed Postback (Quarantine)'}
                      </span>
                    </button>
                  </div>

                  {postbackResult && (
                    <div
                      className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                        postbackResult.quarantined
                          ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                          : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                        <span>
                          {postbackResult._kind === 'finalize'
                            ? `Window Finalized · Make-Good Credit: $${postbackResult.settlement?.makeGoodCreditUsd?.toLocaleString() ?? 0}`
                            : postbackResult._kind === 'replay'
                            ? `Idempotent Replay Complete (${postbackResult.replayed ?? 0} replayed · ${postbackResult.deduplicated ?? 0} deduplicated · ${postbackResult.stillQuarantined ?? 0} still quarantined)`
                            : postbackResult.quarantined
                            ? `Quarantined to DLQ (${postbackResult.errorCode || postbackResult.dlqItem?.errorCode || 'SCHEMA_VALIDATION_FAILED'})`
                            : `Normalized & Verified (${postbackResult.goldenEvent?.schema_version || 'v2'})`}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums">
                          {postbackResult.goldenEvent?.user_key || postbackResult.dlqItem?.id || ''}
                        </span>
                      </div>
                      <div className="text-[11px]">
                        {postbackResult._kind === 'finalize'
                          ? `Settled ${postbackResult.settlement?.verifiedOutcomeVolume?.toLocaleString()} / ${postbackResult.settlement?.targetVolume?.toLocaleString()} units cleanly.`
                          : postbackResult._kind === 'replay'
                          ? (postbackResult.details || []).slice(0, 2).join(' · ') || 'No pending quarantine records needed replay.'
                          : postbackResult.quarantined
                          ? postbackResult.message || 'Invalid record isolated from PACT attainment metrics.'
                          : `${postbackResult.goldenEvent?.event_type} · occurred ${postbackResult.goldenEvent?.occurred_at} · watermark=${postbackResult.goldenEvent?.watermark_status || 'on_time'}`}
                      </div>
                      {Array.isArray(postbackResult.validationErrors) && postbackResult.validationErrors.length > 0 && (
                        <ul className="list-disc pl-4 text-[11px] space-y-0.5">
                          {postbackResult.validationErrors.slice(0, 4).map((err: any, i: number) => (
                            <li key={i}>
                              <span className="font-mono font-semibold">{err.field}</span>: {err.message}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT (~35%): Contract & Remedy Tabbed Panel */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
            <div className="bg-[#EFF6FF] border-b border-[#DBEAFE] px-5 py-3.5 flex items-center justify-between">
              <div className="text-sm font-bold text-[#0A2540]">Contract &amp; Remedy</div>
              <span className="text-[11px] font-semibold text-[#1473E6]">Protected SLA</span>
            </div>

            {/* 3 Tabs */}
            <div className="grid grid-cols-3 border-b border-[#E5E9F0] bg-[#F8FAFC] p-1 gap-1">
              {[
                { id: 'rules' as const, label: 'Rules', icon: FileCheck2 },
                { id: 'audit' as const, label: 'Audit Log', icon: History },
                { id: 'makegood' as const, label: 'Make-Good', icon: Receipt },
              ].map((t) => {
                const Icon = t.icon;
                const active = remedyTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setRemedyTab(t.id)}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#1473E6] shadow-2xs border border-[#E2E8F0]'
                        : 'text-[#64748B] hover:text-[#1E2229]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-5 space-y-4">
              {remedyTab === 'rules' && (
                <div className="space-y-3.5 text-xs">
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-[#1E2229] leading-relaxed">
                    <div className="font-bold text-[#0A2540] mb-1">Plain-English Guarantee</div>
                    {selectedCampaign.guaranteeClause}
                  </div>
                  <div className="space-y-2 divide-y divide-slate-100">
                    <div className="flex justify-between pt-1">
                      <span className="text-[#64748B]">Attribution Window</span>
                      <span className="font-semibold text-[#1E2229]">
                        {selectedCampaign.attributionWindow}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2">
                      <span className="text-[#64748B]">Holdout Group</span>
                      <span className="font-semibold text-[#1E2229] tabular-nums">
                        {selectedCampaign.holdoutPct}% randomized
                      </span>
                    </div>
                    <div className="flex justify-between pt-2">
                      <span className="text-[#64748B]">Data Fee Paid</span>
                      <span className="font-semibold text-[#1E2229] tabular-nums">
                        ${selectedCampaign.dataCostPaid.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2">
                      <span className="text-[#64748B]">Working Media</span>
                      <span className="font-semibold text-emerald-700 tabular-nums">
                        ${selectedCampaign.workingMediaSpend.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2">
                      <span className="text-[#64748B]">Ad Middleman Fee</span>
                      <span className="font-semibold text-[#1E2229] tabular-nums">
                        {selectedCampaign.adMiddlemanFeePct}% capped
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {remedyTab === 'audit' && (
                <div className="space-y-3">
                  {selectedCampaign.auditEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-[#1473E6]">{ev.actor}</span>
                        <span className="text-[#64748B] tabular-nums">{ev.timestamp}</span>
                      </div>
                      <div className="text-xs font-bold text-[#1E2229]">{ev.event}</div>
                      <p className="text-[11px] text-[#475569] leading-relaxed">{ev.detail}</p>
                    </div>
                  ))}
                </div>
              )}

              {remedyTab === 'makegood' && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#64748B]">Total Auto-Credits Issued</div>
                      <div className="text-lg font-extrabold text-[#1E2229] tabular-nums">
                        ${selectedCampaign.makeGoodCreditUsd.toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-[#64748B]">Shortfall Rate</div>
                      <div className="text-xs font-bold text-[#1473E6] tabular-nums">
                        ${selectedCampaign.makeGoodRateUsd.toFixed(2)} / unit
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {selectedCampaign.makeGoodLedger.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-xl border border-[#E2E8F0] p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#1E2229]">{entry.trigger}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              entry.status === 'Auto-Credited'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {entry.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
                          <span>{entry.date}</span>
                          <span>
                            {entry.creditIssuedUsd > 0
                              ? `$${entry.creditIssuedUsd.toLocaleString()} credited`
                              : 'No shortfall'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= OVERVIEW MODE: ACTIVE PACTs LIST =================
  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
        <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full mb-1.5">
              <Activity className="w-3.5 h-3.5 text-sky-200" />
              <span>Outcome Attainment Tracker · PACT</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Active Guaranteed Data PACTs
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
              Monitor live outcome attainment, verify data consent health, and inspect automatic make-good protections.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewPact}
            className="px-4 py-2.5 rounded-xl bg-white text-[#1473E6] hover:bg-blue-50 text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Guaranteed PACT</span>
          </button>
        </div>
      </div>

      {/* 4 Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E1E5EA] p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#64748B]">Active Guaranteed PACTs</div>
          <div className="text-2xl font-extrabold text-[#1E2229] mt-1 tabular-nums">
            {kpis.count}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1 tabular-nums">
            {kpis.onTrackCount} On Track · {kpis.count - kpis.onTrackCount} Needs Attention
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E1E5EA] p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#64748B]">Committed PACT Budget</div>
          <div className="text-2xl font-extrabold text-[#1E2229] mt-1 tabular-nums">
            ${kpis.totalBudget.toLocaleString()}
          </div>
          <div className="text-[11px] text-[#64748B] mt-1">Protected by make-good SLAs</div>
        </div>

        <div className="bg-white rounded-xl border border-[#E1E5EA] p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#64748B]">Avg. Outcome Attainment</div>
          <div className="text-2xl font-extrabold text-[#1473E6] mt-1 tabular-nums">
            {kpis.avgAttainment}%
          </div>
          <div className="text-[11px] text-[#64748B] mt-1 tabular-nums">
            {goldenHealth.totalValidated > 0
              ? `Schema v1: ${goldenHealth.passRatePct}% valid · ${goldenHealth.totalQuarantined} quarantined · ${goldenHealth.consentEligibilityPct}% consent-eligible`
              : 'Across verified live signals · Schema v1 active'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E1E5EA] p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#64748B]">Make-Good Credits Issued</div>
          <div className="text-2xl font-extrabold text-[#1E2229] mt-1 tabular-nums">
            ${kpis.totalMakeGoodIssued.toLocaleString()}
          </div>
          <div className="text-[11px] text-[#64748B] mt-1">Auto-credited for shortfalls</div>
        </div>
      </div>

      {/* Active PACT Rows */}
      <div className="bg-white rounded-2xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5E9F0] flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-[#1E2229]">
            Live Guaranteed Campaigns ({normalizedCampaigns.length})
          </div>
          <span className="text-xs text-[#64748B] tabular-nums">
            {goldenHealth.totalValidated > 0
              ? `Schema v1: ${goldenHealth.consentEligibilityPct}% consent-eligible · ${goldenHealth.totalQuarantined} quarantined`
              : 'Click any PACT to inspect 2-stage funnel & contract'}
          </span>
        </div>

        {normalizedCampaigns.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="text-sm font-bold text-[#1E2229]">No Active Guaranteed PACTs</div>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Turn Demo Data On in the header or launch a new Outcome-Guaranteed Data PACT in 4 steps.
            </p>
            <button
              type="button"
              onClick={onStartNewPact}
              className="px-4 py-2 rounded-lg bg-[#1473E6] text-white text-xs font-semibold cursor-pointer"
            >
              Launch Guaranteed PACT
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E9F0]">
            {normalizedCampaigns.map((camp) => (
              <button
                key={camp.id}
                type="button"
                onClick={() => onSelectCampaign(camp.id)}
                className="w-full text-left px-5 py-4 hover:bg-[#F8FAFC] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#1E2229]">{camp.campaignName}</span>
                    <StatusBadge status={camp.status} />
                    <AttributionStateBadge state={camp.attributionState} />
                  </div>
                  <div className="text-xs text-[#64748B] tabular-nums">
                    {camp.packName} · <strong className="text-[#334155]">{camp.outcomeType}</strong> ·{' '}
                    {camp.attributionState === 'Finalized' ? 'Window Settled' : `${camp.daysRemaining}d left`} ·{' '}
                    {camp.consentPassRatePct}% consent-eligible
                    {camp.lateEventsCount > 0 ? ` · ${camp.lateEventsCount} late-arriving` : ''}
                    {camp.liveQuarantinedCount > 0 ? ` · ${camp.liveQuarantinedCount} quarantined` : ''}
                  </div>
                  {camp.status !== 'On Track' && (
                    <div className="text-[11px] text-amber-800 font-medium">
                      {camp.statusReason}
                    </div>
                  )}
                </div>

                {/* Actual vs Guaranteed Progress */}
                <div className="w-full lg:w-72 shrink-0 space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold text-[#1E2229]">
                      {camp.actualVolume.toLocaleString()} / {camp.targetVolume.toLocaleString()}
                    </span>
                    <span className="font-bold text-[#1473E6]">{camp.attainmentPct}%</span>
                  </div>
                  <div className="h-2 w-full bg-[#EFF3F8] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        camp.status === 'On Track' ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(100, camp.attainmentPct)}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-[#64748B] flex items-center justify-between tabular-nums">
                    <span>Budget: ${camp.totalBudget.toLocaleString()}</span>
                    <span className="text-[#1473E6] font-semibold inline-flex items-center gap-0.5">
                      Inspect Tracker <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
