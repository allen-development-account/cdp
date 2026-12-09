import * as XLSX from 'xlsx';
import { CDPEvent, Dataset, SchemaField } from '../types/cdp';
import {
  GOLDEN_SCHEMA_VERSION,
  GoldenCustomerProfileV1,
  GoldenEventAndPactOutcomeV1,
  GoldenValidationError,
  normalizeAndValidateGoldenRecord,
} from '../schemas/goldenSchemaV1';

export type GoldenFieldKey =
  | 'email'
  | 'phone'
  | 'crmId'
  | 'cookieId'
  | 'deviceToken'
  | 'firstName'
  | 'lastName'
  | 'fullName'
  | 'city'
  | 'country'
  | 'customerTier'
  | 'totalSpend'
  | 'purchaseCount'
  | 'loyaltyPoints'
  | 'preferredCategory'
  | 'eventType'
  | 'timestamp'
  | 'gdprConsent'
  | 'ccpaOptOut'
  | 'marketingEmailConsent'
  | 'thirdPartySharingConsent'
  | '__custom_trait__'
  | '__ignore__';

export type NormalizationTransform =
  | 'lowercase_trim'
  | 'e164_phone'
  | 'currency_number'
  | 'integer_number'
  | 'tier_normalize'
  | 'event_normalize'
  | 'boolean_flag'
  | 'direct_string';

export interface GoldenFieldDefinition {
  key: Exclude<GoldenFieldKey, '__custom_trait__' | '__ignore__'>;
  label: string;
  group: 'Identity Spine' | 'Person & Location' | 'Behavior & Spend' | 'Consent & Privacy';
  dataType: SchemaField['dataType'];
  requiredRule: 'One Identity Key Required' | 'Recommended' | 'Optional';
  duleLabels: string[];
  description: string;
  example: string;
  defaultTransform: NormalizationTransform;
}

