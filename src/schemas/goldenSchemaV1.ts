export const GOLDEN_SCHEMA_VERSION = 'v1' as const;
export type GoldenSchemaVersion = typeof GOLDEN_SCHEMA_VERSION;

export const SUPPORTED_GOLDEN_SCHEMA_VERSIONS: readonly string[] = ['v1', '1', '1.0', '1.0.0'];

export const CANONICAL_CUSTOMER_TIERS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'VIP'] as const;
export type GoldenCustomerTier = (typeof CANONICAL_CUSTOMER_TIERS)[number];

export const CANONICAL_EVENT_TYPES_V1 = [
  // Core Storefront & Web SDK Events
  'PageView',
  'ProductView',
  'ProductSort',
  'Search',
  'AddToCart',
  'RemoveFromCart',
  'CartViewed',
  'CartAbandoned',
  'CheckoutStarted',
  'CheckoutExited',
  'WishlistAdd',
  'WishlistRemove',
  'PromoApplied',
  'ShippingSelected',
  'PaymentSelected',
  'ProfileDetailsFilled',
  'CustomerSignIn',
  'CustomerSignOut',
  'ReceiptPrinted',
  'CelebrationReplayed',
  'Purchase',
  // Lifecycle, App & Enterprise CDP Events
  'AppOpen',
  'AppLaunch',
  'InAppPurchase',
  'InStorePurchase',
  'CRMContactUpdated',
  'SubscriptionActivated',
  'FormSubmit',
  'ConsentUpdate',
  'SupportTicket',
  'ProfileSync',
  // PACT Outcome & Attribution Signals
  'QualifiedLead',
  'SubscriptionStarted',
  'AppInstall',
  'StoreVisit',
  'AdImpression',
  'AdClick',
  'PactOutcomeVerified',
  'PactPostback',
] as const;

export type GoldenCanonicalEventType = (typeof CANONICAL_EVENT_TYPES_V1)[number] | `x_${string}` | `custom:${string}`;

export type GoldenVerificationStatus = 'verified' | 'unverified_consent' | 'quarantined';

export interface GoldenCustomerProfileV1 {
  schema_version: GoldenSchemaVersion;
  profile_id?: string;
  user_key: string;
  identifiers: {
    email?: string;
    phone?: string;
    crm_id?: string;
    cookie_id?: string;
    device_token?: string;
  };
  attributes: {
    full_name?: string;
    first_name?: string;
    last_name?: string;
    city?: string;
    country?: string;
    customer_tier: GoldenCustomerTier;
    total_spend: number;
    purchase_count?: number;
    loyalty_points?: number;
    preferred_category?: string;
  };
  consent: {
    gdpr_consent: boolean;
    ccpa_opt_out: boolean;
    marketing_email_consent: boolean;
    third_party_sharing_consent: boolean;
    consent_verified: boolean;
    consent_timestamp: string;
    consent_source: string;
  };
  timestamps: {
    created_at: string;
    updated_at: string;
    last_active_at: string;
  };
  extensions: Record<string, any>;
}

export interface GoldenEventAndPactOutcomeV1 {
  schema_version: GoldenSchemaVersion;
  event_id: string;
  event_type: GoldenCanonicalEventType;
  pact_id?: string;
  user_key: string;
  timestamp: string;
  verified: boolean;
  verification_status: GoldenVerificationStatus;
  consent_verified: boolean;
  channel: string;
  value_usd: number;
  signal_source?: string;
  extensions: Record<string, any>;
}

export interface GoldenValidationError {
  field: string;
  code:
    | 'UNSUPPORTED_SCHEMA_VERSION'
    | 'MISSING_PRIMARY_IDENTITY'
    | 'INVALID_EMAIL_FORMAT'
    | 'INVALID_TIMESTAMP'
    | 'INVALID_EVENT_TYPE'
    | 'INVALID_NUMERIC_VALUE'
    | 'INVALID_BOOLEAN_FLAG'
    | 'INVALID_CUSTOMER_TIER'
    | 'MISSING_PACT_ID'
    | 'INVALID_IDENTIFIER_TYPE';
  message: string;
}

export interface GoldenValidationHealthSnapshot {
  schemaVersion: GoldenSchemaVersion;
  totalValidated: number;
  totalPassed: number;
  totalQuarantined: number;
  passRatePct: number;
  consentVerifiedCount: number;
  consentBlockedCount: number;
  consentEligibilityPct: number;
  lastValidatedAt: string | null;
  recentErrors: Array<{
    field: string;
    code: string;
    message: string;
    timestamp: string;
    pactId?: string;
  }>;
}

export interface PactOutcomeStats {
  pactId: string;
  verifiedCount: number;
  consentRejectedCount: number;
  quarantinedCount: number;
  totalValueUsd: number;
  lastVerifiedAt: string | null;
  recentEvents: GoldenEventAndPactOutcomeV1[];
}

export interface GoldenNormalizationResult {
  valid: boolean;
  schemaVersion: GoldenSchemaVersion;
  userKey: string;
  identifiersFound: string[];
  validationErrors: GoldenValidationError[];
  quarantineCode?: string;
  quarantineReason?: string;
  normalizationNotes: string[];
  profile: GoldenCustomerProfileV1;
  event: GoldenEventAndPactOutcomeV1;
  /** Flattened canonical bridge object compatible with downstream CDP ingestion */
  normalizedFlat: Record<string, any>;
}

/**
 * Declarative JSON Schema (Draft 2020-12) for Canonical Customer Profile (v1)
 */
