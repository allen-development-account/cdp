import React, { useState } from 'react';
import { Activity, FlaskConical, Settings2, UserCheck } from 'lucide-react';
import { useCDP } from '../../context/CDPContext';
import {
  INITIAL_PACT_CAMPAIGNS,
  INITIAL_PACT_PACKS,
  INITIAL_PACT_SUPPLIERS,
} from '../../data/pactSeedData';
import { PactAudiencePack, PactCampaignRecord, PactSupplier } from '../../types/pact';
import { PactActiveTrackerView } from './PactActiveTrackerView';
import { PactAdminPanel } from './PactAdminPanel';
import {
  PactBuyerOnboardingWizard,
  PactGuaranteeCompletionPayload,
} from './PactBuyerOnboardingWizard';

export const PactTransparencyView: React.FC = () => {
  const { audiences, destinations, createAudience, setActiveTab, addAuditLog, addTerminalLog } = useCDP();

  const [viewMode, setViewMode] = useState<'active_pacts' | 'buyer_onboarding' | 'admin_panel'>(
    'buyer_onboarding'
  );
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [demoDataOn, setDemoDataOn] = useState(true);
  const [isControlsOpen, setIsControlsOpen] = useState(false);

  const [suppliers, setSuppliers] = useState<PactSupplier[]>(INITIAL_PACT_SUPPLIERS);
  const [packs, setPacks] = useState<PactAudiencePack[]>(INITIAL_PACT_PACKS);
  const [campaigns, setCampaigns] = useState<PactCampaignRecord[]>(INITIAL_PACT_CAMPAIGNS);

  const handleToggleDemoData = () => {
    if (demoDataOn) {
      setDemoDataOn(false);
      setSuppliers([]);
      setPacks([]);
      setCampaigns([]);
      setSelectedCampaignId(null);
    } else {
      setDemoDataOn(true);
      setSuppliers(INITIAL_PACT_SUPPLIERS);
      setPacks(INITIAL_PACT_PACKS);
      setCampaigns(INITIAL_PACT_CAMPAIGNS);
    }
  };

  const handleAddSupplier = (newSup: PactSupplier) => {
    setSuppliers((prev) => [newSup, ...prev]);
    addTerminalLog(
      'success',
      'PACT SUPPLY',
      `Added supplier feed "${newSup.name}" with ${newSup.cleanRecordsReady.toLocaleString()} clean records (${newSup.revenueSharePct}% supplier share).`
    );
  };

  const handleCreatePack = (newPack: PactAudiencePack) => {
    setPacks((prev) => [newPack, ...prev]);
    addTerminalLog(
      'info',
      'iDataProvider',
      `Packaged "${newPack.name}" (${newPack.audienceCount.toLocaleString()} audience).`
    );
  };

  const handleConfirmBuyAndDeliver = (
    params: {
      pack: PactAudiencePack;
      campaignName: string;
      totalBudget: number;
      dataCostPaid: number;
      supplierSharePct: number;
      adMiddlemanFeePct: number;
      workingMediaSpend: number;
    } & Partial<PactGuaranteeCompletionPayload>
  ): string => {
    const {
      pack,
      campaignName,
      totalBudget,
      dataCostPaid,
      supplierSharePct,
      adMiddlemanFeePct,
      workingMediaSpend,
      buyerCompany,
      outcomeType,
      targetVolume,
      unitLabel,
      durationDays,
      makeGoodRateUsd,
      attributionWindow,
      holdoutPct,
      destination,
      conversionSignal,
      eligibleProfilesActivated,
      guaranteeClause,
      psychographicTags,
      requiresDateOfBirth,
      excludedCount,
      excludedBreakdown,
    } = params;

    createAudience({
      name: `${pack.name} (iDataProvider)`,
      description: `Delivered from PACT for "${campaignName}". ${pack.description}`,
      status: 'Active',
      rulesMatch: 'ALL',
      rules: [],
      tags: ['PACT', 'iDataProvider', pack.category, ...(psychographicTags || [])],
      color: '#1473E6',
    });

    const estimatedConversions = Math.max(25, Math.round(workingMediaSpend / 48));
    const estimatedSales = Math.round(workingMediaSpend * 2.15);
    const newId = `cmp_${Date.now().toString(36)}`;
    const today = new Date().toISOString().slice(0, 10);
    const resolvedTarget = targetVolume ?? estimatedConversions;
    const resolvedUnit = unitLabel ?? 'verified conversions';
    const resolvedDuration = durationDays ?? 30;
    const resolvedRate = makeGoodRateUsd ?? 18.0;
    const resolvedClause =
      guaranteeClause ??
      `Guaranteed: ${resolvedTarget.toLocaleString()} ${resolvedUnit} within ${resolvedDuration} days. Shortfalls auto-credit at $${resolvedRate.toFixed(2)}/unit.`;
    const resolvedDestination = destination ?? 'CDP Segments · Meta Ads';
    const resolvedProfiles = eligibleProfilesActivated ?? Math.round(pack.audienceCount * 0.28);
    const closesAt = new Date(Date.now() + resolvedDuration * 24 * 60 * 60 * 1000).toISOString();

    const newCampaign: PactCampaignRecord = {
      id: newId,
      campaignName,
      packId: pack.id,
      packName: pack.name,
      pricingModel: pack.pricingModel,
      totalBudget,
      dataCostPaid,
      supplierSharePct,
      adMiddlemanFeePct,
      workingMediaSpend,
      conversionsCount: estimatedConversions,
      salesRevenue: estimatedSales,
      deliveredToCdp: true,
      launchedAt: today,
      buyerCompany: buyerCompany || 'UrbanCart Retail',
      outcomeType: outcomeType || 'Conversion Guarantee',
      targetVolume: resolvedTarget,
      actualVolume: Math.round(resolvedTarget * 0.08),
      unitLabel: resolvedUnit,
      durationDays: resolvedDuration,
      daysRemaining: resolvedDuration,
      attainmentStatus: 'On Track',
      statusReason: 'Stage 1 data activated · Outcome signal stream initialized',
      makeGoodRateUsd: resolvedRate,
      makeGoodCreditUsd: 0,
      attributionWindow: attributionWindow || '7-day click / 1-day view',
      holdoutPct: holdoutPct ?? 10,
      destination: resolvedDestination,
      conversionSignal: conversionSignal || 'Web SDK Purchase Event',
      freshnessLabel: 'Synced just now',
      consentPassRatePct: 99.6,
      eligibleProfilesActivated: resolvedProfiles,
      guaranteeClause: resolvedClause,
      attributionState: 'Provisional',
      windowClosesAt: closesAt,
      lateEventsCount: 0,
      psychographicTags: psychographicTags || pack.psychographicTags || [],
      requiresDateOfBirth: requiresDateOfBirth ?? pack.requiresDateOfBirth ?? false,
      excludedCount: excludedCount ?? 0,
      excludedBreakdown: excludedBreakdown || [],
      auditEvents: [
        {
          id: `aud_${newId}_1`,
          timestamp: `${today} Live`,
          actor: 'XDM Consent Engine',
          event: 'Guaranteed PACT Activated',
          detail: `${resolvedProfiles.toLocaleString()} consent-verified profiles activated to ${resolvedDestination}.`,
        },
      ],
      makeGoodLedger: [
        {
          id: `mg_${newId}_1`,
          date: today,
          trigger: 'Guarantee Escrow Initialized',
          shortfallUnits: 0,
          creditRateUsd: resolvedRate,
          creditIssuedUsd: 0,
          status: 'Protected',
        },
      ],
    };

    setCampaigns((prev) => [newCampaign, ...prev]);

    addAuditLog({
      category: 'Audience & Activation',
      action: 'PACT_GUARANTEED_ACTIVATED',
      targetEntity: pack.name,
      summary: `Activated guaranteed PACT "${campaignName}" (${outcomeType || 'Outcome Guarantee'}) with "${pack.name}" ($${dataCostPaid.toLocaleString()} data fee).`,
      complianceFlags: ['Consent Verified', 'XDM Schema Enforced'],
    });

    return newId;
  };

  return (
    <div id="pact-page-root" className="h-full overflow-y-auto bg-[#F5F7FA] text-[#1E2229] relative">
      <div className="max-w-7xl mx-auto p-5 sm:p-6 pb-20 space-y-5">
        {/* Main Content: Active PACTs Tracker OR Buyer Onboarding Wizard OR Backend Admin Panel */}
        {viewMode === 'active_pacts' && (
          <PactActiveTrackerView
            campaigns={campaigns}
            selectedCampaignId={selectedCampaignId}
            onSelectCampaign={setSelectedCampaignId}
            onStartNewPact={() => setViewMode('buyer_onboarding')}
          />
        )}

        {viewMode === 'buyer_onboarding' && (
          <PactBuyerOnboardingWizard
            demoDataOn={demoDataOn}
            packs={packs}
            suppliers={suppliers}
            campaigns={campaigns}
            onCompleteOnboarding={handleConfirmBuyAndDeliver}
            onOpenCdpSegments={() => setActiveTab('audiences')}
            onOpenActivePacts={(campaignId) => {
              setSelectedCampaignId(campaignId || null);
              setViewMode('active_pacts');
            }}
            onOpenAdminPanel={() => setViewMode('admin_panel')}
          />
        )}

        {viewMode === 'admin_panel' && (
          <PactAdminPanel
            suppliers={suppliers}
            packs={packs}
            campaigns={campaigns}
            onAddSupplier={handleAddSupplier}
            onCreatePack={handleCreatePack}
            onConfirmBuyAndDeliver={handleConfirmBuyAndDeliver}
            onBackToBuyerWizard={() => setViewMode('buyer_onboarding')}
          />
        )}
      </div>

      {/* Bottom-Right Floating Laboratory Flask Control & Expandable Strip */}
      <div className="fixed bottom-5 right-5 z-40 flex items-center justify-end max-w-[calc(100vw-2.5rem)]">
        {isControlsOpen ? (
          <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-[#CBD5E1] shadow-xl pl-4 pr-2 py-2 flex flex-wrap items-center gap-3 transition-all duration-200">
            <div className="hidden md:flex items-center gap-2 text-xs pr-1">
              <span className="text-[#64748B] font-medium">Real-Time CDP</span>
              <span className="text-[#94A3B8]">/</span>
              <span className="font-bold text-[#1473E6]">PACT</span>
              <span className="text-[#CBD5E1]">|</span>
              <span className="text-[#475569]">
                <strong>{audiences.length} CDP segments</strong> &amp;{' '}
                <strong>{destinations.length} ad channels</strong>
              </span>
            </div>

            {/* Demo Data On / Off Toggle */}
            <button
              type="button"
              id="pact-demo-data-toggle"
              onClick={handleToggleDemoData}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                demoDataOn
                  ? 'bg-[#EFF6FF] text-[#1473E6] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                  : 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1] hover:bg-slate-100'
              }`}
              title="Toggle sample demo data on or off"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Demo Data: {demoDataOn ? 'On' : 'Off'}</span>
            </button>

            {/* 3 Clean Mode Pills: Active PACTs, Buyer Onboarding, Backend Admin Panel */}
            <div className="inline-flex flex-wrap rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-0.5 gap-0.5">
              <button
                type="button"
                id="pact-open-active-pacts-btn"
                onClick={() => {
                  setSelectedCampaignId(null);
                  setViewMode('active_pacts');
                }}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  viewMode === 'active_pacts'
                    ? 'bg-[#1473E6] text-white shadow-2xs'
                    : 'text-[#475569] hover:text-[#1E2229]'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Active PACTs ({campaigns.length})</span>
              </button>
              <button
                type="button"
                id="pact-open-buyer-onboarding-btn"
                onClick={() => setViewMode('buyer_onboarding')}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'buyer_onboarding'
                    ? 'bg-[#1473E6] text-white shadow-2xs'
                    : 'text-[#475569] hover:text-[#1E2229]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Buyer Onboarding</span>
              </button>
              <button
                type="button"
                id="pact-open-admin-panel-btn"
                onClick={() => setViewMode('admin_panel')}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'admin_panel'
                    ? 'bg-[#1E2229] text-white shadow-2xs'
                    : 'text-[#475569] hover:text-[#1E2229]'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Backend Admin Panel</span>
              </button>
            </div>

            {/* Round Flask Trigger (click again to retract) */}
            <button
              type="button"
              id="pact-lab-controls-toggle"
              onClick={() => setIsControlsOpen(false)}
              aria-expanded={true}
              aria-label="Retract PACT lab controls"
              title="Click to retract controls"
              className="w-10 h-10 rounded-full bg-[#1473E6] hover:bg-[#0D66D0] text-white shadow-sm flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <FlaskConical className="w-4.5 h-4.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            id="pact-lab-controls-toggle"
            onClick={() => setIsControlsOpen(true)}
            aria-expanded={false}
            aria-label="Expand PACT lab controls"
            title="PACT Mode & Demo Controls"
            className="w-12 h-12 rounded-full bg-[#0B2954] hover:bg-[#1473E6] text-white shadow-lg border border-white/20 flex items-center justify-center cursor-pointer transition-all hover:scale-105 relative"
          >
            <FlaskConical className="w-5 h-5" />
            {demoDataOn && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0B2954]"
              />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

