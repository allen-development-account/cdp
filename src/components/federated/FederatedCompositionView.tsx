import React, { useState } from 'react';
import { useCDP } from '../../context/CDPContext';
import { PageBackButton } from '../common/PageBackButton';
import { BrandIcon } from '../connectors/BrandLogos';
import {
  Server,
  Database,
  Layers,
  Zap,
  Play,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Code,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Send,
  Activity,
  HelpCircle,
  Check
} from 'lucide-react';
import { WarehouseConnection, FederatedComposition, WarehouseType } from '../../types/cdp';

type HubScreen =
  | 'hub_home'
  | 'connect_warehouse'
  | 'build_composition'
  | 'view_compositions'
  | 'sql_and_sync';

const WAREHOUSE_PROVIDERS: {
  type: WarehouseType;
  label: string;
  tagline: string;
  defaultHost: string;
  defaultDb: string;
  defaultSchema: string;
  badgeColor: string;
}[] = [
  {
    type: 'Snowflake',
    label: 'Snowflake Data Cloud',
    tagline: 'Zero-copy SQL pushdown over Iceberg & analytics marts',
    defaultHost: 'xy12345.us-east-1.snowflakecomputing.com',
    defaultDb: 'ENTERPRISE_DW',
    defaultSchema: 'ANALYTICS_MARTS',
    badgeColor: 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]'
  },
  {
    type: 'Databricks',
    label: 'Databricks Unity Catalog',
    tagline: 'Direct Delta Lake & Unity Catalog lakehouse federation',
    defaultHost: 'dbc-9921a-prod.cloud.databricks.com',
    defaultDb: 'UNITY_PROD_CATALOG',
    defaultSchema: 'SILVER_GOLD_MARTS',
    badgeColor: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]'
  },
  {
    type: 'BigQuery',
    label: 'Google BigQuery',
    tagline: 'Serverless BI & GA4 warehouse dataset pushdown',
    defaultHost: 'bigquery.googleapis.com/projects/xlr8-cdp-prod',
    defaultDb: 'GCP_RETAIL_DW',
    defaultSchema: 'CUSTOMER_360',
    badgeColor: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
  },
  {
    type: 'AWS Redshift',
    label: 'AWS Redshift Serverless',
    tagline: 'High-concurrency Redshift workgroup queries',
    defaultHost: 'xlr8-wg.11223344.us-east-1.redshift-serverless.amazonaws.com',
    defaultDb: 'REDSHIFT_PROD',
    defaultSchema: 'PUBLIC',
    badgeColor: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]'
  },
  {
    type: 'Amazon S3',
    label: 'Amazon S3 / Parquet Lake',
    tagline: 'Direct federated query on partitioned Parquet files',
    defaultHost: 's3://xlr8-enterprise-lakehouse/curated/',
    defaultDb: 'S3_DATA_LAKE',
    defaultSchema: 'GOLD',
    badgeColor: 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1]'
  }
];

