import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Database,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileUp,
  GitMerge,
  Globe,
  Info,
  KeyRound,
  Layers,
  Link2,
  Plane,
  Plug,
  Radio,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  Workflow,
  X,
  XCircle,
} from 'lucide-react';
import { useCDP } from '../../context/CDPContext';
import { PageBackButton } from '../common/PageBackButton';
import {
  Dataset,
  GoldenSchemaVersionTag,
  IngestionSource,
  SchemaDriftEntry,
  SchemaField,
  SourceMappingContract,
} from '../../types/cdp';
import {
  AdaptedGoldenRow,
  ColumnMappingRule,
  GOLDEN_SCHEMA_CONTRACT,
  GOLDEN_SOURCE_PRESETS,
  GoldenFieldKey,
  GoldenSourcePreset,
  NormalizationTransform,
  adaptRowsToGoldenSchema,
  autoMapColumnsToGolden,
  parseExcelArrayBuffer,
  parseTabularOrJsonInput,
} from '../../utils/goldenSchemaAdapter';
import {
  GOLDEN_CUSTOMER_PROFILE_JSON_SCHEMA_V1,
  GOLDEN_EVENT_PACT_OUTCOME_JSON_SCHEMA_V1,
  GOLDEN_SCHEMA_VERSION,
} from '../../schemas/goldenSchemaV1';

const TRANSFORM_OPTIONS: { value: NormalizationTransform; label: string }[] = [
  { value: 'lowercase_trim', label: 'Lowercase Email' },
  { value: 'e164_phone', label: 'E.164 Phone' },
  { value: 'currency_number', label: 'Currency -> Number' },
  { value: 'integer_number', label: 'Integer Count' },
  { value: 'tier_normalize', label: 'Normalize Tier' },
  { value: 'event_normalize', label: 'Standard Event' },
  { value: 'boolean_flag', label: 'Boolean Flag' },
  { value: 'direct_string', label: 'Direct String' },
];

const DULE_LABEL_OPTIONS: { code: string; title: string }[] = [
  { code: 'I1', title: 'Direct PII (Email / Phone)' },
  { code: 'I2', title: 'Pseudonymous ID (CRM / Cookie)' },
  { code: 'S1', title: 'Geo / Location' },
  { code: 'S3', title: 'Financial / Spend' },
  { code: 'C1', title: 'Direct Marketing Opt-In' },
  { code: 'C2', title: 'Analytics & Profiling' },
  { code: 'C3', title: '3rd-Party Ad Activation' },
  { code: 'C4', title: 'Cross-Device Stitching' },
  { code: 'R1', title: 'GDPR EU Governance' },
  { code: 'R2', title: 'CCPA / CPRA Governance' },
];

const IDENTITY_KEYS: GoldenFieldKey[] = ['email', 'phone', 'crmId', 'cookieId', 'deviceToken'];

interface OnlineIntegrationConfig {
  providers: string[];
  endpointLabel: string;
  endpointPlaceholder: string;
  defaultAuth: NonNullable<IngestionSource['authMethod']>;
  category: NonNullable<IngestionSource['category']>;
}

const ONLINE_INTEGRATION_CATALOG: Record<string, OnlineIntegrationConfig> = {
  shut_down_airline: {
    providers: [
      'Snowflake / Databricks Table Share',
      'Amazon S3 / GCS Archive Bucket',
      'Carrier SFTP Data Pipeline',
      'Legacy PSS Migration REST API',
    ],
    endpointLabel: 'Archive API / Cloud Storage URI',
    endpointPlaceholder: 'https://migration-api.carrier.com/v1/loyalty-records',
    defaultAuth: 'Service Role',
    category: 'Data Warehouses',
  },
  external_store: {
    providers: [
      'Shopify Admin REST API',
      'WooCommerce REST API v3',
      'Magento / Adobe Commerce API',
      'Marketplace Order Webhook',
    ],
    endpointLabel: 'Store Orders / Customers Endpoint',
    endpointPlaceholder: 'https://your-store.myshopify.com/admin/api/2025-01/customers.json',
    defaultAuth: 'OAuth 2.0 Bearer',
    category: 'Commerce & Retail',
  },
  vendor_feed: {
    providers: [
      'Partner Enrichment REST API',
      'Automated Vendor SFTP Sync',
      'LiveRamp / Experian Identity Feed',
      'Snowflake Data Clean Room',
    ],
    endpointLabel: 'Vendor Feed API Endpoint',
    endpointPlaceholder: 'https://api.vendor-enrichment.com/v2/profiles',
    defaultAuth: 'OAuth 2.0 Bearer',
    category: 'Enterprise CRM',
  },
};

const InfoTip: React.FC<{ text: string; align?: 'left' | 'right'; tone?: 'dark' | 'light' }> = ({
  text,
  align = 'left',
  tone = 'dark',
}) => (
  <span className="relative inline-flex items-center group/tip align-middle">
    <Info
      className={`w-3.5 h-3.5 cursor-help shrink-0 ${
        tone === 'light'
          ? 'text-sky-200 hover:text-white'
          : 'text-[#64748B] hover:text-[#1473E6]'
      }`}
      aria-label={text}
    />
    <span
      role="tooltip"
      className={`pointer-events-none invisible opacity-0 group-hover/tip:visible group-hover/tip:opacity-100 transition-opacity duration-150 absolute bottom-full mb-2 ${
        align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2'
      } z-40 w-60 rounded-lg bg-[#0F172A] text-white text-[11px] font-normal leading-snug px-2.5 py-2 shadow-lg border border-slate-700 whitespace-normal`}
    >
      {text}
    </span>
  </span>
);

function getPresetIcon(presetId: string) {
  switch (presetId) {
    case 'ecommerce_sdk':
      return <ShoppingBag className="w-4 h-4 text-[#1473E6]" />;
    case 'apache_kafka':
      return <Workflow className="w-4 h-4 text-[#1473E6]" />;
    case 'offline_pos_excel':
      return <Store className="w-4 h-4 text-[#1473E6]" />;
    case 'shut_down_airline':
      return <Plane className="w-4 h-4 text-[#1473E6]" />;
    case 'external_store':
      return <Building2 className="w-4 h-4 text-[#1473E6]" />;
    case 'vendor_feed':
      return <Database className="w-4 h-4 text-[#1473E6]" />;
    default:
      return <FileSpreadsheet className="w-4 h-4 text-[#1473E6]" />;
  }
}