export const GOLDEN_SCHEMA_CONTRACT: GoldenFieldDefinition[] = [
  {
    key: 'email',
    label: 'Primary Email (identities.email)',
    group: 'Identity Spine',
    dataType: 'string',
    requiredRule: 'One Identity Key Required',
    duleLabels: ['I1', 'C1'],
    description: 'Normalized lowercase email used for deterministic cross-channel stitching.',
    example: 'elena.vance@example.com',
    defaultTransform: 'lowercase_trim',
  },
  {
    key: 'phone',
    label: 'Phone Number (identities.phone)',
    group: 'Identity Spine',
    dataType: 'string',
    requiredRule: 'One Identity Key Required',
    duleLabels: ['I1', 'C1'],
    description: 'Standardized E.164 phone identifier for POS, store, and SMS matching.',
    example: '+14155550192',
    defaultTransform: 'e164_phone',
  },
  {
    key: 'crmId',
    label: 'External Member / CRM ID (identities.crmId)',
    group: 'Identity Spine',
    dataType: 'string',
    requiredRule: 'One Identity Key Required',
    duleLabels: ['I2'],
    description: 'Loyalty card ID, frequent-flyer number, or vendor customer key.',
    example: 'FFP-8841209',
    defaultTransform: 'direct_string',
  },
  {
    key: 'cookieId',
    label: 'Anonymous Cookie / Web ECID (identities.cookieId)',
    group: 'Identity Spine',
    dataType: 'string',
    requiredRule: 'One Identity Key Required',
    duleLabels: ['I2', 'C4'],
    description: 'Client-side SDK visitor cookie stitched once the shopper authenticates.',
    example: 'ecid_99481a77c',
    defaultTransform: 'direct_string',
  },
  {
    key: 'deviceToken',
    label: 'Mobile Device / MAID (identities.deviceToken)',
    group: 'Identity Spine',
    dataType: 'string',
    requiredRule: 'Optional',
    duleLabels: ['I2', 'C4'],
    description: 'IDFA / GAID mobile device identifier from app SDK streams.',
    example: 'maid_44c9b110',
    defaultTransform: 'direct_string',
  },
  {
    key: 'fullName',
    label: 'Full Name (person.fullName)',
    group: 'Person & Location',
    dataType: 'string',
    requiredRule: 'Recommended',
    duleLabels: ['I1'],
    description: 'Full display name; automatically splits into first and last name when needed.',
    example: 'Marcus Sterling',
    defaultTransform: 'direct_string',
  },
  {
    key: 'firstName',
    label: 'First Name (person.firstName)',
    group: 'Person & Location',
    dataType: 'string',
    requiredRule: 'Optional',
    duleLabels: ['I1'],
    description: 'Given name for unified customer profile personalization.',
    example: 'Marcus',
    defaultTransform: 'direct_string',
  },
  {
    key: 'lastName',
    label: 'Last Name (person.lastName)',
    group: 'Person & Location',
    dataType: 'string',
    requiredRule: 'Optional',
    duleLabels: ['I1'],
    description: 'Surname / family name.',
    example: 'Sterling',
    defaultTransform: 'direct_string',
  },
  {
    key: 'city',
    label: 'City / Home Hub (location.city)',
    group: 'Person & Location',
    dataType: 'string',
    requiredRule: 'Recommended',
    duleLabels: ['S1'],
    description: 'Primary city, store region, or home airport city.',
    example: 'Seattle',
    defaultTransform: 'direct_string',
  },
  {
    key: 'country',
    label: 'Country / Region (location.country)',
    group: 'Person & Location',
    dataType: 'string',
    requiredRule: 'Recommended',
    duleLabels: ['S1', 'R1'],
    description: 'Country code or name used to enforce GDPR/CCPA jurisdiction.',
    example: 'US',
    defaultTransform: 'direct_string',
  },
  {
    key: 'customerTier',
    label: 'Loyalty Tier (loyalty.tier)',
    group: 'Behavior & Spend',
    dataType: 'string',
    requiredRule: 'Recommended',
    duleLabels: ['C2'],
    description: 'Normalized to Bronze, Silver, Gold, Platinum, or VIP.',
    example: 'Platinum',
    defaultTransform: 'tier_normalize',
  },
  {
    key: 'totalSpend',
    label: 'Spend / Transaction Amount (commerce.totalSpend)',
    group: 'Behavior & Spend',
    dataType: 'number',
    requiredRule: 'Recommended',
    duleLabels: ['S3'],
    description: 'Clean numeric USD spend parsed from currency symbols or commas.',
    example: '1480.50',
    defaultTransform: 'currency_number',
  },
  {
    key: 'purchaseCount',
    label: 'Order / Trip Count (commerce.purchaseCount)',
    group: 'Behavior & Spend',
    dataType: 'number',
    requiredRule: 'Optional',
    duleLabels: ['C2'],
    description: 'Cumulative purchase or booking frequency count.',
    example: '7',
    defaultTransform: 'integer_number',
  },
  {
    key: 'loyaltyPoints',
    label: 'Points / Miles Balance (loyalty.points)',
    group: 'Behavior & Spend',
    dataType: 'number',
    requiredRule: 'Optional',
    duleLabels: ['C2'],
    description: 'Reward points, airline frequent flyer miles, or store credits.',
    example: '42500',
    defaultTransform: 'integer_number',
  },
  {
    key: 'preferredCategory',
    label: 'Primary Category / Affinity (behavior.preferredCategory)',
    group: 'Behavior & Spend',
    dataType: 'string',
    requiredRule: 'Recommended',
    duleLabels: ['C2'],
    description: 'Top product vertical, store department, or travel cabin/route affinity.',
    example: 'Transatlantic Business',
    defaultTransform: 'direct_string',
  },
  {
    key: 'eventType',
    label: 'Canonical Event Type (xdm.eventType)',
    group: 'Behavior & Spend',
    dataType: 'string',
    requiredRule: 'Recommended',
    duleLabels: ['C2'],
    description: 'Standardized event class: Purchase, AddToCart, Search, FormSubmit, ConsentUpdate.',
    example: 'Purchase',
    defaultTransform: 'event_normalize',
  },
  {
    key: 'timestamp',
    label: 'Event Timestamp (xdm.timestamp)',
    group: 'Behavior & Spend',
    dataType: 'timestamp',
    requiredRule: 'Optional',
    duleLabels: ['C2'],
    description: 'ISO-8601 event time (defaults to ingestion timestamp if omitted).',
    example: '2026-12-03T18:22:00Z',
    defaultTransform: 'direct_string',
  },
  {
    key: 'gdprConsent',
    label: 'GDPR / Processing Consent (consent.gdpr)',
    group: 'Consent & Privacy',
    dataType: 'boolean',
    requiredRule: 'Recommended',
    duleLabels: ['R1', 'C1'],
    description: 'Boolean opt-in verifying lawful processing & transfer eligibility.',
    example: 'true',
    defaultTransform: 'boolean_flag',
  },
  {
    key: 'ccpaOptOut',
    label: 'CCPA Do-Not-Sell Opt-Out (consent.ccpaOptOut)',
    group: 'Consent & Privacy',
    dataType: 'boolean',
    requiredRule: 'Optional',
    duleLabels: ['R2'],
    description: 'Suppresses outbound ad-network activation if true.',
    example: 'false',
    defaultTransform: 'boolean_flag',
  },
  {
    key: 'marketingEmailConsent',
    label: 'Email Marketing Opt-In (consent.email)',
    group: 'Consent & Privacy',
    dataType: 'boolean',
    requiredRule: 'Optional',
    duleLabels: ['C1', 'R1'],
    description: 'Permission for email lifecycle journeys.',
    example: 'true',
    defaultTransform: 'boolean_flag',
  },
  {
    key: 'thirdPartySharingConsent',
    label: '3rd-Party Activation Opt-In (consent.sharing)',
    group: 'Consent & Privacy',
    dataType: 'boolean',
    requiredRule: 'Optional',
    duleLabels: ['C3', 'R1'],
    description: 'Permission to sync identifiers to paid media & clean rooms.',
    example: 'true',
    defaultTransform: 'boolean_flag',
  },
];

