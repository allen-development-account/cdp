import React from 'react';
import { useCDP } from '../../context/CDPContext';
import {
  Home,
  LayoutDashboard,
  Database,
  Plug,
  Users,
  GitMerge,
  Layers,
  Cpu,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Bot,
  LifeBuoy,
  Award,
  Compass,
  ShoppingBag,
  Receipt
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    resetToDefaults,
    schemas,
    datasets,
    destinations,
    ingestionSources,
    audiences,
    anomalies,
    isDemoMode,
    isSidebarCollapsed,
    toggleSidebar,
    openGuidedOverview,
    clearGuidedReturn
  } = useCDP();

  const navigateFromSidebar = (tab: string) => {
    clearGuidedReturn();
    setActiveTab(tab);
  };

  const isSchemasActive =
    activeTab === 'schemas' ||
    activeTab === 'create_schema' ||
    activeTab === 'schema_editor';

  const isDataManagementActive =
    activeTab === 'hub_data_management' ||
    activeTab === 'datasets' ||
    activeTab === 'create_dataset' ||
    activeTab === 'bring_in_dataset' ||
    activeTab === 'ingestion' ||
    activeTab === 'ecommerce_store' ||
    activeTab === 'databricks_warehouse' ||
    activeTab === 'xdm_tester' ||
    activeTab === 'federated_composition';

  const isConnectionsActive =
    activeTab === 'hub_connections' ||
    activeTab === 'sources' ||
    activeTab === 'destinations' ||
    activeTab === 'connectors_sources' ||
    activeTab === 'connectors_destinations' ||
    activeTab === 'connectors';

  const isCustomersActive =
    activeTab === 'hub_customers' ||
    activeTab === 'profiles' ||
    activeTab === 'audiences' ||
    activeTab === 'audience_overlap' ||
    activeTab === 'b2b_accounts';

  const isDataScienceActive =
    activeTab === 'hub_data_science' ||
    activeTab === 'data_distiller' ||
    activeTab === 'calc_attributes' ||
    activeTab === 'ai_models' ||
    activeTab === 'edge_simulator';

  const isGovernanceActive =
    activeTab === 'hub_governance' ||
    activeTab === 'governance' ||
    activeTab === 'privacy_service' ||
    activeTab === 'audit_logs';

  const isIntelligenceActive =
    activeTab === 'hub_intelligence' ||
    activeTab === 'agentic_studio' ||
    activeTab === 'journeys';

  interface SidebarItem {
    id: string;
    domId?: string;
    label: string;
    title: string;
    icon: React.ReactNode;
    isActive: boolean;
    onClick: () => void;
    count?: number;
    badge?: string;
    badgeTone?: 'blue' | 'emerald' | 'slate';
    showChevron?: boolean;
    dotWhenCollapsed?: boolean;
  }

  interface SidebarGroup {
    id: string;
    label: string;
    items: SidebarItem[];
  }

  const alertCount = anomalies ? anomalies.filter(a => a.status === 'Active').length : 0;

  const sidebarGroups: SidebarGroup[] = [
    {
      id: 'overview',
      label: 'OVERVIEW',
      items: [
        {
          id: 'home',
          label: 'Home',
          title: 'Home',
          icon: <Home className="w-4 h-4" />,
          isActive: activeTab === 'home',
          onClick: () => navigateFromSidebar('home'),
          showChevron: true
        },
        {
          id: 'dashboard',
          domId: 'sidebar-nav-overview-metrics',
          label: 'Metrics',
          title: 'Metrics (Live Telemetry)',
          icon: <LayoutDashboard className="w-4 h-4" />,
          isActive: activeTab === 'dashboard',
          onClick: () => navigateFromSidebar('dashboard')
        }
      ]
    },
    {
      id: 'build',
      label: 'BUILD',
      items: [
        {
          id: 'hub_data_management',
          label: 'Data Management',
          title: `Data Management [${datasets?.length || 0}]`,
          icon: <Database className="w-4 h-4" />,
          isActive: isDataManagementActive,
          onClick: () => navigateFromSidebar('hub_data_management'),
          showChevron: true,
          dotWhenCollapsed: (datasets?.length || 0) > 0
        },
        {
          id: 'schemas',
          label: 'Create Schemas',
          title: `Create Schemas [${schemas?.length || 0}]`,
          icon: <Layers className="w-4 h-4" />,
          isActive: isSchemasActive,
          onClick: () => navigateFromSidebar('schemas'),
          showChevron: true,
          dotWhenCollapsed: (schemas?.length || 0) > 0
        },
        {
          id: 'hub_connections',
          label: 'Connections',
          title: `Connections [${(ingestionSources?.length || 0) + (destinations?.length || 0)}]`,
          icon: <Plug className="w-4 h-4" />,
          isActive: isConnectionsActive,
          onClick: () => navigateFromSidebar('hub_connections'),
          showChevron: true,
          dotWhenCollapsed: (ingestionSources?.length || 0) + (destinations?.length || 0) > 0
        },
        {
          id: 'databricks_warehouse',
          domId: 'sidebar-nav-databricks',
          label: 'Databricks Delta',
          title: 'Databricks Unity Catalog & Delta Lakehouse',
          icon: <Database className="w-4 h-4" />,
          isActive: activeTab === 'databricks_warehouse',
          onClick: () => navigateFromSidebar('databricks_warehouse')
        },
        {
          id: 'identities',
          label: 'Identity Graph',
          title: 'Identity Graph',
          icon: <GitMerge className="w-4 h-4" />,
          isActive: activeTab === 'identities',
          onClick: () => navigateFromSidebar('identities'),
          showChevron: true,
          dotWhenCollapsed: true
        }
      ]
    },
    {
      id: 'govern',
      label: 'GOVERN',
      items: [
        {
          id: 'hub_governance',
          label: 'Privacy & Governance',
          title: 'Privacy & Governance (DULE)',
          icon: <ShieldCheck className="w-4 h-4" />,
          isActive: isGovernanceActive,
          onClick: () => navigateFromSidebar('hub_governance'),
          showChevron: true,
          dotWhenCollapsed: true
        }
      ]
    },
    {
      id: 'analyze',
      label: 'ANALYZE',
      items: [
        {
          id: 'hub_data_science',
          label: 'Data Science & Query',
          title: 'Data Science & Query (SQL & ML)',
          icon: <Cpu className="w-4 h-4" />,
          isActive: isDataScienceActive,
          onClick: () => navigateFromSidebar('hub_data_science'),
          showChevron: true,
          dotWhenCollapsed: true
        },
        {
          id: 'hub_intelligence',
          label: 'Intelligence Services',
          title: `Intelligence Services (${alertCount > 0 ? `${alertCount} Alert` : 'GenAI'})`,
          icon: <Sparkles className="w-4 h-4" />,
          isActive: isIntelligenceActive,
          onClick: () => navigateFromSidebar('hub_intelligence'),
          showChevron: true,
          dotWhenCollapsed: true
        }
      ]
    },
    {
      id: 'transact',
      label: 'TRANSACT',
      items: [
        {
          id: 'hub_customers',
          label: 'Customers',
          title: `Customers [${audiences.length}]`,
          icon: <Users className="w-4 h-4" />,
          isActive: isCustomersActive,
          onClick: () => navigateFromSidebar('hub_customers'),
          showChevron: true,
          dotWhenCollapsed: audiences.length > 0
        },
        {
          id: 'ecommerce_store',
          domId: 'sidebar-nav-ecommerce-store',
          label: 'Live Storefront',
          title: 'Live E-Commerce Storefront (Real-Time Web SDK Stream)',
          icon: <ShoppingBag className="w-4 h-4" />,
          isActive: activeTab === 'ecommerce_store',
          onClick: () => navigateFromSidebar('ecommerce_store')
        },
        {
          id: 'pact',
          domId: 'sidebar-nav-pact',
          label: 'PACT',
          title: 'PACT — Programmatic Advertising Cost Transparency',
          icon: <Receipt className="w-4 h-4" />,
          isActive: activeTab === 'pact',
          onClick: () => navigateFromSidebar('pact'),
          showChevron: true
        }
      ]
    },
    {
      id: 'support',
      label: 'SUPPORT',
      items: [
        {
          id: 'get_started',
          domId: 'sidebar-nav-get-started',
          label: 'Get Started (Guided Steps)',
          title: 'Get Started (Guided Steps)',
          icon: <Compass className="w-4 h-4" />,
          isActive: activeTab === 'get_started',
          onClick: openGuidedOverview,
          showChevron: true
        },
        {
          id: 'ai_support',
          domId: 'sidebar-nav-ai-support',
          label: 'Realtime CDP AI Support',
          title: 'Realtime CDP AI Support (Screenshot & Query Troubleshooting)',
          icon: <Bot className="w-4 h-4" />,
          isActive: activeTab === 'ai_support',
          onClick: () => navigateFromSidebar('ai_support'),
          showChevron: true,
          dotWhenCollapsed: true
        },
        {
          id: 'why_excelr8',
          domId: 'sidebar-nav-why-xlr8',
          label: 'Why Choose Realtime CDP?',
          title: 'Why Choose Realtime CDP? (vs Adobe RT-CDP)',
          icon: <Award className="w-4 h-4" />,
          isActive: activeTab === 'why_excelr8',
          onClick: () => navigateFromSidebar('why_excelr8'),
          showChevron: true,
          dotWhenCollapsed: true
        }
      ]
    }
  ];

  return (
    <aside
      className={`${
        isSidebarCollapsed ? 'w-16' : 'w-[264px]'
      } bg-gradient-to-b from-[#0F172A] via-[#131F35] to-[#0A1120] flex flex-col h-full border-r border-slate-800/90 shrink-0 select-none text-slate-200 transition-all duration-200 ease-in-out shadow-xl`}
      id="platform-sidebar-root"
    >
      {/* Real-Time Processing Status Header & Panel Toggle */}
      {isSidebarCollapsed ? (
        <div className="py-2.5 bg-[#0B111E]/60 border-b border-slate-800/80 flex flex-col items-center justify-center min-h-[41px] relative">
          <button
            onClick={toggleSidebar}
            title="Expand sidebar panel"
            aria-label="Expand sidebar panel"
            className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 active:bg-white/15 transition-colors flex items-center justify-center cursor-pointer"
            id="sidebar-toggle-btn"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_6px_rgba(56,189,248,0.8)] absolute top-1.5 right-2" title="Pipeline Active" />
        </div>
      ) : (
        <div className="px-3 py-2 bg-[#0B111E]/60 border-b border-slate-800/80 flex items-center justify-between text-xs min-h-[41px]">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.75)]" />
            <span className="text-[11px] font-semibold text-slate-200">Pipeline Active</span>
          </div>
          <button
            onClick={toggleSidebar}
            title="Collapse sidebar panel"
            aria-label="Collapse sidebar panel"
            className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10 active:bg-white/15 transition-colors flex items-center justify-center cursor-pointer"
            id="sidebar-toggle-btn"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Grouped Navigation List */}
      <nav className={`flex-1 ${isSidebarCollapsed ? 'px-1.5' : 'px-2.5'} py-3 space-y-3.5 overflow-y-auto overflow-x-hidden`}>
        {sidebarGroups.map((group, groupIdx) => (
          <div
            key={group.id}
            className={groupIdx > 0 ? 'pt-2.5 border-t border-slate-800/75' : ''}
          >
            {!isSidebarCollapsed ? (
              <div className="px-2.5 mb-1.5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.1em] text-[#7DD3FC]">
                  {group.label}
                </span>
              </div>
            ) : (
              groupIdx === 0 && (
                <div className="mb-1.5 mx-auto w-6 h-0.5 rounded-full bg-slate-700/80" title={group.label} />
              )
            )}

            <div className="space-y-0.5">
              {group.items.map((item) => {
                const badgeClass = item.isActive
                  ? 'bg-[#1473E6]/35 text-sky-200 border-sky-400/35'
                  : item.badgeTone === 'emerald'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                  : item.badgeTone === 'blue'
                  ? 'bg-[#1473E6]/25 text-sky-200 border-sky-400/30'
                  : 'bg-slate-800/90 text-slate-300 border-slate-700/70';

                return (
                  <button
                    key={item.id}
                    id={item.domId}
                    type="button"
                    onClick={item.onClick}
                    title={item.title}
                    className={`w-full flex items-center ${
                      isSidebarCollapsed ? 'justify-center p-2' : 'justify-between px-2.5 py-1.5'
                    } rounded-lg transition-all text-left relative group cursor-pointer ${
                      item.isActive
                        ? 'bg-gradient-to-r from-[#1473E6]/30 to-[#0D66D0]/15 text-white font-semibold border border-[#38BDF8]/30 shadow-xs'
                        : 'text-slate-300 hover:bg-white/[0.07] hover:text-white font-normal border border-transparent'
                    }`}
                  >
                    {item.isActive && (
                      <div className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-gradient-to-b from-[#38BDF8] to-[#1473E6] rounded-r" />
                    )}

                    <div className={`flex items-center min-w-0 ${isSidebarCollapsed ? '' : 'space-x-2.5'}`}>
                      <div className={`shrink-0 ${item.isActive ? 'text-[#38BDF8]' : 'text-[#60A5FA]/80 group-hover:text-[#38BDF8]'}`}>
                        {item.icon}
                      </div>
                      {!isSidebarCollapsed && (
                        <span className="text-xs tracking-tight truncate">{item.label}</span>
                      )}
                    </div>

                    {!isSidebarCollapsed && (
                      <div className="flex items-center space-x-1 shrink-0 ml-1.5">
                        {item.badge && (
                          <span className={`text-[9px] font-semibold px-1.5 py-0.2 rounded border whitespace-nowrap ${badgeClass}`}>
                            {item.badge}
                          </span>
                        )}
                        {item.count !== undefined && (
                          <span className={`text-[10px] font-mono font-medium px-1.5 py-0.2 rounded border ${
                            item.isActive
                              ? 'bg-[#1473E6]/35 text-sky-200 border-sky-400/35'
                              : 'bg-slate-800/90 text-slate-300 border-slate-700/70'
                          }`}>
                            {item.count}
                          </span>
                        )}
                        {item.showChevron && (
                          <ChevronRight
                            className={`w-3.5 h-3.5 ${
                              item.isActive ? 'text-[#38BDF8]' : 'text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity'
                            }`}
                          />
                        )}
                      </div>
                    )}

                    {isSidebarCollapsed && item.dotWhenCollapsed && (
                      <span
                        className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                          item.isActive ? 'bg-[#38BDF8]' : 'bg-[#60A5FA]/70'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer: Demo Reset Action & Platform Identity */}
      <div className={`border-t border-slate-800/80 bg-[#090E1A]/75 ${isSidebarCollapsed ? 'p-2 flex flex-col items-center space-y-2' : 'p-2.5 space-y-2'}`}>
        <button
          onClick={resetToDefaults}
          className={`${
            isSidebarCollapsed ? 'w-10 h-9 p-0' : 'w-full py-1.5 px-2'
          } flex items-center justify-center space-x-1.5 bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 hover:text-white text-[11px] font-medium rounded-lg border border-slate-700/80 transition-colors shadow-2xs cursor-pointer`}
          title={isDemoMode ? 'Reset demo data to initial state' : 'Reset workspace to clean fresh state'}
          aria-label={isDemoMode ? 'Reset demo engine' : 'Reset clean slate'}
        >
          <RotateCcw className="w-3 h-3 text-[#38BDF8]" />
          {!isSidebarCollapsed && <span>{isDemoMode ? 'Reset Demo Engine' : 'Reset Clean Slate'}</span>}
        </button>

        {!isSidebarCollapsed && (
          <div className="px-2 py-0.5 flex items-center justify-between text-[10px] text-slate-400">
            <span>Realtime CDP</span>
            <span className="font-mono text-slate-300">v4.12.0</span>
          </div>
        )}
      </div>
    </aside>
  );
};