export const GoldenSchemaPageView: React.FC = () => {
  const {
    schemas,
    streamEvents,
    createSchema,
    createDataset,
    addSource,
    ingestGoldenBatch,
    profiles,
    setActiveTab,
    addAuditLog,
    goldenHealth,
    schemaEvolution,
    refreshSchemaContracts,
    promoteSchemaVersion,
    registerSchemaAlias,
    registerTopicSchema,
  } = useCDP();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Spec modal (keeps main screen uncluttered)
  const [showSpecModal, setShowSpecModal] = useState<boolean>(false);
  const [specModalTab, setSpecModalTab] = useState<'profile' | 'event' | 'evolution' | 'json_schema'>('profile');
  const [copiedSpecJson, setCopiedSpecJson] = useState<boolean>(false);
  const [contractFilterGroup, setContractFilterGroup] = useState<
    'All' | 'Identity Spine' | 'Person & Location' | 'Behavior & Spend' | 'Consent & Privacy'
  >('All');

  // Schema evolution / alias / topic quick forms (inside Spec Modal)
  const [promoteVersionTarget, setPromoteVersionTarget] = useState<GoldenSchemaVersionTag>('v2');
  const [promoteFieldName, setPromoteFieldName] = useState<string>('');
  const [promoteFieldType, setPromoteFieldType] = useState<'string' | 'number' | 'boolean' | 'date' | 'object'>('string');
  const [promoteFieldDesc, setPromoteFieldDesc] = useState<string>('');
  const [evolutionFeedback, setEvolutionFeedback] = useState<string>('');
  const [isEvolvingSchema, setIsEvolvingSchema] = useState<boolean>(false);

  const [newAliasName, setNewAliasName] = useState<string>('');
  const [newAliasCanonical, setNewAliasCanonical] = useState<string>('date_of_birth');
  const [newAliasReplayDlq, setNewAliasReplayDlq] = useState<boolean>(true);

  const [newTopicEventType, setNewTopicEventType] = useState<string>('');
  const [newTopicName, setNewTopicName] = useState<string>('cdp.behavioral.events');
  const [newTopicVerifiedPact, setNewTopicVerifiedPact] = useState<boolean>(false);

  // 5-step wizard state
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Step 1: Source type
  const [selectedPreset, setSelectedPreset] = useState<GoldenSourcePreset>(GOLDEN_SOURCE_PRESETS[0]);

  // Step 2 mode flags
  const isOfflineExcel = selectedPreset.id === 'offline_pos_excel';
  const isWebSdk = selectedPreset.id === 'ecommerce_sdk';
  const isKafkaSource = selectedPreset.id === 'apache_kafka';
  const onlineConfig = ONLINE_INTEGRATION_CATALOG[selectedPreset.id];
  const isOnlineApiConnector = !isWebSdk && !isKafkaSource && Boolean(onlineConfig);

  // Unified collapsible Data Preview & Raw Payload accordion (collapsed by default)
  const [isPayloadAccordionOpen, setIsPayloadAccordionOpen] = useState<boolean>(false);
  const [inspectViewMode, setInspectViewMode] = useState<'table' | 'raw'>('table');

  // Client-Side E-Commerce Web SDK 3-step setup state
  const [sdkSetupStep, setSdkSetupStep] = useState<1 | 2 | 3>(1);
  const [sdkSiteName, setSdkSiteName] = useState<string>('');
  const [sdkSiteDomain, setSdkSiteDomain] = useState<string>('');
  const [sdkDatastreamId, setSdkDatastreamId] = useState<string>('ds_ecom_web_01');
  const isStorefrontNameComplete = sdkSiteName.trim().length > 0;
  const isStorefrontUrlComplete = (() => {
    const raw = sdkSiteDomain.trim();
    if (!raw) return false;
    try {
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const parsed = new URL(normalized);
      return Boolean(parsed.hostname && (parsed.hostname.includes('.') || parsed.hostname === 'localhost'));
    } catch {
      return false;
    }
  })();
  const isWebSdkStep1Valid = isStorefrontNameComplete && isStorefrontUrlComplete;
  const [copiedUnifiedSdk, setCopiedUnifiedSdk] = useState<boolean>(false);
  const [sdkVerifySinceMs, setSdkVerifySinceMs] = useState<number>(() => Date.now());
  const [sdkVerifyState, setSdkVerifyState] = useState<{
    checking: boolean;
    verified: boolean;
    scriptDetected: boolean;
    edgeActive: boolean;
    liveEventReceived: boolean;
    message: string;
  }>({
    checking: false,
    verified: false,
    scriptDetected: false,
    edgeActive: false,
    liveEventReceived: false,
    message: '',
  });
  const [isSendingSdkBeacon, setIsSendingSdkBeacon] = useState<boolean>(false);

  // Apache Kafka 3-step setup state
  const [kafkaSetupStep, setKafkaSetupStep] = useState<1 | 2 | 3>(1);
  const [kafkaBrokers, setKafkaBrokers] = useState<string>('xlr8-kafka-edge:9092');
  const [kafkaProtocol, setKafkaProtocol] = useState<'PLAINTEXT' | 'SASL_SSL' | 'SSL'>('PLAINTEXT');
  const [kafkaSaslMechanism, setKafkaSaslMechanism] = useState<'PLAIN' | 'SCRAM-SHA-256' | 'SCRAM-SHA-512'>('PLAIN');
  const [kafkaApiKey, setKafkaApiKey] = useState<string>('');
  const [kafkaApiSecret, setKafkaApiSecret] = useState<string>('');
  const [kafkaTopic, setKafkaTopic] = useState<string>('cdp.events.raw');
  const [kafkaPartitions, setKafkaPartitions] = useState<number>(6);
  const [kafkaConsumerGroup, setKafkaConsumerGroup] = useState<string>('xlr8-golden-schema-cg');
  const [kafkaOffsetReset, setKafkaOffsetReset] = useState<'earliest' | 'latest'>('earliest');
  const [kafkaBusy, setKafkaBusy] = useState<boolean>(false);
  const [kafkaError, setKafkaError] = useState<string>('');
  const [kafkaStatus, setKafkaStatus] = useState<{
    connected: boolean;
    topicBound: boolean;
    mode: string;
    latencyMs: number;
    detail: string;
    consumerLag: number;
    partitionsRead: number[];
    topics: Array<{ name: string; partitions: number; totalMessages: number }>;
  }>({
    connected: false,
    topicBound: false,
    mode: 'embedded_edge',
    latencyMs: 0,
    detail: '',
    consumerLag: 0,
    partitionsRead: [],
    topics: [
      { name: 'cdp.events.raw', partitions: 6, totalMessages: 0 },
      { name: 'cdp.ecommerce.orders', partitions: 6, totalMessages: 0 },
      { name: 'cdp.identity.updates', partitions: 4, totalMessages: 0 },
    ],
  });

  // Server/API Online Integration state (Store API, Vendor Feed, Carrier Archive)
  const [selectedProvider, setSelectedProvider] = useState<string>(
    ONLINE_INTEGRATION_CATALOG.external_store.providers[0]
  );
  const [endpointUrl, setEndpointUrl] = useState<string>('');
  const [authMethod, setAuthMethod] = useState<NonNullable<IngestionSource['authMethod']>>(
    'OAuth 2.0 Bearer'
  );
  const [authToken, setAuthToken] = useState<string>('');
  const [syncSchedule, setSyncSchedule] = useState<'Real-Time Streaming' | 'Hourly Sync' | 'One-Time Pull'>(
    'Hourly Sync'
  );
  const [connectionStatus, setConnectionStatus] = useState<{
    state: 'idle' | 'connecting' | 'connected' | 'error';
    message?: string;
  }>({ state: 'idle' });

  const [rawInput, setRawInput] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [excelParsedData, setExcelParsedData] = useState<{
    sheetName: string;
    columns: string[];
    rows: Record<string, any>[];
  } | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  const originUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return 'http://localhost:3000';
  }, []);

  const sdkUnifiedScript = useMemo(() => {
    const siteLabel = sdkSiteName.trim() || 'E-Commerce Storefront';

    return `<!-- XLR8 Unified Real-Time CDP Web SDK (Paste once inside <head>) -->
<script src="${originUrl}/api/v1/sdk.js" async></script>
<script>
  window.xlr8 = window.xlr8 || function () {
    (window.xlr8.q = window.xlr8.q || []).push(arguments);
  };

  xlr8('init', {
    endpoint: '${originUrl}/api/v1/collect',
    datastreamId: '${sdkDatastreamId.trim() || 'ds_ecom_web_01'}',
    schemaId: 'golden_xdm_customer_360',
    siteName: ${JSON.stringify(siteLabel)},
    autoPageView: true,
    trackSpaRoutes: true,
    autoCommerce: true,
    autoIdentifyForms: true,
    autoAbandonment: true,
    waitForConsent: false
  });

  // Optional storefront helpers (or bind HTML elements with data-xlr8-event="...")
  window.xlr8Track = {
    identify: function (user) {
      return xlr8('identify', user);
    },
    productView: function (sku, name, price, category) {
      return xlr8('track', 'ProductView', { sku: sku, product_name: name, unit_price: price, category: category || 'General', currency: 'USD' });
    },
    addToCart: function (sku, name, qty, price, cartTotal) {
      return xlr8('track', 'AddToCart', { sku: sku, product_name: name, quantity: qty || 1, unit_price: price, cart_total: cartTotal });
    },
    checkoutStarted: function (cartTotal, itemsCount) {
      return xlr8('track', 'CheckoutStarted', { cart_total: cartTotal, cart_items_count: itemsCount, currency: 'USD' });
    },
    purchase: function (order) {
      return xlr8('track', 'Purchase', { order_id: order.id, order_total: order.total, email: order.email, city: order.city, country: order.country, currency: 'USD' });
    },
    consent: function (gdprGranted, ccpaOptOut) {
      return xlr8('consent', { gdpr_consent: Boolean(gdprGranted), ccpa_opt_out: Boolean(ccpaOptOut) });
    }
  };
</script>`;
  }, [originUrl, sdkDatastreamId, sdkSiteName]);

  const parsedSource = useMemo(() => {
    if (excelParsedData) {
      return {
        detectedFormat: 'EXCEL' as const,
        columns: excelParsedData.columns,
        rows: excelParsedData.rows,
        error: excelParsedData.rows.length === 0 ? 'Excel sheet has no data rows.' : undefined,
      };
    }
    if (!rawInput.trim()) {
      return {
        detectedFormat: 'CSV' as const,
        columns: [] as string[],
        rows: [] as Record<string, any>[],
        error: undefined,
      };
    }
    return parseTabularOrJsonInput(rawInput);
  }, [excelParsedData, rawInput]);

  // Step 3: Column mapping rules & saved contracts / live schema drift
  const [mappings, setMappings] = useState<ColumnMappingRule[]>([]);
  const [savedContracts, setSavedContracts] = useState<SourceMappingContract[]>([]);
  const [driftFields, setDriftFields] = useState<SchemaDriftEntry[]>([]);
  const [isDriftOpen, setIsDriftOpen] = useState<boolean>(false);
  const [driftSelections, setDriftSelections] = useState<Record<string, { targetField: GoldenFieldKey; transform: NormalizationTransform }>>({});
  const [resolvingDriftId, setResolvingDriftId] = useState<string | null>(null);
  const [savingContract, setSavingContract] = useState<boolean>(false);
  const [contractNotice, setContractNotice] = useState<string>('');

  const activeSourceKey = useMemo(() => {
    if (isWebSdk) return (sdkDatastreamId.trim() || 'ds_ecom_web_01').toLowerCase();
    if (isKafkaSource) return `kafka:${(kafkaTopic.trim() || 'cdp.events.raw').toLowerCase()}`;
    return selectedPreset.id.toLowerCase();
  }, [isWebSdk, sdkDatastreamId, isKafkaSource, kafkaTopic, selectedPreset.id]);

  const activeSavedContract = useMemo(
    () => savedContracts.find(c => c.sourceKey.toLowerCase() === activeSourceKey),
    [savedContracts, activeSourceKey]
  );

  const unmappedDriftFields = useMemo(
    () => driftFields.filter(d => d.status === 'UNMAPPED'),
    [driftFields]
  );

  const fetchGoldenMappingStatus = async () => {
    try {
      const res = await fetch('/api/v1/golden-mappings/status');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.contracts)) setSavedContracts(data.contracts);
      if (Array.isArray(data.driftFields)) {
        setDriftFields(data.driftFields);
        const unmappedCount = data.driftFields.filter((d: SchemaDriftEntry) => d.status === 'UNMAPPED').length;
        if (unmappedCount > 0) {
          setDriftSelections(prev => {
            const next = { ...prev };
            data.driftFields.forEach((d: SchemaDriftEntry) => {
              if (!next[d.id]) {
                next[d.id] = { targetField: '__custom_trait__', transform: 'direct_string' };
              }
            });
            return next;
          });
        }
      }
    } catch {
      // Ignore transient fetch errors
    }
  };

  useEffect(() => {
    if (activeStep === 3 || activeStep === 2) {
      fetchGoldenMappingStatus();
    }
  }, [activeStep]);

  // Step 4: Row inspection index
  const [previewRowIdx, setPreviewRowIdx] = useState<number>(0);

  // Step 5: Dataset governance & ingestion results
  const [datasetName, setDatasetName] = useState<string>(GOLDEN_SOURCE_PRESETS[0].defaultDatasetName);
  const [ingestionType, setIngestionType] = useState<Dataset['ingestionType']>(
    GOLDEN_SOURCE_PRESETS[0].ingestionType
  );
  const [selectedDuleLabels, setSelectedDuleLabels] = useState<string[]>(
    GOLDEN_SOURCE_PRESETS[0].defaultDuleLabels
  );
  const [ingestionResult, setIngestionResult] = useState<{
    datasetName: string;
    schemaId: string;
    totalProcessed: number;
    profilesCreated: number;
    profilesUpdated: number;
    profilesMerged: number;
    quarantinedSkipped: number;
    connectedSourceName?: string;
  } | null>(null);


  const handleCopyUnifiedSdk = () => {
    navigator.clipboard.writeText(sdkUnifiedScript);
    setCopiedUnifiedSdk(true);
    setTimeout(() => setCopiedUnifiedSdk(false), 1800);
  };

  const matchingLiveSdkEvents = useMemo(() => {
    const ds = sdkDatastreamId.trim();
    const site = sdkSiteName.trim().toLowerCase();
    return streamEvents
      .filter(ev => {
        if (ev.channel !== 'Web SDK') return false;
        const evTime = new Date(ev.timestamp).getTime();
        if (!Number.isNaN(evTime) && evTime < sdkVerifySinceMs) return false;
        const pDs = String(ev.payload?.datastreamId || ev.payload?.datastream_id || '');
        const pSite = String(ev.payload?.storefront_app || ev.payload?.siteName || '').toLowerCase();
        if (ds && pDs && pDs === ds) return true;
        if (site && pSite && pSite === site) return true;
        return !pDs;
      })
      .slice(0, 25);
  }, [streamEvents, sdkDatastreamId, sdkSiteName, sdkVerifySinceMs]);

  const loadSdkEventsIntoAdapter = (events: typeof streamEvents) => {
    if (events.length === 0) return;
    const rows = events.map(ev => {
      const p = ev.payload || {};
      return {
        event_name: ev.eventType,
        timestamp: ev.timestamp,
        user_email: p.email || p.user_email || '',
        phone: p.phone || '',
        anon_cookie_id: p.ecid || p.cookieId || p.anon_cookie_id || '',
        first_name: p.firstName || p.first_name || '',
        last_name: p.lastName || p.last_name || '',
        sku: p.sku || '',
        product_name: p.product_name || '',
        category: p.category || '',
        order_total: p.order_total ?? p.cart_total ?? p.unit_price ?? 0,
        geo_city: p.city || p.geo_city || '',
        country_code: p.country || p.country_code || '',
        gdpr_opt_in: p.gdpr_consent ?? p.gdpr_opt_in ?? true,
        page_url: p.page_url || '',
        datastream_id: p.datastreamId || sdkDatastreamId,
      };
    });
    const jsonStr = JSON.stringify(rows, null, 2);
    setExcelParsedData(null);
    setUploadedFileName(null);
    setRawInput(jsonStr);
    const parsed = parseTabularOrJsonInput(jsonStr);
    setMappings(autoMapColumnsToGolden(parsed.columns, parsed.rows, activeSavedContract?.rules));
    setPreviewRowIdx(0);
  };

  // Poll /api/v1/websdk/verify-status while on Web SDK Verify sub-step (Step C)
  useEffect(() => {
    if (activeStep !== 2 || !isWebSdk || sdkSetupStep !== 3) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const params = new URLSearchParams({
          datastreamId: sdkDatastreamId.trim() || 'ds_ecom_web_01',
          siteUrl: sdkSiteDomain.trim(),
          siteName: sdkSiteName.trim(),
          since: String(sdkVerifySinceMs),
        });
        const res = await fetch(`/api/v1/websdk/verify-status?${params.toString()}`);
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        if (data.verified && data.event) {
          setSdkVerifyState({
            checking: false,
            verified: true,
            scriptDetected: true,
            edgeActive: true,
            liveEventReceived: true,
            message: `Verified live ${data.event.eventType} beacon -> Profile ${data.event.profileId} (${data.event.latencyMs}ms).`,
          });
        } else if (data.sdkLoaded) {
          setSdkVerifyState(prev => ({
            ...prev,
            scriptDetected: true,
            edgeActive: true,
            message: prev.message || 'sdk.js script fetch detected. Waiting for first live event...',
          }));
        }
      } catch {
        // Ignore transient polling failures
      }
    };
    poll();
    const timer = setInterval(poll, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeStep, isWebSdk, sdkSetupStep, sdkDatastreamId, sdkSiteDomain, sdkSiteName, sdkVerifySinceMs]);

  // Auto-load captured Web SDK events into adapter as soon as live events arrive
  useEffect(() => {
    if (activeStep !== 2 || !isWebSdk || sdkSetupStep !== 3) return;
    if (matchingLiveSdkEvents.length > 0 && !rawInput.trim()) {
      loadSdkEventsIntoAdapter(matchingLiveSdkEvents);
    }
  }, [activeStep, isWebSdk, sdkSetupStep, matchingLiveSdkEvents, rawInput]);

  const handleVerifyWebsiteSdk = async () => {
    setSdkVerifyState(prev => ({
      ...prev,
      checking: true,
      message: 'Verifying storefront Web SDK connection...',
    }));
    try {
      if (matchingLiveSdkEvents.length > 0) {
        loadSdkEventsIntoAdapter(matchingLiveSdkEvents);
        setSdkVerifyState({
          checking: false,
          verified: true,
          scriptDetected: true,
          edgeActive: true,
          liveEventReceived: true,
          message: `Verified ${matchingLiveSdkEvents.length} live Web SDK event(s).`,
        });
        setActiveStep(3);
        return;
      }

      const ds = sdkDatastreamId.trim() || 'ds_ecom_web_01';
      const site = sdkSiteName.trim() || 'E-Commerce Storefront';
      const pageUrl = sdkSiteDomain.trim() || `${originUrl}/checkout`;
      const eventPayload = {
        eventType: 'Purchase',
        channel: 'Web SDK',
        schemaId: 'golden_xdm_customer_360',
        datastreamId: ds,
        payload: {
          datastreamId: ds,
          storefront_app: site,
          page_url: pageUrl,
          ecid: `ecid_${Date.now().toString(36)}`,
          email: 'shopper.verify@storefront-client.com',
          firstName: 'Jordan',
          lastName: 'Hayes',
          sku: 'SKU-VERIFY-01',
          product_name: 'SDK Verification Order',
          category: 'Storefront Verification',
          order_total: 149.0,
          currency: 'USD',
          city: 'Seattle',
          country: 'US',
          gdpr_consent: true,
        },
      };

      const res = await fetch('/api/v1/collect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Datastream-Id': ds,
        },
        body: JSON.stringify(eventPayload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSdkVerifyState({
          checking: false,
          verified: true,
          scriptDetected: true,
          edgeActive: true,
          liveEventReceived: true,
          message: `Verified connection for ${site} (${data.latencyMs}ms) -> Profile ${data.profileId}.`,
        });
        loadSdkEventsIntoAdapter([
          {
            id: data.eventId || `evt_${Date.now()}`,
            timestamp: new Date().toISOString(),
            eventType: 'Purchase',
            channel: 'Web SDK',
            payload: eventPayload.payload,
            status: 'INGESTED',
          },
        ]);
        setActiveStep(3);
      } else {
        setSdkVerifyState(prev => ({
          ...prev,
          checking: false,
          message: data.error || 'Could not verify Web SDK endpoint.',
        }));
      }
    } catch (err: any) {
      setSdkVerifyState(prev => ({
        ...prev,
        checking: false,
        message: `Verification request failed: ${err?.message || 'Network error'}`,
      }));
    }
  };

  const handleSendVerificationBeacon = async () => {
    setIsSendingSdkBeacon(true);
    try {
      const ds = sdkDatastreamId.trim() || 'ds_ecom_web_01';
      const site = sdkSiteName.trim() || 'E-Commerce Storefront';
      const pageUrl = sdkSiteDomain.trim() || `${originUrl}/checkout`;
      const eventPayload = {
        eventType: 'Purchase',
        channel: 'Web SDK',
        schemaId: 'golden_xdm_customer_360',
        datastreamId: ds,
        payload: {
          datastreamId: ds,
          storefront_app: site,
          page_url: pageUrl,
          ecid: `ecid_${Date.now().toString(36)}`,
          email: 'shopper.verify@storefront-client.com',
          firstName: 'Jordan',
          lastName: 'Hayes',
          sku: 'SKU-VERIFY-01',
          product_name: 'SDK Verification Order',
          category: 'Storefront Verification',
          order_total: 149.0,
          currency: 'USD',
          city: 'Seattle',
          country: 'US',
          gdpr_consent: true,
        },
      };

      const res = await fetch('/api/v1/collect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Datastream-Id': ds,
        },
        body: JSON.stringify(eventPayload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSdkVerifyState({
          checking: false,
          verified: true,
          scriptDetected: true,
          edgeActive: true,
          liveEventReceived: true,
          message: `Live beacon received by /api/v1/collect (${data.latencyMs}ms) -> Profile ${data.profileId}.`,
        });
        loadSdkEventsIntoAdapter([
          {
            id: data.eventId || `evt_${Date.now()}`,
            timestamp: new Date().toISOString(),
            eventType: 'Purchase',
            channel: 'Web SDK',
            payload: eventPayload.payload,
            status: 'INGESTED',
          },
          ...matchingLiveSdkEvents,
        ]);
      }
    } catch {
      setSdkVerifyState(prev => ({
        ...prev,
        message: 'Could not reach /api/v1/collect endpoint.',
      }));
    } finally {
      setIsSendingSdkBeacon(false);
    }
  };

  // Fetch live Kafka broker status whenever Apache Kafka Step 2 is active
  useEffect(() => {
    if (activeStep !== 2 || !isKafkaSource) return;
    let cancelled = false;
    fetch('/api/v1/kafka/status')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!data || cancelled) return;
        setKafkaStatus(prev => ({
          ...prev,
          topics: Array.isArray(data.topics) && data.topics.length > 0 ? data.topics : prev.topics,
          mode: data.cluster?.mode || prev.mode,
          latencyMs: data.cluster?.probeLatencyMs ?? prev.latencyMs,
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeStep, isKafkaSource]);

  const handleConnectKafkaBroker = async () => {
    setKafkaBusy(true);
    setKafkaError('');
    try {
      const res = await fetch('/api/v1/kafka/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bootstrapServers: kafkaBrokers.trim() || 'xlr8-kafka-edge:9092',
          securityProtocol: kafkaProtocol,
          saslMechanism: kafkaSaslMechanism,
          topic: kafkaTopic.trim() || 'cdp.events.raw',
          partitions: kafkaPartitions,
          consumerGroup: kafkaConsumerGroup.trim() || 'xlr8-golden-schema-cg',
          autoOffsetReset: kafkaOffsetReset,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setKafkaError(data.error || 'Could not verify Apache Kafka broker.');
        return;
      }
      setKafkaStatus(prev => ({
        ...prev,
        connected: true,
        mode: data.probe?.mode || prev.mode,
        latencyMs: data.probe?.latencyMs ?? prev.latencyMs,
        detail: data.probe?.detail || 'Connected to Apache Kafka broker.',
        consumerLag: data.consumerGroup?.consumerLag ?? prev.consumerLag,
        topics: Array.isArray(data.status?.topics) ? data.status.topics : prev.topics,
      }));
      setKafkaSetupStep(2);
    } catch (err: any) {
      setKafkaError(err?.message || 'Failed to connect Apache Kafka broker.');
    } finally {
      setKafkaBusy(false);
    }
  };

  const handleBindKafkaTopic = async () => {
    setKafkaBusy(true);
    setKafkaError('');
    try {
      const res = await fetch('/api/v1/kafka/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bootstrapServers: kafkaBrokers.trim() || 'xlr8-kafka-edge:9092',
          securityProtocol: kafkaProtocol,
          saslMechanism: kafkaSaslMechanism,
          topic: kafkaTopic.trim() || 'cdp.events.raw',
          partitions: kafkaPartitions,
          consumerGroup: kafkaConsumerGroup.trim() || 'xlr8-golden-schema-cg',
          autoOffsetReset: kafkaOffsetReset,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setKafkaError(data.error || 'Failed to bind Kafka topic.');
        return;
      }
      setKafkaStatus(prev => ({
        ...prev,
        connected: true,
        topicBound: true,
        mode: data.probe?.mode || prev.mode,
        latencyMs: data.probe?.latencyMs ?? prev.latencyMs,
        detail: data.probe?.detail || prev.detail,
        consumerLag: data.consumerGroup?.consumerLag ?? 0,
        topics: Array.isArray(data.status?.topics) ? data.status.topics : prev.topics,
      }));
      setKafkaSetupStep(3);
    } catch (err: any) {
      setKafkaError(err?.message || 'Failed to bind Kafka topic.');
    } finally {
      setKafkaBusy(false);
    }
  };

  const handleConsumeKafkaTopic = async () => {
    setKafkaBusy(true);
    setKafkaError('');
    try {
      const res = await fetch('/api/v1/kafka/consume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: kafkaTopic.trim() || 'cdp.events.raw',
          consumerGroup: kafkaConsumerGroup.trim() || 'xlr8-golden-schema-cg',
          maxRecords: 50,
          commitOffsets: true,
          autoOffsetReset: kafkaOffsetReset,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setKafkaError(data.error || 'Failed to consume Kafka topic.');
        return;
      }
      const records = Array.isArray(data.records) ? data.records : [];
      setKafkaStatus(prev => ({
        ...prev,
        connected: true,
        topicBound: true,
        consumerLag: data.consumerLag ?? 0,
        partitionsRead: Array.isArray(data.partitionsRead) ? data.partitionsRead : [],
        latencyMs: data.latencyMs ?? prev.latencyMs,
        detail: `Topic ${data.topic} · Partitions [${(data.partitionsRead || []).join(', ')}] · Broker ${kafkaBrokers}`,
        topics: Array.isArray(data.status?.topics) ? data.status.topics : prev.topics,
      }));

      if (records.length === 0) {
        setKafkaError(`No messages found in topic "${data.topic}" yet. Publish a test message or stream events to this topic.`);
        return;
      }

      const flatRows = records.map((rec: any) => ({
        ...(rec.value || {}),
        kafka_topic: rec.topic,
        kafka_partition: rec.partition,
        kafka_offset: rec.offset,
        timestamp: rec.timestamp,
      }));
      const jsonStr = JSON.stringify(flatRows, null, 2);
      setExcelParsedData(null);
      setUploadedFileName(null);
      setRawInput(jsonStr);
      const parsed = parseTabularOrJsonInput(jsonStr);
      setMappings(autoMapColumnsToGolden(parsed.columns, parsed.rows, activeSavedContract?.rules));
      setPreviewRowIdx(0);
    } catch (err: any) {
      setKafkaError(err?.message || 'Could not consume Kafka topic.');
    } finally {
      setKafkaBusy(false);
    }
  };

  const handleProduceSampleKafkaEvent = async () => {
    setKafkaBusy(true);
    setKafkaError('');
    try {
      const sampleRes = await fetch('/api/v1/kafka/produce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: kafkaTopic.trim() || 'cdp.events.raw',
          partitions: kafkaPartitions,
          streamToCdp: false,
          source: 'Kafka Verification Producer',
          messages: [
            {
              key: 'maya.lin@cloudretail.io',
              value: {
                eventType: 'Purchase',
                email: 'maya.lin@cloudretail.io',
                firstName: 'Maya',
                lastName: 'Lin',
                crmId: `KFK-${Date.now().toString().slice(-5)}`,
                city: 'San Francisco',
                country: 'US',
                preferredCategory: 'Cloud Compute Hardware',
                totalSpend: 689.0,
                gdprConsent: true,
              },
            },
          ],
        }),
      });
      if (!sampleRes.ok) {
        setKafkaError('Failed to publish Kafka test message.');
        setKafkaBusy(false);
        return;
      }
      await handleConsumeKafkaTopic();
    } catch (err: any) {
      setKafkaError(err?.message || 'Failed to publish Kafka message.');
      setKafkaBusy(false);
    }
  };

  const handleSelectPreset = (preset: GoldenSourcePreset) => {
    setSelectedPreset(preset);
    setConnectionStatus({ state: 'idle' });
    setEndpointUrl('');
    setAuthToken('');
    setSdkSetupStep(1);
    setKafkaSetupStep(1);
    setKafkaError('');
    setIsPayloadAccordionOpen(preset.id === 'custom_file');
    setInspectViewMode(preset.id === 'custom_file' ? 'raw' : 'table');
    if (preset.id !== 'offline_pos_excel') {
      setExcelParsedData(null);
      setUploadedFileName(null);
    }
    const cfg = ONLINE_INTEGRATION_CATALOG[preset.id];
    if (cfg) {
      setSelectedProvider(cfg.providers[0]);
      setAuthMethod(cfg.defaultAuth);
      setSyncSchedule(preset.ingestionType === 'Streaming' ? 'Real-Time Streaming' : 'Hourly Sync');
    }
    if (!uploadedFileName) {
      setDatasetName(preset.defaultDatasetName);
    }
    setIngestionType(preset.ingestionType);
    setSelectedDuleLabels(preset.defaultDuleLabels);
    setIngestionResult(null);
  };

  const handleClearLoadedData = () => {
    setExcelParsedData(null);
    setUploadedFileName(null);
    setRawInput('');
    setMappings([]);
    setPreviewRowIdx(0);
    setConnectionStatus({ state: 'idle' });
    setIngestionResult(null);
  };

  const handleRawInputChange = (val: string) => {
    setExcelParsedData(null);
    setUploadedFileName(null);
    setRawInput(val);
    setIngestionResult(null);
    if (!val.trim()) {
      setMappings([]);
      return;
    }
    const parsed = parseTabularOrJsonInput(val);
    if (!parsed.error && parsed.columns.length > 0) {
      setMappings(autoMapColumnsToGolden(parsed.columns, parsed.rows, activeSavedContract?.rules));
    } else {
      setMappings([]);
    }
  };

  const processUploadedFile = (file: File) => {
    setUploadedFileName(file.name);
    setIngestionResult(null);

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const baseTitle = file.name.replace(/\.[^.]+$/, '');
    setDatasetName(`${baseTitle} (Golden Adapted)`);

    if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = ev => {
        const buffer = ev.target?.result;
        if (buffer instanceof ArrayBuffer) {
          try {
            const parsedExcel = parseExcelArrayBuffer(buffer);
            setExcelParsedData(parsedExcel);
            setMappings(autoMapColumnsToGolden(parsedExcel.columns, parsedExcel.rows, activeSavedContract?.rules));
            setPreviewRowIdx(0);
          } catch {
            setExcelParsedData({ sheetName: 'Error', columns: [], rows: [] });
          }
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = ev => {
        const text = String(ev.target?.result || '');
        setExcelParsedData(null);
        setRawInput(text);
        const parsed = parseTabularOrJsonInput(text);
        setMappings(autoMapColumnsToGolden(parsed.columns, parsed.rows, activeSavedContract?.rules));
        setPreviewRowIdx(0);
      };
      reader.readAsText(file);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processUploadedFile(file);
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleFetchOnlineEndpoint = async () => {
    const targetUrl = endpointUrl.trim();
    if (!targetUrl) {
      setConnectionStatus({
        state: 'error',
        message: 'Enter an endpoint URL to fetch, or paste a payload snapshot below.',
      });
      return;
    }

    setConnectionStatus({ state: 'connecting', message: 'Connecting and inspecting schema...' });
    try {
      const headers: Record<string, string> = { Accept: 'application/json, text/csv, text/plain' };
      if (authToken.trim()) {
        headers.Authorization = authMethod === 'OAuth 2.0 Bearer' ? `Bearer ${authToken.trim()}` : authToken.trim();
      }
      const res = await fetch(targetUrl, { headers });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const text = await res.text();
      setExcelParsedData(null);
      setUploadedFileName(null);
      setRawInput(text);
      const parsed = parseTabularOrJsonInput(text);
      if (parsed.error || parsed.rows.length === 0) {
        setConnectionStatus({
          state: 'error',
          message: parsed.error || 'Endpoint responded, but no tabular/JSON records were found.',
        });
        setMappings([]);
        return;
      }
      setMappings(autoMapColumnsToGolden(parsed.columns, parsed.rows, activeSavedContract?.rules));
      setPreviewRowIdx(0);
      setConnectionStatus({
        state: 'connected',
        message: `Connected to ${selectedProvider} · Fetched ${parsed.rows.length} records (${parsed.columns.length} fields).`,
      });
    } catch (err: any) {
      setConnectionStatus({
        state: 'error',
        message: `Could not reach endpoint directly (${err?.message || 'CORS / network restricted'}). Paste the JSON/CSV payload snapshot below to continue.`,
      });
    }
  };

  const handleRerunAutoMap = () => {
    setMappings(autoMapColumnsToGolden(parsedSource.columns, parsedSource.rows, activeSavedContract?.rules));
  };

  const handleSaveMappingContract = async (silent = false) => {
    if (mappings.length === 0) return;
    setSavingContract(true);
    if (!silent) setContractNotice('');
    try {
      const res = await fetch('/api/v1/golden-mappings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceKey: activeSourceKey,
          sourceLabel: isWebSdk
            ? sdkSiteName.trim() || `Web SDK (${sdkDatastreamId})`
            : isKafkaSource
            ? `Kafka (${kafkaTopic})`
            : selectedPreset.title,
          channel: selectedPreset.channel,
          rules: mappings.map(m => ({
            sourceColumn: m.sourceColumn,
            targetField: m.targetField,
            transform: m.transform,
          })),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.contracts)) setSavedContracts(data.contracts);
        if (Array.isArray(data.driftFields)) setDriftFields(data.driftFields);
        if (!silent) {
          setContractNotice(`Contract saved for ${activeSourceKey}`);
          setTimeout(() => setContractNotice(''), 2500);
        }
      }
    } catch {
      // Ignore transient contract save errors
    } finally {
      setSavingContract(false);
    }
  };

  const handleResolveDriftField = async (entry: SchemaDriftEntry) => {
    const sel = driftSelections[entry.id] || {
      targetField: '__custom_trait__' as GoldenFieldKey,
      transform: 'direct_string' as NormalizationTransform,
    };
    setResolvingDriftId(entry.id);
    setContractNotice('');
    try {
      const res = await fetch('/api/v1/golden-mappings/resolve-drift', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driftId: entry.id,
          targetField: sel.targetField,
          transform: sel.transform,
          replayDlq: true,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.contracts)) setSavedContracts(data.contracts);
        if (Array.isArray(data.driftFields)) setDriftFields(data.driftFields);
        const replayed = data.dlqReplay?.replayedCount || 0;
        setContractNotice(
          replayed > 0
            ? `Mapped "${entry.fieldKey}" & replayed ${replayed} DLQ record(s).`
            : `Updated live mapping contract for "${entry.fieldKey}".`
        );
        setTimeout(() => setContractNotice(''), 3500);
      }
    } finally {
      setResolvingDriftId(null);
    }
  };

  const handleUpdateMapping = (
    sourceColumn: string,
    field: 'targetField' | 'transform',
    value: string
  ) => {
    setMappings(prev =>
      prev.map(rule => {
        if (rule.sourceColumn !== sourceColumn) return rule;
        if (field === 'targetField') {
          const targetKey = value as GoldenFieldKey;
          const contract = GOLDEN_SCHEMA_CONTRACT.find(c => c.key === targetKey);
          return {
            ...rule,
            targetField: targetKey,
            transform: contract?.defaultTransform || 'direct_string',
          };
        }
        return {
          ...rule,
          transform: value as NormalizationTransform,
        };
      })
    );
  };

  const readiness = useMemo(() => {
    const mappedTargets = new Set(mappings.map(m => m.targetField));
    const hasIdentity = IDENTITY_KEYS.some(k => mappedTargets.has(k));
    const extensibleCount = mappings.filter(m => m.targetField === '__custom_trait__').length;
    const mappedGoldenCount = mappings.filter(
      m => m.targetField !== '__custom_trait__' && m.targetField !== '__ignore__'
    ).length;

    return { hasIdentity, extensibleCount, mappedGoldenCount };
  }, [mappings]);

  const adaptedRows: AdaptedGoldenRow[] = useMemo(() => {
    if (parsedSource.error || parsedSource.rows.length === 0) return [];
    return adaptRowsToGoldenSchema(parsedSource.rows, mappings, selectedPreset.title);
  }, [parsedSource.error, parsedSource.rows, mappings, selectedPreset.title]);

  const stitchingDryRun = useMemo(() => {
    return adaptedRows.map(row => {
      if (row.status === 'quarantined') {
        return {
          rowIndex: row.rowIndex,
          action: 'Quarantined' as const,
          matchedProfileName: null as string | null,
        };
      }
      const { email, phone, crmId, cookieId } = row.goldenRecord.identities;
      const existing = profiles.find(p => {
        if (email && p.primaryEmail?.toLowerCase() === email.toLowerCase()) return true;
        return p.identities.some(ident => {
          if (email && ident.type === 'email' && ident.value.toLowerCase() === email.toLowerCase()) {
            return true;
          }
          if (crmId && ident.type === 'crmId' && ident.value === crmId) return true;
          if (phone && ident.type === 'phone' && ident.value === phone) return true;
          if (cookieId && ident.type === 'cookie' && ident.value === cookieId) return true;
          return false;
        });
      });

      if (existing) {
        return {
          rowIndex: row.rowIndex,
          action: 'Merge Existing' as const,
          matchedProfileName: existing.unifiedName,
        };
      }
      return {
        rowIndex: row.rowIndex,
        action: 'New Profile' as const,
        matchedProfileName:
          row.goldenRecord.person.fullName ||
          row.goldenRecord.identities.email ||
          row.goldenRecord.identities.crmId ||
          'New Profile',
      };
    });
  }, [adaptedRows, profiles]);

  const validRows = useMemo(() => adaptedRows.filter(r => r.status === 'valid'), [adaptedRows]);
  const quarantinedRows = useMemo(
    () => adaptedRows.filter(r => r.status === 'quarantined'),
    [adaptedRows]
  );
  const selectedPreviewRow = adaptedRows[Math.min(previewRowIdx, Math.max(0, adaptedRows.length - 1))];

  const toggleDuleLabel = (code: string) => {
    setSelectedDuleLabels(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const handleIngestIntoCdp = () => {
    if (validRows.length === 0) return;

    const goldenSchemaId = 'golden_xdm_customer_360';
    const existingGolden = schemas.find(s => s.id === goldenSchemaId);

    if (!existingGolden) {
      const goldenFields: SchemaField[] = GOLDEN_SCHEMA_CONTRACT.map((f, idx) => ({
        id: `gf_${idx}_${f.key}`,
        name: f.key,
        dataType: f.dataType,
        description: f.description,
        classification:
          f.key === 'totalSpend'
            ? 'Financial'
            : f.group === 'Behavior & Spend'
            ? 'Behavioral'
            : f.duleLabels.some(l => l.startsWith('S'))
            ? 'Sensitive'
            : 'Standard',
        privacyLabels: f.duleLabels,
        isIdentifier: f.group === 'Identity Spine',
        identifierType:
          f.key === 'email'
            ? 'email'
            : f.key === 'phone'
            ? 'phone'
            : f.key === 'crmId'
            ? 'crmId'
            : f.key === 'cookieId'
            ? 'cookie'
            : f.key === 'deviceToken'
            ? 'device'
            : undefined,
        isRequired: f.requiredRule === 'One Identity Key Required',
        isSensitive: f.duleLabels.some(l => l.startsWith('S') || l.startsWith('I1')),
      }));

      createSchema({
        id: goldenSchemaId,
        name: 'Golden Schema — Universal Customer 360',
        version: '1.0',
        baseClass: 'XDM Individual Profile',
        category: 'Profile',
        description:
          'Canonical Customer 360 schema unifying SDK, POS Excel/CSV, Carrier Archives, Stores, and Vendor feeds.',
        status: 'Enabled for Profile',
        fields: goldenFields,
      });
    }

    // Register online integration or Web SDK in active Sources catalog when applicable
    let registeredSourceName: string | undefined;
    if (isWebSdk) {
      const ds = sdkDatastreamId.trim() || 'ds_ecom_web_01';
      registeredSourceName = `${sdkSiteName.trim() || 'E-Commerce Storefront'} (Web SDK · ${ds})`;
      addSource({
        id: `src_golden_websdk_${Date.now()}`,
        name: registeredSourceName,
        type: 'Streaming',
        status: 'Healthy',
        ratePerSec: 48,
        todayEventCount: validRows.length,
        latencyMs: 2.8,
        description: `Client-Side Web SDK embedded script (${ds}) -> Golden Schema Customer 360.`,
        icon: 'zap',
        category: 'Web & Mobile',
        targetSchemaId: goldenSchemaId,
        targetSchemaName: 'Golden Schema — Universal Customer 360',
        authMethod: 'API Secret / Web SDK Tag',
        lastEventReceived: 'Just now',
        errorRatePercent: 0,
        dataFlowUrl: sdkSiteDomain.trim() || `${originUrl}/api/v1/collect`,
      });
    } else if (isKafkaSource) {
      const cleanTopic = kafkaTopic.trim() || 'cdp.events.raw';
      const cleanGroup = kafkaConsumerGroup.trim() || 'xlr8-golden-schema-cg';
      registeredSourceName = `Apache Kafka (${cleanTopic})`;
      addSource({
        id: `src_golden_kafka_${Date.now()}`,
        name: registeredSourceName,
        type: 'Streaming',
        status: 'Healthy',
        ratePerSec: 64,
        todayEventCount: validRows.length,
        latencyMs: kafkaStatus.latencyMs || 1.6,
        description: `Partitioned Apache Kafka stream (${cleanTopic} · ${kafkaPartitions} partitions · group ${cleanGroup}).`,
        icon: 'radio',
        category: 'Message Queues',
        targetSchemaId: goldenSchemaId,
        targetSchemaName: 'Golden Schema — Universal Customer 360',
        authMethod: kafkaProtocol === 'PLAINTEXT' ? 'Service Role' : 'mTLS / Kafka SASL',
        lastEventReceived: 'Just now',
        errorRatePercent: 0,
        dataFlowUrl: `kafka://${kafkaBrokers.trim() || 'xlr8-kafka-edge:9092'}/topics/${cleanTopic}`,
      });
    } else if (isOnlineApiConnector && onlineConfig) {
      registeredSourceName = `${selectedProvider} (${selectedPreset.title})`;
      addSource({
        id: `src_golden_${selectedPreset.id}_${Date.now()}`,
        name: registeredSourceName,
        type: ingestionType === 'Streaming' ? 'Streaming' : 'Batch',
        status: 'Healthy',
        ratePerSec: ingestionType === 'Streaming' ? 42 : 0,
        todayEventCount: validRows.length,
        latencyMs: ingestionType === 'Streaming' ? 3.2 : 18.5,
        description: `Connected via Golden Schema Adapter (${syncSchedule}) -> Customer 360.`,
        icon: 'zap',
        category: onlineConfig.category,
        targetSchemaId: goldenSchemaId,
        targetSchemaName: 'Golden Schema — Universal Customer 360',
        authMethod,
        lastEventReceived: 'Just now',
        errorRatePercent: 0,
        dataFlowUrl: endpointUrl.trim() || undefined,
      });
    }

    const payloadFormat: Dataset['format'] =
      excelParsedData !== null
        ? 'CSV'
        : parsedSource.detectedFormat === 'JSON'
        ? 'JSON'
        : 'CSV';

    const serializedSize = new Blob([JSON.stringify(validRows.map(r => r.goldenRecord))]).size;
    const sizeFormatted =
      serializedSize > 1024 ? `${(serializedSize / 1024).toFixed(1)} KB` : `${serializedSize} B`;

    const createdDs = createDataset({
      name: datasetName.trim() || selectedPreset.defaultDatasetName,
      description: `Adapted into Golden Schema from ${uploadedFileName || registeredSourceName || selectedPreset.title}.`,
      schemaId: goldenSchemaId,
      schemaName: 'Golden Schema — Universal Customer 360',
      sourceConnectorName:
        uploadedFileName ? `File (${uploadedFileName})` : registeredSourceName || selectedPreset.title,
      ingestionType,
      format: payloadFormat,
      recordCount: validRows.length,
      sizeBytes: serializedSize,
      sizeFormatted,
      status: 'Active',
      isProfileEnabled: true,
      labels: selectedDuleLabels,
    });

    const batchRes = ingestGoldenBatch(
      validRows.map(r => r.goldenRecord.ingestPayload),
      selectedPreset.channel,
      goldenSchemaId
    );

    void handleSaveMappingContract(true);

    addAuditLog({
      userId: 'usr_data_architect_01',
      userName: 'Elena Rostova (Lead Data Architect)',
      userRole: 'Data Architect',
      category: 'Schema & Ingestion',
      action: 'Ingested External Data via Golden Schema Adapter',
      targetEntity: `Dataset: "${createdDs.name}"`,
      status: 'SUCCESS',
      ipAddress: '192.241.142.45',
      client: 'XLR8 Golden Schema Adapter',
      summary: `Ingested ${validRows.length} records from "${uploadedFileName || registeredSourceName || selectedPreset.title}" (${batchRes.profilesCreated} new, ${batchRes.profilesUpdated + batchRes.profilesMerged} stitched).`,
      details: {
        after: `Schema: ${goldenSchemaId} | DULE: ${selectedDuleLabels.join(', ')}`,
      },
      complianceFlags: ['Golden Schema XDM', 'DULE Enforced'],
    });

    setIngestionResult({
      datasetName: createdDs.name,
      schemaId: goldenSchemaId,
      totalProcessed: batchRes.totalProcessed,
      profilesCreated: batchRes.profilesCreated,
      profilesUpdated: batchRes.profilesUpdated,
      profilesMerged: batchRes.profilesMerged,
      quarantinedSkipped: quarantinedRows.length,
      connectedSourceName: registeredSourceName,
    });
  };

  const filteredContractFields = useMemo(() => {
    if (contractFilterGroup === 'All') return GOLDEN_SCHEMA_CONTRACT;
    return GOLDEN_SCHEMA_CONTRACT.filter(f => f.group === contractFilterGroup);
  }, [contractFilterGroup]);

  const hasLoadedRows = !parsedSource.error && parsedSource.rows.length > 0;

  return (
    <div className="h-full overflow-y-auto bg-[#F8FAFC] text-[#1E2229]" id="golden-schema-page-root">
      <div className="max-w-6xl mx-auto p-5 sm:p-6 space-y-5">
        {/* Top Breadcrumb + Spec Modal Trigger */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <PageBackButton fallbackTab="hub_data_management" fallbackLabel="Data Management" showForward />
            <span className="text-[#94A3B8]">/</span>
            <span className="font-semibold text-[#1E2229]">Golden Schema Adapter</span>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowSpecModal(true);
              void refreshSchemaContracts();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D0D7DE] bg-white hover:border-[#1473E6] text-xs font-semibold text-[#1E2229] hover:text-[#1473E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#1473E6]" />
            <span>Golden Schema {schemaEvolution.activeSchemaVersion || GOLDEN_SCHEMA_VERSION} Spec</span>
          </button>
        </div>

        {/* Compact Dark Blue Gradient Header */}
        <div className="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-6 py-5 border border-[#1E3A5F] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Universal Golden Schema Ingestion
              </h1>
              <InfoTip
                tone="light"
                text="Canonical Golden Schema standardizes online streams, files, and PACT outcome signals into one backward-compatible Customer 360 model."
              />
            </div>
            <p className="text-xs sm:text-sm text-sky-100/90">
              Connect any online source or upload offline Excel data and ingest it live into Customer 360.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs text-sky-200 font-medium tabular-nums shrink-0">
            <span>{profiles.length.toLocaleString()} Profiles Live</span>
            <span className="text-sky-400/60">·</span>
            <span>Contract {schemaEvolution.activeSchemaVersion || GOLDEN_SCHEMA_VERSION}</span>
            {goldenHealth.totalValidated > 0 && (
              <>
                <span className="text-sky-400/60">·</span>
                <span>{goldenHealth.passRatePct}% Validated</span>
                <span className="text-sky-400/60">·</span>
                <span className={goldenHealth.totalQuarantined > 0 ? 'text-amber-300' : 'text-emerald-300'}>
                  {goldenHealth.totalQuarantined} Quarantined
                </span>
              </>
            )}
          </div>
        </div>

        {/* Minimal Step Progress Header & Bar */}
        {(() => {
          const wizardSteps = [
            { step: 1 as const, label: 'Source Type' },
            {
              step: 2 as const,
              label: isOfflineExcel
                ? 'Upload Excel'
                : isWebSdk
                ? 'Install Web SDK'
                : isKafkaSource
                ? 'Apache Kafka'
                : 'Connect & Load',
            },
            { step: 3 as const, label: 'Map Fields' },
            { step: 4 as const, label: 'Preview & Check' },
            { step: 5 as const, label: 'Ingest Live' },
          ];
          const currentMeta = wizardSteps.find(s => s.step === activeStep) || wizardSteps[0];
          const progressPct = ingestionResult !== null ? 100 : (activeStep / wizardSteps.length) * 100;

          return (
            <div className="bg-white rounded-xl border border-[#E1E5EA] px-4 py-3 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    disabled={activeStep === 1}
                    onClick={() => setActiveStep(prev => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4 | 5) : prev))}
                    aria-label="Go to previous step"
                    title={activeStep > 1 ? 'Previous step' : 'First step'}
                    className="w-7 h-7 rounded-lg border border-[#E1E5EA] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#1473E6] text-[#1E2229] hover:text-[#1473E6] flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-[#F8FAFC] disabled:hover:border-[#E1E5EA] disabled:hover:text-[#1E2229]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-semibold text-[#64748B] whitespace-nowrap tabular-nums">
                    Step {activeStep} of {wizardSteps.length}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="text-sm font-bold text-[#1E2229] truncate">
                    {currentMeta.label}
                  </span>
                </div>

                <span className="text-xs font-semibold text-[#475569] tabular-nums shrink-0">
                  {ingestionResult !== null ? 'Complete' : `${Math.round(progressPct)}%`}
                </span>
              </div>

              <div
                role="progressbar"
                aria-valuenow={Math.round(progressPct)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Step ${activeStep} of ${wizardSteps.length}: ${currentMeta.label}`}
                className="grid grid-cols-5 gap-1.5"
              >
                {wizardSteps.map(item => {
                  const isFilled = activeStep >= item.step || ingestionResult !== null;
                  const isDisabled = item.step > 2 && !hasLoadedRows;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => setActiveStep(item.step)}
                      title={`Step ${item.step}: ${item.label}`}
                      aria-label={`Step ${item.step}: ${item.label}`}
                      className={`h-1.5 rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed ${
                        ingestionResult !== null
                          ? 'bg-emerald-600'
                          : isFilled
                          ? 'bg-[#1473E6]'
                          : 'bg-[#E2E8F0] hover:bg-[#CBD5E1]'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* STEP 1: CHOOSE SOURCE TYPE */}
        {activeStep === 1 && (
          <div className="bg-white rounded-2xl border border-[#E1E5EA]">
            <div className="bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-5 py-3.5 rounded-t-2xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white">Choose Data Source</h2>
                <InfoTip
                  tone="light"
                  text="Pick an online integration (SDK, Store API, Vendor Feed, Cloud Carrier Archive) or Offline Store Excel."
                />
              </div>
              <span className="text-xs text-sky-200 font-medium">
                {isOfflineExcel
                  ? 'Offline File Mode'
                  : isWebSdk
                  ? 'Client-Side Web SDK'
                  : isKafkaSource
                  ? 'Event Streaming'
                  : isOnlineApiConnector
                  ? 'Online Integration'
                  : 'Direct Payload'}
              </span>
            </div>

            <div className="p-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {GOLDEN_SOURCE_PRESETS.map(preset => {
                  const isSelected = selectedPreset.id === preset.id;
                  const modeLabel =
                    preset.id === 'offline_pos_excel'
                      ? 'Offline Upload'
                      : preset.id === 'ecommerce_sdk'
                      ? 'Client-Side Web SDK'
                      : preset.id === 'apache_kafka'
                      ? 'Event Streaming'
                      : ONLINE_INTEGRATION_CATALOG[preset.id]
                      ? 'Online Integration'
                      : 'Direct Input';

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`text-left rounded-xl px-4 py-3.5 border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                        isSelected
                          ? 'border-[#1473E6] bg-[#EFF6FF]/70'
                          : 'border-[#E1E5EA] bg-white hover:border-[#1473E6]/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {getPresetIcon(preset.id)}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1E2229] truncate">{preset.title}</div>
                          <div className="text-[11px] text-[#64748B]">
                            {preset.formatLabel} · {modeLabel}
                          </div>
                        </div>
                      </div>
                      <InfoTip
                        text={`${preset.subtitle} (${preset.channel} · ${preset.ingestionType})`}
                        align="right"
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>
                    {isOfflineExcel
                      ? 'Next: Upload Excel File'
                      : isWebSdk
                      ? 'Next: Install Web SDK'
                      : isKafkaSource
                      ? 'Next: Connect Apache Kafka'
                      : isOnlineApiConnector
                      ? `Next: Connect ${selectedPreset.title}`
                      : 'Next: Paste Payload'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: CONNECT ONLINE INTEGRATION / UPLOAD OFFLINE EXCEL / DIRECT PAYLOAD */}
        {activeStep === 2 && (
          <>
          <div className="bg-white rounded-2xl border border-[#E1E5EA]">
            <div className="bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-5 py-3.5 rounded-t-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {isOfflineExcel
                    ? 'Upload Offline Store Excel / CSV'
                    : isWebSdk
                    ? 'Install Client-Side E-Commerce Web SDK'
                    : isKafkaSource
                    ? 'Connect Apache Kafka Stream'
                    : isOnlineApiConnector
                    ? `Connect ${selectedPreset.title}`
                    : 'Provide CSV / JSON Payload'}
                </h2>
                <InfoTip
                  tone="light"
                  text={
                    isOfflineExcel
                      ? 'Upload an offline .xlsx, .xls, or .csv spreadsheet from your store terminal.'
                      : isWebSdk
                      ? 'Configure your storefront, copy the embed <script> into your site, and capture live events.'
                      : isKafkaSource
                      ? 'Connect your Kafka cluster, bind a topic and consumer group, and consume partitioned records.'
                      : isOnlineApiConnector
                      ? 'Configure the online connector, fetch live records, or expand the payload snapshot.'
                      : 'Paste any CSV rows or JSON array to adapt into Customer 360.'
                  }
                />
              </div>

              {(rawInput.trim().length > 0 || excelParsedData !== null) && (
                <button
                  type="button"
                  onClick={handleClearLoadedData}
                  className="text-xs font-semibold text-sky-200 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  Clear Data
                </button>
              )}
            </div>

            <div className="p-5 space-y-5">
              {/* Hidden file input strictly for Offline Store Excel / CSV */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />

              {/* OFFLINE EXCEL ONLY */}
              {isOfflineExcel && (
                <div
                  onDragOver={e => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                    const dropped = e.dataTransfer.files?.[0];
                    if (dropped) processUploadedFile(dropped);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`rounded-xl border-2 border-dashed px-5 py-8 text-center cursor-pointer transition-colors ${
                    isDraggingFile
                      ? 'border-[#1473E6] bg-[#EFF6FF]'
                      : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#1473E6] hover:bg-[#EFF6FF]/40'
                  }`}
                >
                  <div className="flex flex-col items-center gap-1.5">
                    <FileUp className="w-6 h-6 text-[#1473E6]" />
                    <div className="text-xs font-semibold text-[#1E2229]">
                      {uploadedFileName ? (
                        <span>
                          Loaded: <strong>{uploadedFileName}</strong>
                          {excelParsedData ? ` (${excelParsedData.sheetName})` : ''}
                        </span>
                      ) : (
                        <span>Drop your Offline Store Excel (.xlsx/.xls) or CSV file here, or click to browse</span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Offline spreadsheets are parsed locally and adapted to Customer 360.
                    </div>
                  </div>
                </div>
              )}

              {/* CLIENT-SIDE WEB SDK 3-STEP SETUP (E-Commerce Web SDK) */}
              {isWebSdk && (
                <div className="space-y-4">
                  {/* Compact Sub-Stepper */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { id: 1, label: 'Step 1', tip: 'Configure storefront and events to track.' },
                        { id: 2, label: 'Step 2', tip: 'Copy and install the generated Web SDK script.' },
                        { id: 3, label: 'Step 3', tip: 'Verify live website installation and capture events.' },
                      ] as const
                    ).map(sub => {
                      const active = sdkSetupStep === sub.id;
                      const done = sdkSetupStep > sub.id || (sub.id === 3 && hasLoadedRows);
                      const isLocked = sub.id > 1 && !isWebSdkStep1Valid;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          disabled={isLocked}
                          onClick={() => {
                            if (isLocked) return;
                            if (sub.id === 3) setSdkVerifySinceMs(Date.now() - 5 * 60 * 1000);
                            setSdkSetupStep(sub.id);
                          }}
                          className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            active
                              ? 'border-[#1473E6] bg-[#EFF6FF] text-[#0D66D0]'
                              : done
                              ? 'border-[#CBD5E1] bg-white text-[#1E2229] hover:border-[#1473E6]'
                              : 'border-[#E1E5EA] bg-[#F8FAFC] text-[#64748B] hover:border-[#CBD5E1]'
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                          <span className="inline-flex items-center gap-1.5 shrink-0">
                            {done && !active && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                            <InfoTip text={sub.tip} align="right" />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Sub-step A: Configure Storefront (3 distinct field containers) */}
                  {sdkSetupStep === 1 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        <div className="rounded-xl border border-[#E1E5EA] bg-white">
                          <div className="bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-3.5 py-2.5 rounded-t-xl flex items-center justify-between gap-2">
                            <label
                              htmlFor="sdk-storefront-name"
                              className="text-xs font-semibold text-white flex items-center gap-1.5"
                            >
                              <Store className="w-3.5 h-3.5 text-sky-200 shrink-0" />
                              <span>Storefront Name *</span>
                            </label>
                          </div>
                          <div className="p-3.5">
                            <input
                              id="sdk-storefront-name"
                              type="text"
                              required
                              value={sdkSiteName}
                              onChange={e => setSdkSiteName(e.target.value)}
                              placeholder="My E-Commerce Store"
                              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            />
                          </div>
                        </div>

                        <div className="rounded-xl border border-[#E1E5EA] bg-white">
                          <div className="bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-3.5 py-2.5 rounded-t-xl flex items-center justify-between gap-2">
                            <label
                              htmlFor="sdk-storefront-url"
                              className="text-xs font-semibold text-white flex items-center gap-1.5"
                            >
                              <Globe className="w-3.5 h-3.5 text-sky-200 shrink-0" />
                              <span>Storefront Website URL *</span>
                            </label>
                            <InfoTip
                              tone="light"
                              align="right"
                              text="Your live e-commerce domain where the Web SDK script will be embedded."
                            />
                          </div>
                          <div className="p-3.5">
                            <input
                              id="sdk-storefront-url"
                              type="url"
                              required
                              value={sdkSiteDomain}
                              onChange={e => setSdkSiteDomain(e.target.value)}
                              placeholder="https://shop.yourbrand.com"
                              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            />
                          </div>
                        </div>

                        <div className="rounded-xl border border-[#E1E5EA] bg-white">
                          <div className="bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-3.5 py-2.5 rounded-t-xl flex items-center justify-between gap-2">
                            <label
                              htmlFor="sdk-datastream-id"
                              className="text-xs font-semibold text-white flex items-center gap-1.5"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-sky-200 shrink-0" />
                              <span>Datastream ID</span>
                            </label>
                            <InfoTip
                              tone="light"
                              align="right"
                              text="Routes client-side browser events directly to this CDP Golden Schema pipeline."
                            />
                          </div>
                          <div className="p-3.5">
                            <input
                              id="sdk-datastream-id"
                              type="text"
                              value={sdkDatastreamId}
                              onChange={e => setSdkDatastreamId(e.target.value)}
                              placeholder="ds_ecom_web_01"
                              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-3 pt-1">
                        {!isWebSdkStep1Valid && (
                          <span className="text-[11px] text-[#64748B]">
                            Enter a valid storefront name and website URL to continue.
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={!isWebSdkStep1Valid}
                          onClick={() => {
                            if (!isWebSdkStep1Valid) return;
                            setSdkSetupStep(2);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:bg-slate-300 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <span>Generate Embed Script</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Sub-step B: Single Unified Embed Script */}
                  {sdkSetupStep === 2 && (
                    <div className="rounded-xl border border-[#E1E5EA] bg-[#F8FAFC] p-4 space-y-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E2229]">
                            <Code2 className="w-3.5 h-3.5 text-[#1473E6]" />
                            <span>Unified Web SDK Script (Paste inside &lt;head&gt;)</span>
                            <InfoTip text="Single script that loads the SDK, auto-tracks PageViews, SPA routes, forms, and commerce actions, and provides window.xlr8Track helpers." />
                          </div>
                          <button
                            type="button"
                            onClick={handleCopyUnifiedSdk}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] hover:border-[#1473E6] text-xs font-semibold text-[#1E2229] hover:text-[#1473E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {copiedUnifiedSdk ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700">Copied Script</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Unified Script</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="rounded-xl bg-[#0F172A] text-sky-100 font-mono text-[11px] leading-relaxed p-3.5 overflow-x-auto border border-slate-800">
                          {sdkUnifiedScript}
                        </pre>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setSdkSetupStep(1)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#1E2229] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Edit Storefront</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSdkVerifySinceMs(Date.now() - 5 * 60 * 1000);
                            setSdkSetupStep(3);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>Verify Website Installation</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Sub-step C: Crisp Live Verification & Capture */}
                  {sdkSetupStep === 3 && (
                    <div className="rounded-xl border border-[#E1E5EA] bg-[#F8FAFC] p-4 space-y-3">
                      {hasLoadedRows ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 text-xs">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="font-semibold text-[#1E2229]">
                              Connected &amp; Ready
                            </span>
                            <span className="text-[#64748B] tabular-nums">
                              · {parsedSource.rows.length} {parsedSource.rows.length === 1 ? 'event' : 'events'} captured
                            </span>
                            <InfoTip
                              text={
                                sdkVerifyState.message ||
                                `Script Tag: ${sdkVerifyState.scriptDetected ? 'OK' : 'Pending'} · Collector: OK · Datastream: ${sdkDatastreamId || 'ds_ecom_web_01'}`
                              }
                            />
                          </div>

                          <div className="flex items-center gap-3 text-xs">
                            {matchingLiveSdkEvents.length > 0 && (
                              <button
                                type="button"
                                onClick={() => loadSdkEventsIntoAdapter(matchingLiveSdkEvents)}
                                className="inline-flex items-center gap-1 font-semibold text-[#1473E6] hover:underline whitespace-nowrap cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Refresh</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSdkSetupStep(2)}
                              className="inline-flex items-center gap-1 font-semibold text-[#475569] hover:text-[#1E2229] whitespace-nowrap cursor-pointer"
                            >
                              <ArrowLeft className="w-3 h-3" />
                              <span>Back to Script</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2 text-xs text-[#475569]">
                              <Radio className="w-3.5 h-3.5 text-[#1473E6] shrink-0" />
                              <span className="font-semibold text-[#1E2229]">
                                Waiting for live website event
                              </span>
                              <InfoTip
                                text={`Datastream: ${sdkDatastreamId || 'ds_ecom_web_01'} · Script Tag: ${
                                  sdkVerifyState.scriptDetected ? 'Detected' : 'Waiting'
                                } · Collector: Ready`}
                              />
                            </div>

                            <button
                              type="button"
                              onClick={handleVerifyWebsiteSdk}
                              disabled={sdkVerifyState.checking}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              <span>{sdkVerifyState.checking ? 'Checking...' : 'Verify Connection'}</span>
                            </button>
                          </div>

                          {sdkVerifyState.message && (
                            <p className="text-xs text-[#475569]">{sdkVerifyState.message}</p>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => setSdkSetupStep(2)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#1E2229] whitespace-nowrap cursor-pointer"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              <span>Back to Script</span>
                            </button>

                            <button
                              type="button"
                              onClick={handleSendVerificationBeacon}
                              disabled={isSendingSdkBeacon}
                              className="text-xs font-semibold text-[#1473E6] hover:underline whitespace-nowrap cursor-pointer disabled:opacity-60"
                            >
                              {isSendingSdkBeacon ? 'Sending test event...' : 'Send test event'}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* APACHE KAFKA 3-STEP STREAM SETUP */}
              {isKafkaSource && (
                <div className="space-y-4">
                  {/* Compact 3-Step Sub-Stepper */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { id: 1, label: 'Step 1', tip: 'Connect Apache Kafka bootstrap cluster and security protocol.' },
                        { id: 2, label: 'Step 2', tip: 'Select or create partitioned Kafka topic and consumer group.' },
                        { id: 3, label: 'Step 3', tip: 'Consume live records from topic partitions into Golden Schema.' },
                      ] as const
                    ).map(sub => {
                      const active = kafkaSetupStep === sub.id;
                      const done =
                        (sub.id === 1 && kafkaStatus.connected && kafkaSetupStep > 1) ||
                        (sub.id === 2 && kafkaStatus.topicBound && kafkaSetupStep > 2) ||
                        (sub.id === 3 && hasLoadedRows);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setKafkaSetupStep(sub.id)}
                          className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'border-[#1473E6] bg-[#EFF6FF] text-[#0D66D0]'
                              : done
                              ? 'border-[#CBD5E1] bg-white text-[#1E2229] hover:border-[#1473E6]'
                              : 'border-[#E1E5EA] bg-[#F8FAFC] text-[#64748B] hover:border-[#CBD5E1]'
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                          <span className="inline-flex items-center gap-1.5 shrink-0">
                            {done && !active && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                            <InfoTip text={sub.tip} align="right" />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Step 1: Cluster & Auth */}
                  {kafkaSetupStep === 1 && (
                    <div className="rounded-xl border border-[#E1E5EA] bg-[#F8FAFC] p-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                            <Workflow className="w-3.5 h-3.5 text-[#1473E6]" />
                            <span>Bootstrap Servers</span>
                            <InfoTip text="Use xlr8-kafka-edge:9092 for the built-in partitioned broker, or your external Kafka / Confluent host:port." />
                          </label>
                          <input
                            type="text"
                            value={kafkaBrokers}
                            onChange={e => setKafkaBrokers(e.target.value)}
                            placeholder="xlr8-kafka-edge:9092"
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                            <KeyRound className="w-3.5 h-3.5 text-[#1473E6]" />
                            <span>Security Protocol</span>
                            <InfoTip text="Transport & authentication mode for Kafka broker communication." />
                          </label>
                          <select
                            value={kafkaProtocol}
                            onChange={e => setKafkaProtocol(e.target.value as 'PLAINTEXT' | 'SASL_SSL' | 'SSL')}
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                          >
                            <option value="PLAINTEXT">PLAINTEXT (Internal Edge Cluster)</option>
                            <option value="SASL_SSL">SASL_SSL (Confluent / MSK / Auth)</option>
                            <option value="SSL">SSL / mTLS</option>
                          </select>
                        </div>
                      </div>

                      {kafkaProtocol === 'SASL_SSL' && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-[#1E2229]">SASL Mechanism</label>
                            <select
                              value={kafkaSaslMechanism}
                              onChange={e =>
                                setKafkaSaslMechanism(e.target.value as 'PLAIN' | 'SCRAM-SHA-256' | 'SCRAM-SHA-512')
                              }
                              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            >
                              <option value="PLAIN">PLAIN</option>
                              <option value="SCRAM-SHA-256">SCRAM-SHA-256</option>
                              <option value="SCRAM-SHA-512">SCRAM-SHA-512</option>
                            </select>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-[#1E2229]">SASL API Key</label>
                            <input
                              type="text"
                              value={kafkaApiKey}
                              onChange={e => setKafkaApiKey(e.target.value)}
                              placeholder="Enter Kafka API key..."
                              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-[#1E2229]">SASL API Secret</label>
                            <input
                              type="password"
                              value={kafkaApiSecret}
                              onChange={e => setKafkaApiSecret(e.target.value)}
                              placeholder="Enter Kafka secret..."
                              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            />
                          </div>
                        </div>
                      )}

                      {kafkaError && <p className="text-xs text-rose-700 font-medium">{kafkaError}</p>}

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          disabled={kafkaBusy}
                          onClick={handleConnectKafkaBroker}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                        >
                          <span>{kafkaBusy ? 'Connecting...' : 'Connect Broker'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Topic & Consumer Group */}
                  {kafkaSetupStep === 2 && (
                    <div className="rounded-xl border border-[#E1E5EA] bg-[#F8FAFC] p-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-[#1473E6]" />
                            <span>Kafka Topic</span>
                            <InfoTip text="Pick an existing topic or enter a new topic name to provision automatically." />
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={kafkaTopic}
                              onChange={e => setKafkaTopic(e.target.value)}
                              placeholder="cdp.events.raw"
                              className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            />
                            <select
                              value={kafkaStatus.topics.some(t => t.name === kafkaTopic) ? kafkaTopic : ''}
                              onChange={e => {
                                if (e.target.value) setKafkaTopic(e.target.value);
                              }}
                              aria-label="Select existing Kafka topic"
                              className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            >
                              <option value="">Topics...</option>
                              {kafkaStatus.topics.map(t => (
                                <option key={t.name} value={t.name}>
                                  {t.name} ({t.totalMessages})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#1473E6]" />
                            <span>Consumer Group ID</span>
                            <InfoTip text="Tracks committed partition offsets for fault-tolerant stream reads." />
                          </label>
                          <input
                            type="text"
                            value={kafkaConsumerGroup}
                            onChange={e => setKafkaConsumerGroup(e.target.value)}
                            placeholder="xlr8-golden-schema-cg"
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1E2229]">Partitions (if new topic)</label>
                          <select
                            value={kafkaPartitions}
                            onChange={e => setKafkaPartitions(Number(e.target.value))}
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                          >
                            <option value={4}>4 Partitions</option>
                            <option value={6}>6 Partitions</option>
                            <option value={12}>12 Partitions</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                            <span>Auto Offset Reset</span>
                            <InfoTip text="Read from beginning of log (earliest) or only newly produced messages (latest)." />
                          </label>
                          <select
                            value={kafkaOffsetReset}
                            onChange={e => setKafkaOffsetReset(e.target.value as 'earliest' | 'latest')}
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                          >
                            <option value="earliest">earliest</option>
                            <option value="latest">latest</option>
                          </select>
                        </div>
                      </div>

                      {kafkaError && <p className="text-xs text-rose-700 font-medium">{kafkaError}</p>}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setKafkaSetupStep(1)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#1E2229] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Edit Cluster</span>
                        </button>

                        <button
                          type="button"
                          disabled={kafkaBusy}
                          onClick={handleBindKafkaTopic}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                        >
                          <span>{kafkaBusy ? 'Binding...' : 'Bind Topic & Group'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Live Stream Consumption */}
                  {kafkaSetupStep === 3 && (
                    <div className="rounded-xl border border-[#E1E5EA] bg-[#F8FAFC] p-4 space-y-3">
                      {hasLoadedRows ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 text-xs">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="font-semibold text-[#1E2229]">Connected &amp; Ready</span>
                            <span className="text-[#64748B] tabular-nums">
                              · {parsedSource.rows.length}{' '}
                              {parsedSource.rows.length === 1 ? 'message' : 'messages'} consumed
                            </span>
                            <InfoTip
                              text={
                                kafkaStatus.detail ||
                                `Topic ${kafkaTopic} · Consumer Group ${kafkaConsumerGroup} · Lag ${kafkaStatus.consumerLag}`
                              }
                            />
                          </div>

                          <div className="flex items-center gap-3 text-xs">
                            <button
                              type="button"
                              disabled={kafkaBusy}
                              onClick={handleConsumeKafkaTopic}
                              className="inline-flex items-center gap-1 font-semibold text-[#1473E6] hover:underline whitespace-nowrap cursor-pointer disabled:opacity-60"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>{kafkaBusy ? 'Consuming...' : 'Poll Topic'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setKafkaSetupStep(2)}
                              className="inline-flex items-center gap-1 font-semibold text-[#475569] hover:text-[#1E2229] whitespace-nowrap cursor-pointer"
                            >
                              <ArrowLeft className="w-3 h-3" />
                              <span>Topic Settings</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2 text-xs text-[#475569]">
                              <Workflow className="w-3.5 h-3.5 text-[#1473E6] shrink-0" />
                              <span className="font-semibold text-[#1E2229] font-mono">{kafkaTopic}</span>
                              <span className="text-[#64748B] tabular-nums">
                                · {kafkaPartitions} partitions · {kafkaStatus.consumerLag} lag
                              </span>
                              <InfoTip
                                text={
                                  kafkaStatus.detail ||
                                  `Broker ${kafkaBrokers} · Group ${kafkaConsumerGroup} · Offset reset ${kafkaOffsetReset}`
                                }
                              />
                            </div>

                            <button
                              type="button"
                              disabled={kafkaBusy}
                              onClick={handleConsumeKafkaTopic}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              <span>{kafkaBusy ? 'Consuming...' : 'Consume Topic Messages'}</span>
                            </button>
                          </div>

                          {kafkaError && <p className="text-xs text-[#475569]">{kafkaError}</p>}

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => setKafkaSetupStep(2)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#1E2229] whitespace-nowrap cursor-pointer"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              <span>Back to Topic</span>
                            </button>

                            <button
                              type="button"
                              disabled={kafkaBusy}
                              onClick={handleProduceSampleKafkaEvent}
                              className="text-xs font-semibold text-[#1473E6] hover:underline whitespace-nowrap cursor-pointer disabled:opacity-60"
                            >
                              Publish test message
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ONLINE API / CLOUD CONNECTOR CONFIGURATOR (External Store, Vendor Feed, Carrier Registry) */}
              {isOnlineApiConnector && onlineConfig && (
                <div className="rounded-xl border border-[#E1E5EA] bg-[#F8FAFC] p-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                        <Plug className="w-3.5 h-3.5 text-[#1473E6]" />
                        <span>Connector Provider</span>
                      </label>
                      <select
                        value={selectedProvider}
                        onChange={e => setSelectedProvider(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                      >
                        {onlineConfig.providers.map(p => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-[#1473E6]" />
                        <span>{onlineConfig.endpointLabel}</span>
                      </label>
                      <input
                        type="text"
                        value={endpointUrl}
                        onChange={e => setEndpointUrl(e.target.value)}
                        placeholder={onlineConfig.endpointPlaceholder}
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-[#1473E6]" />
                        <span>Authentication Method</span>
                      </label>
                      <select
                        value={authMethod}
                        onChange={e =>
                          setAuthMethod(e.target.value as NonNullable<IngestionSource['authMethod']>)
                        }
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                      >
                        <option value="OAuth 2.0 Bearer">OAuth 2.0 Bearer Token</option>
                        <option value="API Secret / Web SDK Tag">API Secret / Key</option>
                        <option value="mTLS / Kafka SASL">mTLS / Kafka SASL</option>
                        <option value="Service Role">IAM Service Role / Bucket Key</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1E2229]">
                        Token / Secret Key (Optional)
                      </label>
                      <input
                        type="password"
                        value={authToken}
                        onChange={e => setAuthToken(e.target.value)}
                        placeholder="Enter connector token or key..."
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-[#475569]">Sync Mode:</span>
                      {(['Real-Time Streaming', 'Hourly Sync', 'One-Time Pull'] as const).map(mode => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setSyncSchedule(mode)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                            syncSchedule === mode
                              ? 'bg-[#1473E6] text-white border-[#1473E6]'
                              : 'bg-white text-[#475569] border-[#CBD5E1] hover:border-[#1473E6]'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleFetchOnlineEndpoint}
                      disabled={connectionStatus.state === 'connecting'}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>
                        {connectionStatus.state === 'connecting'
                          ? 'Connecting...'
                          : 'Test & Fetch Live Payload'}
                      </span>
                    </button>
                  </div>

                  {connectionStatus.state !== 'idle' && connectionStatus.message && (
                    <div
                      className={`text-xs font-medium px-3 py-2 rounded-lg border ${
                        connectionStatus.state === 'connected'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : connectionStatus.state === 'error'
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-blue-50 border-blue-200 text-blue-900'
                      }`}
                    >
                      {connectionStatus.message}
                    </div>
                  )}
                </div>
              )}

              {parsedSource.error && (
                <div className="flex items-center gap-1.5 text-xs text-rose-700 font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{parsedSource.error}</span>
                </div>
              )}

              {/* DIRECT INPUT MODE (Any CSV / JSON Payload) */}
              {selectedPreset.id === 'custom_file' && (
                <div className="space-y-3">
                  {hasLoadedRows && (
                    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E2E8F0]/70">
                      <button
                        type="button"
                        onClick={() => setInspectViewMode('table')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          inspectViewMode === 'table'
                            ? 'bg-white text-[#1E2229] shadow-sm'
                            : 'text-[#475569] hover:text-[#1E2229]'
                        }`}
                      >
                        Table Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectViewMode('raw')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          inspectViewMode === 'raw'
                            ? 'bg-white text-[#1E2229] shadow-sm'
                            : 'text-[#475569] hover:text-[#1E2229]'
                        }`}
                      >
                        Raw {parsedSource.detectedFormat}
                      </button>
                    </div>
                  )}

                  {hasLoadedRows && inspectViewMode === 'table' ? (
                    <div className="overflow-x-auto border border-[#E1E5EA] rounded-xl bg-white">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F8FAFC] border-b border-[#E1E5EA] text-[#475569] font-semibold">
                            <th className="py-2 px-3 w-10">#</th>
                            {parsedSource.columns.map(col => (
                              <th key={col} className="py-2 px-3 font-mono whitespace-nowrap">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E1E5EA]">
                          {parsedSource.rows.slice(0, 4).map((row, idx) => (
                            <tr key={idx} className="hover:bg-[#F8FAFC]/80">
                              <td className="py-2 px-3 font-mono text-[#64748B] tabular-nums">{idx + 1}</td>
                              {parsedSource.columns.map(col => (
                                <td
                                  key={col}
                                  className="py-2 px-3 text-[#1E2229] whitespace-nowrap max-w-[200px] truncate"
                                >
                                  {String(row[col] ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <textarea
                      value={rawInput}
                      onChange={e => handleRawInputChange(e.target.value)}
                      rows={6}
                      spellCheck={false}
                      placeholder={`Paste ${selectedPreset.title} CSV rows (header + data rows) or JSON array here...`}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#0F172A] text-slate-100 font-mono text-xs p-3.5 focus:outline-none focus:border-[#1473E6]"
                    />
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D0D7DE] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#1E2229] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change Source</span>
                </button>

                <button
                  type="button"
                  disabled={!hasLoadedRows}
                  onClick={() => setActiveStep(3)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:bg-slate-300 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Next: Map to Golden Schema</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* STANDALONE COLLAPSIBLE DATA PREVIEW & RAW PAYLOAD ACCORDION (OUTSIDE MAIN CONTAINER) */}
          {selectedPreset.id !== 'custom_file' && (!isOfflineExcel || hasLoadedRows) && (
            <div className="rounded-2xl border border-[#E1E5EA] bg-white">
              <button
                type="button"
                onClick={() => setIsPayloadAccordionOpen(prev => !prev)}
                aria-expanded={isPayloadAccordionOpen}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] rounded-2xl transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs min-w-0">
                  {hasLoadedRows ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <FileJson className="w-3.5 h-3.5 text-[#1473E6] shrink-0" />
                  )}
                  <span className="font-semibold text-[#1E2229] truncate">
                    {hasLoadedRows
                      ? 'Captured Data & Payload Preview'
                      : `Incoming ${selectedPreset.rawFormat.toUpperCase()} Payload`}
                  </span>
                  <span className="text-[#64748B] tabular-nums whitespace-nowrap">
                    ·{' '}
                    {hasLoadedRows
                      ? `${parsedSource.rows.length} ${parsedSource.rows.length === 1 ? 'row' : 'rows'} (${parsedSource.columns.length} fields)`
                      : 'Optional'}
                  </span>
                  <InfoTip
                    text={
                      hasLoadedRows
                        ? 'Expand to inspect parsed columns or edit raw JSON/CSV before mapping.'
                        : 'Expand to paste a raw JSON or CSV payload directly.'
                    }
                    align="left"
                  />
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] shrink-0">
                  <span>{isPayloadAccordionOpen ? 'Hide' : 'Inspect'}</span>
                  {isPayloadAccordionOpen ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </button>

              {isPayloadAccordionOpen && (
                <div className="p-4 border-t border-[#E1E5EA] bg-[#F8FAFC] rounded-b-2xl space-y-3">
                  {hasLoadedRows && !isOfflineExcel && !excelParsedData && (
                    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E2E8F0]/70">
                      <button
                        type="button"
                        onClick={() => setInspectViewMode('table')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          inspectViewMode === 'table'
                            ? 'bg-white text-[#1E2229] shadow-sm'
                            : 'text-[#475569] hover:text-[#1E2229]'
                        }`}
                      >
                        Table Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectViewMode('raw')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          inspectViewMode === 'raw'
                            ? 'bg-white text-[#1E2229] shadow-sm'
                            : 'text-[#475569] hover:text-[#1E2229]'
                        }`}
                      >
                        Raw {parsedSource.detectedFormat}
                      </button>
                    </div>
                  )}

                  {hasLoadedRows && (inspectViewMode === 'table' || isOfflineExcel || excelParsedData !== null) ? (
                    <div className="overflow-x-auto border border-[#E1E5EA] rounded-xl bg-white">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F8FAFC] border-b border-[#E1E5EA] text-[#475569] font-semibold">
                            <th className="py-2 px-3 w-10">#</th>
                            {parsedSource.columns.map(col => (
                              <th key={col} className="py-2 px-3 font-mono whitespace-nowrap">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E1E5EA]">
                          {parsedSource.rows.slice(0, 4).map((row, idx) => (
                            <tr key={idx} className="hover:bg-[#F8FAFC]/80">
                              <td className="py-2 px-3 font-mono text-[#64748B] tabular-nums">{idx + 1}</td>
                              {parsedSource.columns.map(col => (
                                <td
                                  key={col}
                                  className="py-2 px-3 text-[#1E2229] whitespace-nowrap max-w-[200px] truncate"
                                >
                                  {String(row[col] ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    !isOfflineExcel &&
                    !excelParsedData && (
                      <textarea
                        value={rawInput}
                        onChange={e => handleRawInputChange(e.target.value)}
                        rows={6}
                        spellCheck={false}
                        placeholder={
                          selectedPreset.rawFormat === 'json'
                            ? `Paste ${selectedPreset.title} JSON array or event object here...`
                            : `Paste ${selectedPreset.title} CSV rows (header + data rows) here...`
                        }
                        className="w-full rounded-xl border border-[#CBD5E1] bg-[#0F172A] text-slate-100 font-mono text-xs p-3.5 focus:outline-none focus:border-[#1473E6]"
                      />
                    )
                  )}
                </div>
              )}
            </div>
          )}
        </>
        )}

        {/* STEP 3: MAP FIELDS */}
        {activeStep === 3 && (
          <div className="bg-white rounded-2xl border border-[#E1E5EA]">
            <div className="bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-5 py-3.5 rounded-t-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  Map Incoming Fields to Golden Schema
                </h2>
                <InfoTip
                  tone="light"
                  text="Auto-matched fields map to Customer 360; unmapped fields stay in extensibleTraits."
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={savingContract || mappings.length === 0}
                  onClick={() => handleSaveMappingContract(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{savingContract ? 'Saving...' : activeSavedContract ? 'Update Contract' : 'Save Contract'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRerunAutoMap}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Auto-Map</span>
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      readiness.hasIdentity ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {readiness.hasIdentity ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <AlertTriangle className="w-4 h-4" />
                    )}
                    <span>{readiness.hasIdentity ? 'Identity Key Ready' : 'Map 1 Identity Key'}</span>
                    <InfoTip text="Required: Map at least one key (email, phone, crmId, or cookieId) so profiles can stitch." />
                  </span>

                  <span className="text-[#94A3B8]">·</span>
                  <span className="text-[#1E2229] font-medium tabular-nums">
                    {readiness.mappedGoldenCount} Golden Fields
                  </span>

                  <span className="text-[#94A3B8]">·</span>
                  <span className="inline-flex items-center gap-1.5 text-[#475569] tabular-nums">
                    <span>{readiness.extensibleCount} Extensible Traits</span>
                    <InfoTip text="Unmapped columns are automatically preserved inside extensibleTraits so zero data is lost." />
                  </span>

                  {activeSavedContract && (
                    <>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="text-[#0D66D0] font-semibold">
                        Saved Contract ({activeSourceKey})
                      </span>
                    </>
                  )}
                </div>

                {contractNotice && (
                  <span className="text-emerald-700 font-semibold">{contractNotice}</span>
                )}
              </div>

              <div className="overflow-x-auto border border-[#E1E5EA] rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E1E5EA] text-[#475569] font-semibold">
                      <th className="py-2.5 px-3.5">Source Column</th>
                      <th className="py-2.5 px-3.5">Sample</th>
                      <th className="py-2.5 px-3.5">Golden Field</th>
                      <th className="py-2.5 px-3.5">Normalization</th>
                      <th className="py-2.5 px-3.5">DULE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E5EA]">
                    {mappings.map(rule => {
                      const contractDef = GOLDEN_SCHEMA_CONTRACT.find(c => c.key === rule.targetField);
                      const duleText = contractDef
                        ? contractDef.duleLabels.join(' · ')
                        : rule.targetField === '__custom_trait__'
                        ? 'C2'
                        : '—';

                      return (
                        <tr key={rule.sourceColumn} className="hover:bg-[#F8FAFC]/80">
                          <td className="py-2 px-3.5 font-mono font-semibold text-[#1E2229] whitespace-nowrap">
                            {rule.sourceColumn}
                          </td>
                          <td className="py-2 px-3.5 text-[#64748B] max-w-[160px] truncate">
                            {rule.sampleValue || '—'}
                          </td>
                          <td className="py-1.5 px-3.5">
                            <select
                              value={rule.targetField}
                              onChange={e => handleUpdateMapping(rule.sourceColumn, 'targetField', e.target.value)}
                              className="w-full min-w-[210px] rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            >
                              <optgroup label="Identity Spine">
                                {GOLDEN_SCHEMA_CONTRACT.filter(c => c.group === 'Identity Spine').map(c => (
                                  <option key={c.key} value={c.key}>
                                    {c.label}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="Person & Location">
                                {GOLDEN_SCHEMA_CONTRACT.filter(c => c.group === 'Person & Location').map(c => (
                                  <option key={c.key} value={c.key}>
                                    {c.label}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="Behavior & Spend">
                                {GOLDEN_SCHEMA_CONTRACT.filter(c => c.group === 'Behavior & Spend').map(c => (
                                  <option key={c.key} value={c.key}>
                                    {c.label}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="Consent & Privacy">
                                {GOLDEN_SCHEMA_CONTRACT.filter(c => c.group === 'Consent & Privacy').map(c => (
                                  <option key={c.key} value={c.key}>
                                    {c.label}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="Other">
                                <option value="__custom_trait__">Extensible Trait ({rule.sourceColumn})</option>
                                <option value="__ignore__">Ignore Column</option>
                              </optgroup>
                            </select>
                          </td>
                          <td className="py-1.5 px-3.5">
                            <select
                              value={rule.transform}
                              disabled={rule.targetField === '__ignore__' || rule.targetField === '__custom_trait__'}
                              onChange={e => handleUpdateMapping(rule.sourceColumn, 'transform', e.target.value)}
                              className="w-full min-w-[165px] rounded-lg border border-[#CBD5E1] bg-white disabled:bg-[#F1F5F9] disabled:text-[#94A3B8] px-2.5 py-1.5 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                            >
                              {TRANSFORM_OPTIONS.map(opt => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-3.5 font-mono text-[#475569] whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <span>{duleText}</span>
                              {contractDef && <InfoTip text={contractDef.description} align="right" />}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* COLLAPSIBLE LIVE STREAM SCHEMA DRIFT ACCORDION */}
              <div className="rounded-xl border border-[#E1E5EA] bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => setIsDriftOpen(prev => !prev)}
                  aria-expanded={isDriftOpen}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F1F5F9]/70 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-xs min-w-0">
                    {unmappedDriftFields.length > 0 ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    <span className="font-semibold text-[#1E2229]">Live Stream Schema Drift</span>
                    <span className="text-[#64748B] tabular-nums whitespace-nowrap">
                      · {unmappedDriftFields.length > 0
                        ? `${unmappedDriftFields.length} unmapped ${unmappedDriftFields.length === 1 ? 'field' : 'fields'} in extensibleTraits`
                        : 'No unmapped stream fields'}
                    </span>
                    <InfoTip text="Unexpected fields arriving during live streaming are safely preserved in extensibleTraits until you promote them to a Golden Field and replay any quarantined DLQ records." />
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] shrink-0">
                    <span>{isDriftOpen ? 'Hide' : 'Review'}</span>
                    {isDriftOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>

                {isDriftOpen && (
                  <div className="border-t border-[#E1E5EA] bg-white rounded-b-xl p-4 space-y-3">
                    {driftFields.length === 0 ? (
                      <p className="text-xs text-[#64748B]">
                        When a live Web SDK or Kafka event arrives with unexpected or renamed keys, they appear here automatically without dropping data.
                      </p>
                    ) : (
                      <div className="overflow-x-auto border border-[#E1E5EA] rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#F8FAFC] border-b border-[#E1E5EA] text-[#475569] font-semibold">
                              <th className="py-2 px-3">Drifted Field</th>
                              <th className="py-2 px-3">Source</th>
                              <th className="py-2 px-3">Sample</th>
                              <th className="py-2 px-3">Hits</th>
                              <th className="py-2 px-3">Promote / Map To</th>
                              <th className="py-2 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E1E5EA]">
                            {driftFields.map(entry => {
                              const currentSel = driftSelections[entry.id] || {
                                targetField: (entry.mappedTarget || '__custom_trait__') as GoldenFieldKey,
                                transform: 'direct_string' as NormalizationTransform,
                              };
                              return (
                                <tr key={entry.id} className="hover:bg-[#F8FAFC]">
                                  <td className="py-2 px-3 font-mono font-semibold text-[#1E2229] whitespace-nowrap">
                                    {entry.fieldKey}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-[#475569] whitespace-nowrap">
                                    {entry.sourceKey}
                                  </td>
                                  <td className="py-2 px-3 text-[#64748B] max-w-[140px] truncate">
                                    {entry.sampleValue || '—'}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-[#475569] tabular-nums">
                                    {entry.occurrences}
                                  </td>
                                  <td className="py-1.5 px-3">
                                    <select
                                      value={currentSel.targetField}
                                      onChange={e => {
                                        const targetKey = e.target.value as GoldenFieldKey;
                                        const contract = GOLDEN_SCHEMA_CONTRACT.find(c => c.key === targetKey);
                                        setDriftSelections(prev => ({
                                          ...prev,
                                          [entry.id]: {
                                            targetField: targetKey,
                                            transform: contract?.defaultTransform || 'direct_string',
                                          },
                                        }));
                                      }}
                                      className="w-full min-w-[190px] rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                                    >
                                      {GOLDEN_SCHEMA_CONTRACT.map(c => (
                                        <option key={c.key} value={c.key}>
                                          {c.label}
                                        </option>
                                      ))}
                                      <option value="__custom_trait__">Keep in Extensible Traits</option>
                                      <option value="__ignore__">Ignore Field</option>
                                    </select>
                                  </td>
                                  <td className="py-1.5 px-3 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      disabled={resolvingDriftId === entry.id}
                                      onClick={() => handleResolveDriftField(entry)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                                    >
                                      <span>
                                        {resolvingDriftId === entry.id
                                          ? 'Applying...'
                                          : entry.status === 'UNMAPPED'
                                          ? 'Apply & Replay DLQ'
                                          : 'Update'}
                                      </span>
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D0D7DE] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#1E2229] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPreviewRowIdx(0);
                    setActiveStep(4);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Preview Golden Output</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: PREVIEW & CHECK */}
        {activeStep === 4 && (
          <div className="bg-white rounded-2xl border border-[#E1E5EA]">
            <div className="bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-5 py-3.5 rounded-t-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  Preview Golden Output & Stitching Check
                </h2>
                <InfoTip
                  tone="light"
                  text="Verify normalized JSON records and dry-run profile merges before writing to Customer 360."
                />
              </div>

              {adaptedRows.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <Eye className="w-3.5 h-3.5 text-sky-200" />
                  <select
                    value={previewRowIdx}
                    onChange={e => setPreviewRowIdx(Number(e.target.value))}
                    className="rounded-lg border border-white/25 bg-[#0F172A]/80 px-2.5 py-1 text-xs font-semibold text-white focus:outline-none focus:border-sky-300"
                  >
                    {adaptedRows.map((r, i) => (
                      <option key={r.rowIndex} value={i}>
                        Inspect Row #{r.rowIndex} ({r.status === 'valid' ? 'Valid' : 'Quarantined'})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="p-5 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums">
                <span className="font-semibold text-emerald-700">{validRows.length} Valid ({GOLDEN_SCHEMA_VERSION})</span>
                <span className="text-[#94A3B8]">·</span>
                <span className={quarantinedRows.length > 0 ? 'font-semibold text-rose-700' : 'text-[#475569]'}>
                  {quarantinedRows.length} Quarantined
                </span>
                <InfoTip text="Records failing Identity Spine, Timestamp, Enum, or Numeric validation are routed to Quarantine/DLQ instead of corrupting Customer 360 or PACT metrics." />
                <span className="text-[#94A3B8]">·</span>
                <span className="text-emerald-700 font-semibold">
                  {validRows.filter(r => r.consentVerified).length} Consent-Verified
                </span>
                <span className="text-[#94A3B8]">·</span>
                <span className="text-[#0D66D0] font-semibold">
                  {stitchingDryRun.filter(d => d.action === 'Merge Existing').length} Profile Merges
                </span>
              </div>

              {selectedPreviewRow && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[#E1E5EA] overflow-hidden">
                    <div className="bg-[#F8FAFC] border-b border-[#E1E5EA] px-3.5 py-2 text-xs font-semibold text-[#475569]">
                      Raw Input · Row #{selectedPreviewRow.rowIndex}
                    </div>
                    <pre className="p-3.5 bg-[#0F172A] text-slate-200 font-mono text-[11px] overflow-x-auto max-h-60 leading-relaxed">
                      {JSON.stringify(selectedPreviewRow.raw, null, 2)}
                    </pre>
                  </div>

                  <div className="rounded-xl border border-[#C5DCFA] overflow-hidden">
                    <div className="bg-[#EFF6FF] border-b border-[#C5DCFA] px-3.5 py-2 text-xs font-semibold text-[#0D66D0] flex items-center justify-between">
                      <span>Canonical Golden {selectedPreviewRow.schemaVersion} Output</span>
                      {selectedPreviewRow.normalizationNotes.length > 0 && (
                        <InfoTip
                          text={selectedPreviewRow.normalizationNotes.join(' | ')}
                          align="right"
                        />
                      )}
                    </div>
                    <pre className="p-3.5 bg-[#0B172A] text-sky-100 font-mono text-[11px] overflow-x-auto max-h-60 leading-relaxed">
                      {JSON.stringify(
                        {
                          schema_version: selectedPreviewRow.schemaVersion,
                          user_key: selectedPreviewRow.userKey,
                          consent_verified: selectedPreviewRow.consentVerified,
                          profile: selectedPreviewRow.goldenProfileV1,
                          event: selectedPreviewRow.goldenEventV1,
                        },
                        null,
                        2
                      )}
                    </pre>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto border border-[#E1E5EA] rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E1E5EA] text-[#475569] font-semibold">
                      <th className="py-2 px-3.5">Row</th>
                      <th className="py-2 px-3.5">Status</th>
                      <th className="py-2 px-3.5">Identity Keys</th>
                      <th className="py-2 px-3.5">Spend · Tier</th>
                      <th className="py-2 px-3.5">Stitch Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E5EA]">
                    {adaptedRows.map((row, idx) => {
                      const dry = stitchingDryRun[idx];
                      return (
                        <tr
                          key={row.rowIndex}
                          onClick={() => setPreviewRowIdx(idx)}
                          className={`cursor-pointer transition-colors ${
                            previewRowIdx === idx ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#F8FAFC]/80'
                          }`}
                        >
                          <td className="py-2 px-3.5 font-mono text-[#475569] tabular-nums">#{row.rowIndex}</td>
                          <td className="py-2 px-3.5 whitespace-nowrap">
                            {row.status === 'valid' ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Valid</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Quarantined</span>
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3.5 font-mono text-[#1E2229]">
                            {row.identifiersFound.length > 0
                              ? row.identifiersFound.join(' · ')
                              : row.quarantineReason}
                          </td>
                          <td className="py-2 px-3.5 text-[#1E2229] tabular-nums whitespace-nowrap">
                            ${row.goldenRecord.commerce.totalSpend.toLocaleString()} ·{' '}
                            {row.goldenRecord.commerce.customerTier || 'Bronze'}
                          </td>
                          <td className="py-2 px-3.5 whitespace-nowrap">
                            <span
                              className={
                                dry.action === 'Merge Existing'
                                  ? 'font-semibold text-[#0D66D0]'
                                  : dry.action === 'Quarantined'
                                  ? 'text-rose-700'
                                  : 'text-[#1E2229]'
                              }
                            >
                              {dry.action}
                              {dry.matchedProfileName ? ` (${dry.matchedProfileName})` : ''}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setActiveStep(3)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D0D7DE] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#1E2229] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Adjust Mapping</span>
                </button>

                <button
                  type="button"
                  disabled={validRows.length === 0}
                  onClick={() => setActiveStep(5)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:bg-slate-300 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Continue to Ingest</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: DULE GOVERNANCE & LIVE CDP INGEST */}
        {activeStep === 5 && (
          <div className="bg-white rounded-2xl border border-[#E1E5EA]">
            <div className="bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-5 py-3.5 rounded-t-2xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  DULE Governance & Live CDP Ingestion
                </h2>
                <InfoTip
                  tone="light"
                  text="Bind dataset metadata, register online connector if configured, and write Golden records into CDP profiles."
                />
              </div>
            </div>

            <div className="p-5 space-y-5">
              {!ingestionResult ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#1E2229]">Dataset Name</label>
                      <input
                        type="text"
                        value={datasetName}
                        onChange={e => setDatasetName(e.target.value)}
                        placeholder={selectedPreset.defaultDatasetName}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-medium text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#1E2229]">Pipeline Mode</label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['Streaming', 'Batch', 'Federated Zero-Copy'] as const).map(mode => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setIngestionType(mode)}
                            className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                              ingestionType === mode
                                ? 'bg-[#1473E6] text-white border-[#1473E6]'
                                : 'bg-white text-[#475569] border-[#CBD5E1] hover:border-[#1473E6]'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {(isWebSdk || isKafkaSource || isOnlineApiConnector) && (
                    <div className="rounded-xl border border-[#C5DCFA] bg-[#EFF6FF]/60 px-4 py-3 text-xs text-[#1E2229] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {isWebSdk ? (
                          <>
                            Client-Side Web SDK <strong>{sdkSiteName.trim() || 'E-Commerce Storefront'}</strong> (
                            <span className="font-mono">{sdkDatastreamId.trim() || 'ds_ecom_web_01'}</span>) will also
                            be registered in CDP Sources.
                          </>
                        ) : isKafkaSource ? (
                          <>
                            Apache Kafka topic <strong className="font-mono">{kafkaTopic.trim() || 'cdp.events.raw'}</strong> (
                            group <span className="font-mono">{kafkaConsumerGroup.trim() || 'xlr8-golden-schema-cg'}</span>) will also
                            be registered in CDP Sources.
                          </>
                        ) : (
                          <>
                            Online connector <strong>{selectedProvider}</strong> ({syncSchedule}) will also be registered
                            in CDP Sources.
                          </>
                        )}
                      </span>
                      <span className="font-mono text-[#0D66D0]">
                        {isWebSdk
                          ? 'Client-Side Web SDK'
                          : isKafkaSource
                          ? `Kafka (${kafkaProtocol})`
                          : authMethod}
                      </span>
                    </div>
                  )}

                  {/* Compact DULE Labels */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#1E2229]">
                      <span>DULE Privacy Labels</span>
                      <InfoTip text="Adobe RT-CDP governance tags controlling downstream ad activation and masking." />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {DULE_LABEL_OPTIONS.map(lbl => {
                        const active = selectedDuleLabels.includes(lbl.code);
                        return (
                          <button
                            key={lbl.code}
                            type="button"
                            title={lbl.title}
                            onClick={() => toggleDuleLabel(lbl.code)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'border-[#1473E6] bg-[#EFF6FF] text-[#0D66D0]'
                                : 'border-[#E1E5EA] bg-[#F8FAFC] text-[#475569] hover:border-[#94A3B8]'
                            }`}
                          >
                            <span>{lbl.code}</span>
                            {active && <Check className="w-3 h-3" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E1E5EA]">
                    <button
                      type="button"
                      onClick={() => setActiveStep(4)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D0D7DE] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#1E2229] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      disabled={validRows.length === 0}
                      onClick={handleIngestIntoCdp}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:bg-slate-300 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Ingest {validRows.length} Valid Records into CDP</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center gap-3 text-emerald-800">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    <div>
                      <div className="text-sm font-bold text-[#1E2229]">
                        Ingested into Golden Schema · {ingestionResult.datasetName}
                      </div>
                      <div className="text-xs text-[#475569] tabular-nums">
                        {ingestionResult.totalProcessed} records adapted · {ingestionResult.profilesCreated} new
                        profiles · {ingestionResult.profilesUpdated + ingestionResult.profilesMerged} stitched ·{' '}
                        {ingestionResult.quarantinedSkipped} quarantined
                        {ingestionResult.connectedSourceName
                          ? ` · Source "${ingestionResult.connectedSourceName}" active`
                          : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E1E5EA]">
                    <button
                      type="button"
                      onClick={() => {
                        handleClearLoadedData();
                        setActiveStep(1);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D0D7DE] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#1E2229] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Ingest Another Source</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('datasets')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D7DE] bg-white hover:border-[#1473E6] text-xs font-semibold text-[#1E2229] hover:text-[#1473E6] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Database className="w-3.5 h-3.5" />
                        <span>Datasets</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('identities')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D7DE] bg-white hover:border-[#1473E6] text-xs font-semibold text-[#1E2229] hover:text-[#1473E6] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <GitMerge className="w-3.5 h-3.5" />
                        <span>Identity Graph</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('profiles')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Customer 360 Profiles</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Golden Schema Spec Modal */}
      {showSpecModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowSpecModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E1E5EA] shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E1E5EA] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#1E2229]">
                  Canonical Golden Schema Contract · Active {schemaEvolution.activeSchemaVersion || GOLDEN_SCHEMA_VERSION}
                </h2>
                <p className="text-xs text-[#64748B]">
                  Standardized Customer Profile &amp; Event/PACT Outcome contracts · Nullable optional attributes · Non-breaking version evolution
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSpecModal(false)}
                aria-label="Close Golden Schema Spec"
                className="p-1.5 rounded-lg text-[#475569] hover:text-[#1E2229] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Primary Spec Section Tabs */}
            <div className="px-5 pt-3 border-b border-[#E1E5EA] flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC]">
              <div className="flex flex-wrap items-center gap-1.5 pb-2.5">
                {[
                  { id: 'profile' as const, label: 'Customer Profile (21 Fields)' },
                  { id: 'event' as const, label: 'Event & PACT Outcome' },
                  { id: 'evolution' as const, label: `Versions, Aliases & Topics (${schemaEvolution.activeSchemaVersion})` },
                  { id: 'json_schema' as const, label: 'JSON Schema (Draft 2020-12)' },
                ].map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSpecModalTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      specModalTab === t.id
                        ? 'bg-[#1473E6] text-white border-[#1473E6]'
                        : 'bg-white text-[#475569] border-[#E1E5EA] hover:border-[#1473E6]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="text-[11px] text-[#475569] pb-2.5 tabular-nums">
                {goldenHealth.totalValidated > 0
                  ? `${goldenHealth.passRatePct}% Pass · ${goldenHealth.totalQuarantined} Quarantined · ${goldenHealth.consentEligibilityPct}% Consent`
                  : `Active ${schemaEvolution.activeSchemaVersion || 'v2'} · Backward-compatible`}
              </div>
            </div>

            {specModalTab === 'profile' && (
              <>
                <div className="px-5 py-2.5 border-b border-[#E1E5EA] flex flex-wrap items-center gap-1.5 bg-white">
                  {(
                    ['All', 'Identity Spine', 'Person & Location', 'Behavior & Spend', 'Consent & Privacy'] as const
                  ).map(group => (
                    <button
                      key={group}
                      type="button"
                      onClick={() => setContractFilterGroup(group)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                        contractFilterGroup === group
                          ? 'bg-[#EFF6FF] text-[#1473E6] border-[#BFDBFE]'
                          : 'bg-white text-[#475569] border-[#E1E5EA] hover:border-[#1473E6]'
                      }`}
                    >
                      {group}
                    </button>
                  ))}
                </div>

                <div className="overflow-y-auto p-5">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E1E5EA] text-[#475569] font-semibold">
                        <th className="py-2 pr-3">Field</th>
                        <th className="py-2 px-3">Group</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">DULE</th>
                        <th className="py-2 pl-3">Example</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E1E5EA]">
                      {filteredContractFields.map(f => (
                        <tr key={f.key} title={f.description} className="hover:bg-[#F8FAFC]">
                          <td className="py-2 pr-3 font-mono font-semibold text-[#1E2229] whitespace-nowrap">
                            {f.key}
                          </td>
                          <td className="py-2 px-3 text-[#475569] whitespace-nowrap">{f.group}</td>
                          <td className="py-2 px-3 font-mono text-[#0D66D0] whitespace-nowrap">{f.dataType}</td>
                          <td className="py-2 px-3 font-mono text-[#475569] whitespace-nowrap">
                            {f.duleLabels.join(' · ')}
                          </td>
                          <td className="py-2 pl-3 font-mono text-[#64748B] truncate max-w-[200px]">{f.example}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {specModalTab === 'event' && (
              <div className="overflow-y-auto p-5 space-y-4">
                <p className="text-xs text-[#475569]">
                  Canonical schema enforced across storefront events, Apache Kafka streams, Databricks Delta ingestion, and external PACT outcome postbacks (<code className="font-mono text-[#1E2229]">POST /api/v1/pact/outcomes</code>).
                </p>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E1E5EA] text-[#475569] font-semibold">
                      <th className="py-2 pr-3">Field</th>
                      <th className="py-2 px-3">Type</th>
                      <th className="py-2 px-3">Requirement</th>
                      <th className="py-2 pl-3">Normalization &amp; Validation Rule</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E5EA]">
                    {[
                      { field: 'schema_version', type: 'string', req: 'Required', rule: 'Defaults to "v1"; unknown major versions quarantine.' },
                      { field: 'event_id', type: 'string', req: 'Required', rule: 'Idempotent 10m deduplication key across SDK/Kafka retries.' },
                      { field: 'event_type', type: 'enum', req: 'Required', rule: 'Canonical CDP & PACT enums (Purchase, QualifiedLead, PactOutcomeVerified, x_*/custom:*).' },
                      { field: 'pact_id', type: 'string', req: 'Required for PACT', rule: 'Links verified outcomes cleanly to guaranteed PACT contract SLA.' },
                      { field: 'user_key', type: 'string', req: 'Required', rule: 'Deterministic key prioritized as email > crmId > phone > cookie > device.' },
                      { field: 'timestamp', type: 'date-time', req: 'Required', rule: 'Normalizes ISO, Unix sec/ms, and SQL dates into UTC ISO-8601.' },
                      { field: 'verified', type: 'boolean', req: 'Required', rule: 'True only when schema passes AND consent_verified === true.' },
                      { field: 'consent_verified', type: 'boolean', req: 'Computed', rule: 'Enforces gdpr_consent === true AND ccpa_opt_out === false.' },
                      { field: 'value_usd', type: 'number', req: 'Optional', rule: 'Parses currency symbols ("$1,280.00") to non-negative USD double.' },
                      { field: 'extensions', type: 'object', req: 'Optional', rule: 'Forward-compatible trait bucket; new fields never break consumers.' },
                    ].map(row => (
                      <tr key={row.field} className="hover:bg-[#F8FAFC]">
                        <td className="py-2 pr-3 font-mono font-semibold text-[#1E2229] whitespace-nowrap">{row.field}</td>
                        <td className="py-2 px-3 font-mono text-[#0D66D0] whitespace-nowrap">{row.type}</td>
                        <td className="py-2 px-3 text-[#475569] whitespace-nowrap">{row.req}</td>
                        <td className="py-2 pl-3 text-[#475569]">{row.rule}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {specModalTab === 'evolution' && (
              <div className="overflow-y-auto p-5 space-y-5">
                {evolutionFeedback && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>{evolutionFeedback}</span>
                  </div>
                )}

                {/* Schema Versions */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                    Schema Version Promotion (Backward-Compatible)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(['v1', 'v1.1', 'v2'] as GoldenSchemaVersionTag[]).map(ver => {
                      const isActive = schemaEvolution.activeSchemaVersion === ver;
                      const meta = schemaEvolution.versionsMetadata[ver];
                      return (
                        <div
                          key={ver}
                          className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                            isActive ? 'border-[#1473E6] bg-[#EFF6FF]/60' : 'border-[#E1E5EA] bg-white'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-[#1E2229]">{ver}</span>
                              {isActive && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-semibold">
                                  <CheckCircle2 className="w-3 h-3" /> Active
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#475569] leading-snug">
                              {meta?.summary || `Golden Schema ${ver} contract`}
                            </p>
                          </div>
                          {!isActive && (
                            <button
                              type="button"
                              disabled={isEvolvingSchema}
                              onClick={async () => {
                                setIsEvolvingSchema(true);
                                const res = await promoteSchemaVersion({ targetVersion: ver });
                                setIsEvolvingSchema(false);
                                if (res.success) {
                                  setEvolutionFeedback(`Active Golden Schema switched to ${ver} without breaking existing feeds.`);
                                }
                              }}
                              className="w-full py-1.5 rounded-lg border border-[#D0D7DE] bg-white hover:border-[#1473E6] text-xs font-semibold text-[#1E2229] hover:text-[#1473E6] cursor-pointer"
                            >
                              Activate {ver}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Promote Optional Field */}
                  <div className="rounded-xl border border-[#E1E5EA] bg-[#F8FAFC] p-3.5 space-y-2.5">
                    <div className="text-xs font-semibold text-[#1E2229]">
                      Promote Nullable Attribute to Canonical Contract
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <select
                        value={promoteVersionTarget}
                        onChange={e => setPromoteVersionTarget(e.target.value as GoldenSchemaVersionTag)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#D0D7DE] bg-white text-xs text-[#1E2229]"
                      >
                        <option value="v1.1">Target v1.1</option>
                        <option value="v2">Target v2</option>
                      </select>
                      <input
                        type="text"
                        value={promoteFieldName}
                        onChange={e => setPromoteFieldName(e.target.value)}
                        placeholder="Field key (e.g. household_size)"
                        className="px-2.5 py-1.5 rounded-lg border border-[#D0D7DE] bg-white text-xs text-[#1E2229]"
                      />
                      <select
                        value={promoteFieldType}
                        onChange={e => setPromoteFieldType(e.target.value as typeof promoteFieldType)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#D0D7DE] bg-white text-xs text-[#1E2229]"
                      >
                        <option value="string">string (nullable)</option>
                        <option value="number">number (nullable)</option>
                        <option value="boolean">boolean (nullable)</option>
                        <option value="date">date (nullable)</option>
                      </select>
                      <button
                        type="button"
                        disabled={isEvolvingSchema || !promoteFieldName.trim()}
                        onClick={async () => {
                          setIsEvolvingSchema(true);
                          const res = await promoteSchemaVersion({
                            targetVersion: promoteVersionTarget,
                            fieldName: promoteFieldName.trim(),
                            dataType: promoteFieldType,
                            nullable: true,
                            description: promoteFieldDesc.trim() || undefined,
                          });
                          setIsEvolvingSchema(false);
                          if (res.success) {
                            setEvolutionFeedback(`Promoted nullable field "${promoteFieldName.trim()}" into ${promoteVersionTarget}.`);
                            setPromoteFieldName('');
                            setPromoteFieldDesc('');
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:bg-slate-300 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Promote Field
                      </button>
                    </div>
                    {schemaEvolution.promotedAttributes.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {schemaEvolution.promotedAttributes.map(attr => (
                          <span
                            key={`${attr.version}-${attr.fieldName}`}
                            className="px-2 py-0.5 rounded border border-[#BFDBFE] bg-white text-[11px] font-mono text-[#0D66D0]"
                          >
                            {attr.fieldName} ({attr.dataType} · {attr.version})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Field Aliases */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                    Field Alias Normalization Rules ({schemaEvolution.aliases.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-[#E1E5EA]">
                    <input
                      type="text"
                      value={newAliasName}
                      onChange={e => setNewAliasName(e.target.value)}
                      placeholder="Incoming alias (e.g. cust_dob)"
                      className="px-2.5 py-1.5 rounded-lg border border-[#D0D7DE] bg-white text-xs text-[#1E2229]"
                    />
                    <select
                      value={newAliasCanonical}
                      onChange={e => setNewAliasCanonical(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D0D7DE] bg-white text-xs text-[#1E2229]"
                    >
                      <option value="date_of_birth">date_of_birth</option>
                      <option value="gender">gender</option>
                      <option value="loyalty_tier">loyalty_tier</option>
                      <option value="email">email</option>
                      <option value="phone">phone</option>
                      <option value="total_spend">total_spend</option>
                      <option value="occurred_at">occurred_at</option>
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#475569] px-1">
                      <input
                        type="checkbox"
                        checked={newAliasReplayDlq}
                        onChange={e => setNewAliasReplayDlq(e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#1473E6]"
                      />
                      <span>Replay matching DLQ</span>
                    </label>
                    <button
                      type="button"
                      disabled={isEvolvingSchema || !newAliasName.trim()}
                      onClick={async () => {
                        setIsEvolvingSchema(true);
                        const res = await registerSchemaAlias({
                          alias: newAliasName.trim(),
                          canonicalField: newAliasCanonical,
                          replayDlq: newAliasReplayDlq,
                        });
                        setIsEvolvingSchema(false);
                        if (res.success) {
                          setEvolutionFeedback(
                            `Alias "${newAliasName.trim()}" -> "${newAliasCanonical}" saved${res.dlqReplayed ? ` (${res.dlqReplayed} DLQ replayed)` : ''}.`
                          );
                          setNewAliasName('');
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:bg-slate-300 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Add Alias Rule
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {schemaEvolution.aliases.slice(0, 14).map(rule => (
                      <span
                        key={rule.alias}
                        className="px-2 py-1 rounded border border-[#E1E5EA] bg-white text-[11px] font-mono text-[#1E2229]"
                      >
                        {rule.alias} <span className="text-[#94A3B8]">→</span>{' '}
                        <strong className="text-[#1473E6]">{rule.canonicalField}</strong>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Registered Event Topics */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                    Registered Kafka Event Topics ({schemaEvolution.registeredTopics.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-[#E1E5EA]">
                    <input
                      type="text"
                      value={newTopicEventType}
                      onChange={e => setNewTopicEventType(e.target.value)}
                      placeholder="Event type (e.g. LoyaltyUpgrade)"
                      className="px-2.5 py-1.5 rounded-lg border border-[#D0D7DE] bg-white text-xs text-[#1E2229]"
                    />
                    <input
                      type="text"
                      value={newTopicName}
                      onChange={e => setNewTopicName(e.target.value)}
                      placeholder="Topic (e.g. cdp.behavioral.events)"
                      className="px-2.5 py-1.5 rounded-lg border border-[#D0D7DE] bg-white text-xs text-[#1E2229]"
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#475569] px-1">
                      <input
                        type="checkbox"
                        checked={newTopicVerifiedPact}
                        onChange={e => setNewTopicVerifiedPact(e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#1473E6]"
                      />
                      <span>PACT outcome eligible</span>
                    </label>
                    <button
                      type="button"
                      disabled={isEvolvingSchema || !newTopicEventType.trim()}
                      onClick={async () => {
                        setIsEvolvingSchema(true);
                        const res = await registerTopicSchema({
                          eventType: newTopicEventType.trim(),
                          topic: newTopicName.trim() || 'cdp.behavioral.events',
                          schemaVersion: schemaEvolution.activeSchemaVersion,
                          verifiedForPact: newTopicVerifiedPact,
                        });
                        setIsEvolvingSchema(false);
                        if (res.success) {
                          setEvolutionFeedback(
                            `Registered event "${newTopicEventType.trim()}" to topic "${newTopicName.trim() || 'cdp.behavioral.events'}".`
                          );
                          setNewTopicEventType('');
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:bg-slate-300 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Register Topic
                    </button>
                  </div>
                  <div className="divide-y divide-[#E1E5EA] border border-[#E1E5EA] rounded-xl bg-white overflow-hidden">
                    {schemaEvolution.registeredTopics.map(t => (
                      <div key={`${t.eventType}-${t.topic}`} className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-semibold text-[#1E2229]">{t.eventType}</span>
                          <span className="text-[#94A3B8]">→</span>
                          <span className="font-mono text-[#0D66D0] truncate">{t.topic}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border whitespace-nowrap shrink-0 ${
                            t.verifiedForPact
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          {t.verifiedForPact ? 'PACT Outcome' : 'CDP Stream'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {specModalTab === 'json_schema' && (
              <div className="overflow-y-auto p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#475569]">
                    Draft 2020-12 Contracts · Served at <code className="font-mono text-[#1E2229]">GET /api/v1/golden-schema/contracts</code>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        JSON.stringify(
                          {
                            schemaVersion: GOLDEN_SCHEMA_VERSION,
                            customerProfile: GOLDEN_CUSTOMER_PROFILE_JSON_SCHEMA_V1,
                            eventAndPactOutcome: GOLDEN_EVENT_PACT_OUTCOME_JSON_SCHEMA_V1,
                          },
                          null,
                          2
                        )
                      );
                      setCopiedSpecJson(true);
                      setTimeout(() => setCopiedSpecJson(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D0D7DE] bg-white hover:border-[#1473E6] text-xs font-semibold text-[#1E2229] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedSpecJson ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#1473E6]" />}
                    <span>{copiedSpecJson ? 'Copied JSON' : 'Copy JSON Schema'}</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-[#0B172A] text-sky-100 font-mono text-[11px] overflow-x-auto leading-relaxed">
                  {JSON.stringify(
                    {
                      schemaVersion: GOLDEN_SCHEMA_VERSION,
                      customerProfile: GOLDEN_CUSTOMER_PROFILE_JSON_SCHEMA_V1,
                      eventAndPactOutcome: GOLDEN_EVENT_PACT_OUTCOME_JSON_SCHEMA_V1,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
