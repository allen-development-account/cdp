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
  X,
  XCircle,
} from 'lucide-react';
import { useCDP } from '../../context/CDPContext';
import { PageBackButton } from '../common/PageBackButton';
import { Dataset, IngestionSource, SchemaField } from '../../types/cdp';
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
  } = useCDP();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Spec modal (keeps main screen uncluttered)
  const [showSpecModal, setShowSpecModal] = useState<boolean>(false);
  const [contractFilterGroup, setContractFilterGroup] = useState<
    'All' | 'Identity Spine' | 'Person & Location' | 'Behavior & Spend' | 'Consent & Privacy'
  >('All');

  // 5-step wizard state
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Step 1: Source type
  const [selectedPreset, setSelectedPreset] = useState<GoldenSourcePreset>(GOLDEN_SOURCE_PRESETS[0]);

  // Step 2 mode flags
  const isOfflineExcel = selectedPreset.id === 'offline_pos_excel';
  const isWebSdk = selectedPreset.id === 'ecommerce_sdk';
  const onlineConfig = ONLINE_INTEGRATION_CATALOG[selectedPreset.id];
  const isOnlineApiConnector = !isWebSdk && Boolean(onlineConfig);

  // Unified collapsible Data Preview & Raw Payload accordion (collapsed by default)
  const [isPayloadAccordionOpen, setIsPayloadAccordionOpen] = useState<boolean>(false);
  const [inspectViewMode, setInspectViewMode] = useState<'table' | 'raw'>('table');

  // Client-Side E-Commerce Web SDK 3-step setup state
  const [sdkSetupStep, setSdkSetupStep] = useState<1 | 2 | 3>(1);
  const [sdkSiteName, setSdkSiteName] = useState<string>('');
  const [sdkSiteDomain, setSdkSiteDomain] = useState<string>('');
  const [sdkDatastreamId, setSdkDatastreamId] = useState<string>('ds_ecom_web_01');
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

  // Step 3: Column mapping rules
  const [mappings, setMappings] = useState<ColumnMappingRule[]>([]);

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
    setMappings(autoMapColumnsToGolden(parsed.columns, parsed.rows));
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
      message: 'Checking website <script> tag and edge collector...',
    }));
    try {
      const res = await fetch('/api/v1/websdk/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          datastreamId: sdkDatastreamId.trim() || 'ds_ecom_web_01',
          siteUrl: sdkSiteDomain.trim(),
          siteName: sdkSiteName.trim() || 'E-Commerce Storefront',
          sinceTimestamp: sdkVerifySinceMs,
        }),
      });
      const data = await res.json();
      setSdkVerifyState({
        checking: false,
        verified: Boolean(data.verified),
        scriptDetected: Boolean(data.checks?.scriptDetected?.ok),
        edgeActive: Boolean(data.checks?.edgeHandshake?.ok),
        liveEventReceived: Boolean(data.checks?.liveEventReceived?.ok),
        message: data.message || 'Verification check completed.',
      });
      if (matchingLiveSdkEvents.length > 0 && !rawInput.trim()) {
        loadSdkEventsIntoAdapter(matchingLiveSdkEvents);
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

  const handleSelectPreset = (preset: GoldenSourcePreset) => {
    setSelectedPreset(preset);
    setConnectionStatus({ state: 'idle' });
    setEndpointUrl('');
    setAuthToken('');
    setSdkSetupStep(1);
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
      setMappings(autoMapColumnsToGolden(parsed.columns, parsed.rows));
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
            setMappings(autoMapColumnsToGolden(parsedExcel.columns, parsedExcel.rows));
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
        setMappings(autoMapColumnsToGolden(parsed.columns, parsed.rows));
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
      setMappings(autoMapColumnsToGolden(parsed.columns, parsed.rows));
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
    setMappings(autoMapColumnsToGolden(parsedSource.columns, parsedSource.rows));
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
            onClick={() => setShowSpecModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D0D7DE] bg-white hover:border-[#1473E6] text-xs font-semibold text-[#1E2229] hover:text-[#1473E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#1473E6]" />
            <span>Golden Schema Spec (21 Fields)</span>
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
                text="A Golden Schema standardizes any online integration or offline file into one Customer 360 XDM model."
              />
            </div>
            <p className="text-xs sm:text-sm text-sky-100/90">
              Connect any online source or upload offline Excel data and ingest it live into Customer 360.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-sky-200 font-medium tabular-nums">
              {profiles.length.toLocaleString()} Profiles Live
            </span>
          </div>
        </div>

        {/* 5-Step Progress Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {(
            [
              { step: 1, title: '1. Source Type', tip: 'Select online integration or offline file source.' },
              {
                step: 2,
                title: isOfflineExcel
                  ? '2. Upload Excel'
                  : isWebSdk
                  ? '2. Install Web SDK'
                  : '2. Connect & Load',
                tip: isOfflineExcel
                  ? 'Upload offline POS Excel or CSV file.'
                  : isWebSdk
                  ? 'Configure storefront, copy your client-side <script>, and verify live events.'
                  : 'Configure endpoint/auth and fetch or paste incoming payload.',
              },
              {
                step: 3,
                title: '3. Map Fields',
                tip: 'Auto-match incoming columns to Golden XDM fields.',
              },
              {
                step: 4,
                title: '4. Preview & Check',
                tip: 'Inspect normalized Golden JSON and profile merges.',
              },
              {
                step: 5,
                title: '5. Ingest Live',
                tip: 'Apply DULE privacy tags and write unified profiles.',
              },
            ] as const
          ).map(item => {
            const isCurrent = activeStep === item.step;
            const isCompleted = activeStep > item.step || (item.step === 5 && ingestionResult !== null);
            const isDisabled = item.step > 2 && !hasLoadedRows;

            return (
              <button
                key={item.step}
                type="button"
                disabled={isDisabled}
                onClick={() => setActiveStep(item.step)}
                className={`rounded-xl px-3 py-2.5 border transition-all flex items-center justify-between gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  isCurrent
                    ? 'bg-[#EFF6FF] border-[#1473E6] text-[#1E2229]'
                    : isCompleted
                    ? 'bg-white border-[#CBD5E1] text-[#1E2229] hover:border-[#1473E6]'
                    : 'bg-white border-[#E1E5EA] text-[#64748B] hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      isCurrent
                        ? 'bg-[#1473E6] text-white'
                        : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#E2E8F0] text-[#475569]'
                    }`}
                  >
                    {isCompleted && !isCurrent ? <Check className="w-3 h-3" /> : item.step}
                  </span>
                  <span className="text-xs font-semibold truncate">{item.title}</span>
                </div>
                <InfoTip text={item.tip} align="right" />
              </button>
            );
          })}
        </div>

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
          <div className="bg-white rounded-2xl border border-[#E1E5EA]">
            <div className="bg-gradient-to-r from-[#0F172A] via-[#102A4C] to-[#143D73] text-white px-5 py-3.5 rounded-t-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {isOfflineExcel
                    ? 'Upload Offline Store Excel / CSV'
                    : isWebSdk
                    ? 'Install Client-Side E-Commerce Web SDK'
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
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            if (sub.id === 3) setSdkVerifySinceMs(Date.now() - 5 * 60 * 1000);
                            setSdkSetupStep(sub.id);
                          }}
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

                  {/* Sub-step A: Configure Storefront & Events */}
                  {sdkSetupStep === 1 && (
                    <div className="rounded-xl border border-[#E1E5EA] bg-[#F8FAFC] p-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                            <Store className="w-3.5 h-3.5 text-[#1473E6]" />
                            <span>Storefront Name</span>
                          </label>
                          <input
                            type="text"
                            value={sdkSiteName}
                            onChange={e => setSdkSiteName(e.target.value)}
                            placeholder="My E-Commerce Store"
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-[#1473E6]" />
                            <span>Storefront Website URL</span>
                            <InfoTip text="Your live e-commerce domain where the Web SDK script will be embedded." />
                          </label>
                          <input
                            type="url"
                            value={sdkSiteDomain}
                            onChange={e => setSdkSiteDomain(e.target.value)}
                            placeholder="https://shop.yourbrand.com"
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1E2229] flex items-center gap-1.5">
                            <KeyRound className="w-3.5 h-3.5 text-[#1473E6]" />
                            <span>Datastream ID</span>
                            <InfoTip text="Routes client-side browser events directly to this CDP Golden Schema pipeline." />
                          </label>
                          <input
                            type="text"
                            value={sdkDatastreamId}
                            onChange={e => setSdkDatastreamId(e.target.value)}
                            placeholder="ds_ecom_web_01"
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#1E2229] focus:outline-none focus:border-[#1473E6]"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => setSdkSetupStep(2)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

              {/* UNIFIED COLLAPSIBLE DATA PREVIEW & RAW PAYLOAD ACCORDION */}
              {(!isOfflineExcel || hasLoadedRows) && (
                <div className="rounded-xl border border-[#E1E5EA] bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setIsPayloadAccordionOpen(prev => !prev)}
                    aria-expanded={isPayloadAccordionOpen}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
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
                          : isWebSdk || isOnlineApiConnector
                          ? `Incoming ${selectedPreset.rawFormat.toUpperCase()} Payload`
                          : 'Paste CSV / JSON Payload'}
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
                    <div className="p-4 border-t border-[#E1E5EA] bg-[#F8FAFC] space-y-3">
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
              <button
                type="button"
                onClick={handleRerunAutoMap}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Auto-Map</span>
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="flex flex-wrap items-center gap-4 text-xs">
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
                <span className="font-semibold text-emerald-700">{validRows.length} Valid</span>
                <span className="text-[#94A3B8]">·</span>
                <span className={quarantinedRows.length > 0 ? 'font-semibold text-rose-700' : 'text-[#475569]'}>
                  {quarantinedRows.length} Quarantined
                </span>
                <InfoTip text="Rows missing every Identity Spine key (email, phone, crmId, cookieId) are safely quarantined instead of creating orphan profiles." />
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
                      <span>Golden Schema Output</span>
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
                          identities: selectedPreviewRow.goldenRecord.identities,
                          person: selectedPreviewRow.goldenRecord.person,
                          commerce: selectedPreviewRow.goldenRecord.commerce,
                          consent: selectedPreviewRow.goldenRecord.consent,
                          extensibleTraits: selectedPreviewRow.goldenRecord.extensibleTraits,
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

                  {(isWebSdk || isOnlineApiConnector) && (
                    <div className="rounded-xl border border-[#C5DCFA] bg-[#EFF6FF]/60 px-4 py-3 text-xs text-[#1E2229] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {isWebSdk ? (
                          <>
                            Client-Side Web SDK <strong>{sdkSiteName.trim() || 'E-Commerce Storefront'}</strong> (
                            <span className="font-mono">{sdkDatastreamId.trim() || 'ds_ecom_web_01'}</span>) will also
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
                        {isWebSdk ? 'Client-Side Web SDK' : authMethod}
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
                  Canonical Golden Schema Contract (21 Fields)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Requires 1 Identity Key · Auto-normalizes types · Preserves extra fields in extensibleTraits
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

            <div className="px-5 py-3 border-b border-[#E1E5EA] flex flex-wrap items-center gap-1.5 bg-[#F8FAFC]">
              {(
                ['All', 'Identity Spine', 'Person & Location', 'Behavior & Spend', 'Consent & Privacy'] as const
              ).map(group => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setContractFilterGroup(group)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    contractFilterGroup === group
                      ? 'bg-[#1473E6] text-white border-[#1473E6]'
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
          </div>
        </div>
      )}
    </div>
  );
};