export const GOLDEN_CUSTOMER_PROFILE_JSON_SCHEMA_V1 = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://xlr8.cdp/schemas/golden/customer-profile.v1.json',
  title: 'GoldenCustomerProfileV1',
  version: '1.0.0',
  type: 'object',
  required: ['schema_version', 'user_key', 'identifiers', 'attributes', 'consent', 'timestamps'],
  additionalProperties: false,
  properties: {
    schema_version: { type: 'string', const: 'v1' },
    profile_id: { type: 'string' },
    user_key: { type: 'string', minLength: 3, description: 'Deterministic primary key (e.g., email:..., crmId:..., cookie:...)' },
    identifiers: {
      type: 'object',
      minProperties: 1,
      properties: {
        email: { type: 'string', format: 'email' },
        phone: { type: 'string', pattern: '^\\+?[0-9]{6,18}$' },
        crm_id: { type: 'string' },
        cookie_id: { type: 'string' },
        device_token: { type: 'string' },
      },
    },
    attributes: {
      type: 'object',
      required: ['customer_tier', 'total_spend'],
      properties: {
        full_name: { type: 'string' },
        first_name: { type: 'string' },
        last_name: { type: 'string' },
        city: { type: 'string' },
        country: { type: 'string' },
        customer_tier: { type: 'string', enum: [...CANONICAL_CUSTOMER_TIERS] },
        total_spend: { type: 'number', minimum: 0 },
        purchase_count: { type: 'integer', minimum: 0 },
        loyalty_points: { type: 'integer', minimum: 0 },
        preferred_category: { type: 'string' },
      },
    },
    consent: {
      type: 'object',
      required: ['gdpr_consent', 'ccpa_opt_out', 'consent_verified', 'consent_timestamp'],
      properties: {
        gdpr_consent: { type: 'boolean' },
        ccpa_opt_out: { type: 'boolean' },
        marketing_email_consent: { type: 'boolean' },
        third_party_sharing_consent: { type: 'boolean' },
        consent_verified: { type: 'boolean' },
        consent_timestamp: { type: 'string', format: 'date-time' },
        consent_source: { type: 'string' },
      },
    },
    timestamps: {
      type: 'object',
      required: ['created_at', 'updated_at', 'last_active_at'],
      properties: {
        created_at: { type: 'string', format: 'date-time' },
        updated_at: { type: 'string', format: 'date-time' },
        last_active_at: { type: 'string', format: 'date-time' },
      },
    },
    extensions: {
      type: 'object',
      description: 'Safe extensible trait map for source-specific attributes without breaking downstream consumers.',
      additionalProperties: true,
    },
  },
};

/**
 * Declarative JSON Schema (Draft 2020-12) for Event & PACT Outcome (v1)
 */
export const GOLDEN_EVENT_PACT_OUTCOME_JSON_SCHEMA_V1 = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://xlr8.cdp/schemas/golden/event-pact-outcome.v1.json',
  title: 'GoldenEventAndPactOutcomeV1',
  version: '1.0.0',
  type: 'object',
  required: ['schema_version', 'event_id', 'event_type', 'user_key', 'timestamp', 'verified'],
  additionalProperties: false,
  properties: {
    schema_version: { type: 'string', const: 'v1' },
    event_id: { type: 'string', minLength: 1 },
    event_type: {
      type: 'string',
      description: 'Canonical CDP or PACT outcome event enum, or safe extension prefixed with x_ or custom:.',
      enum: [...CANONICAL_EVENT_TYPES_V1],
    },
    pact_id: {
      type: 'string',
      description: 'Required when event represents a PACT outcome postback or guarantee milestone.',
    },
    user_key: { type: 'string', minLength: 3 },
    timestamp: { type: 'string', format: 'date-time' },
    verified: { type: 'boolean' },
    verification_status: { type: 'string', enum: ['verified', 'unverified_consent', 'quarantined'] },
    consent_verified: { type: 'boolean' },
    channel: { type: 'string' },
    value_usd: { type: 'number', minimum: 0 },
    signal_source: { type: 'string' },
    extensions: {
      type: 'object',
      description: 'Safe extension metadata for new channels or custom PACT outcome attributes.',
      additionalProperties: true,
    },
  },
};

const EVENT_TYPE_ALIASES: Record<string, (typeof CANONICAL_EVENT_TYPES_V1)[number]> = {
  pageview: 'PageView',
  page_view: 'PageView',
  'web.webpagedetails.pageviews': 'PageView',
  productview: 'ProductView',
  product_view: 'ProductView',
  productsort: 'ProductSort',
  product_sort: 'ProductSort',
  search: 'Search',
  addtocart: 'AddToCart',
  add_to_cart: 'AddToCart',
  'commerce.cartadditions': 'AddToCart',
  removefromcart: 'RemoveFromCart',
  remove_from_cart: 'RemoveFromCart',
  removecart: 'RemoveFromCart',
  cartviewed: 'CartViewed',
  cart_viewed: 'CartViewed',
  viewcart: 'CartViewed',
  cartabandoned: 'CartAbandoned',
  cart_abandoned: 'CartAbandoned',
  abandon: 'CartAbandoned',
  checkoutstarted: 'CheckoutStarted',
  checkout_started: 'CheckoutStarted',
  checkout: 'CheckoutStarted',
  checkoutexited: 'CheckoutExited',
  checkout_exited: 'CheckoutExited',
  wishlistadd: 'WishlistAdd',
  wishlist_add: 'WishlistAdd',
  wishlistremove: 'WishlistRemove',
  wishlist_remove: 'WishlistRemove',
  promoapplied: 'PromoApplied',
  promo_applied: 'PromoApplied',
  shippingselected: 'ShippingSelected',
  shipping_selected: 'ShippingSelected',
  paymentselected: 'PaymentSelected',
  payment_selected: 'PaymentSelected',
  profiledetailsfilled: 'ProfileDetailsFilled',
  profile_details_filled: 'ProfileDetailsFilled',
  testprofilefilled: 'ProfileDetailsFilled',
  test_profile_filled: 'ProfileDetailsFilled',
  customersignin: 'CustomerSignIn',
  customer_sign_in: 'CustomerSignIn',
  login: 'CustomerSignIn',
  customersignout: 'CustomerSignOut',
  customer_sign_out: 'CustomerSignOut',
  receiptprinted: 'ReceiptPrinted',
  receipt_printed: 'ReceiptPrinted',
  celebrationreplayed: 'CelebrationReplayed',
  celebration_replayed: 'CelebrationReplayed',
  purchase: 'Purchase',
  order: 'Purchase',
  order_completed: 'Purchase',
  checkout_completed: 'Purchase',
  'commerce.purchases': 'Purchase',
  appopen: 'AppOpen',
  app_open: 'AppOpen',
  applaunch: 'AppLaunch',
  app_launch: 'AppLaunch',
  'application.applaunches': 'AppLaunch',
  inapppurchase: 'InAppPurchase',
  in_app_purchase: 'InAppPurchase',
  instorepurchase: 'InStorePurchase',
  in_store_purchase: 'InStorePurchase',
  crmcontactupdated: 'CRMContactUpdated',
  crm_contact_updated: 'CRMContactUpdated',
  subscriptionactivated: 'SubscriptionActivated',
  subscription_activated: 'SubscriptionActivated',
  formsubmit: 'FormSubmit',
  form_submit: 'FormSubmit',
  identify: 'FormSubmit',
  consentupdate: 'ConsentUpdate',
  consent_update: 'ConsentUpdate',
  'consent.preferences': 'ConsentUpdate',
  supportticket: 'SupportTicket',
  support_ticket: 'SupportTicket',
  profilesync: 'ProfileSync',
  profile_sync: 'ProfileSync',
  qualifiedlead: 'QualifiedLead',
  qualified_lead: 'QualifiedLead',
  qualified_signup: 'QualifiedLead',
  sign_up: 'QualifiedLead',
  signup: 'QualifiedLead',
  subscriptionstarted: 'SubscriptionStarted',
  subscription_started: 'SubscriptionStarted',
  appinstall: 'AppInstall',
  app_install: 'AppInstall',
  storevisit: 'StoreVisit',
  store_visit: 'StoreVisit',
  adimpression: 'AdImpression',
  ad_impression: 'AdImpression',
  adclick: 'AdClick',
  ad_click: 'AdClick',
  pactoutcomeverified: 'PactOutcomeVerified',
  pact_outcome_verified: 'PactOutcomeVerified',
  pact_verified: 'PactOutcomeVerified',
  pactpostback: 'PactPostback',
  pact_postback: 'PactPostback',
  conversion: 'Purchase',
};