export const FederatedCompositionView: React.FC = () => {
  const {
    warehouses,
    federatedCompositions,
    addWarehouseConnection,
    deleteWarehouseConnection,
    testWarehouseConnection,
    saveFederatedComposition,
    deleteFederatedComposition,
    executeZeroCopyPushdown,
    destinations,
    audiences,
    runDatabricksSql,
    setActiveTab
  } = useCDP();

  // Top-level step navigation state (pick one option -> focused screen)
  const [screen, setScreen] = useState<HubScreen>('hub_home');
  const [showConceptGuide, setShowConceptGuide] = useState<boolean>(false);

  // Screen 1: Connect Warehouse multi-step state (1: Choose Cloud -> 2: Configure -> 3: Connected)
  const [whStep, setWhStep] = useState<1 | 2 | 3>(1);
  const [newConnType, setNewConnType] = useState<WarehouseType>('Snowflake');
  const [newConnName, setNewConnName] = useState('Snowflake Production Analytics');
  const [newConnHost, setNewConnHost] = useState('xy12345.us-east-1.snowflakecomputing.com');
  const [newConnDb, setNewConnDb] = useState('ENTERPRISE_DW');
  const [newConnSchema, setNewConnSchema] = useState('ANALYTICS_MARTS');
  const [lastConnectedWh, setLastConnectedWh] = useState<WarehouseConnection | null>(null);
  const [testingWarehouseId, setTestingWarehouseId] = useState<string | null>(null);

  // Screen 2: Build Zero-Copy Audience 3-step wizard state
  const [builderStep, setBuilderStep] = useState<1 | 2 | 3>(1);
  const [builderWhId, setBuilderWhId] = useState<string>(warehouses[0]?.id || '');
  const [builderTableName, setBuilderTableName] = useState<string>(
    warehouses[0]?.availableTables[0]?.tableName || ''
  );
  const [builderAudienceId, setBuilderAudienceId] = useState<string>(
    audiences[0]?.id || 'aud_all_profiles'
  );
  const [builderJoinKeyWh, setBuilderJoinKeyWh] = useState<string>('ACCOUNT_ID');
  const [builderJoinKeyCdp, setBuilderJoinKeyCdp] = useState<string>('identifiers.email');
  const [builderMinSpend, setBuilderMinSpend] = useState<string>('5000');
  const [builderName, setBuilderName] = useState<string>('');
  const [builderDesc, setBuilderDesc] = useState<string>('');
  const [builderSchedule, setBuilderSchedule] = useState<FederatedComposition['schedule']>(
    'Continuous Zero-Copy'
  );
  const [builderDestIds, setBuilderDestIds] = useState<string[]>(() =>
    destinations.slice(0, 1).map((d) => d.id)
  );
  const [showSqlPreview, setShowSqlPreview] = useState<boolean>(false);

  // Screen 3: View Compositions & Run Pushdown state
  const [selectedCompositionId, setSelectedCompositionId] = useState<string>(
    federatedCompositions[0]?.id || ''
  );
  const [executingCompositionId, setExecutingCompositionId] = useState<string | null>(null);
  const [executionResult, setExecutionResult] = useState<{
    compositionName: string;
    rowCount: number;
    executionTimeMs: number;
    bytesScanned: string;
    costDollars: number;
  } | null>(null);
  const [showPipelineSql, setShowPipelineSql] = useState<boolean>(false);

  // Screen 4: Direct SQL & Reverse ETL state
  const [sqlSyncMode, setSqlSyncMode] = useState<'sql' | 'reverse_etl'>('sql');
  const [consoleWarehouseId, setConsoleWarehouseId] = useState<string>(
    warehouses[0]?.id || 'databricks_live'
  );
  const [consoleSql, setConsoleSql] = useState<string>(`SELECT
    p.CUSTOMER_CRM_ID,
    p.NET_REVENUE,
    p.PRODUCT_CATEGORY,
    ltv.HISTORICAL_LIFETIME_VALUE
FROM ENTERPRISE_DW.ANALYTICS_MARTS.FACT_HISTORICAL_ORDERS p
JOIN ENTERPRISE_DW.ANALYTICS_MARTS.DIM_CUSTOMER_LTV_MODELS ltv
    ON p.CUSTOMER_CRM_ID = ltv.EMAIL_HASH_SHA256
WHERE ltv.HISTORICAL_LIFETIME_VALUE > 5000
ORDER BY p.NET_REVENUE DESC
LIMIT 50;`);
  const [isConsoleRunning, setIsConsoleRunning] = useState(false);
  const [consoleResult, setConsoleResult] = useState<any[] | null>(null);

  const selectedComposition =
    federatedCompositions.find((c) => c.id === selectedCompositionId) || federatedCompositions[0];

  const activeBuilderWh = warehouses.find((w) => w.id === builderWhId) || warehouses[0];
  const activeBuilderTable =
    activeBuilderWh?.availableTables.find((t) => t.tableName === builderTableName) ||
    activeBuilderWh?.availableTables[0];

  const activeBuilderAudience = audiences.find((a) => a.id === builderAudienceId);

  const openConnectWarehouseFlow = () => {
    setWhStep(1);
    setLastConnectedWh(null);
    setScreen('connect_warehouse');
  };

  const openBuilderFlow = (preselectedWh?: WarehouseConnection) => {
    const targetWh = preselectedWh || warehouses[0];
    if (targetWh) {
      setBuilderWhId(targetWh.id);
      setBuilderTableName(targetWh.availableTables[0]?.tableName || '');
      const joinCol = targetWh.availableTables[0]?.columns.find((c) => c.isJoinKey);
      if (joinCol) setBuilderJoinKeyWh(joinCol.name);
    }
    setBuilderStep(1);
    setShowSqlPreview(false);
    setScreen('build_composition');
  };

  const handleSelectProvider = (provider: (typeof WAREHOUSE_PROVIDERS)[number]) => {
    setNewConnType(provider.type);
    setNewConnName(`${provider.type} Production Analytics`);
    setNewConnHost(provider.defaultHost);
    setNewConnDb(provider.defaultDb);
    setNewConnSchema(provider.defaultSchema);
    setWhStep(2);
  };

  const handleCreateWarehouse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConnName.trim() || !newConnDb.trim()) return;

    const created = addWarehouseConnection({
      name: newConnName.trim(),
      type: newConnType,
      accountOrHost:
        newConnHost.trim() ||
        `${newConnName.toLowerCase().replace(/\s+/g, '')}.enterprise.cloud`,
      database: newConnDb.trim().toUpperCase(),
      schema: newConnSchema.trim().toUpperCase() || 'PUBLIC',
      warehouseSize: 'X-SMALL Auto-Scaling',
      status: 'Connected',
      tablesCount: 6,
      zeroCopyEnabled: true,
      iconName: newConnType.toLowerCase(),
      availableTables: [
        {
          tableName: `${newConnDb.trim().toUpperCase()}_CUSTOMER_ORDERS`,
          rowCount: 750000,
          description:
            'Zero-copy read-only view of historical orders & lifetime spend authorized for pushdown joins.',
          columns: [
            {
              name: 'EMAIL_HASH_SHA256',
              type: 'VARCHAR(64)',
              isJoinKey: true,
              description: 'Deterministic join key matching CDP hashed email'
            },
            {
              name: 'ACCOUNT_ID',
              type: 'VARCHAR(64)',
              isJoinKey: true,
              description: 'Enterprise CRM / Customer Account ID'
            },
            {
              name: 'LIFETIME_REVENUE',
              type: 'NUMERIC(14,2)',
              description: 'Total cumulative net revenue'
            },
            {
              name: 'LAST_ORDER_DATE',
              type: 'TIMESTAMP',
              description: 'Most recent purchase timestamp'
            }
          ]
        }
      ]
    });

    setLastConnectedWh(created);
    setWhStep(3);
  };

  const handleQuickConnectSampleWarehouse = () => {
    const created = addWarehouseConnection({
      name: 'Snowflake Production Analytics',
      type: 'Snowflake',
      accountOrHost: 'xy12345.us-east-1.snowflakecomputing.com',
      database: 'ENTERPRISE_DW',
      schema: 'ANALYTICS_MARTS',
      warehouseSize: 'X-SMALL Auto-Scaling',
      status: 'Connected',
      tablesCount: 6,
      zeroCopyEnabled: true,
      iconName: 'snowflake',
      availableTables: [
        {
          tableName: 'DIM_CUSTOMER_LTV_MODELS',
          rowCount: 840000,
          description: 'Customer lifetime value, margin tier, and historical order totals.',
          columns: [
            {
              name: 'EMAIL_HASH_SHA256',
              type: 'VARCHAR(64)',
              isJoinKey: true,
              description: 'Primary privacy-safe identity join key'
            },
            {
              name: 'HISTORICAL_LIFETIME_VALUE',
              type: 'NUMERIC(12,2)',
              description: 'Cumulative net spend across channels'
            },
            {
              name: 'MARGIN_TIER',
              type: 'VARCHAR(16)',
              description: 'Tier A / Tier B profitability'
            }
          ]
        }
      ]
    });
    setBuilderWhId(created.id);
    setBuilderTableName(created.availableTables[0].tableName);
    setBuilderJoinKeyWh('EMAIL_HASH_SHA256');
  };

  const handleTestConnection = (id: string) => {
    setTestingWarehouseId(id);
    setTimeout(() => {
      testWarehouseConnection(id);
      setTestingWarehouseId(null);
    }, 450);
  };

  const buildGeneratedPushdownSql = () => {
    const db = activeBuilderWh?.database || 'ENTERPRISE_DW';
    const schema = activeBuilderWh?.schema || 'ANALYTICS_MARTS';
    const tbl = activeBuilderTable?.tableName || 'DIM_CUSTOMER_LTV_MODELS';
    const minSpendNum = Number(builderMinSpend) || 0;
    return `SELECT
    p.profile_id,
    p.${builderJoinKeyCdp} AS join_identity,
    wh.LIFETIME_REVENUE
FROM CDP_REALTIME_PROFILES p
JOIN ${db}.${schema}.${tbl} wh
    ON p.${builderJoinKeyCdp} = wh.${builderJoinKeyWh}${
      minSpendNum > 0 ? `\nWHERE wh.LIFETIME_REVENUE >= ${minSpendNum}` : ''
    };`;
  };

  const handleFinishBuilderAndRun = () => {
    if (!activeBuilderWh) return;
    const compName =
      builderName.trim() ||
      `${activeBuilderWh.type}: ${activeBuilderAudience?.name || 'Unified Profiles'} Enrichment`;
    const compDesc =
      builderDesc.trim() ||
      `Zero-copy join between ${activeBuilderTable?.tableName || 'warehouse table'} and live CDP profiles (${builderSchedule}).`;

    const selectedDestNames = destinations
      .filter((d) => builderDestIds.includes(d.id))
      .map((d) => d.name);

    const created = saveFederatedComposition({
      name: compName,
      description: compDesc,
      warehouseId: activeBuilderWh.id,
      warehouseName: activeBuilderWh.name,
      warehouseType: activeBuilderWh.type,
      status: 'Active',
      schedule: builderSchedule,
      targetDestinations:
        builderDestIds.length > 0 ? builderDestIds : ['dest_salesforce'],
      pushdownSql: buildGeneratedPushdownSql(),
      nodes: [
        {
          id: 'node_cdp_1',
          type: 'cdp_audience',
          title: `CDP Segment: ${activeBuilderAudience?.name || 'All Unified Profiles'}`,
          description: 'Live customer identities from real-time CDP.',
          config: { audienceId: builderAudienceId },
          outputCount: activeBuilderAudience?.qualifyingProfileCount || 12400,
          status: 'Ready'
        },
        {
          id: 'node_wh_2',
          type: 'warehouse_source',
          title: `${activeBuilderWh.type}: ${activeBuilderTable?.tableName || 'CUSTOMER_TABLE'}`,
          description: `Read-only zero-copy reference from ${activeBuilderWh.name}.`,
          config: {
            warehouseId: activeBuilderWh.id,
            tableName: activeBuilderTable?.tableName
          },
          outputCount: activeBuilderTable?.rowCount || 750000,
          status: 'Ready'
        },
        {
          id: 'node_join_3',
          type: 'join_enrich',
          title: `Zero-Copy Join (${builderJoinKeyCdp} = ${builderJoinKeyWh})`,
          description:
            Number(builderMinSpend) > 0
              ? `Filtered in warehouse for spend >= $${Number(builderMinSpend).toLocaleString()} without moving data.`
              : 'Executed directly inside warehouse compute.',
          config: {
            joinKeyWarehouse: builderJoinKeyWh,
            joinKeyCDP: builderJoinKeyCdp
          },
          outputCount: 4820,
          status: 'Ready'
        },
        {
          id: 'node_dest_4',
          type: 'destination_sync',
          title: `Reverse ETL: ${selectedDestNames.join(', ') || 'Selected Destinations'}`,
          description: `Syncs qualified IDs on schedule (${builderSchedule}).`,
          config: {
            destinationId: builderDestIds[0] || 'dest_salesforce',
            syncCadence: 'Real-time Push'
          },
          outputCount: 4820,
          status: 'Ready'
        }
      ]
    });

    setSelectedCompositionId(created.id);
    setScreen('view_compositions');
    handleExecutePushdown(created);
  };

  const handleExecutePushdown = (comp: FederatedComposition) => {
    setExecutingCompositionId(comp.id);
    setExecutionResult(null);
    setTimeout(() => {
      const res = executeZeroCopyPushdown(comp.id);
      setExecutingCompositionId(null);
      setExecutionResult({
        compositionName: comp.name,
        ...res
      });
    }, 550);
  };

  const handleRunConsoleSql = async () => {
    setIsConsoleRunning(true);
    const selectedWh = warehouses.find((w) => w.id === consoleWarehouseId);
    const isDatabricksTarget =
      consoleWarehouseId === 'databricks_live' ||
      selectedWh?.type === 'Databricks' ||
      /bronze_ecommerce_events|silver_unified_profiles|gold_cart_abandonment_marts|show tables/i.test(
        consoleSql
      );

    if (isDatabricksTarget) {
      try {
        const res = await runDatabricksSql(consoleSql);
        setConsoleResult(res.rows || []);
      } finally {
        setIsConsoleRunning(false);
      }
      return;
    }

    setTimeout(() => {
      setIsConsoleRunning(false);
      setConsoleResult([
        {
          CUSTOMER_CRM_ID: 'CRM_849201',
          NET_REVENUE: 48920.5,
          PRODUCT_CATEGORY: 'Enterprise Suite',
          HISTORICAL_LIFETIME_VALUE: 184500
        },
        {
          CUSTOMER_CRM_ID: 'CRM_193842',
          NET_REVENUE: 34100.0,
          PRODUCT_CATEGORY: 'Cloud Storage Max',
          HISTORICAL_LIFETIME_VALUE: 92400
        },
        {
          CUSTOMER_CRM_ID: 'CRM_572019',
          NET_REVENUE: 28450.0,
          PRODUCT_CATEGORY: 'AI Compute Tokens',
          HISTORICAL_LIFETIME_VALUE: 64200
        },
        {
          CUSTOMER_CRM_ID: 'CRM_902814',
          NET_REVENUE: 19800.75,
          PRODUCT_CATEGORY: 'Security Fabric Pro',
          HISTORICAL_LIFETIME_VALUE: 53100
        }
      ]);
    }, 350);
  };

  const handleExportPushdownCsv = () => {
    if (!consoleResult || !consoleResult.length) return;
    const cols = Object.keys(consoleResult[0]);
    const header = cols.join(',');
    const rows = consoleResult.map((r) =>
      cols.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [header, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `federated_pushdown_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto h-full text-[#2C2C2C]">
      {/* Top Banner: Clean, Focused Header */}
      <div className="bg-gradient-to-r from-[#0A2B60] via-[#0F58B8] to-[#1473E6] text-white rounded-xl border border-[#0E4DA4] shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <PageBackButton
            fallbackTab="hub_data_management"
            fallbackLabel="Data Management"
            className="mt-0.5 shrink-0"
          />
          <div className="w-10 h-10 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center text-white shrink-0 shadow-2xs">
            <Server className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white tracking-tight">
              Federated Audience Composition &amp; Zero-Copy Hub
            </h2>
            <p className="text-xs text-blue-100 mt-1 max-w-2xl leading-relaxed">
              Query and activate audiences straight from your cloud data warehouse without copying tables into CDP storage.
            </p>
          </div>
        </div>

        {screen !== 'hub_home' && (
          <button
            type="button"
            onClick={() => setScreen('hub_home')}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F2F4F7] text-[#0D66D0] text-xs font-semibold px-3.5 py-2 rounded-lg shadow-2xs transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Hub Options</span>
          </button>
        )}
      </div>

      {/* ============================================================
          SCREEN 0: HUB HOME (Plain-English Guide + Pick One Option)
         ============================================================ */}
      {screen === 'hub_home' && (
        <div className="space-y-6">
          {/* Pick One Option (Clean 2x2 Decision Grid) */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#1E2229]">
                Choose what you want to do first
              </h3>
              <p className="text-xs text-[#596780] mt-0.5">
                Pick one task below to walk through it step-by-step without clutter.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Option 1 */}
              <button
                type="button"
                onClick={openConnectWarehouseFlow}
                className="group text-left bg-white hover:bg-[#F8FAFC] border border-[#E1E5EA] hover:border-[#1473E6] rounded-xl p-5 shadow-2xs transition-all flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#EBF3FC] border border-[#BFDBFE] text-[#1473E6] flex items-center justify-center shrink-0">
                    <Database className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#1E2229] group-hover:text-[#1473E6]">
                        1. Connect a Cloud Warehouse
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#334155] border border-[#E2E8F0]">
                        {warehouses.length} connected
                      </span>
                    </div>
                    <p className="text-xs text-[#596780] mt-1 leading-relaxed">
                      Link Snowflake, Databricks, BigQuery, Redshift, or S3 in 2 simple steps so you can query tables in place.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#1473E6] shrink-0 mt-1" />
              </button>

              {/* Option 2 */}
              <button
                type="button"
                onClick={() => openBuilderFlow()}
                className="group text-left bg-white hover:bg-[#F8FAFC] border border-[#E1E5EA] hover:border-[#1473E6] rounded-xl p-5 shadow-2xs transition-all flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#EBF3FC] border border-[#BFDBFE] text-[#1473E6] flex items-center justify-center shrink-0">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#1E2229] group-hover:text-[#1473E6]">
                        2. Build a Zero-Copy Audience (3-Step Wizard)
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]">
                        Recommended
                      </span>
                    </div>
                    <p className="text-xs text-[#596780] mt-1 leading-relaxed">
                      Pick a warehouse table, join it with live CDP profiles, and send the audience to a marketing destination.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#1473E6] shrink-0 mt-1" />
              </button>

              {/* Option 3 */}
              <button
                type="button"
                onClick={() => setScreen('view_compositions')}
                className="group text-left bg-white hover:bg-[#F8FAFC] border border-[#E1E5EA] hover:border-[#1473E6] rounded-xl p-5 shadow-2xs transition-all flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#EBF3FC] border border-[#BFDBFE] text-[#1473E6] flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#1E2229] group-hover:text-[#1473E6]">
                        3. View Saved Compositions &amp; Run Tests
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#334155] border border-[#E2E8F0]">
                        {federatedCompositions.length} active
                      </span>
                    </div>
                    <p className="text-xs text-[#596780] mt-1 leading-relaxed">
                      Inspect how your existing zero-copy audiences are joined and run live pushdown latency tests.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#1473E6] shrink-0 mt-1" />
              </button>

              {/* Option 4 */}
              <button
                type="button"
                onClick={() => setScreen('sql_and_sync')}
                className="group text-left bg-white hover:bg-[#F8FAFC] border border-[#E1E5EA] hover:border-[#1473E6] rounded-xl p-5 shadow-2xs transition-all flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#EBF3FC] border border-[#BFDBFE] text-[#1473E6] flex items-center justify-center shrink-0">
                    <Code className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#1E2229] group-hover:text-[#1473E6]">
                        4. Direct SQL Pushdown &amp; Reverse ETL
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#334155] border border-[#E2E8F0]">
                        {destinations.length} destinations
                      </span>
                    </div>
                    <p className="text-xs text-[#596780] mt-1 leading-relaxed">
                      Run an ad-hoc zero-copy SQL query against Databricks/warehouses or review Reverse ETL sync destinations.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#1473E6] shrink-0 mt-1" />
              </button>
            </div>
          </div>

          {/* Plain-English Guide (Collapsed Accordion by Default) */}
          <div className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
            <button
              type="button"
              aria-expanded={showConceptGuide}
              onClick={() => setShowConceptGuide((prev) => !prev)}
              className={`w-full px-5 py-3.5 bg-[#F8FAFC] flex items-center justify-between text-left hover:bg-[#F1F5F9] transition-colors cursor-pointer ${
                showConceptGuide ? 'border-b border-[#E1E5EA]' : ''
              }`}
            >
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-4 h-4 text-[#1473E6] shrink-0" />
                <div>
                  <span className="text-xs font-bold text-[#1E2229]">
                    What are Federated Audience Composition &amp; the Zero-Copy Hub?
                  </span>
                  <span className="text-[11px] text-[#596780] ml-2 hidden sm:inline">
                    (Plain-English 3-Step Overview)
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#596780] transition-transform ${
                  showConceptGuide ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showConceptGuide && (
              <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#1473E6] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <h3 className="text-xs font-bold text-[#1E2229]">
                      Zero-Copy Hub (No Data Duplication)
                    </h3>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Instead of copying millions of rows from Snowflake, Databricks, or BigQuery into the CDP, your tables stay where they already live—saving ETL pipelines and storage fees.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#0F58B8] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <h3 className="text-xs font-bold text-[#1E2229]">
                      Federated Audience Composition
                    </h3>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    You combine live CDP customer profiles (web behavior, identity graph) with warehouse tables (order history, LTV, margin) using a shared key like hashed email or CRM ID.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#0A3D82] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      3
                    </span>
                    <h3 className="text-xs font-bold text-[#1E2229]">
                      Pushdown Query &amp; Reverse ETL
                    </h3>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    The CDP sends the filter query to run inside your warehouse, gets back only the matching audience IDs, and pushes them straight to Salesforce, Meta, Google, or Braze.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================
          SCREEN 1: CONNECT CLOUD WAREHOUSE (Multi-Step Flow)
         ============================================================ */}
      {screen === 'connect_warehouse' && (
        <div className="space-y-6">
          {/* Stepper */}
          <div className="bg-white rounded-xl border border-[#E1E5EA] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {[
                { num: 1, label: 'Choose Cloud' },
                { num: 2, label: 'Credentials & Schema' },
                { num: 3, label: 'Verified & Ready' }
              ].map((s, idx) => (
                <React.Fragment key={s.num}>
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                      whStep === s.num
                        ? 'bg-[#1473E6] text-white'
                        : whStep > s.num
                        ? 'bg-[#DEFBE6] text-[#0E7A36]'
                        : 'bg-[#F1F5F9] text-[#64748B]'
                    }`}
                  >
                    <span className="font-bold">
                      {whStep > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
                    </span>
                    <span>{s.label}</span>
                  </div>
                  {idx < 2 && <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1]" />}
                </React.Fragment>
              ))}
            </div>
            <span className="text-[11px] text-[#596780]">
              Step {whStep} of 3 · Zero-Copy Read Access
            </span>
          </div>

          {/* Step 1: Pick Cloud Provider */}
          {whStep === 1 && (
            <div className="space-y-5">
              <div className="bg-white rounded-xl border border-[#E1E5EA] p-6 shadow-2xs space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-[#1E2229]">
                    Step 1: Which cloud warehouse holds your customer tables?
                  </h3>
                  <p className="text-xs text-[#596780] mt-0.5">
                    Select one platform to configure a read-only zero-copy link.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {WAREHOUSE_PROVIDERS.map((provider) => (
                    <button
                      key={provider.type}
                      type="button"
                      onClick={() => handleSelectProvider(provider)}
                      className="text-left p-4 rounded-xl border border-[#E1E5EA] hover:border-[#1473E6] hover:bg-[#F8FAFC] transition-all flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="space-y-1.5">
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${provider.badgeColor}`}
                        >
                          {provider.type}
                        </span>
                        <p className="text-xs font-bold text-[#1E2229]">{provider.label}</p>
                        <p className="text-[11px] text-[#596780] leading-snug">{provider.tagline}</p>
                      </div>
                      <span className="text-xs font-semibold text-[#1473E6] inline-flex items-center gap-1">
                        <span>Select &amp; Configure</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Existing Connected Warehouses (only shown cleanly if already connected) */}
              {warehouses.length > 0 && (
                <div className="bg-white rounded-xl border border-[#E1E5EA] p-6 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#1E2229]">
                      Already Connected Warehouses ({warehouses.length})
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {warehouses.map((wh) => (
                      <div
                        key={wh.id}
                        className="p-4 rounded-lg border border-[#E1E5EA] bg-[#F8FAFC] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#1E2229] truncate">
                              {wh.name}
                            </span>
                            <span className="text-[10px] font-bold bg-[#E0F2FE] text-[#0369A1] px-1.5 py-0.5 rounded">
                              {wh.type}
                            </span>
                          </div>
                          <p className="text-[11px] font-mono text-[#596780] truncate mt-0.5">
                            {wh.database}.{wh.schema} · {wh.availableTables.length} tables
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleTestConnection(wh.id)}
                            disabled={testingWarehouseId === wh.id}
                            className="text-[11px] font-semibold text-[#1473E6] bg-white hover:bg-[#EBF3FC] border border-[#C5DCFA] px-2.5 py-1 rounded cursor-pointer inline-flex items-center gap-1"
                          >
                            {testingWarehouseId === wh.id ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : (
                              <Activity className="w-3 h-3" />
                            )}
                            <span>{wh.lastPingMs}ms</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteWarehouseConnection(wh.id)}
                            className="p-1.5 text-[#596780] hover:text-red-600 rounded hover:bg-white cursor-pointer"
                            title="Disconnect warehouse"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Configure Connection */}
          {whStep === 2 && (
            <div className="bg-white rounded-xl border border-[#E1E5EA] p-6 shadow-2xs max-w-2xl space-y-5">
              <div>
                <h3 className="text-sm font-bold text-[#1E2229]">
                  Step 2: Configure {newConnType} Zero-Copy Connection
                </h3>
                <p className="text-xs text-[#596780] mt-0.5">
                  Review or customize the database and schema where your customer tables live.
                </p>
              </div>

              <form onSubmit={handleCreateWarehouse} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#1E2229] mb-1">Connection Name</label>
                  <input
                    type="text"
                    value={newConnName}
                    onChange={(e) => setNewConnName(e.target.value)}
                    required
                    className="w-full p-2.5 rounded-lg border border-[#D0D7DE] focus:border-[#1473E6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1E2229] mb-1">Account / Host URL</label>
                  <input
                    type="text"
                    value={newConnHost}
                    onChange={(e) => setNewConnHost(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-[#D0D7DE] font-mono text-[11px] focus:border-[#1473E6] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#1E2229] mb-1">Database</label>
                    <input
                      type="text"
                      value={newConnDb}
                      onChange={(e) => setNewConnDb(e.target.value)}
                      required
                      className="w-full p-2.5 rounded-lg border border-[#D0D7DE] font-mono text-[11px] focus:border-[#1473E6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#1E2229] mb-1">Schema</label>
                    <input
                      type="text"
                      value={newConnSchema}
                      onChange={(e) => setNewConnSchema(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-[#D0D7DE] font-mono text-[11px] focus:border-[#1473E6] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E1E5EA] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setWhStep(1)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D7DE] text-xs font-semibold text-[#1E2229] hover:bg-[#F2F4F7] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold shadow-2xs cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Authenticate Zero-Copy</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Step 3: Connected Confirmation & Next Navigation */}
          {whStep === 3 && lastConnectedWh && (
            <div className="bg-white rounded-xl border border-[#B4F0C3] p-6 shadow-2xs max-w-2xl space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#DEFBE6] text-[#0E7A36] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#1E2229]">
                    {lastConnectedWh.name} Connected (Zero-Copy Active)
                  </h3>
                  <p className="text-xs text-[#596780] mt-0.5">
                    Schema introspected at <span className="font-mono font-semibold">{lastConnectedWh.database}.{lastConnectedWh.schema}</span> with {lastConnectedWh.lastPingMs}ms latency and $0 data transfer.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E1E5EA] space-y-2">
                <span className="text-[10px] font-bold uppercase text-[#596780] block">
                  Ready Table Discovered
                </span>
                <div className="flex items-center justify-between text-xs font-mono font-bold text-[#1473E6]">
                  <span>{lastConnectedWh.availableTables[0]?.tableName}</span>
                  <span className="text-[#1E2229]">
                    {lastConnectedWh.availableTables[0]?.rowCount.toLocaleString()} rows
                  </span>
                </div>
                <p className="text-[11px] text-[#475569]">
                  {lastConnectedWh.availableTables[0]?.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setScreen('hub_home')}
                  className="px-3.5 py-2 rounded-lg border border-[#D0D7DE] text-xs font-semibold text-[#1E2229] hover:bg-[#F2F4F7] cursor-pointer"
                >
                  Back to Hub Options
                </button>
                <button
                  type="button"
                  onClick={() => openBuilderFlow(lastConnectedWh)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold shadow-2xs cursor-pointer"
                >
                  <span>Next: Build a Zero-Copy Audience with This Warehouse</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          SCREEN 2: 3-STEP ZERO-COPY AUDIENCE BUILDER
         ============================================================ */}
      {screen === 'build_composition' && (
        <div className="space-y-6">
          {/* Stepper */}
          <div className="bg-white rounded-xl border border-[#E1E5EA] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {[
                { num: 1, label: 'Pick Sources' },
                { num: 2, label: 'Join & Filter' },
                { num: 3, label: 'Destination & Run' }
              ].map((s, idx) => (
                <React.Fragment key={s.num}>
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                      builderStep === s.num
                        ? 'bg-[#1473E6] text-white'
                        : builderStep > s.num
                        ? 'bg-[#DEFBE6] text-[#0E7A36]'
                        : 'bg-[#F1F5F9] text-[#64748B]'
                    }`}
                  >
                    <span className="font-bold">
                      {builderStep > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
                    </span>
                    <span>{s.label}</span>
                  </div>
                  {idx < 2 && <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1]" />}
                </React.Fragment>
              ))}
            </div>
            <span className="text-[11px] text-[#596780]">
              Step {builderStep} of 3 · Guided Audience Builder
            </span>
          </div>

          {/* Step 1: Pick Warehouse Table & CDP Segment */}
          {builderStep === 1 && (
            <div className="bg-white rounded-xl border border-[#E1E5EA] p-6 shadow-2xs space-y-5">
              <div>
                <h3 className="text-sm font-bold text-[#1E2229]">
                  Step 1: Choose which warehouse table and CDP audience to combine
                </h3>
                <p className="text-xs text-[#596780] mt-0.5">
                  Your warehouse data stays in place; we only match customer IDs against your real-time CDP profiles.
                </p>
              </div>

              {warehouses.length === 0 ? (
                <div className="p-5 rounded-xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] space-y-3">
                  <p className="text-xs font-bold text-[#1E2229]">
                    No Cloud Data Warehouse is connected yet
                  </p>
                  <p className="text-xs text-[#596780]">
                    You need at least one linked warehouse table to run a zero-copy join. Connect your own warehouse or link a ready-to-test Snowflake sample right away.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleQuickConnectSampleWarehouse}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Quick-Link Sample Snowflake Warehouse</span>
                    </button>
                    <button
                      type="button"
                      onClick={openConnectWarehouseFlow}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#D0D7DE] hover:bg-[#F2F4F7] text-xs font-semibold text-[#1E2229] cursor-pointer"
                    >
                      <Database className="w-3.5 h-3.5 text-[#1473E6]" />
                      <span>Configure Custom Warehouse</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E1E5EA] space-y-3">
                    <span className="text-[11px] font-bold uppercase text-[#1473E6] block">
                      1A. Cloud Warehouse &amp; Table
                    </span>
                    <div>
                      <label className="block font-semibold text-[#1E2229] mb-1">Warehouse</label>
                      <select
                        value={activeBuilderWh?.id || ''}
                        onChange={(e) => {
                          const nextWh = warehouses.find((w) => w.id === e.target.value);
                          setBuilderWhId(e.target.value);
                          setBuilderTableName(nextWh?.availableTables[0]?.tableName || '');
                        }}
                        className="w-full p-2.5 rounded-lg bg-white border border-[#D0D7DE] font-semibold text-[#1E2229]"
                      >
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name} ({w.type})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#1E2229] mb-1">Table / View</label>
                      <select
                        value={activeBuilderTable?.tableName || ''}
                        onChange={(e) => setBuilderTableName(e.target.value)}
                        className="w-full p-2.5 rounded-lg bg-white border border-[#D0D7DE] font-mono text-[11px] text-[#1E2229]"
                      >
                        {activeBuilderWh?.availableTables.map((t) => (
                          <option key={t.tableName} value={t.tableName}>
                            {t.tableName} ({t.rowCount.toLocaleString()} rows)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E1E5EA] space-y-3">
                    <span className="text-[11px] font-bold uppercase text-[#0F58B8] block">
                      1B. Live CDP Audience to Enrich
                    </span>
                    <div>
                      <label className="block font-semibold text-[#1E2229] mb-1">
                        Real-Time CDP Segment
                      </label>
                      <select
                        value={builderAudienceId}
                        onChange={(e) => setBuilderAudienceId(e.target.value)}
                        className="w-full p-2.5 rounded-lg bg-white border border-[#D0D7DE] font-semibold text-[#1E2229]"
                      >
                        <option value="aud_all_profiles">All Unified Real-Time Profiles</option>
                        {audiences.map((aud) => (
                          <option key={aud.id} value={aud.id}>
                            {aud.name} ({aud.qualifyingProfileCount.toLocaleString()} profiles)
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-[11px] text-[#596780] leading-relaxed">
                      We will match identities from this real-time segment against the selected warehouse table without ingesting raw rows.
                    </p>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#E1E5EA] flex items-center justify-end">
                <button
                  type="button"
                  disabled={!activeBuilderWh}
                  onClick={() => setBuilderStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  <span>Next: Set Join Key &amp; Filter</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Join Key, Filter & Schedule */}
          {builderStep === 2 && (
            <div className="bg-white rounded-xl border border-[#E1E5EA] p-6 shadow-2xs space-y-5">
              <div>
                <h3 className="text-sm font-bold text-[#1E2229]">
                  Step 2: How should we match &amp; filter the profiles?
                </h3>
                <p className="text-xs text-[#596780] mt-0.5">
                  Pick the matching identity key, an optional warehouse threshold, and how often to refresh.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#1E2229] mb-1">
                    Composition Name
                  </label>
                  <input
                    type="text"
                    placeholder={`e.g. ${activeBuilderWh?.type || 'Warehouse'} High-Value Buyers`}
                    value={builderName}
                    onChange={(e) => setBuilderName(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-[#D0D7DE] focus:border-[#1473E6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1E2229] mb-1">
                    Refresh Schedule
                  </label>
                  <select
                    value={builderSchedule}
                    onChange={(e) => setBuilderSchedule(e.target.value as any)}
                    className="w-full p-2.5 rounded-lg border border-[#D0D7DE] bg-white"
                  >
                    <option value="Continuous Zero-Copy">Continuous Zero-Copy (Sub-minute)</option>
                    <option value="Every 1 Hour">Every 1 Hour</option>
                    <option value="Every 24 Hours">Every 24 Hours</option>
                    <option value="Manual Trigger">Manual Trigger</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#1E2229] mb-1">
                    CDP Identity Key
                  </label>
                  <select
                    value={builderJoinKeyCdp}
                    onChange={(e) => setBuilderJoinKeyCdp(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-[#D0D7DE] bg-white font-mono text-[11px]"
                  >
                    <option value="identifiers.email">identifiers.email (Email / SHA-256)</option>
                    <option value="identifiers.crmId">identifiers.crmId (Enterprise CRM ID)</option>
                    <option value="identifiers.phone">identifiers.phone (E.164 Phone)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#1E2229] mb-1">
                    Matching Warehouse Column
                  </label>
                  <select
                    value={builderJoinKeyWh}
                    onChange={(e) => setBuilderJoinKeyWh(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-[#D0D7DE] bg-white font-mono text-[11px]"
                  >
                    {(activeBuilderTable?.columns || []).map((col) => (
                      <option key={col.name} value={col.name}>
                        {col.name} ({col.type})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#1E2229] mb-1">
                    Minimum Warehouse Revenue Filter (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={builderMinSpend}
                    onChange={(e) => setBuilderMinSpend(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-[#D0D7DE] font-mono focus:border-[#1473E6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1E2229] mb-1">
                    Business Purpose (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. VIP retargeting using verified warehouse LTV"
                    value={builderDesc}
                    onChange={(e) => setBuilderDesc(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-[#D0D7DE] focus:border-[#1473E6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#E1E5EA] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setBuilderStep(1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D7DE] text-xs font-semibold text-[#1E2229] hover:bg-[#F2F4F7] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBuilderStep(3)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold cursor-pointer"
                >
                  <span>Next: Pick Destination &amp; Review</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Pick Destinations & Activate */}
          {builderStep === 3 && (
            <div className="bg-white rounded-xl border border-[#E1E5EA] p-6 shadow-2xs space-y-5">
              <div>
                <h3 className="text-sm font-bold text-[#1E2229]">
                  Step 3: Where should this audience be activated?
                </h3>
                <p className="text-xs text-[#596780] mt-0.5">
                  Select one or more Reverse ETL destinations, review your pipeline summary, and run your zero-copy pushdown.
                </p>
              </div>

              {/* Destination Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {destinations.map((dest) => {
                  const isChecked = builderDestIds.includes(dest.id);
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() =>
                        setBuilderDestIds((prev) =>
                          prev.includes(dest.id)
                            ? prev.filter((x) => x !== dest.id)
                            : [...prev, dest.id]
                        )
                      }
                      className={`p-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        isChecked
                          ? 'bg-[#EBF3FC] border-[#1473E6] ring-1 ring-[#1473E6]'
                          : 'bg-white border-[#E1E5EA] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BrandIcon
                          name={dest.icon || 'advertising_cloud'}
                          className="w-8 h-8 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1E2229] truncate">{dest.name}</p>
                          <p className="text-[10px] text-[#596780] truncate">{dest.category}</p>
                        </div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          isChecked
                            ? 'bg-[#1473E6] border-[#1473E6] text-white'
                            : 'border-[#CBD5E1] bg-white'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Plain-English Summary Flow */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E1E5EA] space-y-2 text-xs">
                <span className="text-[10px] font-bold uppercase text-[#596780] block">
                  Your Zero-Copy Pipeline Summary
                </span>
                <p className="text-[#1E2229] leading-relaxed">
                  Join <strong>{activeBuilderAudience?.name || 'All Unified Profiles'}</strong> with{' '}
                  <strong className="font-mono">{activeBuilderTable?.tableName}</strong> in{' '}
                  <strong>{activeBuilderWh?.name}</strong> on{' '}
                  <span className="font-mono text-[#1473E6]">
                    {builderJoinKeyCdp} = {builderJoinKeyWh}
                  </span>
                  {Number(builderMinSpend) > 0
                    ? ` (filtering spend >= $${Number(builderMinSpend).toLocaleString()})`
                    : ''}
                  , then sync to{' '}
                  <strong>
                    {builderDestIds.length || 1} destination(s)
                  </strong>{' '}
                  ({builderSchedule}).
                </p>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowSqlPreview((prev) => !prev)}
                    className="text-[11px] font-semibold text-[#1473E6] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Code className="w-3.5 h-3.5" />
                    <span>{showSqlPreview ? 'Hide Generated SQL' : 'Preview Generated Pushdown SQL'}</span>
                  </button>
                  {showSqlPreview && (
                    <pre className="mt-2 bg-[#1E1E1E] text-[#E0E0E0] p-3 rounded-lg text-[11px] font-mono overflow-x-auto">
                      {buildGeneratedPushdownSql()}
                    </pre>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E1E5EA] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setBuilderStep(2)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D7DE] text-xs font-semibold text-[#1E2229] hover:bg-[#F2F4F7] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleFinishBuilderAndRun}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold shadow-2xs cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Create &amp; Run Zero-Copy Pushdown</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          SCREEN 3: SAVED COMPOSITIONS & PIPELINE TESTER
         ============================================================ */}
      {screen === 'view_compositions' && (
        <div className="space-y-5">
          {federatedCompositions.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#E1E5EA] p-8 text-center space-y-3 shadow-2xs">
              <Layers className="w-8 h-8 text-[#1473E6] mx-auto" />
              <h3 className="text-sm font-bold text-[#1E2229]">
                No Saved Zero-Copy Compositions Yet
              </h3>
              <p className="text-xs text-[#596780] max-w-md mx-auto">
                Start the 3-step guided builder to combine a warehouse table with live CDP profiles—no data copying required.
              </p>
              <button
                type="button"
                onClick={() => openBuilderFlow()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Start 3-Step Audience Builder</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left list */}
              <div className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1E2229]">
                    Saved Compositions ({federatedCompositions.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => openBuilderFlow()}
                    className="text-xs font-semibold text-[#1473E6] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {federatedCompositions.map((comp) => {
                    const isSelected = comp.id === selectedComposition?.id;
                    return (
                      <div
                        key={comp.id}
                        onClick={() => {
                          setSelectedCompositionId(comp.id);
                          setExecutionResult(null);
                        }}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#EBF3FC] border-[#1473E6] shadow-2xs'
                            : 'bg-white border-[#E1E5EA] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-[#1E2229] line-clamp-1">
                            {comp.name}
                          </h4>
                          <span className="text-[10px] font-bold bg-[#F1F5F9] text-[#334155] px-1.5 py-0.5 rounded shrink-0">
                            {comp.warehouseType}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#596780] line-clamp-2 mt-1">
                          {comp.description}
                        </p>
                        <div className="mt-2.5 pt-2 border-t border-[#E1E5EA] flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-[#1E2229]">
                            Est. <strong className="text-[#1473E6] font-mono">{comp.estimatedAudienceSize.toLocaleString()}</strong> profiles
                          </span>
                          <span className="text-[#0369A1] font-semibold">Zero-Copy</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Focused Pipeline */}
              <div className="lg:col-span-8">
                {selectedComposition && (
                  <div className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
                    <div className="bg-gradient-to-r from-[#0A2B60] via-[#0F58B8] to-[#1473E6] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-white">{selectedComposition.name}</h3>
                        <p className="text-xs text-blue-100 mt-0.5">
                          {selectedComposition.schedule} · {selectedComposition.zeroCopyCostSavings}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleExecutePushdown(selectedComposition)}
                          disabled={executingCompositionId === selectedComposition.id}
                          className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F2F4F7] text-[#0D66D0] text-xs font-semibold px-3.5 py-2 rounded-lg shadow-2xs cursor-pointer disabled:opacity-50"
                        >
                          {executingCompositionId === selectedComposition.id ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Testing Pushdown...</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 fill-[#0D66D0]" />
                              <span>Run Pushdown Test</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFederatedComposition(selectedComposition.id)}
                          className="p-2 bg-white/15 hover:bg-white/25 text-white rounded-lg border border-white/25 cursor-pointer"
                          title="Delete composition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="p-5 space-y-4">
                      {executionResult && (
                        <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 text-[#166534]">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>
                              <strong>Pushdown Complete:</strong>{' '}
                              {executionResult.rowCount.toLocaleString()} profiles qualified in{' '}
                              {executionResult.executionTimeMs}ms ({executionResult.bytesScanned} scanned,{' '}
                              <strong>$0.00 ETL fee</strong>)
                            </span>
                          </div>
                        </div>
                      )}

                      {/* 4-Step Pipeline */}
                      <div className="space-y-2">
                        {selectedComposition.nodes.map((node, index) => (
                          <div
                            key={node.id}
                            className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E1E5EA] flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-6 h-6 rounded-full bg-[#1473E6] text-white text-xs font-bold flex items-center justify-center shrink-0">
                                {index + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#1E2229] truncate">
                                  {node.title}
                                </p>
                                <p className="text-[11px] text-[#596780] truncate">
                                  {node.description}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-bold text-[#1473E6] shrink-0">
                              {node.outputCount.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => setShowPipelineSql((prev) => !prev)}
                          className="text-xs font-semibold text-[#1473E6] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Code className="w-3.5 h-3.5" />
                          <span>{showPipelineSql ? 'Hide Pushdown SQL' : 'Inspect Pushdown SQL'}</span>
                        </button>
                        {showPipelineSql && (
                          <pre className="mt-2 bg-[#1E1E1E] text-[#E0E0E0] p-3.5 rounded-lg text-[11px] font-mono overflow-x-auto">
                            {selectedComposition.pushdownSql}
                          </pre>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          SCREEN 4: DIRECT SQL PUSHDOWN & REVERSE ETL
         ============================================================ */}
      {screen === 'sql_and_sync' && (
        <div className="space-y-5">
          {/* Clean 2-option toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSqlSyncMode('sql')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                sqlSyncMode === 'sql'
                  ? 'bg-[#1473E6] text-white border-[#1473E6]'
                  : 'bg-white text-[#1E2229] border-[#D0D7DE] hover:bg-[#F8FAFC]'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Run Direct Zero-Copy SQL</span>
            </button>
            <button
              type="button"
              onClick={() => setSqlSyncMode('reverse_etl')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                sqlSyncMode === 'reverse_etl'
                  ? 'bg-[#1473E6] text-white border-[#1473E6]'
                  : 'bg-white text-[#1E2229] border-[#D0D7DE] hover:bg-[#F8FAFC]'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Reverse ETL Destinations ({destinations.length})</span>
            </button>
          </div>

          {sqlSyncMode === 'sql' && (
            <div className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden">
              <div className="bg-gradient-to-r from-[#0A2B60] via-[#0F58B8] to-[#1473E6] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">Direct Zero-Copy SQL Console</h3>
                  <p className="text-[11px] text-blue-100">
                    Run live SQL queries against Databricks Unity Catalog or a connected warehouse.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={consoleWarehouseId}
                    onChange={(e) => setConsoleWarehouseId(e.target.value)}
                    className="bg-white/15 border border-white/25 text-xs font-semibold px-3 py-1.5 rounded-lg text-white focus:outline-none [&>option]:text-[#1E2229]"
                  >
                    <option value="databricks_live">Databricks Unity Catalog (Live Delta)</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.type})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setActiveTab('databricks_warehouse')}
                    className="bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    Open Databricks Hub
                  </button>
                  <button
                    type="button"
                    onClick={handleRunConsoleSql}
                    disabled={isConsoleRunning}
                    className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F2F4F7] text-[#0D66D0] text-xs font-semibold px-4 py-1.5 rounded-lg shadow-2xs cursor-pointer disabled:opacity-50"
                  >
                    {isConsoleRunning ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-[#0D66D0]" />
                    )}
                    <span>{isConsoleRunning ? 'Running...' : 'Execute SQL'}</span>
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <textarea
                  value={consoleSql}
                  onChange={(e) => setConsoleSql(e.target.value)}
                  rows={7}
                  className="w-full bg-[#1E1E1E] text-[#E0E0E0] font-mono text-xs p-4 rounded-lg border border-[#333333] focus:outline-none focus:border-[#1473E6] leading-relaxed"
                />

                {consoleResult && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1E2229]">
                        Query Returned {consoleResult.length} Records ($0.00 ETL Fee)
                      </span>
                      {consoleResult.length > 0 && (
                        <button
                          type="button"
                          onClick={handleExportPushdownCsv}
                          className="text-xs font-semibold text-[#1473E6] hover:underline cursor-pointer"
                        >
                          Download CSV
                        </button>
                      )}
                    </div>
                    <div className="overflow-x-auto border border-[#E1E5EA] rounded-lg">
                      {consoleResult.length === 0 ? (
                        <div className="p-6 text-center text-xs text-[#596780]">
                          No rows returned for this query.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs font-mono">
                          <thead className="bg-[#F8FAFC] text-[#1E2229] font-semibold border-b border-[#E1E5EA]">
                            <tr>
                              {Object.keys(consoleResult[0]).map((col) => (
                                <th key={col} className="p-2.5 whitespace-nowrap">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E1E5EA]">
                            {consoleResult.map((row, i) => (
                              <tr key={i} className="hover:bg-[#F8FAFC]">
                                {Object.keys(consoleResult[0]).map((col) => (
                                  <td key={col} className="p-2.5 whitespace-nowrap text-[#1E2229]">
                                    {typeof row[col] === 'number'
                                      ? row[col].toLocaleString()
                                      : String(row[col] ?? '')}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {sqlSyncMode === 'reverse_etl' && (
            <div className="bg-white rounded-xl border border-[#E1E5EA] p-5 shadow-2xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#1E2229]">
                  Connected Reverse ETL Destinations
                </h3>
                <p className="text-xs text-[#596780] mt-0.5">
                  Audiences built in the 3-step Zero-Copy Builder sync directly to these active tools.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {destinations.map((dest) => (
                  <div
                    key={dest.id}
                    className="p-4 rounded-xl border border-[#E1E5EA] bg-[#F8FAFC] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BrandIcon
                        name={dest.icon || 'advertising_cloud'}
                        className="w-9 h-9 shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-[#1E2229] truncate">{dest.name}</h4>
                        <span className="text-[11px] text-[#596780]">
                          {dest.category} · {dest.syncFrequency}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD] px-2 py-0.5 rounded shrink-0">
                      Zero-Copy Ready
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