export interface GoldenSourcePreset {
  id: string;
  title: string;
  subtitle: string;
  formatLabel:
    | 'JSON Stream'
    | 'Kafka Stream'
    | 'Excel / CSV'
    | 'CSV / JSON'
    | 'Store API'
    | 'Carrier Archive'
    | 'Vendor Feed';
  channel: CDPEvent['channel'];
  ingestionType: Dataset['ingestionType'];
  fileFormat: Dataset['format'];
  defaultDatasetName: string;
  defaultDuleLabels: string[];
  rawFormat: 'json' | 'csv';
  samplePayload: string;
}

export const GOLDEN_SOURCE_PRESETS: GoldenSourcePreset[] = [
  {
    id: 'ecommerce_sdk',
    title: 'E-Commerce Web SDK',
    subtitle: 'Client-side clickstream, cart, & checkout JSON events',
    formatLabel: 'JSON Stream',
    channel: 'Web SDK',
    ingestionType: 'Streaming',
    fileFormat: 'JSON',
    defaultDatasetName: 'Web SDK Clickstream (Golden Adapted)',
    defaultDuleLabels: ['I1', 'I2', 'C4', 'R1'],
    rawFormat: 'json',
    samplePayload: JSON.stringify(
      [
        {
          user_email: 'Aria.Chen@UrbanStyle.com ',
          anon_cookie_id: 'ecid_8842_aria',
          event_name: 'checkout_completed',
          cart_total_usd: '$348.90',
          sku_category: 'Outerwear & Apparel',
          geo_city: 'San Francisco',
          country_code: 'US',
          gdpr_opt_in: true,
        },
        {
          user_email: 'devon.brooks@outlook.com',
          anon_cookie_id: 'ecid_1190_devon',
          event_name: 'add_to_cart',
          cart_total_usd: '$129.00',
          sku_category: 'Running Footwear',
          geo_city: 'Austin',
          country_code: 'US',
          gdpr_opt_in: true,
        },
        {
          user_email: 'nina.patel@gmail.com',
          anon_cookie_id: 'ecid_4412_nina',
          event_name: 'product_view',
          cart_total_usd: '$0.00',
          sku_category: 'Smart Home Audio',
          geo_city: 'Chicago',
          country_code: 'US',
          gdpr_opt_in: true,
        },
      ],
      null,
      2
    ),
  },
  {
    id: 'apache_kafka',
    title: 'Apache Kafka',
    subtitle: 'Partitioned Kafka / Confluent topic stream with consumer offsets',
    formatLabel: 'Kafka Stream',
    channel: 'Kafka Ingestion',
    ingestionType: 'Streaming',
    fileFormat: 'JSON',
    defaultDatasetName: 'Apache Kafka Stream (Golden Adapted)',
    defaultDuleLabels: ['I1', 'I2', 'C2', 'R1'],
    rawFormat: 'json',
    samplePayload: '[]',
  },
  {
    id: 'offline_pos_excel',
    title: 'Offline Store Excel / CSV',
    subtitle: 'In-store POS receipts exported from spreadsheets',
    formatLabel: 'Excel / CSV',
    channel: 'POS Terminal',
    ingestionType: 'Batch',
    fileFormat: 'CSV',
    defaultDatasetName: 'Offline Retail POS Receipts (Golden Adapted)',
    defaultDuleLabels: ['I1', 'S3', 'C1', 'R2'],
    rawFormat: 'csv',
    samplePayload: `Receipt_ID,Customer_Name,Cust_Mail,Mobile_No,Store_Branch,Dept_Purchased,Net_Amt_USD,Loyalty_Earned,City,Marketing_Opt_In
POS-9901,Liam Gallagher,liam.g@retailmail.com,+1-312-555-0148,Downtown Chicago Flagship,Home Espresso Gear,"$645.00",960,Chicago,true
POS-9902,Priya Nair,PRIYA.NAIR@TECHCORP.IO,+1-206-555-0182,Seattle Bellevue Mall,Premium Audio,"$1,280.00",1920,Seattle,true
POS-9903,Carlos Mendez,carlos.mendez@gmail.com,+1-305-555-0139,Miami Brickell Store,Smart Kitchen,"$215.50",320,Miami,false`,
  },
  {
    id: 'shut_down_airline',
    title: 'Acquired Carrier Registry',
    subtitle: 'Frequent-flyer & passenger records migrated from legacy airline systems',
    formatLabel: 'Carrier Archive',
    channel: 'Snowflake Batch',
    ingestionType: 'Batch',
    fileFormat: 'CSV',
    defaultDatasetName: 'Acquired Carrier Loyalty (Golden Adapted)',
    defaultDuleLabels: ['I1', 'I2', 'S1', 'S3', 'R1'],
    rawFormat: 'csv',
    samplePayload: `ffp_number,passenger_name,pax_email,pax_phone,home_airport_city,cabin_tier,lifetime_miles,ticket_spend_usd,route_preference,gdpr_transfer_flag
SL-774190,Claire Beaumont,claire.beaumont@skyway.fr,+33142685500,Paris,Platinum Medallion,184000,"$8,450.00",Transatlantic Business,true
SL-552019,Henrik Lindqvist,henrik.l@nordicmail.se,+46850124400,Stockholm,Gold Status,92500,"$4,120.00",European Short-Haul,true
SL-310944,Hannah Abbott,hannah.abbott@btinternet.com,+442079460921,London,Silver Flyer,38200,"$1,690.00",London-New York Economy+,true`,
  },
  {
    id: 'external_store',
    title: 'External Multi-Store Export',
    subtitle: 'Shopify, WooCommerce, or partner marketplace order feeds',
    formatLabel: 'Store API',
    channel: 'Kafka Ingestion',
    ingestionType: 'Streaming',
    fileFormat: 'JSON',
    defaultDatasetName: 'External Partner Stores (Golden Adapted)',
    defaultDuleLabels: ['I1', 'S3', 'C2'],
    rawFormat: 'json',
    samplePayload: JSON.stringify(
      [
        {
          buyer_email: 'oliver.grant@shopifybuyer.com',
          billing_phone: '+14158902211',
          buyer_full_name: 'Oliver Grant',
          total_price: '485.00',
          orders_count: 4,
          product_type: 'Outdoor Camping & Packs',
          billing_city: 'Denver',
          country_code: 'US',
          accepts_marketing: 'yes',
        },
        {
          buyer_email: 'sophia.rossi@milano.it',
          billing_phone: '+390289451120',
          buyer_full_name: 'Sophia Rossi',
          total_price: '1120.00',
          orders_count: 9,
          product_type: 'Luxury Leather Goods',
          billing_city: 'Milan',
          country_code: 'IT',
          accepts_marketing: 'yes',
        },
      ],
      null,
      2
    ),
  },
  {
    id: 'vendor_feed',
    title: '3rd-Party Vendor Enrichment',
    subtitle: 'Data broker demographics, intent signals, & CRM overlays',
    formatLabel: 'Vendor Feed',
    channel: 'Salesforce CRM',
    ingestionType: 'Batch',
    fileFormat: 'JSON',
    defaultDatasetName: '3rd-Party Vendor Overlay (Golden Adapted)',
    defaultDuleLabels: ['I1', 'C3', 'S1', 'R2'],
    rawFormat: 'json',
    samplePayload: JSON.stringify(
      [
        {
          crm_ref_id: 'VND-10482',
          contact_email: 'daniel.kim@enterprise.io',
          full_name: 'Daniel Kim',
          household_city: 'New York',
          estimated_annual_spend: '3200',
          intent_vertical: 'EV & Clean Energy',
          tier_bucket: 'VIP',
          ccpa_opt_out: false,
          third_party_sharing_ok: true,
        },
        {
          crm_ref_id: 'VND-10483',
          contact_email: 'rachel.foster@mediahub.co',
          full_name: 'Rachel Foster',
          household_city: 'Boston',
          estimated_annual_spend: '1450',
          intent_vertical: 'B2B Cloud Software',
          tier_bucket: 'Gold',
          ccpa_opt_out: false,
          third_party_sharing_ok: true,
        },
      ],
      null,
      2
    ),
  },
  {
    id: 'custom_file',
    title: 'Any CSV / JSON Payload',
    subtitle: 'Paste raw CSV or JSON records or load a CSV/JSON feed',
    formatLabel: 'CSV / JSON',
    channel: 'Snowflake Batch',
    ingestionType: 'Batch',
    fileFormat: 'CSV',
    defaultDatasetName: 'Custom Multi-Format Import (Golden Adapted)',
    defaultDuleLabels: ['I1', 'C2', 'R1'],
    rawFormat: 'csv',
    samplePayload: `member_id,email_address,customer_full_name,city,country,lifetime_spend,total_orders,favorite_category,email_consent
CUST-801,ethan.hunt@imf.org,Ethan Hunt,Vienna,AT,"$2,940.00",11,Travel & Security Gear,true
CUST-802,grace.hopper@navy.mil,Grace Hopper,Arlington,US,"$1,750.00",6,Enterprise Compute,true`,
  },
];

