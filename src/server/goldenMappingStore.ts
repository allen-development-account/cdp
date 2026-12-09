import {
  CDPEvent,
  GoldenSchemaVersionTag,
  PromotedSchemaAttribute,
  RegisteredTopicSchema,
  SchemaAliasRule,
  SchemaDriftEntry,
  SourceMappingContract,
  SourceMappingRule,
} from '../types/cdp';
import { DiskStorageManager } from './storage';

interface PersistedMappingState {
  contracts: Record<string, SourceMappingContract>;
  driftFields: SchemaDriftEntry[];
  activeSchemaVersion?: GoldenSchemaVersionTag;
  aliases?: SchemaAliasRule[];
  promotedAttributes?: PromotedSchemaAttribute[];
  registeredTopics?: RegisteredTopicSchema[];
}

const DEFAULT_ALIASES: SchemaAliasRule[] = [
  { alias: 'dob', canonicalField: 'date_of_birth', transform: 'date_iso', source: 'Global Standard', createdAt: '2026-11-20T00:00:00.000Z' },
  { alias: 'birth_date', canonicalField: 'date_of_birth', transform: 'date_iso', source: 'Global Standard', createdAt: '2026-11-20T00:00:00.000Z' },
  { alias: 'sex', canonicalField: 'gender', transform: 'direct_string', source: 'Global Standard', createdAt: '2026-11-20T00:00:00.000Z' },
  { alias: 'loyalty_level', canonicalField: 'loyalty_tier', transform: 'direct_string', source: 'Global Standard', createdAt: '2026-11-20T00:00:00.000Z' },
];

const DEFAULT_REGISTERED_TOPICS: RegisteredTopicSchema[] = [
  {
    eventType: 'Purchase',
    topic: 'cdp.ecommerce.orders',
    schemaVersion: 'v1',
    verifiedForPact: true,
    requiredFields: ['user_key', 'occurred_at', 'value_usd', 'consent_verified'],
    description: 'Verified e-commerce order checkout signal',
    registeredAt: '2026-11-01T00:00:00.000Z',
  },
  {
    eventType: 'PactOutcomeVerified',
    topic: 'pact.outcomes.tracked',
    schemaVersion: 'v2',
    verifiedForPact: true,
    requiredFields: ['user_key', 'pact_id', 'occurred_at', 'consent_verified'],
    description: 'Verified PACT Reach, Action, or Conversion postback',
    registeredAt: '2026-11-15T00:00:00.000Z',
  },
  {
    eventType: 'PactPostback',
    topic: 'pact.outcomes.tracked',
    schemaVersion: 'v2',
    verifiedForPact: true,
    requiredFields: ['user_key', 'pact_id', 'occurred_at', 'consent_verified'],
    description: 'External ad/measurement partner PACT attribution postback',
    registeredAt: '2026-11-15T00:00:00.000Z',
  },
  {
    eventType: 'QuizCompleted',
    topic: 'cdp.behavioral.events',
    schemaVersion: 'v2',
    verifiedForPact: false,
    requiredFields: ['user_key', 'occurred_at'],
    description: 'First-party preference quiz feeding psychographic inference',
    registeredAt: '2026-12-01T00:00:00.000Z',
  },
  {
    eventType: 'PreferenceUpdated',
    topic: 'cdp.profile.enrichment',
    schemaVersion: 'v2',
    verifiedForPact: false,
    requiredFields: ['user_key', 'occurred_at', 'consent_verified'],
    description: 'Customer preference center update refreshing psychographic TTL',
    registeredAt: '2026-12-01T00:00:00.000Z',
  },
  {
    eventType: 'QualifiedLead',
    topic: 'pact.outcomes.tracked',
    schemaVersion: 'v2',
    verifiedForPact: true,
    requiredFields: ['user_key', 'pact_id', 'occurred_at', 'consent_verified'],
    description: 'Verified qualified lead outcome for Action Guarantee PACTs',
    registeredAt: '2026-12-01T00:00:00.000Z',
  },
  {
    eventType: 'AdImpression',
    topic: 'pact.outcomes.tracked',
    schemaVersion: 'v2',
    verifiedForPact: true,
    requiredFields: ['user_key', 'pact_id', 'occurred_at', 'consent_verified'],
    description: 'Verified media reach impression for Reach Guarantee PACTs',
    registeredAt: '2026-12-01T00:00:00.000Z',
  },
];

