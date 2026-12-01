import React, { useState, useRef, useEffect } from 'react';
import { useCDP } from '../../context/CDPContext';
import { PageBackButton } from '../common/PageBackButton';
import { TerminalLog } from '../common/TerminalLog';
import { resolveAvatarUrl } from '../../utils/avatarResolver';
import {
  Users,
  GitMerge,
  Target,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Zap,
  Activity,
  CheckCircle2,
  Sparkles,
  Database,
  Layers,
  Search,
  Send
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

type MetricsTopicId = 'profiles' | 'pipeline' | 'ai' | 'activation';

const THROUGHPUT_DATA = [
  { time: '13:20', rate: 10400, stitched: 320 },
  { time: '13:22', rate: 11200, stitched: 390 },
  { time: '13:24', rate: 12800, stitched: 450 },
  { time: '13:26', rate: 12100, stitched: 410 },
  { time: '13:28', rate: 13400, stitched: 520 },
  { time: '13:30', rate: 12900, stitched: 480 },
  { time: '13:32', rate: 14200, stitched: 610 },
];

const ZERO_THROUGHPUT_DATA = [
  { time: '13:20', rate: 0, stitched: 0 },
  { time: '13:22', rate: 0, stitched: 0 },
  { time: '13:24', rate: 0, stitched: 0 },
  { time: '13:26', rate: 0, stitched: 0 },
  { time: '13:28', rate: 0, stitched: 0 },
  { time: '13:30', rate: 0, stitched: 0 },
  { time: '13:32', rate: 0, stitched: 0 },
];

const BLUE_HEADER_BAR =
  'bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white';

export const DashboardView: React.FC = () => {
  const {
    profiles,
    audiences,
    destinations,
    systemMetrics,
    anomalies,
    terminalLogs,
    isDemoMode,
    setActiveTab,
    setSelectedProfileId
  } = useCDP();

  const [selectedTopic, setSelectedTopic] = useState<MetricsTopicId | null>(null);
  const [profileQuery, setProfileQuery] = useState('');
  const [visibleTooltipTopicId, setVisibleTooltipTopicId] = useState<MetricsTopicId | null>(null);
  const tooltipTimeoutRef = useRef<number | null>(null);

  const clearTooltipTimer = () => {
    if (tooltipTimeoutRef.current !== null) {
      window.clearTimeout(tooltipTimeoutRef.current);
      tooltipTimeoutRef.current = null;
    }
    setVisibleTooltipTopicId(null);
  };

  const startTooltipTimer = (topicId: MetricsTopicId) => {
    if (tooltipTimeoutRef.current !== null) {
      window.clearTimeout(tooltipTimeoutRef.current);
    }
    setVisibleTooltipTopicId(null);
    tooltipTimeoutRef.current = window.setTimeout(() => {
      setVisibleTooltipTopicId(topicId);
    }, 30000);
  };

  useEffect(() => {
    return () => {
      if (tooltipTimeoutRef.current !== null) {
        window.clearTimeout(tooltipTimeoutRef.current);
      }
    };
  }, []);

  const hasLiveTraffic = isDemoMode || systemMetrics.todayEvents > 0 || profiles.length > 0;
  const chartThroughputData = hasLiveTraffic ? THROUGHPUT_DATA : ZERO_THROUGHPUT_DATA;

  const handleOpenProfile = (profileId: string) => {
    setSelectedProfileId(profileId);
    setActiveTab('profiles');
  };

  const highChurnProfiles = profiles.filter(p => p.predictions.churnRisk >= 75);
  const avgLoyalty = Math.round(profiles.reduce((acc, p) => acc + p.predictions.brandLoyaltyScore, 0) / (profiles.length || 1));
  const avgUpsell = Math.round(profiles.reduce((acc, p) => acc + p.predictions.upsellPropensity, 0) / (profiles.length || 1));
  const activeAnomalies = anomalies ? anomalies.filter(a => a.status === 'Active') : [];

  const filteredProfiles = profiles.filter((p) => {
    if (!profileQuery.trim()) return true;
    const q = profileQuery.toLowerCase();
    return (
      p.unifiedName.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.identities.some(i => i.type.toLowerCase().includes(q) || i.value.toLowerCase().includes(q))
    );
  });

  const topicCards: {
    id: MetricsTopicId;
    title: string;
    description: string;
    summary: string;
    ctaLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'profiles',
      title: 'Customer Profiles & Identity',
      description: 'Inspect unified 360 customer records, deterministic identity keys, churn propensity, and predicted lifetime value.',
      summary: `${profiles.length.toLocaleString()} unified profiles · ${profiles.length > 0 ? systemMetrics.stitchingRatio : '0%'} stitching`,
      ctaLabel: 'Inspect Profiles',
      icon: <Users className="w-4 h-4 text-[#1473E6]" />
    },
    {
      id: 'pipeline',
      title: 'Ingestion & Streaming Pipeline',
      description: 'Monitor real-time event throughput over time alongside live Flink worker and deterministic stitching logs.',
      summary: `${hasLiveTraffic ? (isDemoMode ? 'Peak 14.2k evt/s' : `${systemMetrics.ratePerSec} evt/s`) : '0 evt/s (Idle)'} · ${terminalLogs.length} stream events`,
      ctaLabel: 'Inspect Pipeline',
      icon: <Activity className="w-4 h-4 text-[#0284C7]" />
    },
    {
      id: 'ai',
      title: 'Sensei AI & Propensity',
      description: 'Review churn risk cohorts, upsell propensity scores, automated next-best actions, and Sensei Studio copilot.',
      summary: `${highChurnProfiles.length} high churn risk · ${avgUpsell}% avg upsell${activeAnomalies.length > 0 ? ` · ${activeAnomalies.length} drift alerts` : ''}`,
      ctaLabel: 'Inspect AI Insights',
      icon: <TrendingUp className="w-4 h-4 text-[#0D66D0]" />
    },
    {
      id: 'activation',
      title: 'Activation & Destinations',
      description: 'View connected streaming destinations, sync cadence, edge latency, and DULE privacy enforcement status.',
      summary: `${destinations.length} connected destinations · ${audiences.length} active segments`,
      ctaLabel: 'Inspect Activation',
      icon: <Send className="w-4 h-4 text-[#2563EB]" />
    }
  ];

  const topicMeta: Record<MetricsTopicId, { title: string; subtitle: string }> = {
    profiles: {
      title: 'Customer Profiles & Identity',
      subtitle: 'Real-time stitched customer records — click any customer to open their full 360 profile.'
    },
    pipeline: {
      title: 'Ingestion & Streaming Pipeline',
      subtitle: 'Live event ingestion velocity and Flink stream worker execution logs.'
    },
    ai: {
      title: 'Sensei AI & Propensity',
      subtitle: 'Continuous ML scoring, next-best-action guardrails, and natural-language Lakehouse queries.'
    },
    activation: {
      title: 'Activation & Destinations',
      subtitle: 'Outbound streaming connectors governed by DULE consent and privacy policies.'
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F8F9FA] text-[#1E2229]">
      <div className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {/* Layer Navigation & Header (Consistent Blue Gradient Header) */}
        {selectedTopic === null ? (
          <div className={`${BLUE_HEADER_BAR} rounded-xl border border-[#0E4DA4] shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
            <div className="flex items-center space-x-3">
              <PageBackButton fallbackTab="home" fallbackLabel="Home" />
              <div>
                <div className="flex items-center space-x-2 text-xs text-blue-100">
                  <span>Realtime CDP</span>
                  <span aria-hidden="true">/</span>
                  <span className="font-medium text-white">Metrics</span>
                </div>
                <h1 className="text-xl font-bold text-white tracking-tight mt-0.5">
                  Platform Metrics
                </h1>
                <p className="text-xs text-blue-100 mt-0.5">
                  Choose a topic below to inspect live telemetry and drill down into its workspace.
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('schemas')}
                className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white text-xs font-medium rounded-lg border border-white/25 transition-colors flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5 text-blue-100" />
                <span>Manage Schemas</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('audiences')}
                className="px-4 py-2 bg-white hover:bg-[#F2F4F7] text-[#0D66D0] text-xs font-semibold rounded-lg transition-colors shadow-2xs flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Create Audience</span>
              </button>
            </div>
          </div>
        ) : (
          <div className={`${BLUE_HEADER_BAR} rounded-xl border border-[#0E4DA4] shadow-sm p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
            <div className="flex items-start sm:items-center space-x-3">
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-semibold rounded-lg border border-white/25 transition-colors inline-flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Topics</span>
              </button>
              <div>
                <div className="flex items-center space-x-2 text-xs text-blue-100">
                  <button
                    type="button"
                    onClick={() => setSelectedTopic(null)}
                    className="hover:text-white hover:underline cursor-pointer"
                  >
                    Metrics
                  </button>
                  <span aria-hidden="true">/</span>
                  <span className="font-medium text-white">{topicMeta[selectedTopic].title}</span>
                </div>
                <h1 className="text-xl font-bold text-white tracking-tight mt-0.5">
                  {topicMeta[selectedTopic].title}
                </h1>
                <p className="text-xs text-blue-100 mt-0.5">
                  {topicMeta[selectedTopic].subtitle}
                </p>
              </div>
            </div>

            {/* Segmented Topic Switcher */}
            <div className="flex items-center gap-1 p-1 bg-white/15 border border-white/20 rounded-lg self-start lg:self-auto overflow-x-auto max-w-full">
              {([
                { id: 'profiles', label: 'Profiles' },
                { id: 'pipeline', label: 'Pipeline' },
                { id: 'ai', label: 'Sensei AI' },
                { id: 'activation', label: 'Activation' }
              ] as { id: MetricsTopicId; label: string }[]).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedTopic(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedTopic === tab.id
                      ? 'bg-white text-[#0D66D0] shadow-2xs'
                      : 'text-blue-100 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* LAYER 1: Key Platform Telemetry Section + 4 Topic Chooser Cards */}
        {selectedTopic === null && (
          <>
            {/* Section 1: Key Platform Telemetry Container */}
            <div className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
              <div className={`${BLUE_HEADER_BAR} px-5 py-3 border-b border-[#0E4DA4] flex items-center justify-between gap-2`}>
                <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                  Key Platform Telemetry
                </h2>
                <span className="text-xs text-blue-100">
                  Real-time snapshot
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E1E5EA]">
                <div className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#596780]">
                    <span>Unified Profiles</span>
                    <Users className="w-4 h-4 text-[#1473E6]" />
                  </div>
                  <div className="text-2xl font-bold text-[#1E2229] tabular-nums tracking-tight">
                    {systemMetrics.totalProfiles.toLocaleString()}
                  </div>
                  <p className="text-xs text-[#596780]">
                    {profiles.length > 0 ? 'Live Identity Store · Single View' : 'Clean Slate · Awaiting profiles'}
                  </p>
                </div>

                <div className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#596780]">
                    <span>Identity Stitching</span>
                    <GitMerge className="w-4 h-4 text-[#1473E6]" />
                  </div>
                  <div className="text-2xl font-bold text-[#1E2229] tabular-nums tracking-tight">
                    {profiles.length > 0 ? systemMetrics.stitchingRatio : '0%'}
                  </div>
                  <p className="text-xs text-[#596780]">
                    {profiles.length > 0 ? 'Deterministic · Linked IDs' : 'Awaiting ingested events'}
                  </p>
                </div>

                <div className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#596780]">
                    <span>Targetable Audience</span>
                    <Target className="w-4 h-4 text-[#1473E6]" />
                  </div>
                  <div className="text-2xl font-bold text-[#1E2229] tabular-nums tracking-tight">
                    {systemMetrics.targetableProfiles.toLocaleString()}
                  </div>
                  <p className="text-xs text-[#596780]">
                    {audiences.length} Active Segments · Consent Approved
                  </p>
                </div>

                <div className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#596780]">
                    <span>DULE Consent Blocks</span>
                    <ShieldCheck className="w-4 h-4 text-[#1473E6]" />
                  </div>
                  <div className="text-2xl font-bold text-[#1E2229] tabular-nums tracking-tight">
                    {systemMetrics.privacyBlockedCount.toLocaleString()}
                  </div>
                  <p className="text-xs text-[#596780]">
                    GDPR / CCPA · Ad Suppression Active
                  </p>
                </div>
              </div>
            </div>

            {/* Section 2: Encapsulated Topic Menu Strips */}
            <div className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs">
              <div className={`${BLUE_HEADER_BAR} px-5 py-3 border-b border-[#0E4DA4] rounded-t-[11px] flex items-center justify-between gap-2`}>
                <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                  Choose a Topic to Explore
                </h2>
              </div>

              <div className="divide-y divide-[#E8ECEF]">
                {topicCards.map((topic, idx) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      clearTooltipTimer();
                      setSelectedTopic(topic.id);
                    }}
                    onMouseEnter={() => startTooltipTimer(topic.id)}
                    onMouseLeave={clearTooltipTimer}
                    className={`group relative bg-white hover:bg-[#F8FAFC] w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                      idx === topicCards.length - 1 ? 'rounded-b-[11px]' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#EBF3FC] border border-[#D0E2F9] flex items-center justify-center shrink-0">
                        {topic.icon}
                      </div>
                      <h3 className="text-sm font-medium text-black truncate">
                        {topic.title}
                      </h3>
                    </div>

                    <span className="text-xs font-medium text-black bg-[#F8FAFC] group-hover:bg-[#EBF3FC] border border-[#D0D7DE] group-hover:border-[#1473E6]/40 px-3 py-1.5 rounded-md inline-flex items-center space-x-1.5 transition-colors whitespace-nowrap shrink-0">
                      <span>{topic.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#1473E6] group-hover:translate-x-0.5 transition-transform" />
                    </span>

                    {/* Dark Grey Tooltip (Opens after 30s of hovering) */}
                    {visibleTooltipTopicId === topic.id && (
                      <div
                        role="tooltip"
                        className="pointer-events-none absolute left-14 -top-2 -translate-y-full z-30 max-w-md px-3.5 py-2.5 rounded-lg bg-[#374151] text-white text-xs leading-relaxed shadow-xl border border-[#4B5563]"
                      >
                        {topic.description}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* LAYER 2A: Customer Profiles & Identity */}
        {selectedTopic === 'profiles' && (
          <div className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
            <div className={`${BLUE_HEADER_BAR} px-5 py-3.5 border-b border-[#0E4DA4] flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
              <div className="flex items-center space-x-3">
                <h2 className="text-sm font-bold text-white">Real-Time Unified Profiles</h2>
                <span className="text-xs text-blue-100 tabular-nums">
                  {filteredProfiles.length} of {profiles.length} shown
                </span>
              </div>

              <div className="flex items-center space-x-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-blue-100 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={profileQuery}
                    onChange={(e) => setProfileQuery(e.target.value)}
                    placeholder="Filter by name, ID, or key..."
                    className="pl-8 pr-3 py-1.5 text-xs bg-white/15 border border-white/25 rounded-lg text-white placeholder-blue-100 focus:outline-none focus:bg-white/20 focus:border-white w-56"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('profiles')}
                  className="px-3.5 py-1.5 bg-white hover:bg-[#F2F4F7] text-[#0D66D0] text-xs font-semibold rounded-lg transition-colors inline-flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Open Full Profiles</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F8F9FA] text-[11px] font-semibold text-[#596780] border-b border-[#E8ECEF]">
                  <tr>
                    <th className="px-6 py-3">Unified Customer</th>
                    <th className="px-6 py-3">Identity Graph Keys</th>
                    <th className="px-6 py-3">Churn Propensity</th>
                    <th className="px-6 py-3 text-right">Predicted LTV</th>
                    <th className="px-6 py-3 text-center">Profile</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-[#E8ECEF]">
                  {filteredProfiles.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-14 text-center text-[#596780]">
                        <div className="flex flex-col items-center space-y-2.5">
                          <Users className="w-7 h-7 text-[#94A3B8]" />
                          <p className="text-sm font-semibold text-[#1E2229]">
                            {profiles.length === 0 ? 'No Unified Customer Profiles Yet' : 'No matching profiles found'}
                          </p>
                          <p className="text-xs max-w-md">
                            {profiles.length === 0
                              ? 'Upload a dataset, stream XDM events via Ingestion, or enable Demo Mode in the top bar to inspect stitched customer profiles.'
                              : 'Try clearing your filter query or open the full Customer 360 directory.'}
                          </p>
                          {profiles.length === 0 && (
                            <div className="flex items-center space-x-2.5 pt-2">
                              <button
                                type="button"
                                onClick={() => setActiveTab('create_dataset')}
                                className="px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Upload Data / Dataset
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveTab('sources')}
                                className="px-4 py-2 rounded-lg bg-white border border-[#D0D7DE] hover:bg-[#F2F4F7] text-[#1E2229] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Connect Source
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredProfiles.slice(0, 8).map((profile) => (
                      <tr
                        key={profile.id}
                        className="hover:bg-[#F9FAFB] transition-colors group cursor-pointer"
                        onClick={() => handleOpenProfile(profile.id)}
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex items-center space-x-3">
                            {profile.avatarUrl ? (
                              <img
                                src={resolveAvatarUrl(profile.avatarUrl, profile.id, profile.unifiedName)}
                                alt={profile.unifiedName}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-full object-cover border border-[#E1E5EA]"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-[#EBF3FC] text-[#0D66D0] border border-[#C5DCFA] flex items-center justify-center text-xs font-bold shrink-0">
                                {(profile.unifiedName || 'U')
                                  .split(' ')
                                  .map(s => s[0])
                                  .slice(0, 2)
                                  .join('')
                                  .toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-[#1E2229] group-hover:text-[#1473E6] transition-colors">
                                {profile.unifiedName}
                              </p>
                              <span className="text-[11px] text-[#596780] font-mono tabular-nums">
                                {profile.id}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-3.5 text-xs text-[#1E2229]">
                          <span>
                            {profile.identities.slice(0, 3).map(i => i.type.toUpperCase()).join(' · ')}
                            {profile.identities.length > 3 ? ` · +${profile.identities.length - 3} more` : ''}
                          </span>
                          {profile.consent.ccpaOptOut && (
                            <span className="ml-2 text-[#D7373F] font-semibold">· Opt-Out</span>
                          )}
                        </td>

                        <td className="px-6 py-3.5">
                          <div className="flex items-center space-x-2.5">
                            <div className="w-20 h-1.5 bg-[#E1E5EA] rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  profile.predictions.churnRisk > 70
                                    ? 'bg-[#D7373F]'
                                    : profile.predictions.churnRisk > 30
                                    ? 'bg-[#D97706]'
                                    : 'bg-[#16A34A]'
                                }`}
                                style={{ width: `${profile.predictions.churnRisk}%` }}
                              />
                            </div>
                            <span
                              className={`text-xs font-mono tabular-nums font-medium ${
                                profile.predictions.churnRisk > 70 ? 'text-[#D7373F]' : 'text-[#1E2229]'
                              }`}
                            >
                              {profile.predictions.churnRisk}%
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold text-[#1E2229]">
                          ${profile.predictions.predictedLtv.toLocaleString()}
                        </td>

                        <td className="px-6 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenProfile(profile.id);
                            }}
                            className="p-1.5 text-[#596780] hover:text-[#1473E6] hover:bg-[#EBF3FC] rounded-lg transition-colors cursor-pointer"
                            title="Open 360 Customer Profile"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* LAYER 2B: Ingestion & Streaming Pipeline */}
        {selectedTopic === 'pipeline' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
              <div className={`${BLUE_HEADER_BAR} px-5 py-3.5 border-b border-[#0E4DA4] flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                <div>
                  <h2 className="text-sm font-bold text-white">Real-Time Ingestion Throughput</h2>
                  <p className="text-xs text-blue-100 mt-0.5 tabular-nums">
                    {hasLiveTraffic
                      ? isDemoMode
                        ? 'Events per second · Peak 14.2k evt/s'
                        : `Events per second · Live ${systemMetrics.ratePerSec} evt/s`
                      : 'Events per second · 0 evt/s (Idle)'}
                  </p>
                </div>
                <div className="flex items-center space-x-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('schemas')}
                    className="px-3.5 py-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-medium rounded-lg border border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Manage Schemas
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ingestion')}
                    className="px-3.5 py-1.5 bg-white hover:bg-[#F2F4F7] text-[#0D66D0] text-xs font-semibold rounded-lg transition-colors inline-flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Ingestion</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-6 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartThroughputData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rateGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1473E6" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#1473E6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="time" stroke="#888888" fontSize={11} tickLine={false} />
                    <YAxis stroke="#888888" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1E2229', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    />
                    <Area type="monotone" dataKey="rate" stroke="#1473E6" strokeWidth={2} fillOpacity={1} fill="url(#rateGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <TerminalLog maxItems={10} className="h-80" />
          </div>
        )}

        {/* LAYER 2C: Sensei AI & Propensity */}
        {selectedTopic === 'ai' && (
          <div className="space-y-6">
            <div className={`${BLUE_HEADER_BAR} rounded-xl border border-[#0E4DA4] shadow-2xs p-5 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-xs text-blue-100">
                  <span>Realtime CDP GenStudio</span>
                  <span aria-hidden="true">/</span>
                  <span>Natural Language SQL &amp; Self-Healing</span>
                  {activeAnomalies.length > 0 && (
                    <>
                      <span aria-hidden="true">/</span>
                      <span className="text-white font-semibold">
                        {activeAnomalies.length} Drift Alert{activeAnomalies.length === 1 ? '' : 's'}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="text-base font-bold text-white">
                  Autonomous Copilot &amp; Lakehouse Intelligence
                </h2>
                <p className="text-xs text-blue-100">
                  Query federated tables in plain English, calculate churn uplifts, and trigger automated policy remediations.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('agentic_studio')}
                className="px-4 py-2 bg-white hover:bg-[#F2F4F7] text-[#0D66D0] text-xs font-semibold rounded-lg transition-colors inline-flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Open Sensei Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden flex flex-col">
                <div className={`${BLUE_HEADER_BAR} px-5 py-3.5 border-b border-[#0E4DA4] flex items-center justify-between`}>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-white" />
                    <span>Sensei AI Propensity Models</span>
                  </h3>
                  <span className="text-xs text-blue-100">Continuous ML Scoring</span>
                </div>

                <div className="p-6 space-y-5 flex-1">
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[#1E2229]">High Churn Risk Cohort</span>
                      <span className="text-[#D7373F] font-mono tabular-nums">
                        {highChurnProfiles.length} Profiles ({profiles.length > 0 ? Math.round((highChurnProfiles.length / profiles.length) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#E1E5EA] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#D7373F] rounded-full transition-all duration-500"
                        style={{ width: `${profiles.length > 0 ? (highChurnProfiles.length / profiles.length) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[#1E2229]">Upsell Propensity Index</span>
                      <span className="text-[#16A34A] font-mono tabular-nums">{avgUpsell}% AVG</span>
                    </div>
                    <div className="w-full h-2 bg-[#E1E5EA] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#16A34A] rounded-full transition-all duration-500"
                        style={{ width: `${avgUpsell}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[#1E2229]">Brand Affinity Composite</span>
                      <span className="text-[#1473E6] font-mono tabular-nums">{avgLoyalty}% AVG</span>
                    </div>
                    <div className="w-full h-2 bg-[#E1E5EA] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1473E6] rounded-full transition-all duration-500"
                        style={{ width: `${avgLoyalty}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden flex flex-col">
                <div className={`${BLUE_HEADER_BAR} px-5 py-3.5 border-b border-[#0E4DA4] flex items-center space-x-2`}>
                  <Zap className="w-4 h-4 text-white" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Next-Best-Action Engine</h3>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                  <ul className="space-y-3 text-xs text-[#334155] leading-relaxed">
                    <li className="pb-2.5 border-b border-[#E8ECEF]">
                      <strong className="text-[#1E2229]">Churn Suppression:</strong> Route {highChurnProfiles.length} high-risk users to VIP retention workflow.
                    </li>
                    <li className="pb-2.5 border-b border-[#E8ECEF]">
                      <strong className="text-[#1E2229]">Cross-Sell:</strong> Push 15% incentive to high-intent cart abandoners via Edge Target.
                    </li>
                    <li>
                      <strong className="text-[#1E2229]">DULE Guardrail:</strong> {systemMetrics.privacyBlockedCount} profile{systemMetrics.privacyBlockedCount === 1 ? '' : 's'} suppressed from ad sync due to consent rules.
                    </li>
                  </ul>

                  <button
                    type="button"
                    onClick={() => setActiveTab('audiences')}
                    className="w-full py-2 px-4 bg-white hover:bg-[#F2F4F7] text-[#1473E6] text-xs font-semibold rounded-lg border border-[#D0D7DE] transition-colors flex items-center justify-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Segment Builder</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LAYER 2D: Activation & Destinations */}
        {selectedTopic === 'activation' && (
          <div className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
            <div className={`${BLUE_HEADER_BAR} px-5 py-3.5 border-b border-[#0E4DA4] flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
              <div>
                <h2 className="text-sm font-bold text-white">Activated Destinations</h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  Streaming connectors with real-time DULE privacy enforcement
                </p>
              </div>
              <div className="flex items-center space-x-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('audiences')}
                  className="px-3.5 py-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-medium rounded-lg border border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Audience
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('destinations')}
                  className="px-3.5 py-1.5 bg-white hover:bg-[#F2F4F7] text-[#0D66D0] text-xs font-semibold rounded-lg transition-colors inline-flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Browse Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {destinations.length === 0 ? (
                <div className="border border-dashed border-[#D0D7DE] rounded-xl p-10 text-center bg-[#F9FAFB] space-y-3">
                  <p className="text-sm font-semibold text-[#1E2229]">No Destinations Connected Yet</p>
                  <p className="text-xs text-[#596780] max-w-md mx-auto">
                    Explore 18+ ad, CRM, personalization, and cloud warehouse destinations to activate real-time segments.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('destinations')}
                    className="px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Explore Destinations
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {destinations.slice(0, 8).map((dest) => (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => setActiveTab('destinations')}
                      className="border border-[#E1E5EA] rounded-xl p-4 flex flex-col items-start text-left space-y-2.5 hover:bg-[#F9FAFB] hover:border-[#1473E6] transition-all cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[#EBF3FC] text-[#1473E6] flex items-center justify-center font-bold text-xs">
                        {dest.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="w-full">
                        <p className="text-sm font-semibold text-[#1E2229] truncate">{dest.name}</p>
                        <p className="text-xs text-[#596780] mt-0.5 tabular-nums">
                          {dest.totalSynced.toLocaleString()} synced · {dest.syncFrequency}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-[#E8ECEF] flex flex-wrap items-center justify-between gap-2 text-xs text-[#596780]">
                <div className="flex items-center space-x-3 font-mono tabular-nums">
                  <span>Sync Frequency: <strong className="text-[#1E2229]">Streaming</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>Edge Latency: <strong className="text-[#1E2229]">180ms</strong></span>
                </div>
                <div className="flex items-center space-x-1.5 font-semibold text-[#1473E6]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>DULE Policy Enforced</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