export interface ColumnMappingRule {
  sourceColumn: string;
  sampleValue: string;
  targetField: GoldenFieldKey;
  transform: NormalizationTransform;
}

export interface AdaptedGoldenRow {
  rowIndex: number;
  raw: Record<string, any>;
  status: 'valid' | 'quarantined';
  quarantineReason?: string;
  validationErrors: GoldenValidationError[];
  schemaVersion: string;
  userKey: string;
  consentVerified: boolean;
  identifiersFound: string[];
  normalizationNotes: string[];
  goldenProfileV1: GoldenCustomerProfileV1;
  goldenEventV1: GoldenEventAndPactOutcomeV1;
  goldenRecord: {
    identities: {
      email?: string;
      phone?: string;
      crmId?: string;
      cookieId?: string;
      deviceToken?: string;
    };
    person: {
      fullName?: string;
      firstName?: string;
      lastName?: string;
      city?: string;
      country?: string;
    };
    commerce: {
      eventType: CDPEvent['eventType'];
      customerTier?: string;
      totalSpend: number;
      purchaseCount?: number;
      loyaltyPoints?: number;
      preferredCategory?: string;
      timestamp: string;
    };
    consent: {
      gdprConsent: boolean;
      ccpaOptOut: boolean;
      marketingEmailConsent: boolean;
      thirdPartySharingConsent: boolean;
      consentVerified: boolean;
    };
    extensibleTraits: Record<string, any>;
    ingestPayload: Record<string, any>;
  };
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function flattenObject(obj: Record<string, any>, prefix = ''): Record<string, any> {
  const out: Record<string, any> = {};
  Object.entries(obj || {}).forEach(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenObject(v, key));
    } else {
      out[key] = Array.isArray(v) ? v.join(', ') : v;
    }
  });
  return out;
}

