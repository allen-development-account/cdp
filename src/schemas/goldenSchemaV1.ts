export const GOLDEN_SCHEMA_VERSION = 'v1' as const;
export const LATEST_GOLDEN_SCHEMA_VERSION = 'v2' as const;
export type GoldenSchemaVersion = 'v1' | 'v1.1' | 'v2';

export const SUPPORTED_GOLDEN_SCHEMA_VERSIONS: readonly string[] = [
  'v1',
  'v1.1',
  'v2',
  '1',
  '1.0',
  '1.0.0',
  '1.1',
  '1.1.0',
  '2',
  '2.0',
  '2.0.0',
];

export interface GoldenSchemaVersionMetadata {
  version: GoldenSchemaVersion;
  label: string;
  releasedAt: string;
  backwardCompatibleWith: GoldenSchemaVersion[];
  summary: string;
  addedCapabilities: string[];
  keyFields: string[];
}

export const GOLDEN_SCHEMA_VERSIONS_METADATA: Record<
  GoldenSchemaVersion,
  GoldenSchemaVersionMetadata
> = {
  v1: {
    version: 'v1',
    label: 'v1 · Core Profile & PACT Contract',
    releasedAt: '2026-11-01',
    backwardCompatibleWith: [],
    summary: 'Strict identity spine, standardized timestamps, consent verification, and PACT postback contracts.',
    addedCapabilities: ['Identity Spine (user_key)', 'Consent Gate (consent_verified)', 'PACT Outcome Verification', 'Safe Extensions Map'],
    keyFields: ['schema_version', 'user_key', 'identifiers.email', 'event_type', 'occurred_at', 'consent_verified', 'pact_id'],
  },
  'v1.1': {
    version: 'v1.1',
    label: 'v1.1 · Nullable Demographics & Alias Evolution',
    releasedAt: '2026-11-20',
    backwardCompatibleWith: ['v1'],
    summary: 'Promotes nullable date_of_birth, gender, and loyalty_tier with cross-source provenance and alias mapping (dob -> date_of_birth).',
    addedCapabilities: ['Nullable Optional Attributes', 'Source Alias Dictionary', 'Cross-Source Attribute Provenance', 'Age-Gated Eligibility Support'],
    keyFields: ['date_of_birth (nullable)', 'gender (nullable)', 'loyalty_tier (nullable)', 'attribute_provenance', 'extensions'],
  },
  v2: {
    version: 'v2',
    label: 'v2 · Psychographics, TTL & Operational Watermarks',
    releasedAt: '2026-12-09',
    backwardCompatibleWith: ['v1', 'v1.1'],
    summary: 'Adds TTL-governed psychographic traits, composite-key deduplication, occurred_at vs ingested_at watermarks, and topic verification rules.',
    addedCapabilities: ['Psychographic Traits + TTL', 'Composite dedup_key', 'Late-Arrival Watermarks', 'Explicit Topic Registration'],
    keyFields: ['occurred_at', 'ingested_at', 'dedup_key', 'watermark_status', 'psychographics[]'],
  },
};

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
  'QuizCompleted',
  'PreferenceUpdated',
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

export type GoldenVerificationStatus =
  | 'verified'
  | 'provisional'
  | 'unverified_consent'
  | 'unregistered_topic'
  | 'quarantined';

export type WatermarkStatus = 'on_time' | 'late_within_window' | 'outside_watermark';

export interface GoldenPsychographicInput {
  trait_key: string;
  category: 'interests' | 'values' | 'lifestyle_habits' | 'attitudes' | 'motivations' | 'brand_affinities';
  label: string;
  value: string;
  source: string;
  confidence: number;
  purpose: string;
  consent_granted: boolean;
  updated_at: string;
  expires_at: string;
}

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
    date_of_birth: string | null;
    gender: string | null;
    loyalty_tier: string | null;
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
  psychographics?: GoldenPsychographicInput[];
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
  dedup_key: string;
  event_type: GoldenCanonicalEventType;
  pact_id?: string;
  user_key: string;
  timestamp: string;
  occurred_at: string;
  ingested_at: string;
  is_late_arrival: boolean;
  watermark_status: WatermarkStatus;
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
    | 'INVALID_IDENTIFIER_TYPE'
    | 'INVALID_DATE_OF_BIRTH';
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
  lateWithinWindowCount?: number;
  outsideWatermarkCount?: number;
  unregisteredBlockedCount?: number;
  totalValueUsd: number;
  lastVerifiedAt: string | null;
  recentEvents: GoldenEventAndPactOutcomeV1[];
}