const mappingDiskStorage = new DiskStorageManager('golden-mappings.json');

// Canonical keys and standard envelope metadata already recognized by the CDP engine.
// Any scalar key outside this set (and not mapped by a saved SourceMappingContract)
// is captured inside `extensible_traits` AND flagged in `driftFields`.
const KNOWN_STANDARD_KEYS = new Set<string>([
  'channel',
  'schemaId',
  'datastreamId',
  'datastream_id',
  'storefront_app',
  'siteName',
  'page_url',
  'page_title',
  'referrer',
  'event_id',
  'eventId',
  'messageId',
  'session_id',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'eventType',
  'event_type',
  'event_name',
  'action',
  'timestamp',
  'email',
  'user_email',
  'userEmail',
  'customer_email',
  'phone',
  'contact_phone',
  'phoneNumber',
  'crmId',
  'crm_id',
  'sfdc_id',
  'customerId',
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
  'firstName',
  'first_name',
  'lastName',
  'last_name',
  'city',
  'geo_city',
  'country',
  'country_code',
  'customerTier',
  'customer_tier',
  'totalSpend',
  'total_spend',
  'order_total',
  'total_amount',
  'orderTotal',
  'amount',
  'cart_total',
  'cartTotal',
  'cart_value',
  'cart_items_count',
  'cartItemsCount',
  'abandoned_items',
  'unit_price',
  'price',
  'quantity',
  'qty',
  'purchaseCount',
  'purchase_count',
  'loyaltyPoints',
  'loyalty_points',
  'preferredCategory',
  'preferred_category',
  'category',
  'gdprConsent',
  'gdpr_consent',
  'gdpr_opt_in',
  'ccpaOptOut',
  'ccpa_opt_out',
  'marketingEmailConsent',
  'marketing_email_consent',
  'marketing_email_opt_in',
  'thirdPartySharingConsent',
  'third_party_ad_sharing',
  'extensible_traits',
  'golden_source',
  'kafka_topic',
  'kafka_partition',
  'kafka_offset',
  'consumer_group',
  'identityMap',
  'items',
  'sku',
  'product_name',
  'order_id',
  'transaction_id',
  'currency',
  'company',
  'jobTitle',
  'accountBalance',
  'keepalive',
  'abandon_reason',
  'navigation_type',
  'page_name',
  'status',
  'payload',
  'pact_id',
  'pactId',
  'date_of_birth',
  'dateOfBirth',
  'dob',
  'birth_date',
  'birthdate',
  'gender',
  'sex',
  'loyalty_tier',
  'loyaltyTier',
  'loyalty_level',
  'occurred_at',
  'ingested_at',
  'schema_version',
  'schemaVersion',
  'psychographics',
  'interests',
  'values',
  'lifestyle_habits',
  'attitudes',
  'motivations',
  'brand_affinities',
]);

function normalizeSourceKey(rawKey?: string): string {
  return String(rawKey || '')
    .trim()
    .toLowerCase();
}

function parseBool(val: any, fallback: boolean): boolean {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? '').trim().toLowerCase();
  if (!s) return fallback;
  if (['true', '1', 'yes', 'y', 'opted_in', 'allowed'].includes(s)) return true;
  if (['false', '0', 'no', 'n', 'opted_out', 'denied'].includes(s)) return false;
  return fallback;
}