const CANONICAL_EVENT_LOOKUP = new Map<string, (typeof CANONICAL_EVENT_TYPES_V1)[number]>(
  CANONICAL_EVENT_TYPES_V1.map((t) => [t.toLowerCase(), t])
);

const KNOWN_RESERVED_FLAT_KEYS = new Set([
  'schema_version',
  'schemaVersion',
  'version',
  'event_id',
  'eventId',
  'messageId',
  'event_type',
  'eventType',
  'event_name',
  'outcome_type',
  'action',
  'pact_id',
  'pactId',
  'campaign_id',
  'campaignId',
  'contract_id',
  'user_key',
  'userKey',
  'profile_id',
  'profileId',
  'timestamp',
  'event_timestamp',
  'occurred_at',
  'created_at',
  'ts',
  'verified',
  'is_verified',
  'outcome_verified',
  'email',
  'user_email',
  'userEmail',
  'customer_email',
  'pax_email',
  'buyer_email',
  'contact_email',
  'cust_mail',
  'email_address',
  'phone',
  'contact_phone',
  'phoneNumber',
  'mobile_no',
  'pax_phone',
  'billing_phone',
  'crmId',
  'crm_id',
  'sfdc_id',
  'customerId',
  'customer_id',
  'member_id',
  'ffp_number',
  'crm_ref_id',
  'cookieId',
  'cookie_id',
  'anon_cookie_id',
  'ecid',
  'cid',
  'deviceToken',
  'device_token',
  'idfa',
  'fullName',
  'full_name',
  'customer_name',
  'passenger_name',
  'buyer_full_name',
  'firstName',
  'first_name',
  'lastName',
  'last_name',
  'city',
  'geo_city',
  'billing_city',
  'household_city',
  'home_airport_city',
  'country',
  'country_code',
  'customerTier',
  'customer_tier',
  'tier_bucket',
  'cabin_tier',
  'totalSpend',
  'total_spend',
  'order_total',
  'orderTotal',
  'total_amount',
  'amount',
  'value_usd',
  'valueUsd',
  'cart_total_usd',
  'total_price',
  'ticket_spend_usd',
  'estimated_annual_spend',
  'lifetime_spend',
  'purchaseCount',
  'purchase_count',
  'orders_count',
  'total_orders',
  'loyaltyPoints',
  'loyalty_points',
  'lifetime_miles',
  'preferredCategory',
  'preferred_category',
  'category',
  'sku_category',
  'product_type',
  'intent_vertical',
  'gdpr_consent',
  'gdprConsent',
  'gdpr_opt_in',
  'gdpr_transfer_flag',
  'ccpa_opt_out',
  'ccpaOptOut',
  'do_not_sell',
  'marketing_email_consent',
  'marketingEmailConsent',
  'marketing_email_opt_in',
  'accepts_marketing',
  'email_consent',
  'third_party_sharing_consent',
  'thirdPartySharingConsent',
  'third_party_ad_sharing',
  'third_party_sharing_ok',
  'consent',
  'privacy',
  'consent_verified',
  'consent_timestamp',
  'consent_source',
  'extensible_traits',
  'extensibleTraits',
  'extensions',
  'payload',
  'channel',
  'schemaId',
  'signal_source',
  'signalSource',
  'identityMap',
]);

/**
 * Normalizes ISO strings, Unix epoch seconds/ms, Date instances, or SQL/common dates into UTC ISO-8601.
 */
export function normalizeIsoTimestamp(rawValue: unknown): {
  valid: boolean;
  iso: string;
  wasNormalized: boolean;
  error?: string;
} {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return { valid: true, iso: new Date().toISOString(), wasNormalized: false };
  }

  if (rawValue instanceof Date) {
    if (Number.isNaN(rawValue.getTime())) {
      return { valid: false, iso: '', wasNormalized: false, error: 'Invalid Date object.' };
    }
    return { valid: true, iso: rawValue.toISOString(), wasNormalized: true };
  }

  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue) || rawValue <= 0) {
      return { valid: false, iso: '', wasNormalized: false, error: `Invalid numeric timestamp: ${rawValue}` };
    }
    // Seconds vs milliseconds heuristic
    const ms = rawValue < 10_000_000_000 ? rawValue * 1000 : rawValue;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime()) || d.getUTCFullYear() < 1990 || d.getUTCFullYear() > 2100) {
      return { valid: false, iso: '', wasNormalized: false, error: `Timestamp out of valid bounds: ${rawValue}` };
    }
    return { valid: true, iso: d.toISOString(), wasNormalized: true };
  }

  const str = String(rawValue).trim();
  // Numeric string epoch
  if (/^\d{10}(\.\d+)?$/.test(str)) {
    const d = new Date(Number(str) * 1000);
    if (!Number.isNaN(d.getTime())) return { valid: true, iso: d.toISOString(), wasNormalized: true };
  }
  if (/^\d{13}$/.test(str)) {
    const d = new Date(Number(str));
    if (!Number.isNaN(d.getTime())) return { valid: true, iso: d.toISOString(), wasNormalized: true };
  }

  // Handle "YYYY-MM-DD HH:mm:ss" cleanly as UTC if no TZ offset given
  const sqlLike = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2}(\.\d+)?)$/.exec(str);
  const candidate = sqlLike ? `${sqlLike[1]}T${sqlLike[2]}Z` : str;
  const parsedMs = Date.parse(candidate);
  if (Number.isNaN(parsedMs)) {
    return {
      valid: false,
      iso: '',
      wasNormalized: false,
      error: `Unparseable timestamp "${str}". Expected ISO-8601 or Unix epoch.`,
    };
  }

  const d = new Date(parsedMs);
  if (d.getUTCFullYear() < 1990 || d.getUTCFullYear() > 2100) {
    return {
      valid: false,
      iso: '',
      wasNormalized: false,
      error: `Timestamp year out of valid bounds (${d.getUTCFullYear()}).`,
    };
  }

  const normalizedIso = d.toISOString();
  return {
    valid: true,
    iso: normalizedIso,
    wasNormalized: normalizedIso !== str,
  };
}

