import React, { useState, useEffect, useCallback } from 'react';
import { useCDP } from '../../context/CDPContext';
import {
  Activity,
  Database,
  Users,
  Radio,
  FileText,
  Zap,
  RefreshCw,
  RotateCcw
} from 'lucide-react';

interface LiveEventsFeedCardProps {
  emptyHint?: React.ReactNode;
  hideSummaryStrip?: boolean;
}

export const LiveEventsFeedCard: React.FC<LiveEventsFeedCardProps> = ({
  emptyHint,
  hideSummaryStrip = false,
}) => {
  const {
    streamEvents,
    databricksStatus,
    refreshDatabricksStatus,
    resetLiveEventsStats,
    setActiveTab,
    setSelectedProfileId
  } = useCDP();

  const [polledEvents, setPolledEvents] = useState<typeof streamEvents>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const syncFromServer = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [stateRes] = await Promise.all([
        fetch('/api/v1/state'),
        refreshDatabricksStatus()
      ]);
      if (stateRes.ok) {
        const snapshot = await stateRes.json();
        if (Array.isArray(snapshot?.streamEvents)) {
          setPolledEvents([...snapshot.streamEvents].reverse());
        }
      }
    } catch {
      // ignore
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshDatabricksStatus]);

  // Clear stale polled events if remote reset cleared streamEvents & Bronze count
  useEffect(() => {
    if (streamEvents.length === 0 && (databricksStatus?.totalEventsStreamed ?? 0) === 0) {
      setPolledEvents([]);
    }
  }, [streamEvents.length, databricksStatus?.totalEventsStreamed]);

  const handleReset = async () => {
    setIsResetting(true);
    try {
      await resetLiveEventsStats();
      setPolledEvents([]);
    } finally {
      setIsResetting(false);
    }
  };

  // Automatically sync latest events on mount and when returning from the storefront tab
  useEffect(() => {
    syncFromServer();
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        syncFromServer();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [syncFromServer]);

  // Merge live WebSocket events with polled server state events from the storefront (newest first, deduped by id)
  const loggedEvents = React.useMemo(() => {
    const map = new Map<string, (typeof streamEvents)[number]>();
    for (const ev of streamEvents) {
      if (ev.payload?.storefront_app) {
        map.set(ev.id, ev);
      }
    }
    for (const ev of polledEvents) {
      if (ev.payload?.storefront_app && !map.has(ev.id)) {
        map.set(ev.id, ev);
      }
    }
    return Array.from(map.values()).slice(0, 80);
  }, [streamEvents, polledEvents]);

  // Count distinct unified profiles only once a storefront shopper is actually identified & stitched
  const unifiedStorefrontProfilesCount = React.useMemo(() => {
    const unifiedIds = new Set<string>();
    for (const ev of loggedEvents) {
      const profileId = ev.stitchingLog?.matchedProfileId;
      const isIdentified = Boolean(
        ev.identifiers?.email ||
        ev.payload?.customer_email ||
        ev.stitchingLog?.isMerged
      );
      if (profileId && isIdentified) {
        unifiedIds.add(profileId);
      }
    }
    return unifiedIds.size;
  }, [loggedEvents]);

  return (
    <section className="bg-white rounded-2xl border border-[#DCE3EE] shadow-xs overflow-hidden">
      <div className="px-6 py-4 border-b border-[#071E47] bg-gradient-to-r from-[#051636] via-[#0A2B60] to-[#1460C4] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              Live Events Logged to Real-Time CDP
            </h2>
            <p className="text-xs text-blue-100">
              Updates automatically as you browse, add to cart, or check out in the storefront tab.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={isResetting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/25 bg-white/15 hover:bg-white/25 text-xs font-semibold text-white cursor-pointer transition-colors disabled:opacity-60"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={syncFromServer}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/25 bg-white/15 hover:bg-white/25 text-xs font-semibold text-white cursor-pointer transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Live Summary Strip */}
      {!hideSummaryStrip && (
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E9EEF5] border-b border-[#E9EEF5] bg-white">
          <div className="px-5 py-4">
            <div className="text-xs text-[#64748B] font-medium">Logged Events</div>
            <div className="text-xl font-bold font-mono text-[#1473E6] tabular-nums mt-0.5">
              {loggedEvents.length}
            </div>
          </div>
          <div className="px-5 py-4">
            <div className="text-xs text-[#64748B] font-medium">Unified Profiles</div>
            <div className="text-xl font-bold font-mono text-[#0F172A] tabular-nums mt-0.5">
              {unifiedStorefrontProfilesCount}
            </div>
          </div>
          <div className="px-5 py-4">
            <div className="text-xs text-[#64748B] font-medium">Databricks Bronze</div>
            <div className="text-xl font-bold font-mono text-[#0284C7] tabular-nums mt-0.5">
              {(databricksStatus?.totalEventsStreamed ?? 0).toLocaleString()}
            </div>
          </div>
          <div className="px-5 py-4">
            <div className="text-xs text-[#64748B] font-medium">Abandoned Carts</div>
            <div className="text-xl font-bold font-mono text-[#0A3D82] tabular-nums mt-0.5">
              {Math.max(
                databricksStatus?.totalCartAbandonments ?? 0,
                loggedEvents.filter((e) => e.eventType === 'CartAbandoned').length
              ).toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {/* Event Feed */}
      <div className="divide-y divide-[#EEF1F5] max-h-[420px] overflow-y-auto">
        {loggedEvents.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <p className="text-sm font-semibold text-[#334155]">No storefront events logged yet</p>
            <p className="text-xs text-[#64748B]">
              {emptyHint || (
                <>
                  Open the <strong>Live Storefront</strong> to browse and stream your first real-time events.
                </>
              )}
            </p>
          </div>
        ) : (
          loggedEvents.map((ev) => {
            const p = ev.payload || {};
            const actor = ev.identifiers?.email || ev.identifiers?.cookieId || 'Guest';
            const matchedProfileId = ev.stitchingLog?.matchedProfileId;

            const getEventDetails = (): string => {
              switch (ev.eventType) {
                case 'Purchase':
                  return `${p.transaction_id ? `Order ${p.transaction_id}` : 'Order Completed'}${p.product_name ? ` · ${p.product_name}` : ''}`;
                case 'CartAbandoned': {
                  const count = p.cart_items_count ?? (Array.isArray(p.items) ? p.items.length : undefined);
                  const val = typeof p.cart_total === 'number' ? ` ($${p.cart_total.toLocaleString()})` : '';
                  const reasonMap: Record<string, string> = {
                    checkout_cancelled: 'Checkout cancelled',
                    saved_for_later: 'Saved cart for later',
                    idle_checkout_timeout_20s: 'Idle 20s in checkout',
                    idle_session_timeout_20s: 'Idle 20s with cart',
                    tab_closed_during_checkout: 'Closed tab in checkout',
                    tab_closed_with_cart: 'Closed tab with cart'
                  };
                  const reasonLabel = reasonMap[String(p.abandon_reason || '')] || 'Cart abandoned';
                  return `${reasonLabel}${count ? ` · ${count} item${count === 1 ? '' : 's'}` : ''}${val}`;
                }
                case 'CheckoutStarted': {
                  const count = p.cart_items_count;
                  const val = typeof p.cart_total === 'number' ? ` ($${p.cart_total.toLocaleString()})` : '';
                  return `${p.product_name || 'Checkout'}${count ? ` · ${count} item${count === 1 ? '' : 's'}` : ''}${val}`;
                }
                case 'CheckoutExited':
                  return `Returned to catalog from checkout (${p.cart_items_count || 0} item${p.cart_items_count === 1 ? '' : 's'} in cart)`;
                case 'CartViewed':
                  return `Opened cart drawer (${p.cart_items_count ?? 0} item${p.cart_items_count === 1 ? '' : 's'}${typeof p.cart_total === 'number' ? ` · $${p.cart_total.toLocaleString()}` : ''})`;
                case 'AddToCart':
                  return `${p.product_name || 'Item'}${typeof p.unit_price === 'number' ? ` ($${p.unit_price.toLocaleString()})` : ''} · Cart: ${p.cart_items_count ?? 1}`;
                case 'RemoveFromCart':
                  return `Removed ${p.product_name || 'item'} · Cart: ${p.cart_items_count ?? 0}`;
                case 'WishlistAdd':
                  return `Saved ${p.product_name || 'item'} to wishlist`;
                case 'WishlistRemove':
                  return `Removed ${p.product_name || 'item'} from wishlist`;
                case 'ProductView':
                  return `Viewed specs: ${p.product_name || 'Product'}`;
                case 'Search':
                  return `Search: "${p.search_query || ''}"${typeof p.results_count === 'number' ? ` (${p.results_count} results)` : ''}`;
                case 'ProductSort':
                  return `Sorted catalog by ${p.sort_label || p.sort_by || 'Featured'}`;
                case 'PromoApplied':
                  return `Applied promo ${p.promo_code || ''}${typeof p.discount_amount === 'number' ? ` (-$${p.discount_amount.toLocaleString()})` : ''}`;
                case 'ShippingSelected':
                  return `${p.shipping_label || p.shipping_method || 'Shipping updated'}${typeof p.shipping_cost === 'number' ? (p.shipping_cost === 0 ? ' (FREE)' : ` ($${p.shipping_cost})`) : ''}`;
                case 'PaymentSelected':
                  return `Selected payment: ${p.payment_label || p.payment_method || 'Card'}`;
                case 'ProfileDetailsFilled':
                  return `Profile details filled: ${p.profile_name || p.generated_email || 'Customer'}`;
                case 'CustomerSignIn':
                  return `Signed in as ${p.fullName || ev.identifiers?.email || 'Customer'}`;
                case 'CustomerSignOut':
                  return `Signed out to guest${p.previous_email ? ` (${p.previous_email})` : ''}`;
                case 'ReceiptPrinted':
                  return `Printed receipt${p.transaction_id ? ` for ${p.transaction_id}` : ''}`;
                case 'CelebrationReplayed':
                  return `Replayed order celebration${p.transaction_id ? ` (${p.transaction_id})` : ''}`;
                case 'PageView':
                  return p.returned_from
                    ? `Returned to ${p.page_section || 'Catalog'} from ${p.returned_from}`
                    : `Category: ${p.category || 'All'}`;
                default:
                  return (ev.eventType as string) === 'TestProfileFilled'
                    ? `Profile details filled: ${p.profile_name || p.generated_email || 'Customer'}`
                    : p.product_name || p.category || ev.channel;
              }
            };

            const displayEventType =
              (ev.eventType as string) === 'TestProfileFilled' ? 'ProfileDetailsFilled' : ev.eventType;

            const badgeTone =
              displayEventType === 'Purchase'
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                : displayEventType === 'CartAbandoned'
                ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                : displayEventType === 'RemoveFromCart' || displayEventType === 'WishlistRemove' || displayEventType === 'CheckoutExited'
                ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#334155]'
                : 'bg-[#EFF6FF] border-[#C7DFFE] text-[#0A3D82]';

            return (
              <div
                key={ev.id}
                className="px-6 py-3.5 hover:bg-[#F9FBFE] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 text-xs font-bold border px-2 py-0.5 rounded ${badgeTone}`}>
                      <Zap className="w-3 h-3" />
                      {displayEventType}
                    </span>
                    <span className="text-xs font-medium text-[#0F172A]">
                      {getEventDetails()}
                    </span>
                    {typeof p.total_amount === 'number' && (
                      <span className="text-xs font-mono font-semibold text-[#059669] tabular-nums">
                        ${p.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B]">
                    Actor: {actor}
                    {matchedProfileId ? ` · Profile: ${matchedProfileId}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {matchedProfileId && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProfileId(matchedProfileId);
                        setActiveTab('profiles');
                      }}
                      className="text-xs font-semibold text-[#1473E6] hover:underline cursor-pointer"
                    >
                      View Profile
                    </button>
                  )}
                  <span className="text-xs font-mono text-[#64748B] tabular-nums">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Quick CDP Destinations */}
      <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E9EEF5] flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-semibold text-[#525B69] mr-1">Inspect in CDP:</span>
        <button
          type="button"
          onClick={() => setActiveTab('profiles')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DCE3EE] hover:border-[#1473E6] text-xs font-semibold text-[#0F172A] hover:text-[#1473E6] cursor-pointer transition-colors"
        >
          <Users className="w-3.5 h-3.5 text-[#1473E6]" />
          <span>Customer 360 Profiles</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('databricks_warehouse')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DCE3EE] hover:border-[#1473E6] text-xs font-semibold text-[#0F172A] hover:text-[#1473E6] cursor-pointer transition-colors"
        >
          <Database className="w-3.5 h-3.5 text-[#1473E6]" />
          <span>Databricks Lakehouse</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ingestion')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DCE3EE] hover:border-[#1473E6] text-xs font-semibold text-[#0F172A] hover:text-[#1473E6] cursor-pointer transition-colors"
        >
          <Radio className="w-3.5 h-3.5 text-[#1473E6]" />
          <span>Ingestion Streams</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('audit_logs')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DCE3EE] hover:border-[#1473E6] text-xs font-semibold text-[#0F172A] hover:text-[#1473E6] cursor-pointer transition-colors"
        >
          <FileText className="w-3.5 h-3.5 text-[#1473E6]" />
          <span>Audit Logs</span>
        </button>
      </div>
    </section>
  );
};