export function parseTabularOrJsonInput(rawInput: string): {
  detectedFormat: 'JSON' | 'CSV';
  columns: string[];
  rows: Record<string, any>[];
  error?: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { detectedFormat: 'CSV', columns: [], rows: [], error: 'Input is empty.' };
  }

  // Try JSON if starts with { or [
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      let rawArray: any[] = [];
      if (Array.isArray(parsed)) {
        rawArray = parsed;
      } else if (parsed && typeof parsed === 'object') {
        const candidate =
          parsed.records || parsed.events || parsed.customers || parsed.data || parsed.rows;
        rawArray = Array.isArray(candidate) ? candidate : [parsed];
      }
      const flatRows = rawArray
        .filter((r) => r && typeof r === 'object')
        .map((r) => flattenObject(r));

      const colSet = new Set<string>();
      flatRows.forEach((r) => Object.keys(r).forEach((k) => colSet.add(k)));
      return {
        detectedFormat: 'JSON',
        columns: Array.from(colSet),
        rows: flatRows,
      };
    } catch {
      return {
        detectedFormat: 'JSON',
        columns: [],
        rows: [],
        error: 'Malformed JSON syntax. Check brackets, quotes, or trailing commas.',
      };
    }
  }

  // Otherwise parse CSV / TSV
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) {
    return {
      detectedFormat: 'CSV',
      columns: [],
      rows: [],
      error: 'CSV/Excel text must include a header row and at least 1 data row.',
    };
  }

  const delimiter = lines[0].includes('\t') && !lines[0].includes(',') ? '\t' : ',';
  const headers = splitCsvLine(lines[0], delimiter).map((h, i) => h || `column_${i + 1}`);
  const rows: Record<string, any>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const vals = splitCsvLine(lines[i], delimiter);
    const obj: Record<string, any> = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? '';
    });
    rows.push(obj);
  }

  return { detectedFormat: 'CSV', columns: headers, rows };
}

export function parseExcelArrayBuffer(buffer: ArrayBuffer): {
  sheetName: string;
  columns: string[];
  rows: Record<string, any>[];
} {
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0] || 'Sheet1';
  const sheet = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });
  const colSet = new Set<string>();
  rawRows.forEach((r) => Object.keys(r).forEach((k) => colSet.add(k)));
  return {
    sheetName,
    columns: Array.from(colSet),
    rows: rawRows,
  };
}

const SEMANTIC_SYNONYMS: { target: GoldenFieldKey; patterns: RegExp[] }[] = [
  { target: 'email', patterns: [/email/i, /e_mail/i, /mail/i, /pax_email/i, /cust_mail/i] },
  { target: 'phone', patterns: [/phone/i, /mobile/i, /tel/i, /msisdn/i, /contact_no/i] },
  {
    target: 'crmId',
    patterns: [/crm/i, /ffp/i, /member_id/i, /customer_id/i, /cust_id/i, /ref_id/i, /passenger_id/i],
  },
  { target: 'cookieId', patterns: [/cookie/i, /ecid/i, /^cid$/i, /visitor_id/i] },
  { target: 'deviceToken', patterns: [/device/i, /maid/i, /idfa/i, /gaid/i] },
  { target: 'firstName', patterns: [/first_?name/i, /given_?name/i, /fname/i] },
  { target: 'lastName', patterns: [/last_?name/i, /sur_?name/i, /family_?name/i, /lname/i] },
  {
    target: 'fullName',
    patterns: [/full_?name/i, /customer_?name/i, /passenger_?name/i, /buyer_.*name/i, /^name$/i],
  },
  { target: 'city', patterns: [/city/i, /airport/i, /town/i, /metro/i] },
  { target: 'country', patterns: [/country/i, /nation/i, /geo_country/i] },
  {
    target: 'customerTier',
    patterns: [/tier/i, /cabin/i, /status/i, /vip/i, /membership_level/i],
  },
  {
    target: 'totalSpend',
    patterns: [/spend/i, /amt/i, /amount/i, /price/i, /total/i, /revenue/i, /ticket_spend/i, /ltv/i],
  },
  { target: 'purchaseCount', patterns: [/orders?_count/i, /purchase_count/i, /trips/i, /bookings/i] },
  { target: 'loyaltyPoints', patterns: [/points/i, /miles/i, /rewards/i, /loyalty_earned/i] },
  {
    target: 'preferredCategory',
    patterns: [/category/i, /dept/i, /department/i, /vertical/i, /route/i, /product_type/i],
  },
  { target: 'eventType', patterns: [/event/i, /action/i, /activity/i] },
  { target: 'timestamp', patterns: [/timestamp/i, /created_at/i, /date/i, /occurred/i] },
  { target: 'ccpaOptOut', patterns: [/ccpa/i, /opt_?out/i, /do_not_sell/i] },
  { target: 'thirdPartySharingConsent', patterns: [/third_?party/i, /sharing/i, /partner_share/i] },
  { target: 'marketingEmailConsent', patterns: [/marketing/i, /email_consent/i] },
  { target: 'gdprConsent', patterns: [/gdpr/i, /consent/i, /opt_?in/i] },
];