function parseStrictBoolean(
  val: unknown,
  defaultValue: boolean
): { valid: boolean; value: boolean; wasNormalized: boolean } {
  if (val === undefined || val === null || String(val).trim() === '') {
    return { valid: true, value: defaultValue, wasNormalized: false };
  }
  if (typeof val === 'boolean') {
    return { valid: true, value: val, wasNormalized: false };
  }
  if (typeof val === 'number') {
    if (val === 1) return { valid: true, value: true, wasNormalized: true };
    if (val === 0) return { valid: true, value: false, wasNormalized: true };
    return { valid: false, value: defaultValue, wasNormalized: false };
  }
  const s = String(val).trim().toLowerCase();
  if (['true', '1', 'yes', 'y', 'opted_in', 'allowed', 'granted', 'verified'].includes(s)) {
    return { valid: true, value: true, wasNormalized: s !== 'true' };
  }
  if (['false', '0', 'no', 'n', 'opted_out', 'denied', 'revoked', 'blocked'].includes(s)) {
    return { valid: true, value: false, wasNormalized: s !== 'false' };
  }
  return { valid: false, value: defaultValue, wasNormalized: false };
}

function parseNonNegativeCurrencyOrNumber(val: unknown): {
  valid: boolean;
  value: number;
  provided: boolean;
  wasNormalized: boolean;
} {
  if (val === undefined || val === null || String(val).trim() === '') {
    return { valid: true, value: 0, provided: false, wasNormalized: false };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val) || val < 0) {
      return { valid: false, value: 0, provided: true, wasNormalized: false };
    }
    return { valid: true, value: val, provided: true, wasNormalized: false };
  }
  const rawStr = String(val).trim();
  // Strip currency signs, spaces, and thousands commas, but fail if letters remain (e.g. "INVALID_USD")
  const stripped = rawStr.replace(/[$€£¥,\s]/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(stripped)) {
    return { valid: false, value: 0, provided: true, wasNormalized: false };
  }
  const num = Number(stripped);
  if (!Number.isFinite(num) || num < 0) {
    return { valid: false, value: 0, provided: true, wasNormalized: false };
  }
  return { valid: true, value: num, provided: true, wasNormalized: rawStr !== String(num) };
}

function normalizeCustomerTier(val: unknown): {
  valid: boolean;
  tier?: GoldenCustomerTier;
  wasNormalized: boolean;
} {
  if (val === undefined || val === null || String(val).trim() === '') {
    return { valid: true, tier: undefined, wasNormalized: false };
  }
  const str = String(val).trim();
  const s = str.toLowerCase();
  if (s === 'vip' || s.includes('vip') || s.includes('black') || s.includes('diamond')) {
    return { valid: true, tier: 'VIP', wasNormalized: str !== 'VIP' };
  }
  if (s === 'platinum' || s.includes('plat')) {
    return { valid: true, tier: 'Platinum', wasNormalized: str !== 'Platinum' };
  }
  if (s === 'gold' || s.includes('gold') || s.includes('business')) {
    return { valid: true, tier: 'Gold', wasNormalized: str !== 'Gold' };
  }
  if (s === 'silver' || s.includes('silv') || s.includes('econ+')) {
    return { valid: true, tier: 'Silver', wasNormalized: str !== 'Silver' };
  }
  if (s === 'bronze' || s.includes('bronze') || s === 'standard' || s === 'basic') {
    return { valid: true, tier: 'Bronze', wasNormalized: str !== 'Bronze' };
  }
  return { valid: false, wasNormalized: false };
}

export function normalizeEventTypeV1(
  rawVal: unknown,
  fallbackSpend: number = 0,
  hasPactId: boolean = false
): {
  valid: boolean;
  eventType: GoldenCanonicalEventType;
  wasNormalized: boolean;
} {
  if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') {
    if (hasPactId) {
      return { valid: true, eventType: fallbackSpend > 0 ? 'Purchase' : 'PactOutcomeVerified', wasNormalized: true };
    }
    return { valid: true, eventType: fallbackSpend > 0 ? 'Purchase' : 'PageView', wasNormalized: false };
  }
  if (typeof rawVal !== 'string') {
    return { valid: false, eventType: 'PageView', wasNormalized: false };
  }
  const trimmed = rawVal.trim();
  const lower = trimmed.toLowerCase();

  const exact = CANONICAL_EVENT_LOOKUP.get(lower);
  if (exact) {
    return { valid: true, eventType: exact, wasNormalized: exact !== trimmed };
  }
  const alias = EVENT_TYPE_ALIASES[lower];
  if (alias) {
    return { valid: true, eventType: alias, wasNormalized: alias !== trimmed };
  }

  // Safe schema extensibility for future PACT or custom channel event namespaces
  if (/^(x_|custom:|pact:)[a-zA-Z0-9_.:-]+$/.test(trimmed)) {
    return {
      valid: true,
      eventType: (trimmed.startsWith('x_') || trimmed.startsWith('custom:')
        ? trimmed
        : `custom:${trimmed}`) as GoldenCanonicalEventType,
      wasNormalized: !trimmed.startsWith('x_') && !trimmed.startsWith('custom:'),
    };
  }

  // Fallback fuzzy match only for recognizable ecommerce/PACT keywords without invalid/corrupt tokens
  if (!lower.includes('invalid') && !lower.includes('corrupt') && !lower.includes('bad_')) {
    if (lower.includes('abandon')) return { valid: true, eventType: 'CartAbandoned', wasNormalized: true };
    if (lower.includes('checkout')) return { valid: true, eventType: 'CheckoutStarted', wasNormalized: true };
    if (lower.includes('wishlist')) return { valid: true, eventType: 'WishlistAdd', wasNormalized: true };
    if (lower.includes('cart')) return { valid: true, eventType: 'AddToCart', wasNormalized: true };
    if (lower.includes('purchase') || lower.includes('order')) return { valid: true, eventType: 'Purchase', wasNormalized: true };
    if (lower.includes('lead')) return { valid: true, eventType: 'QualifiedLead', wasNormalized: true };
    if (lower.includes('subscrib')) return { valid: true, eventType: 'SubscriptionStarted', wasNormalized: true };
    if (lower.includes('ticket') || lower.includes('support')) return { valid: true, eventType: 'SupportTicket', wasNormalized: true };
    if (lower.includes('consent')) return { valid: true, eventType: 'ConsentUpdate', wasNormalized: true };
  }

  return { valid: false, eventType: 'PageView', wasNormalized: false };
}