function parseNum(val: any): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val ?? '').replace(/[^0-9.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function applyNormalizedValue(
  targetObj: Record<string, any>,
  extensibleTraits: Record<string, any>,
  sourceColumn: string,
  targetField: string,
  transform: string,
  rawVal: any
) {
  if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') return;
  const strVal = String(rawVal).trim();

  switch (targetField) {
    case '__ignore__':
      break;
    case '__custom_trait__':
      extensibleTraits[sourceColumn] = rawVal;
      break;
    case 'email':
      targetObj.email = strVal.toLowerCase();
      break;
    case 'phone': {
      const digits = strVal.replace(/[^\d+]/g, '');
      targetObj.phone = digits.startsWith('+') ? digits : `+${digits}`;
      break;
    }
    case 'crmId':
      targetObj.crmId = strVal;
      break;
    case 'cookieId':
      targetObj.cookieId = strVal;
      break;
    case 'deviceToken':
      targetObj.deviceToken = strVal;
      break;
    case 'fullName':
      targetObj.fullName = strVal;
      if (!targetObj.firstName) {
        const parts = strVal.split(/\s+/);
        targetObj.firstName = parts[0];
        if (!targetObj.lastName && parts.length > 1) {
          targetObj.lastName = parts.slice(1).join(' ');
        }
      }
      break;
    case 'firstName':
      targetObj.firstName = strVal;
      break;
    case 'lastName':
      targetObj.lastName = strVal;
      break;
    case 'city':
      targetObj.city = strVal;
      break;
    case 'country':
      targetObj.country = strVal;
      break;
    case 'customerTier': {
      if (transform === 'tier_normalize') {
        const s = strVal.toLowerCase();
        targetObj.customerTier = s.includes('vip') || s.includes('black') || s.includes('diamond')
          ? 'VIP'
          : s.includes('plat')
          ? 'Platinum'
          : s.includes('gold') || s.includes('business')
          ? 'Gold'
          : s.includes('silv')
          ? 'Silver'
          : 'Bronze';
      } else {
        targetObj.customerTier = strVal;
      }
      targetObj.customer_tier = targetObj.customerTier;
      break;
    }
    case 'totalSpend': {
      const n = parseNum(rawVal);
      targetObj.totalSpend = n;
      targetObj.order_total = n;
      break;
    }
    case 'purchaseCount':
      targetObj.purchaseCount = Math.max(0, Math.round(parseNum(rawVal)));
      break;
    case 'loyaltyPoints':
      targetObj.loyaltyPoints = Math.max(0, Math.round(parseNum(rawVal)));
      break;
    case 'preferredCategory':
      targetObj.preferredCategory = strVal;
      targetObj.category = strVal;
      break;
    case 'eventType':
      targetObj.eventType = strVal;
      break;
    case 'timestamp':
      targetObj.timestamp = strVal;
      break;
    case 'gdprConsent':
      targetObj.gdpr_consent = parseBool(rawVal, true);
      break;
    case 'ccpaOptOut':
      targetObj.ccpa_opt_out = parseBool(rawVal, false);
      break;
    case 'marketingEmailConsent':
      targetObj.marketing_email_consent = parseBool(rawVal, true);
      break;
    case 'thirdPartySharingConsent':
      targetObj.third_party_ad_sharing = parseBool(rawVal, true);
      break;
    default:
      extensibleTraits[sourceColumn] = rawVal;
      break;
  }
}

class GoldenMappingStore {
  private contracts: Record<string, SourceMappingContract> = {};
  private driftFields: SchemaDriftEntry[] = [];
  private activeSchemaVersion: GoldenSchemaVersionTag = 'v2';
  private aliases: SchemaAliasRule[] = [...DEFAULT_ALIASES];
  private promotedAttributes: PromotedSchemaAttribute[] = [
    {
      fieldName: 'date_of_birth',
      schemaVersion: 'v1.1',
      dataType: 'date',
      nullable: true,
      description: 'Nullable customer birth date populated via CRM or verified aliases (dob, birth_date).',
      promotedAt: '2026-11-20T00:00:00.000Z',
    },
    {
      fieldName: 'gender',
      schemaVersion: 'v1.1',
      dataType: 'string',
      nullable: true,
      description: 'Optional self-declared gender attribute.',
      promotedAt: '2026-11-20T00:00:00.000Z',
    },
    {
      fieldName: 'loyalty_tier',
      schemaVersion: 'v1.1',
      dataType: 'string',
      nullable: true,
      description: 'Optional loyalty program tier synced from CRM or store app.',
      promotedAt: '2026-11-20T00:00:00.000Z',
    },
    {
      fieldName: 'psychographics',
      schemaVersion: 'v2',
      dataType: 'array',
      nullable: true,
      description: 'Consent-governed psychographic enrichment traits with provenance, confidence, and TTL.',
      promotedAt: '2026-12-09T00:00:00.000Z',
    },
  ];
  private registeredTopics: RegisteredTopicSchema[] = [...DEFAULT_REGISTERED_TOPICS];

  constructor() {
    const saved = mappingDiskStorage.load<PersistedMappingState>();
    if (saved) {
      this.contracts = saved.contracts || {};
      this.driftFields = Array.isArray(saved.driftFields) ? saved.driftFields : [];
      if (saved.activeSchemaVersion) this.activeSchemaVersion = saved.activeSchemaVersion;
      if (Array.isArray(saved.aliases) && saved.aliases.length > 0) this.aliases = saved.aliases;
      if (Array.isArray(saved.promotedAttributes) && saved.promotedAttributes.length > 0) {
        this.promotedAttributes = saved.promotedAttributes;
      }
      if (Array.isArray(saved.registeredTopics) && saved.registeredTopics.length > 0) {
        this.registeredTopics = saved.registeredTopics;
      }
    }
  }

  private persist() {
    mappingDiskStorage.saveImmediate({
      contracts: this.contracts,
      driftFields: this.driftFields,
      activeSchemaVersion: this.activeSchemaVersion,
      aliases: this.aliases,
      promotedAttributes: this.promotedAttributes,
      registeredTopics: this.registeredTopics,
    });
  }

  public getStatus(): {
    contracts: SourceMappingContract[];
    driftFields: SchemaDriftEntry[];
    activeSchemaVersion: GoldenSchemaVersionTag;
    aliases: SchemaAliasRule[];
    promotedAttributes: PromotedSchemaAttribute[];
    registeredTopics: RegisteredTopicSchema[];
  } {
    return {
      contracts: Object.values(this.contracts).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      ),
      driftFields: [...this.driftFields].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen)),
      activeSchemaVersion: this.activeSchemaVersion,
      aliases: [...this.aliases],
      promotedAttributes: [...this.promotedAttributes],
      registeredTopics: [...this.registeredTopics],
    };
  }

  public getActiveSchemaVersion(): GoldenSchemaVersionTag {
    return this.activeSchemaVersion;
  }

  public getCustomAliasMap(): Record<string, string> {
    const map: Record<string, string> = {};
    this.aliases.forEach((a) => {
      map[a.alias] = a.canonicalField;
      map[a.alias.toLowerCase()] = a.canonicalField;
    });
    return map;
  }

  public isEventVerifiedForPact(eventType: string, customExplicitFlag?: boolean): boolean {
    if (typeof customExplicitFlag === 'boolean' && !customExplicitFlag) return false;
    const norm = String(eventType || '').trim().toLowerCase();
    if (!norm) return false;
    // Reject explicitly unknown/custom x_ or custom: drift event types until registered!
    if (norm.startsWith('x_') || norm.startsWith('custom:')) {
      const reg = this.registeredTopics.find((t) => t.eventType.toLowerCase() === norm);
      return Boolean(reg?.verifiedForPact);
    }
    const reg = this.registeredTopics.find((t) => t.eventType.toLowerCase() === norm);
    if (reg) return reg.verifiedForPact;
    // Core storefront/PACT canonical events remain verified
    return ['purchase', 'pactoutcomeverified', 'pactpostback', 'qualifiedlead', 'subscriptionstarted', 'appinstall', 'storevisit', 'adimpression', 'adclick'].includes(norm);
  }

  public promoteSchemaVersion(input: {
    targetVersion: GoldenSchemaVersionTag;
    promoteFieldName?: string;
    dataType?: PromotedSchemaAttribute['dataType'];
    description?: string;
  }) {
    this.activeSchemaVersion = input.targetVersion;
    if (input.promoteFieldName && input.promoteFieldName.trim()) {
      const cleanName = input.promoteFieldName.trim();
      const targetVer: 'v1.1' | 'v2' = input.targetVersion === 'v1' ? 'v1.1' : input.targetVersion;
      if (!this.promotedAttributes.some((p) => p.fieldName.toLowerCase() === cleanName.toLowerCase())) {
        this.promotedAttributes.unshift({
          fieldName: cleanName,
          schemaVersion: targetVer,
          dataType: input.dataType || 'string',
          nullable: true,
          description: input.description || `Promoted from extension drift into Golden Schema ${targetVer}.`,
          promotedAt: new Date().toISOString(),
        });
      }
      // Mark matching drift entries as MAPPED
      this.driftFields = this.driftFields.map((d) =>
        d.fieldKey.toLowerCase() === cleanName.toLowerCase()
          ? { ...d, status: 'MAPPED', mappedTarget: cleanName }
          : d
      );
    }
    this.persist();
    return this.getStatus();
  }

  public registerAlias(input: {
    alias: string;
    canonicalField: string;
    transform?: string;
    source?: string;
  }): SchemaAliasRule {
    const cleanAlias = input.alias.trim();
    const cleanTarget = input.canonicalField.trim();
    const rule: SchemaAliasRule = {
      alias: cleanAlias,
      canonicalField: cleanTarget,
      transform: input.transform || 'direct_string',
      source: input.source || 'Operator Registry',
      createdAt: new Date().toISOString(),
    };
    this.aliases = [
      rule,
      ...this.aliases.filter((a) => a.alias.toLowerCase() !== cleanAlias.toLowerCase()),
    ];
    this.driftFields = this.driftFields.map((d) =>
      d.fieldKey.toLowerCase() === cleanAlias.toLowerCase()
        ? { ...d, status: 'MAPPED', mappedTarget: cleanTarget }
        : d
    );
    this.persist();
    return rule;
  }

  public registerTopicSchema(input: {
    eventType: string;
    topic: string;
    schemaVersion?: GoldenSchemaVersionTag;
    verifiedForPact?: boolean;
    requiredFields?: string[];
    description?: string;
  }): RegisteredTopicSchema {
    const cleanEvent = input.eventType.trim();
    const entry: RegisteredTopicSchema = {
      eventType: cleanEvent,
      topic: input.topic.trim() || 'pact.outcomes.tracked',
      schemaVersion: input.schemaVersion || this.activeSchemaVersion,
      verifiedForPact: Boolean(input.verifiedForPact),
      requiredFields: Array.isArray(input.requiredFields) && input.requiredFields.length > 0
        ? input.requiredFields
        : ['user_key', 'occurred_at', 'consent_verified'],
      description: input.description || `Explicitly registered event schema for ${cleanEvent}`,
      registeredAt: new Date().toISOString(),
    };
    this.registeredTopics = [
      entry,
      ...this.registeredTopics.filter((t) => t.eventType.toLowerCase() !== cleanEvent.toLowerCase()),
    ];
    this.persist();
    return entry;
  }

  public getContract(sourceKey: string): SourceMappingContract | undefined {
    return this.contracts[normalizeSourceKey(sourceKey)];
  }

  public saveContract(input: {
    sourceKey: string;
    sourceLabel?: string;
    channel?: CDPEvent['channel'];
    rules: SourceMappingRule[];
  }): SourceMappingContract {
    const key = normalizeSourceKey(input.sourceKey) || 'golden_xdm_customer_360';
    const existing = this.contracts[key];
    const cleanRules: SourceMappingRule[] = (input.rules || [])
      .filter((r) => r && r.sourceColumn && r.targetField)
      .map((r) => ({
        sourceColumn: String(r.sourceColumn).trim(),
        targetField: String(r.targetField).trim(),
        transform: String(r.transform || 'direct_string').trim(),
      }));

    const contract: SourceMappingContract = {
      sourceKey: key,
      sourceLabel: input.sourceLabel || existing?.sourceLabel || input.sourceKey || key,
      channel: input.channel || existing?.channel || 'Web SDK',
      rules: cleanRules,
      updatedAt: new Date().toISOString(),
    };
    this.contracts[key] = contract;

    // Reconcile matching drift entries for this sourceKey
    const ruleMap = new Map(cleanRules.map((r) => [r.sourceColumn.toLowerCase(), r]));
    this.driftFields = this.driftFields.map((entry) => {
      if (normalizeSourceKey(entry.sourceKey) !== key) return entry;
      const matched = ruleMap.get(entry.fieldKey.toLowerCase());
      if (!matched) return entry;
      return {
        ...entry,
        status:
          matched.targetField === '__ignore__'
            ? 'IGNORED'
            : matched.targetField === '__custom_trait__'
            ? 'EXTENSIBLE'
            : 'MAPPED',
        mappedTarget: matched.targetField,
      };
    });

    this.persist();
    return contract;
  }

  public resolveDriftField(input: {
    driftId: string;
    targetField: string;
    transform?: string;
  }): { entry: SchemaDriftEntry | null; contract: SourceMappingContract | null } {
    const idx = this.driftFields.findIndex((d) => d.id === input.driftId);
    if (idx === -1) {
      return { entry: null, contract: null };
    }

    const targetDrift = this.driftFields[idx];
    const nextStatus: SchemaDriftEntry['status'] =
      input.targetField === '__ignore__'
        ? 'IGNORED'
        : input.targetField === '__custom_trait__'
        ? 'EXTENSIBLE'
        : 'MAPPED';

    const updatedEntry: SchemaDriftEntry = {
      ...targetDrift,
      status: nextStatus,
      mappedTarget: input.targetField,
    };
    this.driftFields[idx] = updatedEntry;

    const normKey = normalizeSourceKey(targetDrift.sourceKey);
    const existingContract = this.contracts[normKey];
    const existingRules = existingContract ? [...existingContract.rules] : [];
    const ruleIdx = existingRules.findIndex(
      (r) => r.sourceColumn.toLowerCase() === targetDrift.fieldKey.toLowerCase()
    );
    const newRule: SourceMappingRule = {
      sourceColumn: targetDrift.fieldKey,
      targetField: input.targetField,
      transform: input.transform || 'direct_string',
    };
    if (ruleIdx >= 0) {
      existingRules[ruleIdx] = newRule;
    } else {
      existingRules.push(newRule);
    }

    const contract = this.saveContract({
      sourceKey: targetDrift.sourceKey,
      sourceLabel: existingContract?.sourceLabel || targetDrift.sourceKey,
      channel: existingContract?.channel || 'Web SDK',
      rules: existingRules,
    });

    return { entry: updatedEntry, contract };
  }

  public resolveSourceKey(rawItem: Record<string, any>, sourceKeyHint?: string): string {
    if (sourceKeyHint && sourceKeyHint.trim()) {
      return normalizeSourceKey(sourceKeyHint);
    }
    const ds =
      rawItem?.datastreamId ||
      rawItem?.datastream_id ||
      rawItem?.payload?.datastreamId ||
      rawItem?.payload?.datastream_id;
    if (ds && String(ds).trim()) {
      return normalizeSourceKey(String(ds));
    }
    if (rawItem?.kafka_topic && String(rawItem.kafka_topic).trim()) {
      return normalizeSourceKey(`kafka:${String(rawItem.kafka_topic)}`);
    }
    if (rawItem?.golden_source && String(rawItem.golden_source).trim()) {
      return normalizeSourceKey(String(rawItem.golden_source));
    }
    return 'golden_xdm_customer_360';
  }

  public applyContractAndDetectDrift(
    rawItem: Record<string, any>,
    sourceKeyHint?: string,
    channel?: CDPEvent['channel']
  ): {
    transformedItem: Record<string, any>;
    newDriftDetected: boolean;
    sourceKey: string;
  } {
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
      return { transformedItem: rawItem, newDriftDetected: false, sourceKey: 'golden_xdm_customer_360' };
    }

    const sourceKey = this.resolveSourceKey(rawItem, sourceKeyHint);
    const contract = this.contracts[sourceKey];
    const ruleByCol = new Map<string, SourceMappingRule>();
    if (contract) {
      contract.rules.forEach((r) => {
        ruleByCol.set(r.sourceColumn.toLowerCase(), r);
      });
    }

    const clonedTop: Record<string, any> = { ...rawItem };
    const hasNestedPayload =
      rawItem.payload && typeof rawItem.payload === 'object' && !Array.isArray(rawItem.payload);
    const clonedPayload: Record<string, any> = hasNestedPayload ? { ...rawItem.payload } : {};

    const extensibleTraits: Record<string, any> = {
      ...(typeof rawItem.extensible_traits === 'object' && rawItem.extensible_traits
        ? rawItem.extensible_traits
        : {}),
      ...(typeof clonedPayload.extensible_traits === 'object' && clonedPayload.extensible_traits
        ? clonedPayload.extensible_traits
        : {}),
    };

    // Merge fields from both payload (if present) and top-level for contract evaluation
    const combinedEntries: Array<[string, any]> = hasNestedPayload
      ? [...Object.entries(clonedPayload), ...Object.entries(clonedTop)]
      : Object.entries(clonedTop);

    const seenCols = new Set<string>();
    const nowIso = new Date().toISOString();
    let newDriftDetected = false;

    for (const [col, val] of combinedEntries) {
      const colLower = col.toLowerCase();
      if (seenCols.has(colLower)) continue;
      seenCols.add(colLower);

      if (col === 'payload' || col === 'extensible_traits') continue;

      const rule = ruleByCol.get(colLower);
      if (rule) {
        applyNormalizedValue(clonedTop, extensibleTraits, col, rule.targetField, rule.transform, val);
        continue;
      }

      // Check global registered aliases (e.g., dob -> date_of_birth)
      const matchedAlias = this.aliases.find((a) => a.alias.toLowerCase() === colLower);
      if (matchedAlias) {
        if (clonedTop[matchedAlias.canonicalField] === undefined && val !== undefined && val !== null && String(val).trim() !== '') {
          clonedTop[matchedAlias.canonicalField] = val;
        }
        continue;
      }

      // If not covered by a saved contract and not a known standard canonical/metadata field
      const isPromoted = this.promotedAttributes.some((p) => p.fieldName.toLowerCase() === colLower);
      const isKnownStandard =
        isPromoted ||
        KNOWN_STANDARD_KEYS.has(col) ||
        KNOWN_STANDARD_KEYS.has(colLower);

      if (!isKnownStandard && val !== undefined && val !== null && typeof val !== 'object') {
        const sampleStr = String(val).trim();
        if (!sampleStr) continue;

        extensibleTraits[col] = val;

        const existingDrift = this.driftFields.find(
          (d) =>
            normalizeSourceKey(d.sourceKey) === sourceKey &&
            d.fieldKey.toLowerCase() === colLower
        );

        if (existingDrift) {
          existingDrift.occurrences += 1;
          existingDrift.lastSeen = nowIso;
          existingDrift.sampleValue = sampleStr.slice(0, 120);
          newDriftDetected = true;
        } else {
          this.driftFields.unshift({
            id: `drift_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`,
            sourceKey,
            fieldKey: col,
            sampleValue: sampleStr.slice(0, 120),
            occurrences: 1,
            firstSeen: nowIso,
            lastSeen: nowIso,
            status: 'UNMAPPED',
          });
          if (this.driftFields.length > 100) {
            this.driftFields.length = 100;
          }
          newDriftDetected = true;
        }
      }
    }

    if (Object.keys(extensibleTraits).length > 0) {
      clonedTop.extensible_traits = extensibleTraits;
      if (hasNestedPayload) {
        clonedPayload.extensible_traits = extensibleTraits;
      }
    }

    if (hasNestedPayload) {
      clonedTop.payload = clonedPayload;
    }

    if (channel && !clonedTop.channel) {
      clonedTop.channel = channel;
    }

    if (newDriftDetected) {
      this.persist();
    }

    return {
      transformedItem: clonedTop,
      newDriftDetected,
      sourceKey,
    };
  }

  public resetDrift(): void {
    this.driftFields = [];
    this.persist();
  }

  public clearAll(): void {
    this.contracts = {};
    this.driftFields = [];
    this.persist();
  }
}

export const goldenMappingStore = new GoldenMappingStore();