const EXACT_COLUMN_PRIORITY: Record<string, GoldenFieldKey> = {
  email: 'email',
  user_email: 'email',
  customer_email: 'email',
  phone: 'phone',
  crmid: 'crmId',
  crm_id: 'crmId',
  cookieid: 'cookieId',
  cookie_id: 'cookieId',
  anon_cookie_id: 'cookieId',
  ecid: 'cookieId',
  devicetoken: 'deviceToken',
  device_token: 'deviceToken',
  firstname: 'firstName',
  first_name: 'firstName',
  lastname: 'lastName',
  last_name: 'lastName',
  fullname: 'fullName',
  full_name: 'fullName',
  city: 'city',
  geo_city: 'city',
  country: 'country',
  country_code: 'country',
  customertier: 'customerTier',
  customer_tier: 'customerTier',
  totalspend: 'totalSpend',
  total_spend: 'totalSpend',
  order_total: 'totalSpend',
  purchasecount: 'purchaseCount',
  purchase_count: 'purchaseCount',
  loyaltypoints: 'loyaltyPoints',
  loyalty_points: 'loyaltyPoints',
  category: 'preferredCategory',
  preferredcategory: 'preferredCategory',
  preferred_category: 'preferredCategory',
  eventtype: 'eventType',
  event_type: 'eventType',
  event_name: 'eventType',
  timestamp: 'timestamp',
  gdprconsent: 'gdprConsent',
  gdpr_consent: 'gdprConsent',
  gdpr_opt_in: 'gdprConsent',
  ccpaoptout: 'ccpaOptOut',
  ccpa_opt_out: 'ccpaOptOut',
  marketingemailconsent: 'marketingEmailConsent',
  thirdpartysharingconsent: 'thirdPartySharingConsent',
};

export function autoMapColumnsToGolden(
  columns: string[],
  rows: Record<string, any>[],
  savedContractRules?: Array<{ sourceColumn: string; targetField: string; transform: string }>
): ColumnMappingRule[] {
  const firstRow = rows[0] || {};
  const usedTargets = new Set<GoldenFieldKey>();
  const savedMap = new Map<string, { targetField: GoldenFieldKey; transform: NormalizationTransform }>();

  if (Array.isArray(savedContractRules)) {
    savedContractRules.forEach((r) => {
      if (r.sourceColumn && r.targetField) {
        savedMap.set(r.sourceColumn.toLowerCase(), {
          targetField: r.targetField as GoldenFieldKey,
          transform: (r.transform || 'direct_string') as NormalizationTransform,
        });
      }
    });
  }

  // Pass 1: Resolve saved contract overrides and exact canonical field names first
  const preliminaryTargets = new Map<string, { target: GoldenFieldKey; transform?: NormalizationTransform }>();
  columns.forEach((col) => {
    const saved = savedMap.get(col.toLowerCase());
    if (saved) {
      preliminaryTargets.set(col, { target: saved.targetField, transform: saved.transform });
      if (saved.targetField !== '__custom_trait__' && saved.targetField !== '__ignore__') {
        usedTargets.add(saved.targetField);
      }
      return;
    }

    const exact = EXACT_COLUMN_PRIORITY[col.toLowerCase()];
    if (exact && !usedTargets.has(exact)) {
      preliminaryTargets.set(col, { target: exact });
      usedTargets.add(exact);
    }
  });

  // Pass 2: Semantic synonym fallback for remaining columns
  return columns.map((col) => {
    const sampleVal = firstRow[col] !== undefined && firstRow[col] !== null ? String(firstRow[col]) : '';
    const preset = preliminaryTargets.get(col);
    if (preset) {
      const contractDef = GOLDEN_SCHEMA_CONTRACT.find((c) => c.key === preset.target);
      return {
        sourceColumn: col,
        sampleValue: sampleVal,
        targetField: preset.target,
        transform: preset.transform || contractDef?.defaultTransform || 'direct_string',
      };
    }

    let matchedTarget: GoldenFieldKey = '__custom_trait__';
    for (const entry of SEMANTIC_SYNONYMS) {
      if (entry.patterns.some((rx) => rx.test(col))) {
        if (!usedTargets.has(entry.target)) {
          matchedTarget = entry.target;
          usedTargets.add(entry.target);
          break;
        }
      }
    }

    const contractDef = GOLDEN_SCHEMA_CONTRACT.find((c) => c.key === matchedTarget);
    return {
      sourceColumn: col,
      sampleValue: sampleVal,
      targetField: matchedTarget,
      transform: contractDef?.defaultTransform || 'direct_string',
    };
  });
}