export interface GoldenNormalizationResult {
  valid: boolean;
  schemaVersion: GoldenSchemaVersion;
  userKey: string;
  dedupKey: string;
  identifiersFound: string[];
  validationErrors: GoldenValidationError[];
  quarantineCode?: string;
  quarantineReason?: string;
  normalizationNotes: string[];
  aliasesApplied: string[];
  psychographicsExtracted: GoldenPsychographicInput[];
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
  quiz_completed: 'QuizCompleted',
  preference_updated: 'PreferenceUpdated',
};

const CANONICAL_EVENT_LOOKUP = new Map<string, (typeof CANONICAL_EVENT_TYPES_V1)[number]>(
  CANONICAL_EVENT_TYPES_V1.map((t) => [t.toLowerCase(), t])
);

const BUILT_IN_FIELD_ALIASES: Record<string, string> = {
  dob: 'date_of_birth',
  birth_date: 'date_of_birth',
  birthdate: 'date_of_birth',
  dateofbirth: 'date_of_birth',
  sex: 'gender',
  customer_gender: 'gender',
  loyalty_level: 'loyalty_tier',
  rewards_tier: 'loyalty_tier',
  membership_tier: 'loyalty_tier',
};

function computeDeterministicDedupKey(
  userKey: string,
  eventType: string,
  pactId: string,
  occurredIso: string,
  valueUsd: number
): string {
  const tsMs = Date.parse(occurredIso);
  const minuteBucket = Number.isFinite(tsMs) ? Math.floor(tsMs / 60000) : 0;
  const seed = `${userKey}|${eventType}|${pactId || 'none'}|${minuteBucket}|${valueUsd.toFixed(2)}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `dk_${(hash >>> 0).toString(36)}_${minuteBucket.toString(36)}`;
}

function normalizeSchemaVersionTag(rawVersion?: string): { valid: boolean; version: GoldenSchemaVersion } {
  if (!rawVersion) return { valid: true, version: GOLDEN_SCHEMA_VERSION };
  const s = rawVersion.trim().toLowerCase();
  if (s === 'v1' || s === '1' || s === '1.0' || s === '1.0.0') return { valid: true, version: 'v1' };
  if (s === 'v1.1' || s === '1.1' || s === '1.1.0') return { valid: true, version: 'v1.1' };
  if (s === 'v2' || s === '2' || s === '2.0' || s === '2.0.0') return { valid: true, version: 'v2' };
  return { valid: false, version: GOLDEN_SCHEMA_VERSION };
}

function normalizeDateOfBirth(rawDob: unknown): { valid: boolean; value: string | null; wasNormalized: boolean } {
  if (rawDob === undefined || rawDob === null) return { valid: true, value: null, wasNormalized: false };
  const str = String(rawDob).trim();
  if (!str || ['null', 'none', 'n/a', 'na', 'unknown', 'undefined'].includes(str.toLowerCase())) {
    return { valid: true, value: null, wasNormalized: str !== '' };
  }
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (isoMatch) {
    const dt = new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      const normalized = dt.toISOString().slice(0, 10);
      return { valid: true, value: normalized, wasNormalized: normalized !== str };
    }
  }
  const parsed = Date.parse(str);
  if (!Number.isNaN(parsed)) {
    const dt = new Date(parsed);
    const year = dt.getUTCFullYear();
    if (year >= 1900 && year <= new Date().getUTCFullYear()) {
      return { valid: true, value: dt.toISOString().slice(0, 10), wasNormalized: true };
    }
  }
  return { valid: false, value: null, wasNormalized: false };
}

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
  'ingested_at',
  'created_at',
  'ts',
  'verified',
  'is_verified',
  'outcome_verified',
  'date_of_birth',
  'dateOfBirth',
  'dob',
  'birth_date',
  'birthdate',
  'gender',
  'sex',
  'customer_gender',
  'loyalty_tier',
  'loyaltyTier',
  'loyalty_level',
  'rewards_tier',
  'psychographics',
  'interests',
  'values',
  'lifestyle_habits',
  'attitudes',
  'motivations',
  'brand_affinities',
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
  defaultSchemaVersion?: GoldenSchemaVersion;
  customAliases?: Record<string, string>;
  watermarkGraceMinutes?: number;
  unregisteredTopic?: boolean;
}

/**
 * Normalizes heterogeneous source payloads (Web SDK, Kafka, Vendor/Provider feeds,
 * PACT external postbacks, CSV/Excel adapted rows) into Canonical Golden Schema (v1 / v1.1 / v2)
 * and enforces strict schema, type, enum, timestamp, and identity validation.
 */
export function normalizeAndValidateGoldenRecord(
  rawInput: Record<string, any>,
  context: NormalizeGoldenContext = {}
): GoldenNormalizationResult {
  const errors: GoldenValidationError[] = [];
  const notes: string[] = [];
  const aliasesApplied: string[] = [];

  const rawMerged =
    rawInput?.payload && typeof rawInput.payload === 'object' && !Array.isArray(rawInput.payload)
      ? { ...rawInput.payload, ...rawInput }
      : { ...(rawInput || {}) };

  // Apply built-in + custom alias mappings non-destructively before validation
  const aliasMap: Record<string, string> = {
    ...BUILT_IN_FIELD_ALIASES,
    ...(context.customAliases || {}),
  };
  const basePayload: Record<string, any> = { ...rawMerged };
  for (const [key, val] of Object.entries(rawMerged)) {
    const targetCanonical = aliasMap[key] || aliasMap[key.toLowerCase()];
    if (targetCanonical && basePayload[targetCanonical] === undefined && val !== undefined && val !== null && String(val).trim() !== '') {
      basePayload[targetCanonical] = val;
      aliasesApplied.push(`${key} -> ${targetCanonical}`);
      notes.push(`Applied alias mapping: ${key} -> ${targetCanonical}`);
    }
  }

  const channel = firstNonEmpty(basePayload.channel, context.channel, 'Web SDK');

  // 1. Version Validation (supports v1, v1.1, v2; defaults safely to context.defaultSchemaVersion || 'v1')
  const rawVersion = firstNonEmpty(basePayload.schema_version, basePayload.schemaVersion, basePayload.version);
  const versionCheck = normalizeSchemaVersionTag(rawVersion || context.defaultSchemaVersion);
  const resolvedVersion: GoldenSchemaVersion = versionCheck.version;
  if (rawVersion && !versionCheck.valid) {
    errors.push({
      field: 'schema_version',
      code: 'UNSUPPORTED_SCHEMA_VERSION',
      message: `Unsupported Golden Schema version "${rawVersion}". Supported versions: v1, v1.1, v2.`,
    });
  } else if (rawVersion && rawVersion !== resolvedVersion) {
    notes.push(`Normalized schema version "${rawVersion}" -> ${resolvedVersion}`);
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

  // Optional / nullable demographics (never fabricate placeholder values)
  const rawDob = firstDefined(
    basePayload.date_of_birth,
    basePayload.dateOfBirth,
    basePayload.dob,
    basePayload.birth_date,
    basePayload.birthdate
  );
  const dobCheck = normalizeDateOfBirth(rawDob);
  if (!dobCheck.valid) {
    errors.push({
      field: 'attributes.date_of_birth',
      code: 'INVALID_DATE_OF_BIRTH',
      message: `Invalid date_of_birth "${rawDob}". Expected YYYY-MM-DD or valid calendar date (or null when omitted).`,
    });
  } else if (dobCheck.wasNormalized && dobCheck.value) {
    notes.push(`Normalized date_of_birth -> ${dobCheck.value}`);
  }

  const rawGender = firstNonEmpty(basePayload.gender, basePayload.sex, basePayload.customer_gender);
  const normalizedGender: string | null =
    rawGender && !['null', 'none', 'n/a', 'unknown'].includes(rawGender.toLowerCase())
      ? rawGender
      : null;

  const rawLoyaltyTier = firstNonEmpty(
    basePayload.loyalty_tier,
    basePayload.loyaltyTier,
    basePayload.loyalty_level,
    basePayload.rewards_tier
  );
  const normalizedLoyaltyTier: string | null =
    rawLoyaltyTier && !['null', 'none', 'n/a'].includes(rawLoyaltyTier.toLowerCase())
      ? rawLoyaltyTier
      : null;

  const ingestedAt = new Date().toISOString();
  const occurredMs = Date.parse(normalizedTimestamp);
  const ingestedMs = Date.parse(ingestedAt);
  const lateDeltaMinutes = Number.isFinite(occurredMs) ? Math.max(0, (ingestedMs - occurredMs) / 60000) : 0;
  const watermarkGrace = context.watermarkGraceMinutes ?? 60 * 24 * 14; // default 14d attribution window
  const isLateArrival = lateDeltaMinutes > 5;
  const watermarkStatus: WatermarkStatus =
    lateDeltaMinutes <= 5
      ? 'on_time'
      : lateDeltaMinutes <= watermarkGrace
      ? 'late_within_window'
      : 'outside_watermark';

  if (watermarkStatus === 'late_within_window') {
    notes.push(`Late-arriving event (${Math.round(lateDeltaMinutes)}m delay) accepted within attribution watermark`);
  } else if (watermarkStatus === 'outside_watermark') {
    notes.push(`Event occurred outside ${Math.round(watermarkGrace / 1440)}d attribution watermark`);
  }

  // Extract optional psychographic traits without ever failing partial records
  const psychographicsExtracted: GoldenPsychographicInput[] = [];
  const psychoConsentGranted = gdprCheck.value && !ccpaCheck.value;
  const defaultExpiryIso = new Date(Date.now() + 90 * 86400000).toISOString();

  if (Array.isArray(basePayload.psychographics)) {
    for (const item of basePayload.psychographics) {
      if (item && typeof item === 'object' && (item.label || item.value || item.trait_key)) {
        const confNum = typeof item.confidence === 'number' ? Math.max(0, Math.min(1, item.confidence)) : 0.82;
        const expCheck = item.expires_at ? normalizeIsoTimestamp(item.expires_at) : { valid: true, iso: defaultExpiryIso };
        psychographicsExtracted.push({
          trait_key: String(item.trait_key || item.traitKey || item.label || 'interest').toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
          category: (['interests', 'values', 'lifestyle_habits', 'attitudes', 'motivations', 'brand_affinities'].includes(item.category)
            ? item.category
            : 'interests'),
          label: String(item.label || item.value || item.trait_key),
          value: String(item.value || item.label || 'Active'),
          source: String(item.source || channel),
          confidence: confNum,
          purpose: String(item.purpose || 'PACT Audience Personalization'),
          consent_granted: item.consent_granted !== undefined ? Boolean(item.consent_granted) && psychoConsentGranted : psychoConsentGranted,
          updated_at: normalizedTimestamp,
          expires_at: expCheck.valid ? expCheck.iso : defaultExpiryIso,
        });
      }
    }
  } else {
    const categoriesMap: Array<[string, GoldenPsychographicInput['category']]> = [
      ['interests', 'interests'],
      ['values', 'values'],
      ['lifestyle_habits', 'lifestyle_habits'],
      ['attitudes', 'attitudes'],
      ['motivations', 'motivations'],
      ['brand_affinities', 'brand_affinities'],
    ];
    for (const [key, cat] of categoriesMap) {
      const val = basePayload[key];
      if (Array.isArray(val)) {
        for (const entry of val) {
          const label = String(entry || '').trim();
          if (!label) continue;
          psychographicsExtracted.push({
            trait_key: `${cat}_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
            category: cat,
            label,
            value: label,
            source: channel,
            confidence: 0.85,
            purpose: 'PACT Audience Targeting',
            consent_granted: psychoConsentGranted,
            updated_at: normalizedTimestamp,
            expires_at: defaultExpiryIso,
          });
        }
      } else if (typeof val === 'string' && val.trim()) {
        for (const entry of val.split(',')) {
          const label = entry.trim();
          if (!label) continue;
          psychographicsExtracted.push({
            trait_key: `${cat}_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
            category: cat,
            label,
            value: label,
            source: channel,
            confidence: 0.8,
            purpose: 'PACT Audience Targeting',
            consent_granted: psychoConsentGranted,
            updated_at: normalizedTimestamp,
            expires_at: defaultExpiryIso,
          });
        }
      }
    }
  }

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

  const dedupKey = computeDeterministicDedupKey(
    userKey || 'anon',
    eventTypeCheck.eventType,
    pactId,
    normalizedTimestamp,
    spendCheck.value
  );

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

  const finalVerificationStatus: GoldenVerificationStatus = !isValid
    ? 'quarantined'
    : context.unregisteredTopic
    ? 'unregistered_topic'
    : !consentVerified
    ? 'unverified_consent'
    : verificationStatus;

  const profile: GoldenCustomerProfileV1 = {
    schema_version: resolvedVersion,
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
      date_of_birth: dobCheck.value,
      gender: normalizedGender,
      loyalty_tier: normalizedLoyaltyTier,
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
    ...(psychographicsExtracted.length > 0 ? { psychographics: psychographicsExtracted } : {}),
    timestamps: {
      created_at: normalizedTimestamp,
      updated_at: ingestedAt,
      last_active_at: normalizedTimestamp,
    },
    extensions,
  };

  const event: GoldenEventAndPactOutcomeV1 = {
    schema_version: resolvedVersion,
    event_id: eventId,
    dedup_key: dedupKey,
    event_type: eventTypeCheck.eventType,
    ...(pactId ? { pact_id: pactId } : {}),
    user_key: userKey,
    timestamp: normalizedTimestamp,
    occurred_at: normalizedTimestamp,
    ingested_at: ingestedAt,
    is_late_arrival: isLateArrival,
    watermark_status: watermarkStatus,
    verified: effectiveVerified && !context.unregisteredTopic && watermarkStatus !== 'outside_watermark',
    verification_status: finalVerificationStatus,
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
    schema_version: resolvedVersion,
    event_id: eventId,
    dedup_key: dedupKey,
    event_type: eventTypeCheck.eventType,
    eventType: eventTypeCheck.eventType,
    timestamp: normalizedTimestamp,
    occurred_at: normalizedTimestamp,
    ingested_at: ingestedAt,
    is_late_arrival: isLateArrival,
    watermark_status: watermarkStatus,
    user_key: userKey,
    ...(pactId ? { pact_id: pactId } : {}),
    verified: event.verified,
    verification_status: finalVerificationStatus,
    consent_verified: consentVerified,
    date_of_birth: dobCheck.value,
    gender: normalizedGender,
    loyalty_tier: normalizedLoyaltyTier,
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
    ...(psychographicsExtracted.length > 0 ? { psychographics: psychographicsExtracted } : {}),
    extensible_traits: {
      ...extensions,
      golden_schema_version: resolvedVersion,
      user_key: userKey,
      ...(pactId ? { pact_id: pactId } : {}),
    },
  };

  const primaryError = errors[0];
  return {
    valid: errors.length === 0,
    schemaVersion: resolvedVersion,
    userKey,
    dedupKey,
    identifiersFound,
    validationErrors: errors,
    quarantineCode: primaryError?.code,
    quarantineReason: errors.length > 0 ? errors.map((e) => `${e.field}: ${e.message}`).join(' | ') : undefined,
    normalizationNotes: notes,
    aliasesApplied,
    psychographicsExtracted,
    profile,
    event,
    normalizedFlat,
  };
}
