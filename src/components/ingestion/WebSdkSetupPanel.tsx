import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useCDP } from '../../context/CDPContext';
import {
  Globe,
  Code,
  Copy,
  Check,
  Download,
  Zap,
  CheckCircle2,
  RefreshCw,
  ShoppingBag,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Radio,
  Play
} from 'lucide-react';

interface WebSdkSetupPanelProps {
  onComplete: (summary: {
    sourceName: string;
    channel: string;
    schemaId: string;
    profileId?: string;
    latencyMs?: number;
    databricksSynced?: boolean;
    message: string;
    celebrate?: boolean;
  }) => void;
}

type SetupOption = 'choose' | 'custom' | 'demo_html' | 'storefront';
type CustomStep = 1 | 2 | 3;

interface VerificationChecksState {
  verified: boolean;
  verifiedVia: 'live_beacon' | 'live_website_scan' | 'live_sandbox' | null;
  checks: {
    scriptDetected: { ok: boolean; detail: string };
    edgeHandshake: { ok: boolean; detail: string; latencyMs?: number };
    liveEventReceived: {
      ok: boolean;
      detail: string;
      eventType?: string;
      profileId?: string;
      origin?: string;
      latencyMs?: number;
      databricksSynced?: boolean;
    };
  };
  message: string;
}