function firstNonEmpty(...candidates: unknown[]): string {
  for (const c of candidates) {
    if (c !== undefined && c !== null) {
      const s = String(c).trim();
      if (s !== '') return s;
    }
  }
  return '';
}

function firstDefined(...candidates: unknown[]): unknown {
  for (const c of candidates) {
    if (c !== undefined && c !== null && String(c).trim() !== '') return c;
  }
  return undefined;
}

export interface NormalizeGoldenContext {
  channel?: string;
  isPactPostback?: boolean;
  defaultConsentSource?: string;
}

/**
 * Normalizes heterogeneous source payloads (Web SDK, Kafka, Vendor/Provider feeds,
 * PACT external postbacks, CSV/Excel adapted rows) into Canonical Golden Schema v1
 * and enforces strict schema, type, enum, timestamp, and identity validation.
 */
export function normalizeAndValidateGoldenRecord(
  rawInput: Record<string, any>,
  context: NormalizeGoldenContext = {}
): GoldenNormalizationResult {
  const errors: GoldenValidationError[] = [];
  const notes: string[] = [];

  const basePayload =
    rawInput?.payload && typeof rawInput.payload === 'object' && !Array.isArray(rawInput.payload)
      ? { ...rawInput.payload, ...rawInput }
      : { ...(rawInput || {}) };

  const channel = firstNonEmpty(basePayload.channel, context.channel, 'Web SDK');

  // 1. Version Validation (defaults safely to 'v1')
  const rawVersion = firstNonEmpty(basePayload.schema_version, basePayload.schemaVersion, basePayload.version);
  if (rawVersion && !SUPPORTED_GOLDEN_SCHEMA_VERSIONS.includes(rawVersion.toLowerCase())) {
    errors.push({
      field: 'schema_version',
      code: 'UNSUPPORTED_SCHEMA_VERSION',
      message: `Unsupported Golden Schema version "${rawVersion}". Supported versions: v1.`,
    });
  } else if (rawVersion && rawVersion !== 'v1') {
    notes.push(`Normalized schema version "${rawVersion}" -> v1`);
  }

  // 2. Identity Extraction & Validation
  const identityMap = basePayload.identityMap && typeof basePayload.identityMap === 'object' ? basePayload.identityMap : undefined;
  let email = firstNonEmpty(
    basePayload.customer_email,
    basePayload.user_email,
    basePayload.email,
    basePayload.userEmail,
    basePayload.pax_email,
    basePayload.buyer_email,
    basePayload.contact_email,
    basePayload.cust_mail,
    basePayload.email_address,
    identityMap?.email?.[0]?.id
  ).toLowerCase();

  let phoneRaw = firstNonEmpty(
    basePayload.contact_phone,
    basePayload.phone,
    basePayload.phoneNumber,
    basePayload.mobile_no,
    basePayload.pax_phone,
    basePayload.billing_phone
  );
  let phone = '';
  if (phoneRaw) {
    const cleaned = phoneRaw.replace(/[^\d+]/g, '');
    if (cleaned.length < 6) {
      errors.push({
        field: 'identifiers.phone',
        code: 'INVALID_IDENTIFIER_TYPE',
        message: `Phone number "${phoneRaw}" is malformed (minimum 6 digits required).`,
      });
    } else {
      phone = cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
      if (phone !== phoneRaw) notes.push(`Normalized phone -> ${phone}`);
    }
  }

  let crmId = firstNonEmpty(
    basePayload.crm_id,
    basePayload.crmId,
    basePayload.sfdc_id,
    basePayload.customerId,
    basePayload.customer_id,
    basePayload.member_id,
    basePayload.ffp_number,
    basePayload.crm_ref_id
  );
  let cookieId = firstNonEmpty(
    basePayload.anon_cookie_id,
    basePayload.cookie_id,
    basePayload.cookieId,
    basePayload.ecid,
    basePayload.cid,
    identityMap?.ECID?.[0]?.id
  );
  let deviceToken = firstNonEmpty(basePayload.device_token, basePayload.deviceToken, basePayload.idfa);

  // Also parse explicit user_key if passed (e.g. "email:alex@corp.com" or "crmId:CRM-101")
  const explicitUserKey = firstNonEmpty(basePayload.user_key, basePayload.userKey);
  if (explicitUserKey) {
    const colonIdx = explicitUserKey.indexOf(':');
    if (colonIdx > 0) {
      const prefix = explicitUserKey.slice(0, colonIdx).toLowerCase();
      const val = explicitUserKey.slice(colonIdx + 1).trim();
      if (val) {
        if (prefix === 'email' && !email) email = val.toLowerCase();
        else if ((prefix === 'crmid' || prefix === 'crm_id' || prefix === 'crm') && !crmId) crmId = val;
        else if (prefix === 'phone' && !phone) phone = val.startsWith('+') ? val : `+${val.replace(/[^\d]/g, '')}`;
        else if ((prefix === 'cookie' || prefix === 'cookieid' || prefix === 'ecid') && !cookieId) cookieId = val;
        else if ((prefix === 'device' || prefix === 'devicetoken') && !deviceToken) deviceToken = val;
      }
    } else if (!crmId && !cookieId && !email) {
      // Bare opaque user_key falls back to crm_id
      crmId = explicitUserKey;
    }
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push({
      field: 'identifiers.email',
      code: 'INVALID_EMAIL_FORMAT',
      message: `Invalid email format "${email}".`,
    });
  }

  const identifiersFound: string[] = [];
  if (email) identifiersFound.push(`email:${email}`);
  if (crmId) identifiersFound.push(`crmId:${crmId}`);
  if (phone) identifiersFound.push(`phone:${phone}`);
  if (cookieId) identifiersFound.push(`cookie:${cookieId}`);
  if (deviceToken) identifiersFound.push(`device:${deviceToken}`);

  if (identifiersFound.length === 0) {
    errors.push({
      field: 'user_key',
      code: 'MISSING_PRIMARY_IDENTITY',
      message: 'Payload has no identifiable namespace (missing user_key, email, crm_id, cookie_id, phone, or device_token).',
    });
  }

  const userKey = explicitUserKey && explicitUserKey.includes(':')
    ? (explicitUserKey.startsWith('email:') ? explicitUserKey.toLowerCase() : explicitUserKey)
    : identifiersFound[0] || '';

  // 3. Timestamp Normalization & Validation
  const rawTimestamp = firstDefined(
    basePayload.timestamp,
    basePayload.event_timestamp,
    basePayload.occurred_at,
    basePayload.ts,
    basePayload.created_at
  );
  const tsCheck = normalizeIsoTimestamp(rawTimestamp);
  if (!tsCheck.valid) {
    errors.push({
      field: 'timestamp',
      code: 'INVALID_TIMESTAMP',
      message: tsCheck.error || 'Invalid timestamp format.',
    });
  } else if (tsCheck.wasNormalized) {
    notes.push(`Normalized timestamp -> ${tsCheck.iso}`);
  }
  const normalizedTimestamp = tsCheck.valid ? tsCheck.iso : new Date().toISOString();

  // 4. Numeric & Financial Attribute Validation
  const rawValueCandidate = firstDefined(
    basePayload.value_usd,
    basePayload.valueUsd,
    basePayload.order_total,
    basePayload.orderTotal,
    basePayload.total_amount,
    basePayload.amount,
    basePayload.totalSpend,
    basePayload.total_spend,
    basePayload.cart_total_usd,
    basePayload.total_price,
    basePayload.ticket_spend_usd,
    basePayload.estimated_annual_spend,
    basePayload.lifetime_spend
  );
  const spendCheck = parseNonNegativeCurrencyOrNumber(rawValueCandidate);
  if (!spendCheck.valid) {
    errors.push({
      field: 'value_usd',
      code: 'INVALID_NUMERIC_VALUE',
      message: `Spend/value field expected non-negative number, received ${JSON.stringify(rawValueCandidate)}.`,
    });
  } else if (spendCheck.wasNormalized) {
    notes.push(`Normalized currency/amount -> ${spendCheck.value} USD`);
  }

  const additionalNumericKeys = [
    'unit_price',
    'price',
    'quantity',
    'qty',
    'cart_total',
    'cartTotal',
    'cart_value',
    'cart_items_count',
    'cartItemsCount',
    'abandoned_items',
    'purchaseCount',
    'purchase_count',
    'orders_count',
    'total_orders',
    'loyaltyPoints',
    'loyalty_points',
    'lifetime_miles',
  ];
  for (const numKey of additionalNumericKeys) {
    const val = basePayload[numKey];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      const chk = parseNonNegativeCurrencyOrNumber(val);
      if (!chk.valid) {
        errors.push({
          field: numKey,
          code: 'INVALID_NUMERIC_VALUE',
          message: `Field "${numKey}" expected non-negative number, received ${JSON.stringify(val)}.`,
        });
      }
    }
  }

  // 5. PACT ID & Event Type Enum Validation
  const pactId = firstNonEmpty(
    basePayload.pact_id,
    basePayload.pactId,
    basePayload.campaign_id,
    basePayload.campaignId,
    basePayload.contract_id
  );
  const rawEventTypeCandidate = firstDefined(
    basePayload.event_type,
    basePayload.eventType,
    basePayload.event_name,
    basePayload.outcome_type,
    basePayload.action
  );
  const eventTypeCheck = normalizeEventTypeV1(rawEventTypeCandidate, spendCheck.value, Boolean(pactId));
  if (!eventTypeCheck.valid) {
    errors.push({
      field: 'event_type',
      code: 'INVALID_EVENT_TYPE',
      message: `Event type ${JSON.stringify(rawEventTypeCandidate)} is not in Canonical Golden Schema v1 enum or x_/custom: namespace.`,
    });
  } else if (eventTypeCheck.wasNormalized && rawEventTypeCandidate) {
    notes.push(`Standardized event_type "${rawEventTypeCandidate}" -> ${eventTypeCheck.eventType}`);
  }

  const isPactEvent =
    Boolean(context.isPactPostback) ||
    eventTypeCheck.eventType === 'PactOutcomeVerified' ||
    eventTypeCheck.eventType === 'PactPostback';
  if (isPactEvent && !pactId) {
    errors.push({
      field: 'pact_id',
      code: 'MISSING_PACT_ID',
      message: 'PACT outcome events require a non-empty pact_id.',
    });
  }

  // 6. Customer Tier Validation
  const rawTier = firstDefined(
    basePayload.customer_tier,
    basePayload.customerTier,
    basePayload.tier_bucket,
    basePayload.cabin_tier
  );
  const tierCheck = normalizeCustomerTier(rawTier);
  if (!tierCheck.valid) {
    errors.push({
      field: 'attributes.customer_tier',
      code: 'INVALID_CUSTOMER_TIER',
      message: `Invalid customer_tier ${JSON.stringify(rawTier)}. Allowed: ${CANONICAL_CUSTOMER_TIERS.join(', ')}.`,
    });
  } else if (tierCheck.wasNormalized && tierCheck.tier) {
    notes.push(`Normalized tier "${rawTier}" -> ${tierCheck.tier}`);
  }

  // 7. Nested & Aliased Consent Normalization + Verification Status
  const nestedConsent = (basePayload.consent && typeof basePayload.consent === 'object' ? basePayload.consent : {}) as Record<string, any>;
  const nestedPrivacy = (basePayload.privacy && typeof basePayload.privacy === 'object' ? basePayload.privacy : {}) as Record<string, any>;

  const rawGdpr = firstDefined(
    basePayload.gdpr_consent,
    basePayload.gdprConsent,
    basePayload.gdpr_opt_in,
    basePayload.gdpr_transfer_flag,
    nestedConsent.gdpr_consent,
    nestedConsent.gdprConsent,
    nestedConsent.gdpr,
    nestedConsent.optIn,
    nestedPrivacy.consentGranted,
    nestedPrivacy.gdpr
  );
  const gdprCheck = parseStrictBoolean(rawGdpr, true);
  if (!gdprCheck.valid) {
    errors.push({
      field: 'consent.gdpr_consent',
      code: 'INVALID_BOOLEAN_FLAG',
      message: `Consent field "gdpr_consent" expected boolean, received ${JSON.stringify(rawGdpr)}.`,
    });
  }

  const rawCcpa = firstDefined(
    basePayload.ccpa_opt_out,
    basePayload.ccpaOptOut,
    basePayload.do_not_sell,
    nestedConsent.ccpa_opt_out,
    nestedConsent.ccpaOptOut,
    nestedConsent.doNotSell,
    nestedPrivacy.optOut,
    nestedPrivacy.doNotSell
  );
  const ccpaCheck = parseStrictBoolean(rawCcpa, false);
  if (!ccpaCheck.valid) {
    errors.push({
      field: 'consent.ccpa_opt_out',
      code: 'INVALID_BOOLEAN_FLAG',
      message: `Consent field "ccpa_opt_out" expected boolean, received ${JSON.stringify(rawCcpa)}.`,
    });
  }

  const rawEmailMarketing = firstDefined(
    basePayload.marketing_email_consent,
    basePayload.marketingEmailConsent,
    basePayload.marketing_email_opt_in,
    basePayload.accepts_marketing,
    basePayload.email_consent,
    nestedConsent.marketing_email_consent,
    nestedConsent.marketingEmailConsent,
    nestedConsent.email
  );
  const emailMktCheck = parseStrictBoolean(rawEmailMarketing, true);
  if (!emailMktCheck.valid) {
    errors.push({
      field: 'consent.marketing_email_consent',
      code: 'INVALID_BOOLEAN_FLAG',
      message: `Consent field "marketing_email_consent" expected boolean, received ${JSON.stringify(rawEmailMarketing)}.`,
    });
  }

  const rawSharing = firstDefined(
    basePayload.third_party_sharing_consent,
    basePayload.thirdPartySharingConsent,
    basePayload.third_party_ad_sharing,
    basePayload.third_party_sharing_ok,
    nestedConsent.third_party_sharing_consent,
    nestedConsent.thirdPartySharingConsent,
    nestedConsent.sharing
  );
  const sharingCheck = parseStrictBoolean(rawSharing, false);
  if (!sharingCheck.valid) {
    errors.push({
      field: 'consent.third_party_sharing_consent',
      code: 'INVALID_BOOLEAN_FLAG',
      message: `Consent field "third_party_sharing_consent" expected boolean, received ${JSON.stringify(rawSharing)}.`,
    });
  }

  const rawExplicitConsentVerified = firstDefined(basePayload.consent_verified, nestedConsent.consent_verified);
  const explicitConsentVerifiedChk = parseStrictBoolean(rawExplicitConsentVerified, true);
  if (!explicitConsentVerifiedChk.valid) {
    errors.push({
      field: 'consent.consent_verified',
      code: 'INVALID_BOOLEAN_FLAG',
      message: `Field "consent_verified" expected boolean, received ${JSON.stringify(rawExplicitConsentVerified)}.`,
    });
  }

  const consentVerified =
    gdprCheck.value &&
    !ccpaCheck.value &&
    (rawExplicitConsentVerified !== undefined ? explicitConsentVerifiedChk.value : true);

  // 8. Verified Status Flag Validation
  const rawVerified = firstDefined(
    basePayload.verified,
    basePayload.is_verified,
    basePayload.outcome_verified
  );
  const verifiedCheck = parseStrictBoolean(rawVerified, true);
  if (!verifiedCheck.valid) {
    errors.push({
      field: 'verified',
      code: 'INVALID_BOOLEAN_FLAG',
      message: `Field "verified" expected boolean, received ${JSON.stringify(rawVerified)}.`,
    });
  }

  const isValid = errors.length === 0;
  const effectiveVerified = isValid && verifiedCheck.value && consentVerified;
  const verificationStatus: GoldenVerificationStatus = !isValid
    ? 'quarantined'
    : consentVerified
    ? 'verified'
    : 'unverified_consent';

  // 9. Person Name & Attributes + Safe Extensions Preservation
  let fullName = firstNonEmpty(
    basePayload.fullName,
    basePayload.full_name,
    basePayload.customer_name,
    basePayload.passenger_name,
    basePayload.buyer_full_name
  );
  let firstName = firstNonEmpty(basePayload.firstName, basePayload.first_name);
  let lastName = firstNonEmpty(basePayload.lastName, basePayload.last_name);
  if (fullName && (!firstName || !lastName)) {
    const parts = fullName.split(/\s+/);
    firstName = firstName || parts[0] || '';
    lastName = lastName || parts.slice(1).join(' ');
  } else if (!fullName && (firstName || lastName)) {
    fullName = `${firstName} ${lastName}`.trim();
  }

  const city = firstNonEmpty(
    basePayload.city,
    basePayload.geo_city,
    basePayload.billing_city,
    basePayload.household_city,
    basePayload.home_airport_city
  );
  const country = firstNonEmpty(basePayload.country, basePayload.country_code);
  const preferredCategory = firstNonEmpty(
    basePayload.preferredCategory,
    basePayload.preferred_category,
    basePayload.category,
    basePayload.sku_category,
    basePayload.product_type,
    basePayload.intent_vertical
  );

  const computedTier: GoldenCustomerTier =
    tierCheck.tier ||
    (spendCheck.value >= 2500
      ? 'VIP'
      : spendCheck.value >= 1000
      ? 'Platinum'
      : spendCheck.value >= 500
      ? 'Gold'
      : 'Silver');

  const purchaseCountRaw = firstDefined(
    basePayload.purchaseCount,
    basePayload.purchase_count,
    basePayload.orders_count,
    basePayload.total_orders
  );
  const purchaseCount = purchaseCountRaw !== undefined
    ? Math.max(0, Math.round(parseNonNegativeCurrencyOrNumber(purchaseCountRaw).value))
    : undefined;

  const loyaltyPointsRaw = firstDefined(
    basePayload.loyaltyPoints,
    basePayload.loyalty_points,
    basePayload.lifetime_miles
  );
  const loyaltyPoints = loyaltyPointsRaw !== undefined
    ? Math.max(0, Math.round(parseNonNegativeCurrencyOrNumber(loyaltyPointsRaw).value))
    : undefined;

  // Gather safe extension fields without failing or dropping forward-compatible attributes
  const extensions: Record<string, any> = {
    ...(basePayload.extensions && typeof basePayload.extensions === 'object' && !Array.isArray(basePayload.extensions)
      ? basePayload.extensions
      : {}),
    ...(basePayload.extensible_traits && typeof basePayload.extensible_traits === 'object' && !Array.isArray(basePayload.extensible_traits)
      ? basePayload.extensible_traits
      : {}),
    ...(basePayload.extensibleTraits && typeof basePayload.extensibleTraits === 'object' && !Array.isArray(basePayload.extensibleTraits)
      ? basePayload.extensibleTraits
      : {}),
  };

  Object.entries(basePayload).forEach(([k, v]) => {
    if (
      !KNOWN_RESERVED_FLAT_KEYS.has(k) &&
      v !== undefined &&
      v !== null &&
      String(v).trim() !== '' &&
      typeof v !== 'object'
    ) {
      extensions[k] = v;
    }
  });

  const eventId = firstNonEmpty(
    basePayload.event_id,
    basePayload.eventId,
    basePayload.messageId
  ) || `evt_gs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  const consentSource = firstNonEmpty(
    basePayload.consent_source,
    nestedConsent.consent_source,
    context.defaultConsentSource,
    channel
  );

  const consentTsCheck = normalizeIsoTimestamp(
    firstDefined(basePayload.consent_timestamp, nestedConsent.consent_timestamp, normalizedTimestamp)
  );
  const consentTimestamp = consentTsCheck.valid ? consentTsCheck.iso : normalizedTimestamp;

  const profile: GoldenCustomerProfileV1 = {
    schema_version: GOLDEN_SCHEMA_VERSION,
    ...(firstNonEmpty(basePayload.profile_id, basePayload.profileId)
      ? { profile_id: firstNonEmpty(basePayload.profile_id, basePayload.profileId) }
      : {}),
    user_key: userKey,
    identifiers: {
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      ...(crmId ? { crm_id: crmId } : {}),
      ...(cookieId ? { cookie_id: cookieId } : {}),
      ...(deviceToken ? { device_token: deviceToken } : {}),
    },
    attributes: {
      ...(fullName ? { full_name: fullName } : {}),
      ...(firstName ? { first_name: firstName } : {}),
      ...(lastName ? { last_name: lastName } : {}),
      ...(city ? { city } : {}),
      ...(country ? { country } : {}),
      customer_tier: computedTier,
      total_spend: Number(spendCheck.value.toFixed(2)),
      ...(purchaseCount !== undefined ? { purchase_count: purchaseCount } : {}),
      ...(loyaltyPoints !== undefined ? { loyalty_points: loyaltyPoints } : {}),
      ...(preferredCategory ? { preferred_category: preferredCategory } : {}),
    },
    consent: {
      gdpr_consent: gdprCheck.value,
      ccpa_opt_out: ccpaCheck.value,
      marketing_email_consent: emailMktCheck.value,
      third_party_sharing_consent: sharingCheck.value,
      consent_verified: consentVerified,
      consent_timestamp: consentTimestamp,
      consent_source: consentSource,
    },
    timestamps: {
      created_at: normalizedTimestamp,
      updated_at: new Date().toISOString(),
      last_active_at: normalizedTimestamp,
    },
    extensions,
  };

  const event: GoldenEventAndPactOutcomeV1 = {
    schema_version: GOLDEN_SCHEMA_VERSION,
    event_id: eventId,
    event_type: eventTypeCheck.eventType,
    ...(pactId ? { pact_id: pactId } : {}),
    user_key: userKey,
    timestamp: normalizedTimestamp,
    verified: effectiveVerified,
    verification_status: verificationStatus,
    consent_verified: consentVerified,
    channel,
    value_usd: Number(spendCheck.value.toFixed(2)),
    ...(firstNonEmpty(basePayload.signal_source, basePayload.signalSource)
      ? { signal_source: firstNonEmpty(basePayload.signal_source, basePayload.signalSource) }
      : {}),
    extensions,
  };

  const normalizedFlat: Record<string, any> = {
    ...basePayload,
    schema_version: GOLDEN_SCHEMA_VERSION,
    event_id: eventId,
    event_type: eventTypeCheck.eventType,
    eventType: eventTypeCheck.eventType,
    timestamp: normalizedTimestamp,
    user_key: userKey,
    ...(pactId ? { pact_id: pactId } : {}),
    verified: effectiveVerified,
    verification_status: verificationStatus,
    consent_verified: consentVerified,
    ...(email ? { email, customer_email: email } : {}),
    ...(phone ? { phone, contact_phone: phone } : {}),
    ...(crmId ? { crmId, crm_id: crmId } : {}),
    ...(cookieId ? { cookieId, anon_cookie_id: cookieId } : {}),
    ...(deviceToken ? { deviceToken, device_token: deviceToken } : {}),
    ...(fullName ? { fullName } : {}),
    ...(firstName ? { firstName } : {}),
    ...(lastName ? { lastName } : {}),
    ...(city ? { city } : {}),
    ...(country ? { country } : {}),
    ...(preferredCategory ? { preferredCategory, category: preferredCategory } : {}),
    customerTier: computedTier,
    customer_tier: computedTier,
    totalSpend: Number(spendCheck.value.toFixed(2)),
    ...(purchaseCount !== undefined ? { purchaseCount } : {}),
    ...(loyaltyPoints !== undefined ? { loyaltyPoints } : {}),
    gdpr_consent: gdprCheck.value,
    ccpa_opt_out: ccpaCheck.value,
    marketing_email_consent: emailMktCheck.value,
    third_party_sharing_consent: sharingCheck.value,
    extensible_traits: {
      ...extensions,
      golden_schema_version: GOLDEN_SCHEMA_VERSION,
      user_key: userKey,
      ...(pactId ? { pact_id: pactId } : {}),
    },
  };

  const primaryError = errors[0];
  return {
    valid: isValid,
    schemaVersion: GOLDEN_SCHEMA_VERSION,
    userKey,
    identifiersFound,
    validationErrors: errors,
    quarantineCode: primaryError?.code,
    quarantineReason: errors.length > 0 ? errors.map((e) => `${e.field}: ${e.message}`).join(' | ') : undefined,
    normalizationNotes: notes,
    profile,
    event,
    normalizedFlat,
  };
}