function parseBooleanValue(val: any, defaultVal: boolean): boolean {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? '').trim().toLowerCase();
  if (!s) return defaultVal;
  if (['true', '1', 'yes', 'y', 'opted_in', 'allowed'].includes(s)) return true;
  if (['false', '0', 'no', 'n', 'opted_out', 'denied'].includes(s)) return false;
  return defaultVal;
}

function parseNumericValue(val: any): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val ?? '').replace(/[^0-9.-]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function normalizeTierValue(val: any): 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'VIP' {
  const s = String(val ?? '').toLowerCase();
  if (s.includes('vip') || s.includes('black') || s.includes('diamond')) return 'VIP';
  if (s.includes('plat')) return 'Platinum';
  if (s.includes('gold') || s.includes('business')) return 'Gold';
  if (s.includes('silv') || s.includes('econ+')) return 'Silver';
  return 'Bronze';
}

function normalizeEventType(val: any, spend: number): CDPEvent['eventType'] {
  const s = String(val ?? '').toLowerCase();
  if (s.includes('abandon')) return 'CartAbandoned';
  if (s.includes('checkout')) return 'CheckoutStarted';
  if (s.includes('cart')) return 'AddToCart';
  if (s.includes('view')) return 'ProductView';
  if (s.includes('search')) return 'Search';
  if (s.includes('consent')) return 'ConsentUpdate';
  if (s.includes('purchase') || s.includes('order') || s.includes('completed') || spend > 0) {
    return 'Purchase';
  }
  return 'FormSubmit';
}

export function adaptRowsToGoldenSchema(
  rows: Record<string, any>[],
  mappings: ColumnMappingRule[],
  sourceName: string
): AdaptedGoldenRow[] {
  return rows.map((raw, idx) => {
    const notes: string[] = [];
    const extensibleTraits: Record<string, any> = {};

    let email: string | undefined;
    let phone: string | undefined;
    let crmId: string | undefined;
    let cookieId: string | undefined;
    let deviceToken: string | undefined;
    let fullName: string | undefined;
    let firstName: string | undefined;
    let lastName: string | undefined;
    let city: string | undefined;
    let country: string | undefined;
    let customerTier: string | undefined;
    let totalSpend = 0;
    let purchaseCount: number | undefined;
    let loyaltyPoints: number | undefined;
    let preferredCategory: string | undefined;
    let rawEvent: string | undefined;
    let timestamp = new Date().toISOString();
    let gdprConsent = true;
    let ccpaOptOut = false;
    let marketingEmailConsent = true;
    let thirdPartySharingConsent = true;

    mappings.forEach((m) => {
      const rawVal = raw[m.sourceColumn];
      if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') return;
      const strVal = String(rawVal).trim();

      switch (m.targetField) {
        case '__ignore__':
          break;
        case '__custom_trait__':
          extensibleTraits[m.sourceColumn] = rawVal;
          break;
        case 'email': {
          const norm = strVal.toLowerCase();
          if (norm !== strVal) notes.push(`Lowercased email from ${m.sourceColumn}`);
          email = norm;
          break;
        }
        case 'phone': {
          const digits = strVal.replace(/[^\d+]/g, '');
          phone = digits.startsWith('+') ? digits : `+${digits}`;
          if (phone !== strVal) notes.push(`Normalized phone to E.164 (${phone})`);
          break;
        }
        case 'crmId':
          crmId = strVal;
          break;
        case 'cookieId':
          cookieId = strVal;
          break;
        case 'deviceToken':
          deviceToken = strVal;
          break;
        case 'fullName':
          fullName = strVal;
          break;
        case 'firstName':
          firstName = strVal;
          break;
        case 'lastName':
          lastName = strVal;
          break;
        case 'city':
          city = strVal;
          break;
        case 'country':
          country = strVal;
          break;
        case 'customerTier':
          customerTier = m.transform === 'tier_normalize' ? normalizeTierValue(strVal) : strVal;
          if (customerTier !== strVal) {
            notes.push(`Mapped "${strVal}" -> Golden Tier "${customerTier}"`);
          }
          break;
        case 'totalSpend': {
          const parsedSpend = parseNumericValue(rawVal);
          totalSpend = parsedSpend;
          if (String(parsedSpend) !== strVal) {
            notes.push(`Parsed "${strVal}" -> ${parsedSpend} USD`);
          }
          break;
        }
        case 'purchaseCount':
          purchaseCount = Math.max(0, Math.round(parseNumericValue(rawVal)));
          break;
        case 'loyaltyPoints':
          loyaltyPoints = Math.max(0, Math.round(parseNumericValue(rawVal)));
          break;
        case 'preferredCategory':
          preferredCategory = strVal;
          break;
        case 'eventType':
          rawEvent = strVal;
          break;
        case 'timestamp':
          timestamp = strVal;
          break;
        case 'gdprConsent':
          gdprConsent = parseBooleanValue(rawVal, true);
          break;
        case 'ccpaOptOut':
          ccpaOptOut = parseBooleanValue(rawVal, false);
          break;
        case 'marketingEmailConsent':
          marketingEmailConsent = parseBooleanValue(rawVal, true);
          break;
        case 'thirdPartySharingConsent':
          thirdPartySharingConsent = parseBooleanValue(rawVal, true);
          break;
      }
    });

    if (fullName && (!firstName || !lastName)) {
      const parts = fullName.split(/\s+/);
      firstName = firstName || parts[0];
      lastName = lastName || parts.slice(1).join(' ');
    }

    const mappedCandidate: Record<string, any> = {
      schema_version: raw.schema_version || raw.schemaVersion || GOLDEN_SCHEMA_VERSION,
      event_id: raw.event_id || raw.eventId,
      pact_id: raw.pact_id || raw.pactId || raw.campaign_id,
      user_key: raw.user_key || raw.userKey,
      verified: raw.verified ?? raw.is_verified,
      email,
      phone,
      crmId,
      cookieId,
      deviceToken,
      fullName,
      firstName,
      lastName,
      city,
      country,
      customerTier,
      totalSpend,
      purchaseCount,
      loyaltyPoints,
      preferredCategory,
      eventType: rawEvent,
      timestamp: raw.timestamp !== undefined || mappings.some((m) => m.targetField === 'timestamp' && raw[m.sourceColumn])
        ? timestamp
        : undefined,
      gdpr_consent: gdprConsent,
      ccpa_opt_out: ccpaOptOut,
      marketing_email_consent: marketingEmailConsent,
      third_party_sharing_consent: thirdPartySharingConsent,
      golden_source: sourceName,
      extensible_traits: extensibleTraits,
    };

    const validated = normalizeAndValidateGoldenRecord(mappedCandidate, {
      channel: sourceName,
      defaultConsentSource: sourceName,
    });

    const combinedNotes = Array.from(new Set([...notes, ...validated.normalizationNotes]));
    const resolvedTier = validated.profile.attributes.customer_tier;
    const resolvedSpend = validated.profile.attributes.total_spend;
    const resolvedEventType = (validated.event.event_type || 'FormSubmit') as CDPEvent['eventType'];
    const resolvedTimestamp = validated.event.timestamp;

    const ingestPayload: Record<string, any> = {
      ...validated.normalizedFlat,
      golden_source: sourceName,
      extensible_traits: {
        ...validated.profile.extensions,
        ...extensibleTraits,
        golden_schema_version: GOLDEN_SCHEMA_VERSION,
        user_key: validated.userKey,
      },
    };

    return {
      rowIndex: idx + 1,
      raw,
      status: validated.valid ? 'valid' : 'quarantined',
      quarantineReason: validated.quarantineReason,
      validationErrors: validated.validationErrors,
      schemaVersion: validated.schemaVersion,
      userKey: validated.userKey,
      consentVerified: validated.profile.consent.consent_verified,
      identifiersFound: validated.identifiersFound,
      normalizationNotes: combinedNotes,
      goldenProfileV1: validated.profile,
      goldenEventV1: validated.event,
      goldenRecord: {
        identities: {
          email: validated.profile.identifiers.email,
          phone: validated.profile.identifiers.phone,
          crmId: validated.profile.identifiers.crm_id,
          cookieId: validated.profile.identifiers.cookie_id,
          deviceToken: validated.profile.identifiers.device_token,
        },
        person: {
          fullName: validated.profile.attributes.full_name,
          firstName: validated.profile.attributes.first_name,
          lastName: validated.profile.attributes.last_name,
          city: validated.profile.attributes.city,
          country: validated.profile.attributes.country,
        },
        commerce: {
          eventType: resolvedEventType,
          customerTier: resolvedTier,
          totalSpend: resolvedSpend,
          purchaseCount: validated.profile.attributes.purchase_count,
          loyaltyPoints: validated.profile.attributes.loyalty_points,
          preferredCategory: validated.profile.attributes.preferred_category,
          timestamp: resolvedTimestamp,
        },
        consent: {
          gdprConsent: validated.profile.consent.gdpr_consent,
          ccpaOptOut: validated.profile.consent.ccpa_opt_out,
          marketingEmailConsent: validated.profile.consent.marketing_email_consent,
          thirdPartySharingConsent: validated.profile.consent.third_party_sharing_consent,
          consentVerified: validated.profile.consent.consent_verified,
        },
        extensibleTraits: validated.profile.extensions,
        ingestPayload,
      },
    };
  });
}