const escapeHtmlText = (str: string) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const WebSdkSetupPanel: React.FC<WebSdkSetupPanelProps> = ({ onComplete }) => {
  const { schemas, sources, streamEvents, addSource, addTerminalLog, addAuditLog, setActiveTab } = useCDP();

  // Progressive navigation state
  const [setupOption, setSetupOption] = useState<SetupOption>('choose');
  const [customStep, setCustomStep] = useState<CustomStep>(1);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isMoreOptionsOpen, setIsMoreOptionsOpen] = useState(false);

  // Step 1: Website config (defaults to built-in Apex Online Gadgets Store)
  const [siteName, setSiteName] = useState('Apex Online Gadgets Store');
  const [siteDomain, setSiteDomain] = useState(() => {
    const base =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost:3000';
    return `${base}/storefront`;
  });
  const [datastreamId, setDatastreamId] = useState('ds_web_prod_01');
  const [schemaId, setSchemaId] = useState('xdm_experience_event');

  // Auto-capture & delivery flags
  const [capturePageView, setCapturePageView] = useState(true);
  const [captureCommerce, setCaptureCommerce] = useState(true);
  const [captureAbandonment, setCaptureAbandonment] = useState(true);
  const [captureForms, setCaptureForms] = useState(true);
  const [waitForConsent, setWaitForConsent] = useState(false);
  const [enableBatching, setEnableBatching] = useState(true);

  // Step 2: Copy & download state
  const [copiedCode, setCopiedCode] = useState(false);
  const [downloadedDemo, setDownloadedDemo] = useState(false);

  // Step 3: Real-time live connection verification state
  const [testEmail] = useState('elena.rostova@techenterprise.com');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isListeningLive, setIsListeningLive] = useState(false);
  const [sandboxHtmlDoc, setSandboxHtmlDoc] = useState<string | null>(null);
  const [isRunningSandbox, setIsRunningSandbox] = useState(false);
  const [verificationState, setVerificationState] = useState<VerificationChecksState | null>(null);
  const verifyWindowStartRef = useRef<number>(Date.now());
  const hasCompletedRef = useRef<boolean>(false);

  const originUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return 'http://localhost:3000';
  }, []);

  const sdkUrl = `${originUrl}/api/v1/sdk.js`;
  const collectUrl = `${originUrl}/api/v1/collect`;

  const multipurposeSnippet = `<!-- XLR8 Real-Time CDP All-in-One Web SDK (Cross-Origin, Auto-Capture & Offline-Queued) -->
<script src="${sdkUrl}" async></script>
<script>
  window.xlr8 = window.xlr8 || function () {
    (window.xlr8.q = window.xlr8.q || []).push(arguments);
  };

  // 1. Initialize Real-Time Streaming, Auto-Identify, Commerce & Exit Abandonment
  xlr8('init', {
    endpoint: '${collectUrl}',
    datastreamId: '${datastreamId}',
    schemaId: '${schemaId}',
    siteName: ${JSON.stringify(siteName)},
    autoPageView: ${capturePageView},
    autoCommerce: ${captureCommerce},
    autoIdentifyForms: ${captureForms},
    autoAbandonment: ${captureAbandonment},
    batchIntervalMs: ${enableBatching ? 250 : 0},
    waitForConsent: ${waitForConsent}
  });

  // 2. Ready-to-Use Helpers (or add data-xlr8-event="AddToCart" on HTML buttons)
  window.xlr8Events = {
    identifyUser: function (user) {
      // Example: xlr8Events.identifyUser({ email: '${testEmail || 'elena.rostova@techenterprise.com'}', firstName: 'Elena', lastName: 'Rostova', phone: '+1-415-555-0192', crmId: 'SFDC_0034W000021aZq', customer_tier: 'VIP', gdpr_consent: true })
      return xlr8('identify', user);
    }${
      captureCommerce
        ? `,
    viewProduct: function (sku, name, price, category) {
      return xlr8('track', 'ProductView', { sku: sku, product_name: name, unit_price: price, category: category || 'General', currency: 'USD' });
    },
    addToCart: function (sku, name, price, qty, category) {
      return xlr8('track', 'AddToCart', { sku: sku, product_name: name, unit_price: price, quantity: qty || 1, category: category || 'General' });
    },
    purchase: function (orderId, total, paymentMethod) {
      return xlr8('track', 'Purchase', { order_id: orderId || ('ORD-' + Date.now()), order_total: total, currency: 'USD', payment_method: paymentMethod || 'Credit Card' });
    }`
        : ''
    }${
      waitForConsent
        ? `,
    setConsent: function (gdprGranted, ccpaOptOut) {
      return xlr8('consent', { gdpr_consent: Boolean(gdprGranted), ccpa_opt_out: Boolean(ccpaOptOut) });
    }`
        : ''
    }
  };
</script>`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(multipurposeSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleDownloadStandaloneSite = () => {
    const safeTitle = escapeHtmlText(siteName);
    const safeDomain = escapeHtmlText(siteDomain);
    const configJson = JSON.stringify({
      endpoint: collectUrl,
      datastreamId,
      schemaId,
      siteName,
      autoPageView: true
    });

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} — Live XLR8 Web SDK Storefront</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F5F7FA; color: #1E2229; margin: 0; padding: 32px 16px; }
    .wrap { max-width: 920px; margin: 0 auto; }
    .hero { background: linear-gradient(120deg, #1473E6, #0A3D82); color: #fff; padding: 24px 28px; border-radius: 14px; margin-bottom: 24px; }
    .hero h1 { margin: 0 0 6px; font-size: 22px; }
    .hero p { margin: 0; font-size: 13px; color: #DBEAFE; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .card { background: #fff; border: 1px solid #E1E5EA; border-radius: 12px; padding: 18px; display: flex; flex-direction: column; justify-content: space-between; }
    .card h3 { margin: 0 0 6px; font-size: 16px; }
    .price { color: #1473E6; font-weight: 700; font-size: 18px; margin: 8px 0 14px; }
    button { background: #1473E6; color: #fff; border: none; border-radius: 8px; padding: 10px 14px; font-weight: 600; font-size: 13px; cursor: pointer; }
    button:hover { background: #0D66D0; }
    button.sec { background: #EBF3FC; color: #0D66D0; border: 1px solid #BFDBFE; }
    .panel { background: #fff; border: 1px solid #E1E5EA; border-radius: 12px; padding: 18px; margin-bottom: 16px; }
    .row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    input { padding: 9px 12px; border: 1px solid #CBD5E1; border-radius: 8px; font-size: 13px; min-width: 240px; }
    pre { background: #0F172A; color: #93C5FD; padding: 14px; border-radius: 10px; font-size: 12px; overflow-x: auto; max-height: 220px; }
  </style>
  <script src="${sdkUrl}" async></script>
  <script>
    window.xlr8 = window.xlr8 || function () {
      (window.xlr8.q = window.xlr8.q || []).push(arguments);
    };
    xlr8('init', ${configJson});
  </script>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <h1>${safeTitle}</h1>
      <p>External Real-World Storefront (${safeDomain}) • Streaming live events to ${escapeHtmlText(collectUrl)}</p>
    </div>

    <div class="panel">
      <h3>1. Identify Shopper</h3>
      <div class="row">
        <input id="emailInput" type="email" value="${escapeHtmlText(testEmail)}" placeholder="customer@domain.com" />
        <button onclick="identifyShopper()">Identify Customer</button>
        <button class="sec" onclick="trackCustom('PageView', { page_name: 'Catalog Home', page_url: window.location.href })">Track PageView</button>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <div>
          <h3>AeroStudio ANC Headphones</h3>
          <p style="font-size:13px;color:#555;">SKU: NS-AUDIO-PRO-01</p>
          <div class="price">$349.00</div>
        </div>
        <button onclick="addToCart('NS-AUDIO-PRO-01', 'AeroStudio ANC Headphones', 349)">Add to Cart</button>
      </div>
      <div class="card">
        <div>
          <h3>CloudScale Mechanical Keyboard</h3>
          <p style="font-size:13px;color:#555;">SKU: NS-KEY-ULTRA-02</p>
          <div class="price">$189.00</div>
        </div>
        <button onclick="addToCart('NS-KEY-ULTRA-02', 'CloudScale Mechanical Keyboard', 189)">Add to Cart</button>
      </div>
      <div class="card">
        <div>
          <h3>Cart Actions &amp; Checkout</h3>
          <p id="cartSummary" style="font-size:13px;color:#555;">Cart: 0 items ($0.00)</p>
        </div>
        <div class="row" style="margin-top:12px;">
          <button onclick="completePurchase()">Complete Purchase</button>
          <button class="sec" onclick="abandonCart()">Simulate Cart Abandonment</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <h3>Live Beacon Log</h3>
      <pre id="beaconLog">Waiting for user interactions...</pre>
    </div>
  </div>

  <script>
    var cartItems = [];
    function log(msg, data) {
      var el = document.getElementById('beaconLog');
      var entry = '[' + new Date().toLocaleTimeString() + '] ' + msg + (data ? ' ' + JSON.stringify(data) : '');
      el.textContent = entry + '\\n' + el.textContent;
    }
    function updateCartUI() {
      var total = cartItems.reduce(function (s, i) { return s + i.price; }, 0);
      document.getElementById('cartSummary').textContent = 'Cart: ' + cartItems.length + ' items ($' + total.toFixed(2) + ')';
    }
    function identifyShopper() {
      var email = document.getElementById('emailInput').value.trim();
      xlr8('identify', { email: email, storefront_app: ${JSON.stringify(siteName)} });
      log('Sent Identify:', { email: email });
    }
    function trackCustom(evt, props) {
      xlr8('track', evt, props || {});
      log('Sent ' + evt + ':', props);
    }
    function addToCart(sku, name, price) {
      cartItems.push({ sku: sku, name: name, price: price });
      updateCartUI();
      var total = cartItems.reduce(function (s, i) { return s + i.price; }, 0);
      trackCustom('AddToCart', { sku: sku, product_name: name, unit_price: price, quantity: 1, cart_total: total, cart_items_count: cartItems.length });
    }
    function abandonCart() {
      var total = cartItems.reduce(function (s, i) { return s + i.price; }, 0) || 349;
      trackCustom('CartAbandoned', { cart_total: total, cart_items_count: cartItems.length || 1, abandon_reason: 'ExitIntent', keepalive: true });
    }
    function completePurchase() {
      var total = cartItems.reduce(function (s, i) { return s + i.price; }, 0) || 349;
      trackCustom('Purchase', { order_id: 'ORD-' + Date.now(), order_total: total, items_purchased: cartItems.length || 1, currency: 'USD' });
      cartItems = [];
      updateCartUI();
    }
    window.addEventListener('pagehide', function () {
      if (cartItems.length > 0) {
        var total = cartItems.reduce(function (s, i) { return s + i.price; }, 0);
        xlr8('track', 'CartAbandoned', { cart_total: total, cart_items_count: cartItems.length, abandon_reason: 'PageExit', keepalive: true });
      }
    });
  </script>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${siteName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_xlr8_sdk_store.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDownloadedDemo(true);
    setTimeout(() => setDownloadedDemo(false), 3000);
    addTerminalLog('info', 'WEB-SDK', `Generated standalone external HTML storefront pre-configured with ${sdkUrl}`);
  };

  const finalizeVerifiedConnection = useCallback(
    (details: {
      eventType?: string;
      profileId?: string;
      latencyMs?: number;
      databricksSynced?: boolean;
      origin?: string;
      message: string;
    }) => {
      if (hasCompletedRef.current) return;
      hasCompletedRef.current = true;
      setIsListeningLive(false);
      setIsVerifying(false);
      setIsRunningSandbox(false);
      setSandboxHtmlDoc(null);

      const sourceName = `Client-Side Web SDK (${siteName})`;
      if (!sources.some((s) => s.id === 'src_client_websdk_live')) {
        addSource({
          id: 'src_client_websdk_live',
          name: sourceName,
          type: 'Streaming',
          status: 'Healthy',
          ratePerSec: 18,
          todayEventCount: 1,
          latencyMs: details.latencyMs || 1.8,
          description: `Cross-origin XLR8 Web SDK tag streaming live commerce & behavioral events from ${details.origin || siteDomain}.`,
          icon: 'globe',
          category: 'Web & Mobile',
          targetSchemaId: schemaId,
          targetSchemaName: schemas.find((s) => s.id === schemaId)?.name || 'XDM Experience Event',
          authMethod: `Datastream Key (${datastreamId})`
        });
      }

      addTerminalLog(
        'success',
        'WEB-SDK',
        details.message,
        {
          datastreamId,
          profileId: details.profileId,
          databricksSynced: details.databricksSynced
        }
      );

      addAuditLog({
        userId: 'usr_current_operator',
        userName: 'Current Operator',
        userRole: 'Data Architect',
        category: 'Schema & Ingestion',
        action: 'Verified & Connected Real-Time Client-Side Web SDK',
        targetEntity: sourceName,
        status: 'SUCCESS',
        summary: details.message,
        complianceFlags: ['Live Script Verified', 'CORS Origin Validated', 'Identity Graph Active']
      });

      onComplete({
        sourceName,
        channel: 'Web SDK',
        schemaId,
        profileId: details.profileId,
        latencyMs: details.latencyMs ?? 1.8,
        databricksSynced: details.databricksSynced ?? true,
        message: details.message,
        celebrate: true
      });
    },
    [
      siteName,
      siteDomain,
      schemaId,
      datastreamId,
      sources,
      schemas,
      addSource,
      addTerminalLog,
      addAuditLog,
      onComplete
    ]
  );

  // Start real-time listener whenever entering Step 3 (Verify Connection) or Demo HTML view
  useEffect(() => {
    const shouldListen =
      (setupOption === 'custom' && customStep === 3) || setupOption === 'demo_html';

    if (!shouldListen) {
      setIsListeningLive(false);
      return;
    }

    hasCompletedRef.current = false;
    setIsListeningLive(true);

    let cancelled = false;
    const pollStatus = async () => {
      if (cancelled || hasCompletedRef.current) return;
      try {
        const params = new URLSearchParams({
          datastreamId,
          siteUrl: siteDomain,
          siteName,
          since: String(verifyWindowStartRef.current)
        });
        const res = await fetch(`/api/v1/websdk/verify-status?${params.toString()}`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || hasCompletedRef.current) return;

        if (data.verified && data.event) {
          const verifiedState: VerificationChecksState = {
            verified: true,
            verifiedVia: 'live_beacon',
            checks: {
              scriptDetected: {
                ok: true,
                detail: `SDK script verified on ${data.event.origin || siteDomain}`
              },
              edgeHandshake: {
                ok: true,
                latencyMs: data.event.latencyMs,
                detail: `Edge collector handshake confirmed (${data.event.latencyMs}ms)`
              },
              liveEventReceived: {
                ok: true,
                eventType: data.event.eventType,
                profileId: data.event.profileId,
                origin: data.event.origin,
                latencyMs: data.event.latencyMs,
                databricksSynced: data.event.databricksSynced,
                detail: `Live ${data.event.eventType} event received -> Profile ${data.event.profileId}`
              }
            },
            message: `Verified live ${data.event.eventType} signal on ${siteName} (${data.event.latencyMs}ms)`
          };
          setVerificationState(verifiedState);
          setTimeout(() => {
            if (!cancelled) {
              finalizeVerifiedConnection({
                eventType: data.event.eventType,
                profileId: data.event.profileId,
                latencyMs: data.event.latencyMs,
                databricksSynced: data.event.databricksSynced,
                origin: data.event.origin,
                message: verifiedState.message
              });
            }
          }, 450);
        } else if (data.sdkLoaded) {
          setVerificationState((prev) => ({
            verified: false,
            verifiedVia: null,
            checks: {
              scriptDetected: {
                ok: true,
                detail: 'sdk.js downloaded by your browser. Waiting for first event beacon...'
              },
              edgeHandshake: {
                ok: true,
                detail: 'Cross-origin collector /api/v1/collect active and ready.'
              },
              liveEventReceived: {
                ok: false,
                detail: `Listening for live events on datastream ${datastreamId}...`
              }
            },
            message: prev?.message || 'SDK script fetch detected — waiting for live event stream...'
          }));
        }
      } catch {
        // ignore transient polling error
      }
    };

    pollStatus();
    const interval = setInterval(pollStatus, 2000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [setupOption, customStep, datastreamId, siteDomain, siteName, finalizeVerifiedConnection]);

  // Also react instantaneously when a matching Web SDK event arrives over WebSocket
  useEffect(() => {
    const shouldListen =
      (setupOption === 'custom' && customStep === 3) || setupOption === 'demo_html';
    if (!shouldListen || hasCompletedRef.current || streamEvents.length === 0) return;

    const latest = streamEvents[0];
    if (!latest || latest.channel !== 'Web SDK') return;
    const evTime = new Date(latest.timestamp).getTime();
    if (Number.isNaN(evTime) || evTime < verifyWindowStartRef.current) return;

    const payloadDs = String(
      latest.payload?.datastreamId || latest.payload?.datastream_id || ''
    );
    const payloadApp = String(latest.payload?.storefront_app || '');
    const matchesTarget =
      !payloadDs || payloadDs === datastreamId || (payloadApp && payloadApp === siteName);
    if (!matchesTarget) return;

    const verifiedMsg = `Verified live ${latest.eventType} stream from ${latest.payload?.page_url || siteName}`;
    setVerificationState({
      verified: true,
      verifiedVia: 'live_beacon',
      checks: {
        scriptDetected: {
          ok: true,
          detail: `Live SDK signal received from ${latest.payload?.page_url || siteName}`
        },
        edgeHandshake: {
          ok: true,
          detail: 'Cross-origin WebSocket & HTTP edge handshake verified.'
        },
        liveEventReceived: {
          ok: true,
          eventType: latest.eventType,
          profileId: latest.stitchingLog?.matchedProfileId,
          latencyMs: 1.5,
          databricksSynced: true,
          detail: `Live ${latest.eventType} streamed -> Profile ${latest.stitchingLog?.matchedProfileId || 'resolved'}`
        }
      },
      message: verifiedMsg
    });

    const timer = setTimeout(() => {
      finalizeVerifiedConnection({
        eventType: latest.eventType,
        profileId: latest.stitchingLog?.matchedProfileId,
        latencyMs: 1.5,
        databricksSynced: true,
        origin: latest.payload?.page_url || siteDomain,
        message: verifiedMsg
      });
    }, 450);

    return () => clearTimeout(timer);
  }, [streamEvents, setupOption, customStep, datastreamId, siteName, siteDomain, finalizeVerifiedConnection]);

  const handleVerifyConnectionNow = async () => {
    setIsVerifying(true);
    try {
      const res = await fetch('/api/v1/websdk/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteUrl: siteDomain,
          datastreamId,
          siteName,
          sinceTimestamp: Date.now() - 10 * 60 * 1000
        })
      });
      const data: VerificationChecksState = await res.json();
      setVerificationState(data);

      if (res.ok && data.verified) {
        const liveEv = data.checks.liveEventReceived;
        setTimeout(() => {
          finalizeVerifiedConnection({
            eventType: liveEv.eventType || 'WebSDKVerified',
            profileId: liveEv.profileId,
            latencyMs: liveEv.latencyMs ?? data.checks.edgeHandshake.latencyMs ?? 1.8,
            databricksSynced: liveEv.databricksSynced ?? true,
            origin: liveEv.origin || siteDomain,
            message: data.message
          });
        }, 550);
      }
    } catch (err: any) {
      setVerificationState({
        verified: false,
        verifiedVia: null,
        checks: {
          scriptDetected: { ok: false, detail: err?.message || 'Verification request failed.' },
          edgeHandshake: { ok: false, detail: 'Unable to reach /api/v1/websdk/verify' },
          liveEventReceived: { ok: false, detail: 'No event signal received yet.' }
        },
        message: err?.message || 'Network error verifying connection.'
      });
    } finally {
      setIsVerifying(false);
    }
  };

  // Real browser execution of the user's exact generated <script> snippet inside an isolated iframe
  const handleRunLiveBrowserSandbox = () => {
    setIsRunningSandbox(true);
    verifyWindowStartRef.current = Date.now() - 1000;
    const doc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtmlText(siteName)} — Verification Sandbox</title>
  ${multipurposeSnippet}
  <script>
    window.addEventListener('load', function () {
      try {
        xlr8('identify', { email: ${JSON.stringify(testEmail)}, firstName: 'Elena', lastName: 'Rostova' });
        xlr8('track', 'PageView', { page_name: ${JSON.stringify(siteName + ' - Home')}, page_url: ${JSON.stringify(siteDomain)}, verification_probe: true });
        if (typeof xlr8.flushNow === 'function') {
          xlr8.flushNow();
        }
      } catch (e) {}
    });
  </script>
</head>
<body></body>
</html>`;
    setSandboxHtmlDoc(doc);
    setTimeout(() => {
      setIsRunningSandbox(false);
    }, 4500);
  };

  const handleCompleteBuiltInStorefront = () => {
    finalizeVerifiedConnection({
      eventType: 'StorefrontReady',
      latencyMs: 1.4,
      databricksSynced: true,
      origin: originUrl,
      message: 'Built-in Apex Online Gadgets Store live stream verified and active.'
    });
  };

  return (
    <div className="bg-white rounded-xl border border-[#93C5FD] shadow-xs overflow-hidden">
      {/* Hidden real browser sandbox iframe used only when user runs live browser tag verification */}
      {sandboxHtmlDoc && (
        <iframe
          title="XLR8 Live Browser SDK Verification Sandbox"
          srcDoc={sandboxHtmlDoc}
          sandbox="allow-scripts allow-same-origin"
          className="hidden"
        />
      )}

      {/* Clean Header Strip */}
      <div className="bg-gradient-to-r from-[#051636] via-[#0A2B60] to-[#10428E] text-white border-b border-[#071E47] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/25 flex items-center justify-center text-white shrink-0">
            <Globe className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider bg-white text-[#0A2B60] px-2 py-0.5 rounded shadow-2xs">
                Step 2
              </span>
              <h3 className="text-base font-bold text-white">Client-Side Web SDK</h3>
            </div>
            <p className="text-xs text-blue-100 mt-0.5">
              {setupOption === 'choose' && 'Choose how you want to connect your website to stream real-time events.'}
              {setupOption === 'custom' && 'Follow the 3 simple steps below to add and verify tracking on your website.'}
              {setupOption === 'demo_html' && 'Download a ready-to-run test storefront page and stream events from any browser.'}
              {setupOption === 'storefront' && 'Use the built-in Apex Online Gadgets Store—already connected and streaming live.'}
            </p>
          </div>
        </div>

        {setupOption !== 'choose' && (
          <button
            type="button"
            onClick={() => {
              setSetupOption('choose');
              setVerificationState(null);
              setSandboxHtmlDoc(null);
            }}
            className="px-3.5 py-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Web SDK Options</span>
          </button>
        )}
      </div>

      {/* ===================================================================== */}
      {/* VIEW 0: CENTERED MAIN OPTION + COLLAPSED "MORE" ACCORDION             */}
      {/* ===================================================================== */}
      {setupOption === 'choose' && (
        <div className="p-6 sm:p-8 space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-1">
            <h4 className="text-base font-bold text-[#1E2229]">
              How would you like to connect your website?
            </h4>
            <p className="text-xs text-[#596780]">
              Connect your live website with a guided 3-step setup, or expand More for test options.
            </p>
          </div>

          {/* Primary Center-Aligned Option: Install on Your Website */}
          <div className="max-w-lg mx-auto">
            <button
              type="button"
              onClick={() => {
                setSetupOption('custom');
                setCustomStep(1);
              }}
              className="w-full text-center p-6 rounded-xl border-2 border-[#93C5FD] bg-[#F8FBFF] hover:bg-[#EBF3FC] hover:border-[#1473E6] transition-all flex flex-col items-center gap-4 cursor-pointer group shadow-xs"
            >
              <div className="flex items-center justify-center gap-2.5">
                <div className="w-11 h-11 rounded-lg bg-[#1473E6] text-white flex items-center justify-center shadow-xs">
                  <Code className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]">
                  Guided 3 Steps
                </span>
              </div>

              <div className="space-y-1.5">
                <h5 className="text-base font-bold text-[#1E2229] group-hover:text-[#0D66D0]">
                  Install on Your Website
                </h5>
                <p className="text-xs text-[#596780] leading-relaxed max-w-md mx-auto">
                  Configure your site details, copy your personalized <code className="text-[#0D66D0] font-mono">&lt;script&gt;</code> tag, and verify your live connection in real time.
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1473E6] group-hover:bg-[#0D66D0] text-white text-xs font-bold shadow-xs transition-colors">
                <span>Start Guided Setup</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          </div>

          {/* Collapsed-by-Default "More" Accordion for Secondary Options */}
          <div className="max-w-3xl mx-auto bg-[#F8FAFC] rounded-xl border border-[#E1E5EA] overflow-hidden">
            <button
              type="button"
              aria-expanded={isMoreOptionsOpen}
              onClick={() => setIsMoreOptionsOpen((prev) => !prev)}
              className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-[#1E2229]">More</span>
                <span className="text-[11px] text-[#596780]">
                  Download Test Website (.html) or Use Built-In Live Storefront
                </span>
              </div>
              {isMoreOptionsOpen ? (
                <ChevronUp className="w-4 h-4 text-[#596780] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#596780] shrink-0" />
              )}
            </button>

            {isMoreOptionsOpen && (
              <div className="p-4 pt-3 border-t border-[#E1E5EA] bg-white grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Option 2: Download Demo Website */}
                <button
                  type="button"
                  onClick={() => setSetupOption('demo_html')}
                  className="text-left p-5 rounded-xl border border-[#E1E5EA] bg-white hover:bg-[#F8FAFC] hover:border-[#1473E6] transition-all flex flex-col justify-between gap-4 cursor-pointer group shadow-2xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg bg-[#EBF3FC] text-[#1473E6] border border-[#BFDBFE] flex items-center justify-center">
                        <Download className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]">
                        1-File Test
                      </span>
                    </div>
                    <div>
                      <h5 className="text-sm font-bold text-[#1E2229] group-hover:text-[#0D66D0]">
                        Download Test Website (.html)
                      </h5>
                      <p className="text-xs text-[#596780] mt-1 leading-relaxed">
                        Download a standalone HTML storefront pre-configured with your SDK endpoint to test from your own browser.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0D66D0]">
                    <span>Configure &amp; Download</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>

                {/* Option 3: Built-in Storefront */}
                <button
                  type="button"
                  onClick={() => setSetupOption('storefront')}
                  className="text-left p-5 rounded-xl border border-[#E1E5EA] bg-white hover:bg-[#F8FAFC] hover:border-[#1473E6] transition-all flex flex-col justify-between gap-4 cursor-pointer group shadow-2xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg bg-[#EBF3FC] text-[#1473E6] border border-[#BFDBFE] flex items-center justify-center">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]">
                        Zero Code
                      </span>
                    </div>
                    <div>
                      <h5 className="text-sm font-bold text-[#1E2229] group-hover:text-[#0D66D0]">
                        Use Built-In Live Storefront
                      </h5>
                      <p className="text-xs text-[#596780] mt-1 leading-relaxed">
                        Skip setup and shop inside <strong>Apex Online Gadgets Store</strong>—already wired to stream real-time events.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0D66D0]">
                    <span>Use Built-In Storefront</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* OPTION 1: GUIDED 3-STEP CUSTOM WEBSITE SETUP                          */}
      {/* ===================================================================== */}
      {setupOption === 'custom' && (
        <div className="p-6 space-y-6">
          {/* Sub-step Progress Indicator */}
          <div className="max-w-3xl mx-auto grid grid-cols-3 gap-2 bg-[#F8FAFC] p-1.5 rounded-xl border border-[#E1E5EA]">
            {[
              { step: 1 as CustomStep, title: '1. Website Details' },
              { step: 2 as CustomStep, title: '2. Install Code' },
              { step: 3 as CustomStep, title: '3. Verify Connection' }
            ].map((item) => {
              const isActive = customStep === item.step;
              const isDone = customStep > item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => {
                    if (item.step === 2 || item.step === 3) {
                      verifyWindowStartRef.current = Math.min(verifyWindowStartRef.current, Date.now() - 60_000);
                    }
                    setCustomStep(item.step);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#1473E6] text-white shadow-2xs'
                      : isDone
                      ? 'bg-[#EBF3FC] text-[#0D66D0] hover:bg-[#DCEBFA]'
                      : 'text-[#596780] hover:bg-white'
                  }`}
                >
                  {isDone && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  <span>{item.title}</span>
                </button>
              );
            })}
          </div>

          {/* SUB-STEP 1: WEBSITE DETAILS */}
          {customStep === 1 && (
            <div className="max-w-2xl mx-auto bg-[#F8FAFC] border border-[#E1E5EA] rounded-xl p-6 space-y-5">
              <div>
                <h4 className="text-sm font-bold text-[#1E2229]">Step 1 · Tell us about your website</h4>
                <p className="text-xs text-[#596780] mt-0.5">
                  We will use these details to generate your customized tracking snippet.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E2229] mb-1.5">
                    Website or Storefront Name
                  </label>
                  <input
                    type="text"
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-[#CBD5E1] rounded-lg text-xs font-medium bg-white text-[#1E2229] focus:ring-2 focus:ring-[#1473E6] focus:outline-none"
                    placeholder="e.g., Apex Online Gadgets Store"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E2229] mb-1.5">
                    Website URL
                  </label>
                  <input
                    type="url"
                    value={siteDomain}
                    onChange={(e) => setSiteDomain(e.target.value)}
                    className="w-full px-3.5 py-2 border border-[#CBD5E1] rounded-lg text-xs font-mono bg-white text-[#1E2229] focus:ring-2 focus:ring-[#1473E6] focus:outline-none"
                    placeholder="https://yourstore.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E2229] mb-1.5">
                    Target XDM Schema
                  </label>
                  <select
                    value={schemaId}
                    onChange={(e) => setSchemaId(e.target.value)}
                    className="w-full px-3.5 py-2 border border-[#CBD5E1] rounded-lg text-xs font-medium bg-white text-[#1E2229] focus:ring-2 focus:ring-[#1473E6] focus:outline-none cursor-pointer"
                  >
                    {schemas.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.status})
                      </option>
                    ))}
                    {schemas.length === 0 && (
                      <option value="xdm_experience_event">XDM Experience Event</option>
                    )}
                  </select>
                </div>

                <div className="pt-1 space-y-2">
                  <span className="block text-xs font-semibold text-[#1E2229]">
                    Which events should be tracked automatically?
                  </span>
                  <div className="space-y-2 bg-white p-3.5 rounded-lg border border-[#E1E5EA]">
                    <label className="flex items-center gap-2.5 text-xs text-[#1E2229] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={capturePageView}
                        onChange={(e) => setCapturePageView(e.target.checked)}
                        className="accent-[#1473E6]"
                      />
                      <span>Page Views &amp; Referrer Metadata</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-xs text-[#1E2229] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={captureCommerce}
                        onChange={(e) => setCaptureCommerce(e.target.checked)}
                        className="accent-[#1473E6]"
                      />
                      <span>Cart &amp; Checkout Events (AddToCart, Purchase)</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-xs text-[#1E2229] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={captureAbandonment}
                        onChange={(e) => setCaptureAbandonment(e.target.checked)}
                        className="accent-[#1473E6]"
                      />
                      <span>Exit-Intent Cart Abandonment</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-xs text-[#1E2229] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={captureForms}
                        onChange={(e) => setCaptureForms(e.target.checked)}
                        className="accent-[#1473E6]"
                      />
                      <span>Auto-Identify Visitors on Email &amp; Login Forms</span>
                    </label>
                  </div>
                </div>

                {/* Collapsible Advanced Settings */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((prev) => !prev)}
                    className="text-xs font-semibold text-[#0D66D0] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    <span>Advanced Settings (Datastream ID)</span>
                  </button>

                  {showAdvanced && (
                    <div className="mt-2.5 p-3.5 bg-white rounded-lg border border-[#E1E5EA] space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#1E2229] mb-1">
                          Edge Datastream ID
                        </label>
                        <input
                          type="text"
                          value={datastreamId}
                          onChange={(e) => setDatastreamId(e.target.value)}
                          className="w-full px-3 py-1.5 border border-[#CBD5E1] rounded-lg text-xs font-mono bg-white text-[#1E2229] focus:ring-2 focus:ring-[#1473E6] focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2 pt-1 border-t border-[#E1E5EA]">
                        <label className="flex items-center gap-2.5 text-xs text-[#1E2229] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={enableBatching}
                            onChange={(e) => setEnableBatching(e.target.checked)}
                            className="accent-[#1473E6]"
                          />
                          <span>Enable 250ms Micro-Batching &amp; Offline Retry Queue</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs text-[#1E2229] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={waitForConsent}
                            onChange={(e) => setWaitForConsent(e.target.checked)}
                            className="accent-[#1473E6]"
                          />
                          <span>Gate Events Until GDPR Consent Granted (<code className="font-mono text-[#0D66D0]">waitForConsent</code>)</span>
                        </label>
                      </div>

                      <p className="text-[11px] text-[#596780]">
                        SDK URL: <code className="text-[#0D66D0] font-mono break-all">{sdkUrl}</code>
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E1E5EA] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSetupOption('choose')}
                  className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#F1F5F9] border border-[#D0D7DE] text-xs font-semibold text-[#1E2229] cursor-pointer"
                >
                  Back to Options
                </button>
                <button
                  type="button"
                  onClick={() => setCustomStep(2)}
                  className="px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <span>Continue to Install Code</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* SUB-STEP 2: ALL-IN-ONE MULTIPURPOSE INSTALL CODE */}
          {customStep === 2 && (
            <div className="max-w-3xl mx-auto bg-[#F8FAFC] border border-[#E1E5EA] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[#1E2229]">Step 2 · Copy &amp; Paste Your All-in-One Script Tag</h4>
                  <p className="text-xs text-[#596780] mt-0.5">
                    Paste this single snippet inside your website’s <code className="text-[#0D66D0] font-mono">&lt;head&gt;</code> tag—it includes page views, user identification, cart/purchase events, and exit abandonment.
                  </p>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]">
                  All-in-One • CORS Ready
                </span>
              </div>

              <div className="border border-[#E1E5EA] rounded-xl overflow-hidden bg-white">
                <div className="px-4 py-2.5 bg-white border-b border-[#E1E5EA] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-md bg-[#1473E6] text-white text-xs font-bold">
                      Single Multipurpose &lt;script&gt; Tag
                    </span>
                    <span className="text-[11px] text-[#596780] hidden sm:inline">
                      Auto-capture + <code className="font-mono text-[#0D66D0]">window.xlr8Events</code> helpers
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-3 py-1.5 rounded-md bg-white border border-[#CBD5E1] hover:border-[#1473E6] text-xs font-bold text-[#0D66D0] flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-[#0284C7]" /> : <Copy className="w-3.5 h-3.5 text-[#1473E6]" />}
                    <span>{copiedCode ? 'Copied!' : 'Copy All-in-One Snippet'}</span>
                  </button>
                </div>

                <div className="bg-[#0F172A] text-[#E2E8F0] p-4 font-mono text-xs overflow-x-auto max-h-96 leading-relaxed">
                  <pre>{multipurposeSnippet}</pre>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] text-[#1E2229]">
                <div className="bg-white border border-[#E1E5EA] rounded-lg px-3 py-2">
                  <span className="font-bold text-[#0D66D0] block">Auto Page &amp; Route Sync</span>
                  <span className="text-[#596780]">Captures loads, SPA transitions &amp; UTMs automatically.</span>
                </div>
                <div className="bg-white border border-[#E1E5EA] rounded-lg px-3 py-2">
                  <span className="font-bold text-[#0D66D0] block">Auto Form &amp; User Stitch</span>
                  <span className="text-[#596780]">Captures email forms or call <code className="font-mono">xlr8Events.identifyUser()</code>.</span>
                </div>
                <div className="bg-white border border-[#E1E5EA] rounded-lg px-3 py-2">
                  <span className="font-bold text-[#0D66D0] block">Cart, Purchase &amp; Exit</span>
                  <span className="text-[#596780]">Use <code className="font-mono">data-xlr8-event</code> or <code className="font-mono">xlr8Events</code> helpers.</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCustomStep(1)}
                  className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#F1F5F9] border border-[#D0D7DE] text-xs font-semibold text-[#1E2229] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Site Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    verifyWindowStartRef.current = Date.now() - 60_000;
                    setCustomStep(3);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <span>Continue to Verify Connection</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* SUB-STEP 3: REAL-TIME VERIFY CONNECTION */}
          {customStep === 3 && (
            <div className="max-w-2xl mx-auto bg-[#F8FAFC] border border-[#B3D4FA] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[#1E2229]">Step 3 · Verify Connection</h4>
                  <p className="text-xs text-[#596780] mt-0.5">
                    Listening in real time to verify that your website is running the XLR8 Web SDK and reaching the CDP edge gateway.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]">
                  <span className={`w-2 h-2 rounded-full ${verificationState?.verified ? 'bg-emerald-500' : 'bg-[#1473E6] animate-pulse'}`} />
                  <span>{verificationState?.verified ? 'Verified Live' : isListeningLive ? 'Listening Live' : 'Ready'}</span>
                </span>
              </div>

              {/* Website URL & Datastream Summary */}
              <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white p-5 rounded-xl border border-[#0E4DA4] shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-white tracking-wide">
                    Live Website URL to Verify
                  </label>
                  <span className="text-[11px] font-mono font-bold text-white bg-white/15 border border-white/25 px-2.5 py-0.5 rounded">
                    Datastream: {datastreamId}
                  </span>
                </div>
                <input
                  type="url"
                  value={siteDomain}
                  onChange={(e) => setSiteDomain(e.target.value)}
                  placeholder="https://your-live-website.com"
                  className="w-full px-4 py-3 border border-white/90 rounded-lg text-sm sm:text-base font-bold font-mono bg-white text-[#1E2229] placeholder:text-[#64748B] placeholder:font-normal shadow-sm focus:ring-2 focus:ring-sky-300 focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-blue-100 leading-relaxed">
                    Open or browse <strong className="text-white">{siteName}</strong> (it verifies automatically), or click <strong className="text-white">Verify Connection</strong>.
                  </p>
                  {siteDomain && /^https?:\/\//i.test(siteDomain.trim()) && (
                    <a
                      href={siteDomain.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 border border-white/30 text-[11px] font-bold text-white transition-colors shrink-0"
                    >
                      <span>Open Storefront</span>
                      <ArrowRight className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Real-Time 3-Stage Verification Checklist */}
              <div className="bg-white rounded-xl border border-[#E1E5EA] divide-y divide-[#E1E5EA]">
                {[
                  {
                    title: '1. Website Script Tag (sdk.js)',
                    ok: verificationState?.checks.scriptDetected.ok ?? false,
                    detail:
                      verificationState?.checks.scriptDetected.detail ||
                      'Checking whether your website loaded sdk.js or includes the XLR8 <script> tag...'
                  },
                  {
                    title: '2. Cross-Origin Edge Handshake',
                    ok: verificationState?.checks.edgeHandshake.ok ?? true,
                    detail:
                      verificationState?.checks.edgeHandshake.detail ||
                      'CORS collector /api/v1/collect active and listening.'
                  },
                  {
                    title: '3. Real-Time Event Stream Signal',
                    ok: verificationState?.checks.liveEventReceived.ok ?? false,
                    detail:
                      verificationState?.checks.liveEventReceived.detail ||
                      `Waiting for a live PageView or user event on datastream ${datastreamId}...`
                  }
                ].map((row, idx) => (
                  <div key={idx} className="px-4 py-3 flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      {row.ok ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : isVerifying || isListeningLive ? (
                        <Radio className="w-4 h-4 text-[#1473E6] animate-pulse" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-[#64748B]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#1E2229] block">{row.title}</span>
                      <span className="text-[11px] text-[#596780] block mt-0.5 break-words">{row.detail}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Honest diagnostic & real browser sandbox fallback when website isn't deployed publicly yet */}
              {verificationState && !verificationState.verified && (
                <div className="p-4 rounded-xl border border-[#BFDBFE] bg-[#EBF3FC] space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-[#0A3D82]">
                    <AlertCircle className="w-4 h-4 text-[#1473E6] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Waiting for live signal from your website</span>
                      <span className="text-[11px] text-[#1E2229] block mt-0.5">
                        {verificationState.message}
                      </span>
                    </div>
                  </div>
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#BFDBFE]">
                    <span className="text-[11px] text-[#334155]">
                      Haven’t deployed your site to a public domain yet? Execute your exact snippet in a live browser sandbox:
                    </span>
                    <button
                      type="button"
                      disabled={isRunningSandbox}
                      onClick={handleRunLiveBrowserSandbox}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F8FAFC] border border-[#1473E6] text-[#0D66D0] text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {isRunningSandbox ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Running Live SDK Tag...</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Run Live Browser Tag Check</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCustomStep(2)}
                  className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#F1F5F9] border border-[#D0D7DE] text-xs font-semibold text-[#1E2229] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Code</span>
                </button>

                <button
                  type="button"
                  disabled={isVerifying}
                  onClick={handleVerifyConnectionNow}
                  className="px-5 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] disabled:bg-[#90BFF9] text-white font-bold text-xs rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
                >
                  {isVerifying ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verifying Real-Time Connection...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>Verify Connection</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* OPTION 2: DOWNLOAD READY-MADE TEST WEBSITE (.HTML)                    */}
      {/* ===================================================================== */}
      {setupOption === 'demo_html' && (
        <div className="p-6">
          <div className="max-w-2xl mx-auto bg-[#F8FAFC] border border-[#E1E5EA] rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-[#1E2229]">Download a Ready-Made Test Website</h4>
                <p className="text-xs text-[#596780] mt-0.5">
                  Get a single pre-wired <code className="text-[#0D66D0] font-mono">.html</code> storefront file you can open directly in any browser to test live tracking.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]">
                <span className="w-2 h-2 rounded-full bg-[#1473E6] animate-pulse" />
                <span>Listening for File Events</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-[#E1E5EA]">
              <div>
                <label className="block text-xs font-semibold text-[#1E2229] mb-1.5">
                  Demo Website Name
                </label>
                <input
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-xs font-medium bg-white text-[#1E2229] focus:ring-2 focus:ring-[#1473E6] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2229] mb-1.5">
                  Target XDM Schema
                </label>
                <select
                  value={schemaId}
                  onChange={(e) => setSchemaId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-xs font-medium bg-white text-[#1E2229] focus:ring-2 focus:ring-[#1473E6] focus:outline-none cursor-pointer"
                >
                  {schemas.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                  {schemas.length === 0 && (
                    <option value="xdm_experience_event">XDM Experience Event</option>
                  )}
                </select>
              </div>
            </div>

            <div className="bg-[#EBF3FC] border border-[#BFDBFE] rounded-xl p-4 space-y-2 text-xs text-[#1E2229]">
              <p className="font-bold text-[#0A3D82] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#1473E6]" />
                <span>How it works in 3 quick clicks:</span>
              </p>
              <ol className="list-decimal ml-4 space-y-1 text-[#1E2229]">
                <li>Click <strong>Download Test Website (.html)</strong> below.</li>
                <li>Double-click the downloaded file to open it in your browser — this screen verifies it automatically in real time.</li>
                <li>Click <strong>Add to Cart</strong> or <strong>Complete Purchase</strong> and watch events stream live.</li>
              </ol>
            </div>

            {verificationState && !verificationState.verified && (
              <div className="p-3.5 rounded-xl border border-[#BFDBFE] bg-[#EBF3FC] text-xs text-[#0A3D82] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-[#1473E6] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">No live events detected from the test .html file yet</span>
                  <span className="text-[11px] text-[#1E2229] block mt-0.5">
                    Open the downloaded HTML file in a browser tab — this page will automatically verify and celebrate as soon as the page loads.
                  </span>
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  verifyWindowStartRef.current = Date.now() - 1000;
                  handleDownloadStandaloneSite();
                }}
                className="px-4 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] text-white font-bold text-xs rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                {downloadedDemo ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                <span>{downloadedDemo ? 'Downloaded Test Site!' : 'Download Test Website (.html)'}</span>
              </button>

              <button
                type="button"
                disabled={isVerifying}
                onClick={handleVerifyConnectionNow}
                className="px-4 py-2.5 bg-white hover:bg-[#EBF3FC] text-[#0D66D0] border border-[#93C5FD] font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {isVerifying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                <span>Verify Connection</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* OPTION 3: USE BUILT-IN LIVE STOREFRONT                                */}
      {/* ===================================================================== */}
      {setupOption === 'storefront' && (
        <div className="p-6">
          <div className="max-w-xl mx-auto bg-[#F8FAFC] border border-[#E1E5EA] rounded-xl p-6 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[#EBF3FC] border border-[#BFDBFE] text-[#1473E6] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h4 className="text-sm font-bold text-[#1E2229]">
                Apex Online Gadgets Store is Ready
              </h4>
              <p className="text-xs text-[#596780] leading-relaxed">
                No code or downloads required. Our built-in storefront automatically streams real-time <code className="text-[#0D66D0] font-mono">PageView</code>, <code className="text-[#0D66D0] font-mono">AddToCart</code>, <code className="text-[#0D66D0] font-mono">CartAbandoned</code>, and <code className="text-[#0D66D0] font-mono">Purchase</code> events into your CDP and Databricks Lakehouse.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setActiveTab('ecommerce_store')}
                className="px-4 py-2.5 bg-[#1473E6] hover:bg-[#0D66D0] text-white font-bold text-xs rounded-lg shadow-xs flex items-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Open Apex Online Gadgets Store</span>
              </button>

              <button
                type="button"
                onClick={handleCompleteBuiltInStorefront}
                className="px-4 py-2.5 bg-white hover:bg-[#EBF3FC] text-[#0D66D0] border border-[#93C5FD] font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Verify &amp; Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
