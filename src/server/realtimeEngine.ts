import { WebSocket } from 'ws';
import crypto from 'crypto';
import {
  CustomerProfile,
  AudienceSegment,
  DestinationConnector,
  DestinationSyncLog,
  CDPEvent,
  IdentityNode,
  DeadLetterQueueItem,
  DynamicOffer,
  PsychographicTrait
} from '../types/cdp';
import {
  INITIAL_PROFILES,
  INITIAL_AUDIENCES,
  INITIAL_DESTINATIONS,
  INITIAL_SYNC_LOGS,
  INITIAL_DYNAMIC_OFFERS
} from '../data/seedData';
import { diskStorage } from './storage';
import { databricksService } from './databricksService';
import { kafkaBroker } from './kafkaBroker';
import { goldenMappingStore } from './goldenMappingStore';
import { getDeterministicAvatarForPerson } from '../utils/avatarDirectory';
import { deduplicateProfiles } from '../utils/profileDeduplication';
import {
  GOLDEN_SCHEMA_VERSION,
  GoldenEventAndPactOutcomeV1,
  GoldenPsychographicInput,
  GoldenValidationError,
  GoldenValidationHealthSnapshot,
  PactOutcomeStats,
  normalizeAndValidateGoldenRecord,
} from '../schemas/goldenSchemaV1';

const SOURCE_TRUST_RANK: Record<string, number> = {
  'Salesforce CRM': 100,
  'CRM': 100,
  'POS Terminal': 95,
  'PactPostback': 95,
  'Preference Center': 90,
  'Web SDK': 75,
  'Mobile SDK': 75,
  'Kafka Ingestion': 70,
  'Webhook': 70,
  'Snowflake Batch': 65,
  '3P Enrichment': 50,
};

function getSourceTrustRank(source: string): number {
  return SOURCE_TRUST_RANK[source] ?? 65;
}

export interface PactSettlementRecord {
  pactId: string;
  attributionState: 'Provisional' | 'Finalized';
  windowClosesAt: string;
  finalizedAt?: string;
  targetVolume: number;
  verifiedOutcomeVolume: number;
  lateEventsCount: number;
  shortfallUnits: number;
  makeGoodRateUsd: number;
  makeGoodCreditUsd: number;
}

export interface PactEligibilityEvaluation {
  pactTopic: string;
  totalProfilesEvaluated: number;
  eligibleCount: number;
  excludedCount: number;
  consentEligiblePct: number;
  breakdown: Array<{ reason: string; count: number }>;
  psychographicCoverage: Array<{ tag: string; activeCount: number; expiredOrUnconsentedCount: number }>;
  evaluatedAt: string;
}

export interface IngestResponse {
  success: boolean;
  profileId: string;
  isNew: boolean;
  isMerged: boolean;
  latencyMs: number;
  message: string;
  matchedIdentifiers: string[];
  audiencesQualified?: string[];
  egressDispatched?: number;
  errorCode?: string;
  quarantined?: boolean;
  validationErrors?: GoldenValidationError[];
  schemaVersion?: string;
  userKey?: string;
  consentVerified?: boolean;
  goldenEvent?: GoldenEventAndPactOutcomeV1;
  deduplicated?: boolean;
  eventId?: string;
  databricksSynced?: boolean;
  databricksLatencyMs?: number;
}

export interface EdgeDecisionResult {
  decisionId: string;
  matchedProfileId: string | null;
  visitorIdentities: {
    ecid?: string;
    email?: string;
    crmId?: string;
  };
  matchedAudienceIds: string[];
  matchedAudienceNames: string[];
  selectedOffer: {
    id: string;
    title: string;
    headline: string;
    subhead?: string;
    ctaText: string;
    ctaLink: string;
    badge?: string;
    imageUrl?: string;
    discountPercentage?: number;
    promoCode?: string;
    placement: string;
    priority: number;
  };
  decisionLatencyMs: number;
  decisionRuleApplied: string;
  timestamp: string;
}

export class RealTimeCDPEngine {
  private profiles: CustomerProfile[] = [];
  private audiences: AudienceSegment[] = [];
  private destinations: DestinationConnector[] = [];
  private streamEvents: CDPEvent[] = [];
  private dlq: DeadLetterQueueItem[] = [];
  private syncLogs: DestinationSyncLog[] = [];
  private dynamicOffers: DynamicOffer[] = [];
  private wsClients: Set<WebSocket> = new Set();
  private eventCounter: number = 142850;
  private recentEventsInSec: number = 0;
  private recentEventIds: Map<string, { timestampMs: number; profileId: string }> = new Map();
  private recentDedupKeys: Map<string, { timestampMs: number; profileId: string }> = new Map();
  private pactSettlements: Record<string, PactSettlementRecord> = {};

  private goldenStats: {
    totalValidated: number;
    totalPassed: number;
    totalQuarantined: number;
    consentVerifiedCount: number;
    consentBlockedCount: number;
    lastValidatedAt: string | null;
    recentErrors: GoldenValidationHealthSnapshot['recentErrors'];
    pactOutcomes: Record<string, PactOutcomeStats>;
  } = {
    totalValidated: 0,
    totalPassed: 0,
    totalQuarantined: 0,
    consentVerifiedCount: 0,
    consentBlockedCount: 0,
    lastValidatedAt: null,
    recentErrors: [],
    pactOutcomes: {},
  };

  private isDemoSeeded: boolean = false;

  constructor() {
    this.dynamicOffers = JSON.parse(JSON.stringify(INITIAL_DYNAMIC_OFFERS));
    this.loadFromStorage();

    // Reset rate counter every second
    setInterval(() => {
      this.recentEventsInSec = 0;
    }, 1000);
  }

  private loadFromStorage(): void {
    const saved = diskStorage.load<{
      profiles: CustomerProfile[];
      audiences: AudienceSegment[];
      destinations: DestinationConnector[];
      dlq: DeadLetterQueueItem[];
      syncLogs: DestinationSyncLog[];
      streamEvents: CDPEvent[];
      goldenStats?: RealTimeCDPEngine['goldenStats'];
      isDemoSeeded?: boolean;
      hasUserActivity?: boolean;
    }>();

    if (saved && saved.hasUserActivity) {
      this.profiles = deduplicateProfiles(saved.profiles || []);
      this.audiences = saved.audiences || [];
      this.destinations = saved.destinations || [];
      this.dlq = saved.dlq || [];
      this.syncLogs = saved.syncLogs || [];
      this.streamEvents = saved.streamEvents || [];
      if (saved.goldenStats) {
        this.goldenStats = {
          totalValidated: Number(saved.goldenStats.totalValidated || 0),
          totalPassed: Number(saved.goldenStats.totalPassed || 0),
          totalQuarantined: Number(saved.goldenStats.totalQuarantined || 0),
          consentVerifiedCount: Number(saved.goldenStats.consentVerifiedCount || 0),
          consentBlockedCount: Number(saved.goldenStats.consentBlockedCount || 0),
          lastValidatedAt: saved.goldenStats.lastValidatedAt || null,
          recentErrors: Array.isArray(saved.goldenStats.recentErrors) ? saved.goldenStats.recentErrors : [],
          pactOutcomes: saved.goldenStats.pactOutcomes || {},
        };
      }
      this.isDemoSeeded = Boolean(saved.isDemoSeeded);
      if (databricksService.getStatus().totalEventsStreamed === 0 && this.profiles.length > 0) {
        databricksService.syncSnapshotFromProfiles(this.profiles);
      }
      console.log(`[RealTimeCDPEngine] Restored active datastore from disk: ${this.profiles.length} profiles, ${this.dlq.length} DLQ entries.`);
    } else {
      // Fresh Day-0 clean slate by default (no demo content until user enables Demo mode)
      this.clear();
      console.log('[RealTimeCDPEngine] Initialized clean Day-0 fresh state (demo content disabled by default).');
    }
  }

  public persistToDisk(hasUserActivity: boolean = true): void {
    diskStorage.saveDebounced({
      profiles: this.profiles,
      audiences: this.audiences,
      destinations: this.destinations,
      dlq: this.dlq,
      syncLogs: this.syncLogs.slice(0, 50),
      streamEvents: this.streamEvents.slice(-50),
      goldenStats: this.goldenStats,
      isDemoSeeded: this.isDemoSeeded,
      hasUserActivity,
    });
  }

  public clear(): void {
    this.profiles = [];
    this.audiences = [];
    this.destinations = [];
    this.syncLogs = [];
    this.streamEvents = [];
    this.dlq = [];
    this.eventCounter = 0;
    this.recentEventsInSec = 0;
    this.goldenStats = {
      totalValidated: 0,
      totalPassed: 0,
      totalQuarantined: 0,
      consentVerifiedCount: 0,
      consentBlockedCount: 0,
      lastValidatedAt: null,
      recentErrors: [],
      pactOutcomes: {},
    };
    this.isDemoSeeded = false;
    databricksService.clearLakehouse();
    diskStorage.saveImmediate({
      profiles: [],
      audiences: [],
      destinations: [],
      dlq: [],
      syncLogs: [],
      streamEvents: [],
      goldenStats: this.goldenStats,
      isDemoSeeded: false,
      hasUserActivity: false,
    });
  }

  /**
   * Resets live stream event logs & Lakehouse event stats while preserving configured workspaces/audiences.
   * Fresh incoming events will immediately repopulate the live feed and stats.
   */
  public resetLiveEvents(): void {
    this.streamEvents = [];
    this.recentEventIds.clear();
    databricksService.clearLakehouse();
    const hasActivity = this.profiles.length > 0 || this.audiences.length > 0 || this.isDemoSeeded;
    diskStorage.saveImmediate({
      profiles: this.profiles,
      audiences: this.audiences,
      destinations: this.destinations,
      dlq: this.dlq,
      syncLogs: this.syncLogs.slice(0, 50),
      streamEvents: [],
      isDemoSeeded: this.isDemoSeeded,
      hasUserActivity: hasActivity,
    });
  }

  public reset(): void {
    this.profiles = JSON.parse(JSON.stringify(INITIAL_PROFILES));
    this.audiences = JSON.parse(JSON.stringify(INITIAL_AUDIENCES));
    this.destinations = JSON.parse(JSON.stringify(INITIAL_DESTINATIONS));
    this.syncLogs = JSON.parse(JSON.stringify(INITIAL_SYNC_LOGS));
    this.streamEvents = [];
    this.eventCounter = 142850;
    this.isDemoSeeded = true;

    // Seed default DLQ items for Demo Mode
    this.dlq = [
      {
        id: 'dlq_err_992101',
        receivedAt: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
        channel: 'Web SDK',
        schemaId: 'xdm_experience_event',
        errorCode: 'MISSING_PRIMARY_IDENTITY',
        errorMessage: 'Payload has no identifiable namespace (missing email, cookie_id, crm_id, or phone). Rejected by strict identity gating.',
        rawPayload: {
          action: 'CartAbandoned',
          sku: 'ENTERPRISE-SERVER-RACK-8X',
          totalAmount: 1420.00,
          unmappedSessionKey: 'sess_992182049'
        },
        retryCount: 0,
        status: 'PENDING'
      },
      {
        id: 'dlq_err_992102',
        receivedAt: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
        channel: 'Batch Ingestion',
        schemaId: 'xdm_individual_profile',
        errorCode: 'SCHEMA_VALIDATION_FAILED',
        errorMessage: 'Attribute "accountBalance" expected type [number], received string "INVALID_CREDIT_LOCK".',
        rawPayload: {
          customer_email: 'corrupt.lead@unresolved-corp.com',
          accountBalance: 'INVALID_CREDIT_LOCK',
          status: 'UNPROCESSED'
        },
        retryCount: 1,
        status: 'PENDING'
      }
    ];

    // Seed a live test webhook on the real-time webhook destination
    const webhookDest = this.destinations.find(d => d.id === 'dest_webhook_realtime' || d.type === 'webhook');
    if (webhookDest && !webhookDest.endpoint) {
      webhookDest.endpoint = 'https://httpbin.org/post';
    }
    this.persistToDisk(true);
    databricksService.syncSnapshotFromProfiles(this.profiles);
  }

  public addClient(ws: WebSocket): void {
    this.wsClients.add(ws);
    ws.send(JSON.stringify({
      type: 'init',
      data: this.getState()
    }));
  }

  public removeClient(ws: WebSocket): void {
    this.wsClients.delete(ws);
  }

  public broadcast(payload: object): void {
    const data = JSON.stringify(payload);
    for (const client of this.wsClients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(data);
        } catch (e) {
          // ignore closed socket errors
        }
      }
    }
  }

  public getGoldenHealth(): GoldenValidationHealthSnapshot {
    const total = this.goldenStats.totalValidated;
    const passRatePct = total > 0 ? Number(((this.goldenStats.totalPassed / total) * 100).toFixed(1)) : 100;
    const consentTotal = this.goldenStats.consentVerifiedCount + this.goldenStats.consentBlockedCount;
    const consentEligibilityPct =
      consentTotal > 0 ? Number(((this.goldenStats.consentVerifiedCount / consentTotal) * 100).toFixed(1)) : 100;

    return {
      schemaVersion: goldenMappingStore.getActiveSchemaVersion() || GOLDEN_SCHEMA_VERSION,
      totalValidated: total,
      totalPassed: this.goldenStats.totalPassed,
      totalQuarantined: this.goldenStats.totalQuarantined,
      passRatePct,
      consentVerifiedCount: this.goldenStats.consentVerifiedCount,
      consentBlockedCount: this.goldenStats.consentBlockedCount,
      consentEligibilityPct,
      lastValidatedAt: this.goldenStats.lastValidatedAt,
      recentErrors: this.goldenStats.recentErrors.slice(0, 15),
    };
  }

  public getPactOutcomesSnapshot(): Record<string, PactOutcomeStats> {
    return this.goldenStats.pactOutcomes;
  }

  public getPactSettlementsSnapshot(): Record<string, PactSettlementRecord> {
    return this.pactSettlements;
  }

  private ensurePactBucket(pactId: string): PactOutcomeStats {
    if (!this.goldenStats.pactOutcomes[pactId]) {
      this.goldenStats.pactOutcomes[pactId] = {
        pactId,
        verifiedCount: 0,
        consentRejectedCount: 0,
        quarantinedCount: 0,
        lateWithinWindowCount: 0,
        outsideWatermarkCount: 0,
        unregisteredBlockedCount: 0,
        totalValueUsd: 0,
        lastVerifiedAt: null,
        recentEvents: [],
      };
    }
    return this.goldenStats.pactOutcomes[pactId];
  }

  public evaluatePactEligibility(params: {
    packId?: string;
    packAudienceCount?: number;
    psychographicTags?: string[];
    requiresDateOfBirth?: boolean;
    minAge?: number;
    region?: string;
  }): PactEligibilityEvaluation {
    const nowMs = Date.now();
    const wantedTags = (params.psychographicTags || []).map((t) => t.trim().toLowerCase()).filter(Boolean);
    const needDob = Boolean(params.requiresDateOfBirth || (params.minAge && params.minAge > 0));
    const minAge = params.minAge || 21;

    let eligibleLive = 0;
    let excludedConsent = 0;
    let excludedMissingDob = 0;
    let excludedUnderAge = 0;
    let excludedExpiredPsycho = 0;
    let excludedNoPsychoMatch = 0;

    const tagStats: Record<string, { activeCount: number; expiredOrUnconsentedCount: number }> = {};
    wantedTags.forEach((tag) => {
      tagStats[tag] = { activeCount: 0, expiredOrUnconsentedCount: 0 };
    });

    for (const prof of this.profiles) {
      const consentOk =
        prof.consent.gdprConsent &&
        !prof.consent.ccpaOptOut &&
        prof.consent.thirdPartySharingConsent;

      if (!consentOk) {
        excludedConsent += 1;
        continue;
      }

      if (needDob) {
        const dob = prof.attributes.dateOfBirth;
        if (!dob) {
          excludedMissingDob += 1;
          continue;
        }
        const dobMs = Date.parse(dob);
        if (Number.isFinite(dobMs)) {
          const age = (nowMs - dobMs) / (365.25 * 86400000);
          if (age < minAge) {
            excludedUnderAge += 1;
            continue;
          }
        }
      }

      if (wantedTags.length > 0) {
        const traits = prof.attributes.psychographics || [];
        let matchedActive = false;
        let matchedExpiredOrUnconsented = false;

        for (const tag of wantedTags) {
          const matchingTraits = traits.filter(
            (tr) =>
              tr.label.toLowerCase().includes(tag) ||
              tr.value.toLowerCase().includes(tag) ||
              tr.traitKey.toLowerCase().includes(tag)
          );
          const hasActive = matchingTraits.some(
            (tr) => tr.consentGranted && Date.parse(tr.expiresAt) > nowMs
          );
          const hasExpired = matchingTraits.some(
            (tr) => !tr.consentGranted || Date.parse(tr.expiresAt) <= nowMs
          );
          if (hasActive) {
            matchedActive = true;
            tagStats[tag].activeCount += 1;
          } else if (hasExpired) {
            matchedExpiredOrUnconsented = true;
            tagStats[tag].expiredOrUnconsentedCount += 1;
          }
        }

        if (!matchedActive) {
          if (matchedExpiredOrUnconsented) {
            excludedExpiredPsycho += 1;
          } else {
            excludedNoPsychoMatch += 1;
          }
          continue;
        }
      }

      eligibleLive += 1;
    }

    // Blend live CDP ratio onto pack pool when packAudienceCount is supplied for realistic scale
    const liveTotal = this.profiles.length;
    const basePool = params.packAudienceCount && params.packAudienceCount > 0 ? params.packAudienceCount : liveTotal;
    const scaleFactor = liveTotal > 0 && basePool > liveTotal ? basePool / liveTotal : 1;

    const scaledEligible = liveTotal > 0
      ? Math.max(eligibleLive, Math.round(eligibleLive * scaleFactor))
      : basePool;

    const breakdown: Array<{ reason: string; count: number }> = [];
    if (excludedMissingDob > 0) {
      breakdown.push({
        reason: 'Missing required date_of_birth (never fabricated)',
        count: Math.round(excludedMissingDob * scaleFactor),
      });
    }
    if (excludedUnderAge > 0) {
      breakdown.push({
        reason: `Below minimum verified age (${minAge}+)`,
        count: Math.round(excludedUnderAge * scaleFactor),
      });
    }
    if (excludedExpiredPsycho > 0) {
      breakdown.push({
        reason: 'Suppressed: Expired psychographic TTL or unconsented',
        count: Math.round(excludedExpiredPsycho * scaleFactor),
      });
    }
    if (excludedConsent > 0) {
      breakdown.push({
        reason: 'Excluded: Privacy opt-out / unverified consent',
        count: Math.round(excludedConsent * scaleFactor),
      });
    }
    if (excludedNoPsychoMatch > 0) {
      breakdown.push({
        reason: 'Does not hold active matching psychographic interest',
        count: Math.round(excludedNoPsychoMatch * scaleFactor),
      });
    }

    const totalExcluded = breakdown.reduce((s, b) => s + b.count, 0);
    const totalEvaluated = Math.max(scaledEligible + totalExcluded, basePool);
    const consentEligiblePct =
      totalEvaluated > 0 ? Number(((scaledEligible / totalEvaluated) * 100).toFixed(1)) : 100;

    // Publish eligibility evaluation snapshot into pact.audience.eligibility Kafka topic
    try {
      kafkaBroker.produce(
        'pact.audience.eligibility',
        [
          {
            key: params.packId || 'eligibility_eval',
            value: {
              schema_version: goldenMappingStore.getActiveSchemaVersion(),
              pack_id: params.packId || 'custom_segment',
              eligible_count: scaledEligible,
              excluded_count: totalExcluded,
              requires_date_of_birth: needDob,
              psychographic_tags: wantedTags,
              evaluated_at: new Date().toISOString(),
            },
          },
        ],
        'PACT Eligibility Engine'
      );
    } catch {
      // non-fatal topic telemetry
    }

    return {
      pactTopic: 'pact.audience.eligibility',
      totalProfilesEvaluated: totalEvaluated,
      eligibleCount: scaledEligible,
      excludedCount: totalExcluded,
      consentEligiblePct,
      breakdown,
      psychographicCoverage: wantedTags.map((tag) => ({
        tag,
        activeCount: Math.round((tagStats[tag]?.activeCount || 0) * scaleFactor),
        expiredOrUnconsentedCount: Math.round((tagStats[tag]?.expiredOrUnconsentedCount || 0) * scaleFactor),
      })),
      evaluatedAt: new Date().toISOString(),
    };
  }

  public finalizePactAttributionWindow(params: {
    pactId: string;
    targetVolume: number;
    baseActualVolume: number;
    makeGoodRateUsd: number;
  }): PactSettlementRecord {
    const bucket = this.ensurePactBucket(params.pactId);
    const verifiedVolume = (params.baseActualVolume || 0) + bucket.verifiedCount;
    const shortfallUnits = Math.max(0, (params.targetVolume || 0) - verifiedVolume);
    const makeGoodCreditUsd = Number((shortfallUnits * (params.makeGoodRateUsd || 0)).toFixed(2));
    const nowIso = new Date().toISOString();

    const record: PactSettlementRecord = {
      pactId: params.pactId,
      attributionState: 'Finalized',
      windowClosesAt: nowIso,
      finalizedAt: nowIso,
      targetVolume: params.targetVolume,
      verifiedOutcomeVolume: verifiedVolume,
      lateEventsCount: bucket.lateWithinWindowCount || 0,
      shortfallUnits,
      makeGoodRateUsd: params.makeGoodRateUsd,
      makeGoodCreditUsd,
    };

    this.pactSettlements[params.pactId] = record;
    this.persistToDisk();
    this.broadcast({
      type: 'pact:settled',
      settlement: record,
      pactSettlements: this.pactSettlements,
    });
    return record;
  }

  public replayFromLakehouse(params: {
    mode: 'dlq' | 'databricks_bronze';
    pactId?: string;
  }): {
    mode: 'dlq' | 'databricks_bronze';
    attempted: number;
    replayed: number;
    deduplicated: number;
    stillQuarantined: number;
    details: string[];
  } {
    let attempted = 0;
    let replayed = 0;
    let deduplicated = 0;
    let stillQuarantined = 0;
    const details: string[] = [];

    if (params.mode === 'dlq') {
      const pendingItems = this.dlq.filter((d) => d.status === 'PENDING');
      for (const item of pendingItems) {
        if (!item.rawPayload || typeof item.rawPayload !== 'object') continue;
        attempted += 1;
        const applied = goldenMappingStore.applyContractAndDetectDrift(
          item.rawPayload as Record<string, any>,
          (item.rawPayload as any)?.pact_id || item.schemaId || 'replay',
          (item.channel as CDPEvent['channel']) || 'Web SDK'
        );
        const res = this.ingestEvent(applied.transformedItem, (item.channel as CDPEvent['channel']) || 'Web SDK', item.schemaId || 'xdm_experience_event');
        item.retryCount += 1;
        if (res.success) {
          item.status = 'REPLAYED';
          item.replayedAt = new Date().toISOString();
          if (res.deduplicated) deduplicated += 1;
          else replayed += 1;
          details.push(`Replayed DLQ ${item.id} -> ${res.userKey || res.profileId}`);
        } else {
          stillQuarantined += 1;
          details.push(`DLQ ${item.id} still quarantined: ${res.errorCode}`);
        }
      }
      this.persistToDisk();
      this.broadcast({ type: 'dlq:updated', dlq: this.dlq, goldenHealth: this.getGoldenHealth() });
    } else {
      const bronzeRows = databricksService.getBronzeRows().slice(0, 25);
      for (const row of bronzeRows) {
        if (params.pactId && row.pact_id && row.pact_id !== params.pactId) continue;
        attempted += 1;
        try {
          const parsed = JSON.parse(row.raw_payload_json || '{}');
          const applied = goldenMappingStore.applyContractAndDetectDrift(
            parsed,
            row.pact_id || 'lakehouse_replay',
            (row.channel as CDPEvent['channel']) || 'Web SDK'
          );
          const res = this.ingestEvent(
            applied.transformedItem,
            (row.channel as CDPEvent['channel']) || 'Web SDK',
            row.pact_id ? 'golden_pact_outcome_v1' : 'xdm_experience_event'
          );
          if (res.success) {
            if (res.deduplicated) deduplicated += 1;
            else replayed += 1;
          } else {
            stillQuarantined += 1;
          }
        } catch {
          stillQuarantined += 1;
        }
      }
    }

    return { mode: params.mode, attempted, replayed, deduplicated, stillQuarantined, details };
  }

  public getMetrics() {
    return {
      ratePerSec: Math.max(14, this.recentEventsInSec * 12 + 18),
      kafkaLatencyMs: Number((2.1 + Math.random() * 1.8).toFixed(1)),
      todayEvents: this.eventCounter,
      stitchingRatio: '94.8%',
      activeConnections: this.wsClients.size,
      activeProfilesCount: this.profiles.length,
      dlqPendingCount: this.dlq.filter(d => d.status === 'PENDING').length,
      goldenHealth: this.getGoldenHealth(),
      storageInfo: diskStorage.getStorageInfo()
    };
  }

  public getState() {
    return {
      profiles: this.profiles,
      audiences: this.audiences,
      destinations: this.destinations,
      streamEvents: this.streamEvents.slice(-50),
      dlq: this.dlq,
      syncLogs: this.syncLogs.slice(0, 30),
      dynamicOffers: this.dynamicOffers,
      metrics: this.getMetrics(),
      goldenHealth: this.getGoldenHealth(),
      pactOutcomes: this.getPactOutcomesSnapshot(),
      pactSettlements: this.getPactSettlementsSnapshot(),
      databricks: databricksService.getStatus()
    };
  }

  public getDlq(): DeadLetterQueueItem[] {
    return this.dlq;
  }

  public discardDlq(id: string): boolean {
    const item = this.dlq.find(d => d.id === id);
    if (!item) return false;
    item.status = 'DISCARDED';
    this.persistToDisk();
    this.broadcast({ type: 'dlq:updated', dlq: this.dlq });
    return true;
  }

  public replayDlq(id: string, correctedPayload?: Record<string, any>): IngestResponse {
    const item = this.dlq.find(d => d.id === id);
    if (!item) {
      return {
        success: false,
        profileId: '',
        isNew: false,
        isMerged: false,
        latencyMs: 0,
        message: 'DLQ item not found',
        matchedIdentifiers: []
      };
    }

    const payloadToProcess = correctedPayload || item.rawPayload;
    const result = this.ingestEvent(payloadToProcess, (item.channel as any) || 'Web SDK', item.schemaId);

    if (result.success) {
      item.status = 'REPLAYED';
      item.replayedAt = new Date().toISOString();
      item.retryCount += 1;
      this.persistToDisk();
      this.broadcast({ type: 'dlq:updated', dlq: this.dlq });
    } else {
      item.retryCount += 1;
    }

    return result;
  }

  public replayMatchingDlqForField(
    fieldKey: string,
    transformItem: (rawPayload: Record<string, any>) => Record<string, any>
  ): { replayedCount: number; failedCount: number } {
    let replayedCount = 0;
    let failedCount = 0;
    const lowerKey = fieldKey.toLowerCase();

    for (const item of this.dlq) {
      if (item.status !== 'PENDING') continue;
      if (!item.rawPayload || typeof item.rawPayload !== 'object' || Array.isArray(item.rawPayload)) {
        continue;
      }
      const rawObj = item.rawPayload as Record<string, any>;
      const payloadObj =
        rawObj.payload && typeof rawObj.payload === 'object' && !Array.isArray(rawObj.payload)
          ? (rawObj.payload as Record<string, any>)
          : null;

      const hasKeyTop = Object.keys(rawObj).some((k) => k.toLowerCase() === lowerKey);
      const hasKeyNested = payloadObj
        ? Object.keys(payloadObj).some((k) => k.toLowerCase() === lowerKey)
        : false;
      if (!hasKeyTop && !hasKeyNested) continue;

      const transformedPayload = transformItem(rawObj);
      const result = this.ingestEvent(
        transformedPayload,
        (item.channel as any) || 'Web SDK',
        item.schemaId
      );
      item.retryCount += 1;
      if (result.success) {
        item.status = 'REPLAYED';
        item.replayedAt = new Date().toISOString();
        replayedCount += 1;
      } else {
        failedCount += 1;
      }
    }

    if (replayedCount > 0 || failedCount > 0) {
      this.persistToDisk();
      this.broadcast({ type: 'dlq:updated', dlq: this.dlq });
    }
    return { replayedCount, failedCount };
  }

  public setDestinationEndpoint(destId: string, endpointUrl: string): boolean {
    const dest = this.destinations.find(d => d.id === destId);
    if (!dest) return false;
    dest.endpoint = endpointUrl;
    dest.status = 'Connected';
    this.persistToDisk();
    this.broadcast({ type: 'destination:updated', destination: dest });
    return true;
  }

  /**
   * Automatic Real-Time Background HTTP Webhook Egress
   */
  private async dispatchBackgroundWebhook(
    dest: DestinationConnector,
    profile: CustomerProfile,
    qualifiedAudiences: string[],
    timestamp: string
  ): Promise<void> {
    const payload = {
      event: 'AudienceQualification',
      destinationId: dest.id,
      destinationName: dest.name,
      profileId: profile.id,
      primaryEmail: profile.primaryEmail,
      primaryPhone: profile.primaryPhone,
      crmId: profile.identities.find(i => i.type === 'crmId')?.value,
      qualifiedAudiences,
      attributes: {
        totalSpend: profile.attributes.totalSpend,
        customerTier: profile.attributes.customerTier,
        city: profile.attributes.city,
        state: profile.attributes.state
      },
      timestamp
    };

    const payloadStr = JSON.stringify(payload);
    const signature = crypto.createHmac('sha256', 'xlr8_prod_hmac_secret_key').update(payloadStr).digest('hex');
    const start = performance.now();

    try {
      const response = await fetch(dest.endpoint!, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'XLR8-Realtime-CDP-Live-Egress/1.4',
          'X-XLR8-Signature-256': signature,
          'X-XLR8-Event-Type': 'AudienceQualification',
          'X-XLR8-Profile-Id': profile.id,
          'X-XLR8-Timestamp': timestamp
        },
        body: payloadStr,
        signal: AbortSignal.timeout(5000)
      });

      const roundtripMs = Number((performance.now() - start).toFixed(1));
      const logEntry: DestinationSyncLog = {
        id: 'sync_auto_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6),
        timestamp,
        destinationId: dest.id,
        destinationName: dest.name,
        audienceId: profile.qualifyingAudienceIds[0] || 'aud_active',
        audienceName: qualifiedAudiences[0] || 'Live Audience',
        profilesAttempted: 1,
        profilesSynced: response.ok ? 1 : 0,
        profilesBlockedPrivacy: 0,
        sensitiveFieldsRedacted: 0,
        status: response.ok ? 'Success' : 'Failed',
        details: [
          `Automated Live HTTP POST dispatched to: ${dest.endpoint}`,
          `Response: HTTP ${response.status} acknowledged in ${roundtripMs}ms (HMAC-SHA256 Signed)`
        ]
      };

      this.syncLogs.unshift(logEntry);
      if (this.syncLogs.length > 60) this.syncLogs.pop();
      this.persistToDisk();
      this.broadcast({ type: 'egress:dispatched', log: logEntry });
    } catch (err: any) {
      const roundtripMs = Number((performance.now() - start).toFixed(1));
      const logEntry: DestinationSyncLog = {
        id: 'sync_auto_err_' + Date.now().toString(36),
        timestamp,
        destinationId: dest.id,
        destinationName: dest.name,
        audienceId: profile.qualifyingAudienceIds[0] || 'aud_active',
        audienceName: qualifiedAudiences[0] || 'Live Audience',
        profilesAttempted: 1,
        profilesSynced: 0,
        profilesBlockedPrivacy: 0,
        sensitiveFieldsRedacted: 0,
        status: 'Failed',
        details: [
          `Automated HTTP POST to ${dest.endpoint}`,
          `Dispatch Error in ${roundtripMs}ms: ${err?.message || String(err)}`
        ]
      };

      this.syncLogs.unshift(logEntry);
      this.broadcast({ type: 'egress:dispatched', log: logEntry });
    }
  }

  /**
   * Real-Time Server-Side Edge Decisioning API Engine
   */
  public evaluateEdgeDecision(query: {
    ecid?: string;
    email?: string;
    crmId?: string;
    placement?: string;
    context?: Record<string, any>;
  }): EdgeDecisionResult {
    const startTime = performance.now();
    const nowIso = new Date().toISOString();
    const ecid = (query.ecid || '').trim();
    const email = (query.email || '').trim().toLowerCase();
    const crmId = (query.crmId || '').trim();
    const requestedPlacement = query.placement || 'Home Hero Banner';

    // 1. Locate profile in hot profile store
    let matchedProfile: CustomerProfile | null = null;
    if (email || ecid || crmId) {
      matchedProfile = this.profiles.find(p => {
        return p.identities.some(ident => {
          if (email && ident.type === 'email' && ident.value.toLowerCase() === email) return true;
          if (ecid && ident.type === 'cookie' && ident.value === ecid) return true;
          if (crmId && ident.type === 'crmId' && ident.value === crmId) return true;
          return false;
        });
      }) || null;
    }

    const matchedAudienceIds = matchedProfile ? matchedProfile.qualifyingAudienceIds : [];
    const matchedAudienceNames = matchedProfile
      ? this.audiences.filter(a => matchedAudienceIds.includes(a.id)).map(a => a.name)
      : [];

    // 2. Filter offers matching placement
    let eligibleOffers = this.dynamicOffers.filter(o => {
      if (requestedPlacement && o.placement !== requestedPlacement) return false;
      return true;
    });

    if (eligibleOffers.length === 0) {
      eligibleOffers = [...this.dynamicOffers];
    }

    // 3. Find optimal personalized offer
    let selectedOffer: DynamicOffer | null = null;
    let ruleReason = 'Default Fallback Offer';

    for (const offer of eligibleOffers) {
      if (offer.targetAudienceIds && offer.targetAudienceIds.length > 0) {
        const matchesAudience = offer.targetAudienceIds.some(targetAudId => matchedAudienceIds.includes(targetAudId));
        if (matchesAudience) {
          selectedOffer = offer;
          ruleReason = `Audience Rule Match (${offer.targetAudienceIds.join(', ')})`;
          break;
        }
      }
    }

    if (!selectedOffer) {
      selectedOffer = eligibleOffers.sort((a, b) => (a.priority || 99) - (b.priority || 99))[0] || this.dynamicOffers[0];
      ruleReason = 'Priority Benchmark Selection (Unsegmented Visitor)';
    }

    const latencyMs = Number((performance.now() - startTime).toFixed(2));

    return {
      decisionId: 'dec_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6),
      matchedProfileId: matchedProfile ? matchedProfile.id : null,
      visitorIdentities: {
        ecid: ecid || undefined,
        email: email || undefined,
        crmId: crmId || undefined,
      },
      matchedAudienceIds,
      matchedAudienceNames,
      selectedOffer: {
        id: selectedOffer.id,
        title: selectedOffer.title,
        headline: selectedOffer.headline,
        subhead: selectedOffer.subhead,
        ctaText: selectedOffer.ctaText,
        ctaLink: selectedOffer.ctaLink,
        badge: selectedOffer.badge,
        imageUrl: selectedOffer.imageUrl,
        discountPercentage: selectedOffer.discountPercentage,
        promoCode: selectedOffer.promoCode,
        placement: selectedOffer.placement,
        priority: selectedOffer.priority,
      },
      decisionLatencyMs: latencyMs,
      decisionRuleApplied: ruleReason,
      timestamp: nowIso,
    };
  }

  /**
   * High-Throughput Real-Time Ingestion & Deterministic Identity Resolution Pipeline
   */
  public ingestEvent(
    rawInput: Record<string, any> | string,
    sourceChannel: CDPEvent['channel'] = 'Web SDK',
    schemaId: string = 'xdm_experience_event'
  ): IngestResponse {
    const startTime = performance.now();
    this.eventCounter += 1;
    this.recentEventsInSec += 1;

    let raw: Record<string, any>;
    if (typeof rawInput === 'string') {
      try {
        raw = JSON.parse(rawInput);
      } catch (err) {
        const dlqEntry: DeadLetterQueueItem = {
          id: 'dlq_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6),
          receivedAt: new Date().toISOString(),
          channel: sourceChannel,
          schemaId,
          errorCode: 'INVALID_JSON_FORMAT',
          errorMessage: 'Malformed JSON payload could not be parsed.',
          rawPayload: rawInput,
          retryCount: 0,
          status: 'PENDING'
        };
        this.dlq.unshift(dlqEntry);
        this.persistToDisk();
        this.broadcast({ type: 'dlq:new', item: dlqEntry, dlq: this.dlq });

        return {
          success: false,
          profileId: '',
          isNew: false,
          isMerged: false,
          latencyMs: Number((performance.now() - startTime).toFixed(2)),
          message: 'Invalid JSON payload received',
          matchedIdentifiers: [],
          errorCode: 'INVALID_JSON_FORMAT'
        };
      }
    } else {
      raw = rawInput;
    }

    const rawParsed = raw;
    if (rawParsed.payload && typeof rawParsed.payload === 'object' && !Array.isArray(rawParsed.payload)) {
      raw = { ...rawParsed.payload, ...rawParsed };
    }

    // Step 0: Idempotent event_id deduplication (prevents double counting on browser retries / sendBeacon)
    const incomingEventId = String(raw.event_id || raw.eventId || raw.messageId || '').trim();
    if (incomingEventId) {
      const nowMs = Date.now();
      const existingDedup = this.recentEventIds.get(incomingEventId);
      if (existingDedup && nowMs - existingDedup.timestampMs < 10 * 60 * 1000) {
        return {
          success: true,
          deduplicated: true,
          eventId: incomingEventId,
          profileId: existingDedup.profileId,
          isNew: false,
          isMerged: false,
          latencyMs: Number((performance.now() - startTime).toFixed(2)),
          message: `Duplicate event_id (${incomingEventId}) safely deduplicated.`,
          matchedIdentifiers: []
        };
      }
      if (this.recentEventIds.size >= 5000) {
        const oldestKey = this.recentEventIds.keys().next().value;
        if (oldestKey) this.recentEventIds.delete(oldestKey);
      }
    }

    // Step 0.5: Canonical Golden Schema (v1 / v1.1 / v2) Normalization, Alias & Validation Gate
    const isPactContext = schemaId === 'golden_pact_outcome_v1';
    const registeredVerified = raw?.event_type || raw?.eventType || raw?.event_name
      ? goldenMappingStore.isEventVerifiedForPact(String(raw.event_type || raw.eventType || raw.event_name))
      : true;
    const validation = normalizeAndValidateGoldenRecord(raw, {
      channel: sourceChannel,
      isPactPostback: isPactContext,
      defaultConsentSource: sourceChannel,
      defaultSchemaVersion: goldenMappingStore.getActiveSchemaVersion(),
      customAliases: goldenMappingStore.getCustomAliasMap(),
      unregisteredTopic: isPactContext && !registeredVerified,
    });
    const nowValidatedIso = new Date().toISOString();
    this.goldenStats.totalValidated += 1;
    this.goldenStats.lastValidatedAt = nowValidatedIso;

    const incomingPactId = String(raw.pact_id || raw.pactId || raw.campaign_id || raw.campaignId || '').trim();

    if (!validation.valid) {
      this.goldenStats.totalQuarantined += 1;
      const primaryErr = validation.validationErrors[0];
      const errCode = primaryErr?.code || 'SCHEMA_VALIDATION_FAILED';
      const errMsg =
        validation.quarantineReason ||
        'Payload failed Canonical Golden Schema validation. Routed to Quarantine/DLQ.';

      if (incomingPactId) {
        const pactBucket = this.ensurePactBucket(incomingPactId);
        pactBucket.quarantinedCount += 1;
      }

      this.goldenStats.recentErrors = [
        {
          field: primaryErr?.field || 'payload',
          code: errCode,
          message: primaryErr?.message || errMsg,
          timestamp: nowValidatedIso,
          ...(incomingPactId ? { pactId: incomingPactId } : {}),
        },
        ...this.goldenStats.recentErrors,
      ].slice(0, 20);

      const dlqEntry: DeadLetterQueueItem = {
        id: 'dlq_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6),
        receivedAt: nowValidatedIso,
        channel: sourceChannel,
        schemaId,
        errorCode: errCode,
        errorMessage: errMsg,
        rawPayload: raw,
        retryCount: 0,
        status: 'PENDING',
      };
      this.dlq.unshift(dlqEntry);
      this.persistToDisk();
      this.broadcast({
        type: 'dlq:new',
        item: dlqEntry,
        dlq: this.dlq,
        goldenHealth: this.getGoldenHealth(),
        pactOutcomes: this.getPactOutcomesSnapshot(),
      });

      return {
        success: false,
        quarantined: true,
        eventId: incomingEventId || undefined,
        profileId: '',
        isNew: false,
        isMerged: false,
        latencyMs: Number((performance.now() - startTime).toFixed(2)),
        message: `Golden Schema ${validation.schemaVersion} Quarantined (${errCode}): ${errMsg}`,
        matchedIdentifiers: [],
        errorCode: errCode,
        validationErrors: validation.validationErrors,
        schemaVersion: validation.schemaVersion,
      };
    }

    // Step 0.7: Deterministic Composite Business Key Deduplication (handles retries missing event_id)
    if (validation.dedupKey) {
      const nowMs = Date.now();
      const existingComposite = this.recentDedupKeys.get(validation.dedupKey);
      if (existingComposite && nowMs - existingComposite.timestampMs < 10 * 60 * 1000) {
        return {
          success: true,
          deduplicated: true,
          eventId: incomingEventId || validation.event.event_id,
          profileId: existingComposite.profileId,
          isNew: false,
          isMerged: false,
          latencyMs: Number((performance.now() - startTime).toFixed(2)),
          message: `Duplicate composite business key (${validation.dedupKey}) safely deduplicated.`,
          matchedIdentifiers: validation.identifiersFound,
          schemaVersion: validation.schemaVersion,
          userKey: validation.userKey,
        };
      }
      if (this.recentDedupKeys.size >= 5000) {
        const oldestDk = this.recentDedupKeys.keys().next().value;
        if (oldestDk) this.recentDedupKeys.delete(oldestDk);
      }
    }

    // Valid Golden Record -> evaluate unregistered topic isolation, watermark, and consent gates
    this.goldenStats.totalPassed += 1;
    if (validation.event.consent_verified) {
      this.goldenStats.consentVerifiedCount += 1;
    } else {
      this.goldenStats.consentBlockedCount += 1;
    }

    if (validation.event.pact_id) {
      const pactBucket = this.ensurePactBucket(validation.event.pact_id);
      const settlement = this.pactSettlements[validation.event.pact_id];
      const isWindowClosed = settlement?.attributionState === 'Finalized';

      if (validation.event.verification_status === 'unregistered_topic') {
        pactBucket.unregisteredBlockedCount = (pactBucket.unregisteredBlockedCount || 0) + 1;
        pactBucket.recentEvents = [validation.event, ...pactBucket.recentEvents].slice(0, 25);
      } else if (validation.event.watermark_status === 'outside_watermark' || isWindowClosed) {
        pactBucket.outsideWatermarkCount = (pactBucket.outsideWatermarkCount || 0) + 1;
        pactBucket.recentEvents = [validation.event, ...pactBucket.recentEvents].slice(0, 25);
      } else if (validation.event.consent_verified && validation.event.verified) {
        pactBucket.verifiedCount += 1;
        if (validation.event.watermark_status === 'late_within_window') {
          pactBucket.lateWithinWindowCount = (pactBucket.lateWithinWindowCount || 0) + 1;
        }
        pactBucket.totalValueUsd = Number((pactBucket.totalValueUsd + (validation.event.value_usd || 0)).toFixed(2));
        pactBucket.lastVerifiedAt = validation.event.timestamp;
        pactBucket.recentEvents = [validation.event, ...pactBucket.recentEvents].slice(0, 25);
      } else {
        pactBucket.consentRejectedCount += 1;
      }
    }

    raw = validation.normalizedFlat;

    const email = validation.profile.identifiers.email || '';
    const cookieId = validation.profile.identifiers.cookie_id || '';
    const phone = validation.profile.identifiers.phone || '';
    const crmId = validation.profile.identifiers.crm_id || '';
    const deviceToken = validation.profile.identifiers.device_token || '';

    const eventType = validation.event.event_type as CDPEvent['eventType'];
    const nowIso = validation.event.timestamp || nowValidatedIso;
    const matchedIdentifiers = [...validation.identifiersFound];

    const isAnonEmail = (val?: string) =>
      !val ||
      val.toLowerCase().includes('anonymous@') ||
      val.toLowerCase().includes('@unregistered.guest') ||
      val.toLowerCase().includes('visitor.stream');

    // Step 3: Identity Graph Match & Graph Traversal (never merge two distinct registered email profiles via a shared browser cookie)
    const strongMatches = this.profiles.filter(p => {
      if (email && p.primaryEmail?.toLowerCase() === email) return true;
      return p.identities.some(ident => {
        if (ident.type === 'email' && email && ident.value.toLowerCase() === email) {
          return isAnonEmail(p.primaryEmail) || p.primaryEmail.toLowerCase() === email;
        }
        if (ident.type === 'crmId' && crmId && ident.value === crmId) {
          return !email || isAnonEmail(p.primaryEmail) || p.primaryEmail.toLowerCase() === email;
        }
        if (ident.type === 'phone' && phone && ident.value === phone) {
          return !email || isAnonEmail(p.primaryEmail) || p.primaryEmail.toLowerCase() === email;
        }
        return false;
      });
    });

    const weakMatches = this.profiles.filter(p => {
      if (strongMatches.some(sm => sm.id === p.id)) return false;
      const matchesCookieOrDevice = p.identities.some(ident => {
        if (ident.type === 'cookie' && cookieId && ident.value === cookieId) return true;
        if (ident.type === 'device' && deviceToken && ident.value === deviceToken) return true;
        return false;
      });
      if (!matchesCookieOrDevice) return false;
      if (email && !isAnonEmail(p.primaryEmail) && p.primaryEmail.toLowerCase() !== email) {
        return false;
      }
      return true;
    });

    let matchingProfiles: CustomerProfile[] = [];
    if (email || crmId || phone) {
      const anonWeakMatches = weakMatches.filter(p => isAnonEmail(p.primaryEmail));
      matchingProfiles = [...strongMatches, ...anonWeakMatches];
    } else {
      matchingProfiles = weakMatches.length > 1
        ? [[...weakMatches].sort((a, b) => Date.parse(b.lastActiveAt || b.createdAt) - Date.parse(a.lastActiveAt || a.createdAt))[0]]
        : weakMatches;
    }

    let targetProfile: CustomerProfile;
    let isNew = false;
    let isMerged = false;

    if (matchingProfiles.length >= 2) {
      isMerged = true;
      const primaryProf = matchingProfiles[0];
      const secondaryProf = matchingProfiles[1];

      const mergedIdentities = [...primaryProf.identities];
      secondaryProf.identities.forEach(secIdent => {
        if (!mergedIdentities.some(i => i.type === secIdent.type && i.value === secIdent.value)) {
          mergedIdentities.push({
            ...secIdent,
            lastSeen: nowIso
          });
        }
      });

      const mergedLinks = [...primaryProf.identityLinks, ...secondaryProf.identityLinks];
      mergedLinks.push({
        sourceId: secondaryProf.identities[0]?.id || 'sec_id',
        targetId: primaryProf.identities[0]?.id || 'prim_id',
        relationship: 'deterministic',
        confidence: 1.0,
        establishedAt: nowIso,
        linkedByEvent: `Live Ingestion Bridge (${eventType})`
      });

      const incomingExtensible =
        raw.extensible_traits && typeof raw.extensible_traits === 'object' && !Array.isArray(raw.extensible_traits)
          ? raw.extensible_traits
          : undefined;
      const eventSpend = eventType === 'Purchase'
        ? (Number(raw.order_total || raw.total_amount || raw.orderTotal || raw.amount || raw.totalSpend || 0) || 0)
        : 0;
      const totalSpendCalc = (primaryProf.attributes.totalSpend || 0) + (secondaryProf.attributes.totalSpend || 0) + eventSpend;

      const explicitMergeTier = (raw.customer_tier || raw.customerTier) && ['Bronze', 'Silver', 'Gold', 'Platinum', 'VIP'].includes(String(raw.customer_tier || raw.customerTier))
        ? ((raw.customer_tier || raw.customerTier) as CustomerProfile['attributes']['customerTier'])
        : undefined;

      targetProfile = {
        ...primaryProf,
        identities: mergedIdentities,
        identityLinks: mergedLinks,
        lastActiveAt: nowIso,
        attributes: {
          ...secondaryProf.attributes,
          ...primaryProf.attributes,
          totalSpend: Number(totalSpendCalc.toFixed(2)),
          purchaseCount: (primaryProf.attributes.purchaseCount || 0) + (secondaryProf.attributes.purchaseCount || 0) + (eventType === 'Purchase' ? 1 : 0),
          ...(raw.country ? { country: String(raw.country) } : {}),
          ...(raw.preferredCategory || raw.category ? { preferredCategory: String(raw.preferredCategory || raw.category) } : {}),
          customerTier: explicitMergeTier || (totalSpendCalc >= 2500 ? 'VIP' : (totalSpendCalc >= 1000 ? 'Platinum' : (totalSpendCalc >= 500 ? 'Gold' : 'Silver'))),
          ...((primaryProf.attributes.extensibleTraits || secondaryProf.attributes.extensibleTraits || incomingExtensible)
            ? {
                extensibleTraits: {
                  ...(secondaryProf.attributes.extensibleTraits || {}),
                  ...(primaryProf.attributes.extensibleTraits || {}),
                  ...(incomingExtensible || {}),
                },
              }
            : {}),
        },
        consent: typeof raw.gdpr_consent === 'boolean'
          ? {
              ...primaryProf.consent,
              gdprConsent: raw.gdpr_consent,
              lastUpdated: nowIso,
              consentSource: sourceChannel
            }
          : primaryProf.consent,
        qualifyingAudienceIds: Array.from(new Set([...primaryProf.qualifyingAudienceIds, ...secondaryProf.qualifyingAudienceIds])),
        events: [
          {
            id: 'evt_merge_' + Date.now().toString(36),
            eventType: 'FormSubmit',
            timestamp: nowIso,
            channel: sourceChannel,
            schemaId,
            identifiers: { email, cookieId, crmId, phone, deviceToken },
            payload: { action: 'IdentityCollisionMerge', secondaryProfileId: secondaryProf.id },
            stitchingLog: {
              matchedProfileId: primaryProf.id,
              stitchingKey: email || cookieId,
              isMerged: true,
              previousProfileId: secondaryProf.id
            }
          },
          ...primaryProf.events,
          ...secondaryProf.events
        ]
      };

      this.profiles = this.profiles.filter(p => p.id !== secondaryProf.id).map(p => p.id === primaryProf.id ? targetProfile : p);
    } else if (matchingProfiles.length === 1) {
      const existing = matchingProfiles[0];
      const updatedIdentities = [...existing.identities];

      if (email && !updatedIdentities.some(i => i.type === 'email' && i.value.toLowerCase() === email)) {
        updatedIdentities.push({
          id: 'id_email_' + Date.now().toString(36),
          type: 'email',
          value: email,
          firstSeen: nowIso,
          lastSeen: nowIso,
          source: sourceChannel
        });
      }
      if (cookieId && !updatedIdentities.some(i => i.type === 'cookie' && i.value === cookieId)) {
        updatedIdentities.push({
          id: 'id_cookie_' + Date.now().toString(36),
          type: 'cookie',
          value: cookieId,
          firstSeen: nowIso,
          lastSeen: nowIso,
          source: sourceChannel
        });
      }
      if (crmId && !updatedIdentities.some(i => i.type === 'crmId' && i.value === crmId)) {
        updatedIdentities.push({
          id: 'id_crm_' + Date.now().toString(36),
          type: 'crmId',
          value: crmId,
          firstSeen: nowIso,
          lastSeen: nowIso,
          source: sourceChannel
        });
      }
      if (phone && !updatedIdentities.some(i => i.type === 'phone' && i.value === phone)) {
        updatedIdentities.push({
          id: 'id_phone_' + Date.now().toString(36),
          type: 'phone',
          value: phone,
          firstSeen: nowIso,
          lastSeen: nowIso,
          source: sourceChannel
        });
      }

      const eventSpend = eventType === 'Purchase' ? (Number(raw.order_total || raw.total_amount || raw.orderTotal || raw.amount || raw.totalSpend || 0) || 0) : 0;
      const newSpend = Number(((existing.attributes.totalSpend || 0) + eventSpend).toFixed(2));
      const hasIncomingCartVal = raw.cart_total !== undefined || raw.cartTotal !== undefined || raw.cart_value !== undefined;
      const incomingCartVal = hasIncomingCartVal
        ? Number(raw.cart_total ?? raw.cartTotal ?? raw.cart_value ?? 0)
        : existing.attributes.activeCartValue || 0;
      const hasIncomingCartItems = raw.cart_items_count !== undefined || raw.cartItemsCount !== undefined || raw.abandoned_items !== undefined;
      const incomingCartItems = hasIncomingCartItems
        ? Number(raw.cart_items_count ?? raw.cartItemsCount ?? raw.abandoned_items ?? 0)
        : existing.attributes.cartItemsCount || 0;

      const updatedCartAttrs: Partial<CustomerProfile['attributes']> = {
        activeCartValue: eventType === 'Purchase' ? 0 : incomingCartVal,
        cartItemsCount: eventType === 'Purchase' ? 0 : incomingCartItems,
        ...(eventType === 'CartAbandoned'
          ? {
              abandonedCartCount: (existing.attributes.abandonedCartCount || 0) + 1,
              lastAbandonedCartTotal: Number(raw.cart_total ?? raw.cartTotal ?? raw.cart_value ?? existing.attributes.activeCartValue ?? 0),
              lastAbandonedItems: Array.isArray(raw.items) ? raw.items.map((it: any) => it.name || it.sku).filter(Boolean) : existing.attributes.lastAbandonedItems,
            }
          : {}),
        ...(raw.preferredCategory || raw.category ? { preferredCategory: String(raw.preferredCategory || raw.category) } : {}),
      };

      const nextPredictions = { ...existing.predictions };
      if (eventType === 'CartAbandoned') {
        nextPredictions.churnRisk = Math.min(90, Math.max(48, (nextPredictions.churnRisk || 20) + 18));
        nextPredictions.churnRiskBand = nextPredictions.churnRisk >= 70 ? 'High' : 'Medium';
        nextPredictions.nextBestAction = 'Send Instant Cart Recovery Incentive';
        nextPredictions.nextBestOffer = '15% Off Abandoned Cart + Free Priority Shipping';
        nextPredictions.calculatedAt = nowIso;
      } else if (eventType === 'AddToCart' || eventType === 'CheckoutStarted') {
        nextPredictions.nextBestAction = 'Monitor Checkout Completion / Trigger Express Nudge';
        nextPredictions.nextBestOffer = 'Free Express Shipping Threshold Unlocked';
        nextPredictions.calculatedAt = nowIso;
      } else if (eventType === 'Purchase') {
        nextPredictions.churnRisk = Math.max(5, (nextPredictions.churnRisk || 20) - 20);
        nextPredictions.churnRiskBand = 'Low';
        nextPredictions.predictedLtv = Math.round(Math.max(nextPredictions.predictedLtv || 0, newSpend * 2.2));
        nextPredictions.brandLoyaltyScore = Math.min(99, (nextPredictions.brandLoyaltyScore || 60) + 12);
        nextPredictions.nextBestAction = 'Deliver Post-Purchase VIP Thank You';
        nextPredictions.nextBestOffer = '15% Accessory Bundle Credit';
        nextPredictions.calculatedAt = nowIso;
      }

      const explicitTier = (raw.customer_tier || raw.customerTier) && ['Bronze', 'Silver', 'Gold', 'Platinum', 'VIP'].includes(String(raw.customer_tier || raw.customerTier))
        ? ((raw.customer_tier || raw.customerTier) as CustomerProfile['attributes']['customerTier'])
        : undefined;
      const computedTier = newSpend >= 2500
        ? 'VIP'
        : (newSpend >= 1000 ? 'Platinum' : (newSpend >= 500 ? 'Gold' : existing.attributes.customerTier));

      const incomingUpdateExtensible =
        raw.extensible_traits && typeof raw.extensible_traits === 'object' && !Array.isArray(raw.extensible_traits)
          ? raw.extensible_traits
          : undefined;

      const resolvedExistingName =
        raw.fullName ||
        (raw.firstName ? `${raw.firstName} ${raw.lastName || ''}`.trim() : existing.unifiedName);

      const sourceRank = getSourceTrustRank(sourceChannel);
      const existingProv = { ...(existing.attributes.attributeProvenance || {}) };
      const applySurvivorshipField = (
        fieldKey: 'dateOfBirth' | 'gender' | 'loyaltyTier' | 'city' | 'country',
        incomingVal: string | null | undefined
      ) => {
        if (incomingVal === null || incomingVal === undefined || String(incomingVal).trim() === '') {
          return existing.attributes[fieldKey];
        }
        const prevMeta = existingProv[fieldKey];
        const prevVal = existing.attributes[fieldKey];
        if (!prevVal || !prevMeta || sourceRank > prevMeta.trustRank || (sourceRank === prevMeta.trustRank && nowIso >= prevMeta.updatedAt)) {
          existingProv[fieldKey] = { source: sourceChannel, updatedAt: nowIso, trustRank: sourceRank };
          return incomingVal;
        }
        return prevVal;
      };

      const survivedDob = applySurvivorshipField('dateOfBirth', validation.profile.attributes.date_of_birth);
      const survivedGender = applySurvivorshipField('gender', validation.profile.attributes.gender);
      const survivedLoyalty = applySurvivorshipField('loyaltyTier', validation.profile.attributes.loyalty_tier);
      const survivedCity = applySurvivorshipField('city', raw.city);
      const survivedCountry = applySurvivorshipField('country', raw.country);

      // Merge & refresh psychographic traits with TTL + consent gating
      const existingPsycho = [...(existing.attributes.psychographics || [])];
      const nextConsentAllowed =
        existing.consent.gdprConsent &&
        !existing.consent.ccpaOptOut &&
        (typeof raw.ccpa_opt_out === 'boolean' ? !raw.ccpa_opt_out : true) &&
        (typeof raw.gdpr_consent === 'boolean' ? raw.gdpr_consent : true);

      const mapExtractedToTraits = (inputs: GoldenPsychographicInput[]): PsychographicTrait[] =>
        inputs.map((inp, idx) => ({
          id: `psy_${Date.now().toString(36)}_${idx}`,
          traitKey: inp.trait_key,
          category: inp.category,
          label: inp.label,
          value: inp.value,
          source: inp.source || sourceChannel,
          confidence: inp.confidence,
          purpose: inp.purpose,
          consentGranted: inp.consent_granted && nextConsentAllowed,
          updatedAt: inp.updated_at,
          expiresAt: inp.expires_at,
          status: !inp.consent_granted || !nextConsentAllowed
            ? 'Unconsented'
            : Date.parse(inp.expires_at) <= Date.now()
            ? 'Expired'
            : 'Active',
        }));

      const incomingPsychoTraits = mapExtractedToTraits(validation.psychographicsExtracted);
      const mergedPsychoMap = new Map<string, PsychographicTrait>();
      existingPsycho.forEach((tr) => {
        const computedStatus: PsychographicTrait['status'] = !tr.consentGranted || !nextConsentAllowed
          ? 'Unconsented'
          : Date.parse(tr.expiresAt) <= Date.now()
          ? 'Expired'
          : 'Active';
        mergedPsychoMap.set(tr.traitKey, { ...tr, consentGranted: tr.consentGranted && nextConsentAllowed, status: computedStatus });
      });
      incomingPsychoTraits.forEach((tr) => {
        mergedPsychoMap.set(tr.traitKey, tr);
      });
      const finalPsychoList = Array.from(mergedPsychoMap.values());

      // Most-restrictive consent wins on cross-source updates
      const mergedConsent = (typeof raw.gdpr_consent === 'boolean' || typeof raw.ccpa_opt_out === 'boolean' || typeof raw.marketing_email_consent === 'boolean' || typeof raw.third_party_sharing_consent === 'boolean')
        ? {
            ...existing.consent,
            gdprConsent: typeof raw.gdpr_consent === 'boolean'
              ? (sourceChannel === 'Preference Center' ? raw.gdpr_consent : existing.consent.gdprConsent && raw.gdpr_consent)
              : existing.consent.gdprConsent,
            ccpaOptOut: typeof raw.ccpa_opt_out === 'boolean'
              ? (sourceChannel === 'Preference Center' ? raw.ccpa_opt_out : existing.consent.ccpaOptOut || raw.ccpa_opt_out)
              : existing.consent.ccpaOptOut,
            marketingEmailConsent: typeof raw.marketing_email_consent === 'boolean'
              ? (sourceChannel === 'Preference Center' ? raw.marketing_email_consent : existing.consent.marketingEmailConsent && raw.marketing_email_consent)
              : existing.consent.marketingEmailConsent,
            thirdPartySharingConsent: typeof raw.third_party_sharing_consent === 'boolean'
              ? (sourceChannel === 'Preference Center' ? raw.third_party_sharing_consent : existing.consent.thirdPartySharingConsent && raw.third_party_sharing_consent)
              : existing.consent.thirdPartySharingConsent,
            lastUpdated: nowIso,
            consentSource: sourceChannel,
          }
        : existing.consent;

      targetProfile = {
        ...existing,
        unifiedName: resolvedExistingName,
        primaryEmail: isAnonEmail(existing.primaryEmail) && email ? email : existing.primaryEmail,
        primaryPhone: existing.primaryPhone || (phone ? phone : undefined),
        avatarUrl: getDeterministicAvatarForPerson(resolvedExistingName) ?? existing.avatarUrl,
        identities: updatedIdentities,
        lastActiveAt: nowIso,
        consent: mergedConsent,
        attributes: {
          ...existing.attributes,
          totalSpend: newSpend,
          purchaseCount: (existing.attributes.purchaseCount || 0) + (eventType === 'Purchase' ? 1 : 0),
          ...(eventType === 'Purchase' ? { lastPurchaseDate: nowIso } : {}),
          customerTier: explicitTier || computedTier,
          ...updatedCartAttrs,
          ...(raw.firstName ? { firstName: raw.firstName } : {}),
          ...(raw.lastName ? { lastName: raw.lastName } : {}),
          ...(survivedCity ? { city: survivedCity } : {}),
          ...(survivedCountry ? { country: survivedCountry } : {}),
          dateOfBirth: survivedDob ?? null,
          gender: survivedGender ?? null,
          loyaltyTier: survivedLoyalty ?? null,
          attributeProvenance: existingProv,
          ...(finalPsychoList.length > 0 ? { psychographics: finalPsychoList } : {}),
          ...((existing.attributes.extensibleTraits || incomingUpdateExtensible)
            ? {
                extensibleTraits: {
                  ...(existing.attributes.extensibleTraits || {}),
                  ...(incomingUpdateExtensible || {}),
                },
              }
            : {}),
        },
        predictions: nextPredictions,
        events: [
          {
            id: incomingEventId || ('evt_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5)),
            eventType,
            timestamp: nowIso,
            channel: sourceChannel,
            schemaId,
            identifiers: { email, cookieId, crmId, phone, deviceToken },
            payload: raw
          },
          ...existing.events
        ].slice(0, 100)
      };

      this.profiles = this.profiles.map(p => p.id === targetProfile.id ? targetProfile : p);
    } else {
      isNew = true;
      const newId = 'prof_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6);
      const newIdentities: IdentityNode[] = [];

      if (email) newIdentities.push({ id: 'id_' + Math.random().toString(36).substring(2, 8), type: 'email', value: email, firstSeen: nowIso, lastSeen: nowIso, source: sourceChannel, isPrimary: true });
      if (cookieId) newIdentities.push({ id: 'id_' + Math.random().toString(36).substring(2, 8), type: 'cookie', value: cookieId, firstSeen: nowIso, lastSeen: nowIso, source: sourceChannel });
      if (phone) newIdentities.push({ id: 'id_' + Math.random().toString(36).substring(2, 8), type: 'phone', value: phone, firstSeen: nowIso, lastSeen: nowIso, source: sourceChannel });
      if (crmId) newIdentities.push({ id: 'id_' + Math.random().toString(36).substring(2, 8), type: 'crmId', value: crmId, firstSeen: nowIso, lastSeen: nowIso, source: sourceChannel });

      const initialSpend = eventType === 'Purchase' ? (Number(raw.order_total || raw.total_amount || raw.orderTotal || raw.amount || raw.totalSpend || 0) || 0) : 0;
      const activeCartValue = eventType === 'Purchase' ? 0 : Number(raw.cart_total ?? raw.cartTotal ?? raw.cart_value ?? (eventType === 'AddToCart' ? (raw.unit_price || raw.price || 0) : 0));
      const cartItemsCount = eventType === 'Purchase' ? 0 : Number(raw.cart_items_count ?? raw.cartItemsCount ?? raw.abandoned_items ?? (eventType === 'AddToCart' ? (raw.quantity || 1) : 0));

      const formattedEmailName = email
        ? email
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\d+/g, '')
            .trim()
            .replace(/\b\w/g, (ch: string) => ch.toUpperCase())
        : '';

      const resolvedNewName =
        raw.fullName ||
        (raw.firstName ? `${raw.firstName} ${raw.lastName || ''}`.trim() : (formattedEmailName || `Visitor (${cookieId ? cookieId.slice(-4) : 'Web'})`));

      const availableAvatar = (email || raw.fullName || raw.firstName)
        ? getDeterministicAvatarForPerson(resolvedNewName)
        : undefined;

      const explicitNewTier = (raw.customer_tier || raw.customerTier) && ['Bronze', 'Silver', 'Gold', 'Platinum', 'VIP'].includes(String(raw.customer_tier || raw.customerTier))
        ? ((raw.customer_tier || raw.customerTier) as CustomerProfile['attributes']['customerTier'])
        : undefined;

      const incomingNewExtensible =
        raw.extensible_traits && typeof raw.extensible_traits === 'object' && !Array.isArray(raw.extensible_traits)
          ? raw.extensible_traits
          : undefined;

      const sourceRank = getSourceTrustRank(sourceChannel);
      const newProv: NonNullable<CustomerProfile['attributes']['attributeProvenance']> = {};
      if (validation.profile.attributes.date_of_birth) {
        newProv.dateOfBirth = { source: sourceChannel, updatedAt: nowIso, trustRank: sourceRank };
      }
      if (validation.profile.attributes.gender) {
        newProv.gender = { source: sourceChannel, updatedAt: nowIso, trustRank: sourceRank };
      }
      if (validation.profile.attributes.loyalty_tier) {
        newProv.loyaltyTier = { source: sourceChannel, updatedAt: nowIso, trustRank: sourceRank };
      }
      if (raw.city) newProv.city = { source: sourceChannel, updatedAt: nowIso, trustRank: sourceRank };

      const newPsycho: PsychographicTrait[] = validation.psychographicsExtracted.map((inp, idx) => ({
        id: `psy_${Date.now().toString(36)}_${idx}`,
        traitKey: inp.trait_key,
        category: inp.category,
        label: inp.label,
        value: inp.value,
        source: inp.source || sourceChannel,
        confidence: inp.confidence,
        purpose: inp.purpose,
        consentGranted: inp.consent_granted,
        updatedAt: inp.updated_at,
        expiresAt: inp.expires_at,
        status: !inp.consent_granted
          ? 'Unconsented'
          : Date.parse(inp.expires_at) <= Date.now()
          ? 'Expired'
          : 'Active',
      }));

      targetProfile = {
        id: newId,
        unifiedName: resolvedNewName,
        primaryEmail: email || 'anonymous@visitor.stream',
        primaryPhone: phone || undefined,
        avatarUrl: availableAvatar,
        createdAt: nowIso,
        lastActiveAt: nowIso,
        identities: newIdentities,
        identityLinks: [],
        attributes: {
          ...(raw.firstName ? { firstName: raw.firstName } : {}),
          ...(raw.lastName ? { lastName: raw.lastName } : {}),
          ...(raw.city ? { city: raw.city } : {}),
          ...(raw.country ? { country: raw.country } : {}),
          dateOfBirth: validation.profile.attributes.date_of_birth,
          gender: validation.profile.attributes.gender,
          loyaltyTier: validation.profile.attributes.loyalty_tier,
          attributeProvenance: newProv,
          ...(newPsycho.length > 0 ? { psychographics: newPsycho } : {}),
          customerTier: explicitNewTier || (initialSpend >= 2500 ? 'VIP' : initialSpend >= 1000 ? 'Platinum' : initialSpend >= 500 ? 'Gold' : 'Silver'),
          totalSpend: initialSpend,
          purchaseCount: eventType === 'Purchase' ? 1 : 0,
          loyaltyPoints: 100 + Math.floor(initialSpend),
          ...(raw.preferredCategory || raw.category ? { preferredCategory: raw.preferredCategory || raw.category } : {}),
          activeCartValue,
          cartItemsCount,
          abandonedCartCount: eventType === 'CartAbandoned' ? 1 : 0,
          lastAbandonedCartTotal: eventType === 'CartAbandoned' ? activeCartValue : 0,
          lastAbandonedItems: eventType === 'CartAbandoned' && Array.isArray(raw.items) ? raw.items.map((it: any) => it.name || it.sku).filter(Boolean) : undefined,
          ...(incomingNewExtensible ? { extensibleTraits: { ...incomingNewExtensible } } : {}),
        },
        consent: {
          gdprConsent: validation.profile.consent.gdpr_consent,
          ccpaOptOut: validation.profile.consent.ccpa_opt_out,
          marketingEmailConsent: validation.profile.consent.marketing_email_consent,
          thirdPartySharingConsent: validation.profile.consent.third_party_sharing_consent,
          sensitiveDataAllowed: false,
          lastUpdated: validation.profile.consent.consent_timestamp || nowIso,
          consentSource: validation.profile.consent.consent_source || sourceChannel
        },
        predictions: {
          churnRisk: eventType === 'CartAbandoned' ? 54 : 14,
          churnRiskBand: eventType === 'CartAbandoned' ? 'Medium' : 'Low',
          predictedLtv: Math.round(Math.max(1200, (initialSpend || activeCartValue || 500) * 2.2)),
          upsellPropensity: 78,
          brandLoyaltyScore: 85,
          nextBestAction: eventType === 'CartAbandoned' ? 'Send Instant Cart Recovery Incentive' : 'Deliver VIP Welcome Offer',
          nextBestOffer: eventType === 'CartAbandoned' ? '15% Off Abandoned Cart + Free Shipping' : '15% Off Next Purchase',
          calculatedAt: nowIso
        },
        events: [
          {
            id: incomingEventId || ('evt_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5)),
            eventType,
            timestamp: nowIso,
            channel: sourceChannel,
            schemaId,
            identifiers: { email, cookieId, crmId, phone, deviceToken },
            payload: raw
          }
        ],
        qualifyingAudienceIds: [],
        activeJourneys: []
      };

      this.profiles.unshift(targetProfile);
    }

    // Step 4: Real-Time Streaming Audience Evaluation
    const qualifiedAudienceNames: string[] = [];
    this.audiences = this.audiences.map(aud => {
      let isMatch = false;
      if (aud.id === 'aud_cart_abandoners') {
        const latestPurchase = targetProfile.events.find(e => e.eventType === 'Purchase');
        const latestCart = targetProfile.events.find(e => e.eventType === 'AddToCart' || e.eventType === 'CartAbandoned');
        isMatch = Boolean(
          latestCart &&
          (!latestPurchase || Date.parse(latestCart.timestamp) >= Date.parse(latestPurchase.timestamp))
        );
      } else if (aud.id === 'aud_vip_gold') {
        isMatch = (targetProfile.attributes.totalSpend || 0) >= 1000;
      } else if (aud.id === 'aud_tech_saas') {
        isMatch = Boolean(targetProfile.attributes.company || targetProfile.attributes.jobTitle);
      } else {
        isMatch = (targetProfile.attributes.totalSpend || 0) > 200;
      }

      if (isMatch) {
        qualifiedAudienceNames.push(aud.name);
        if (!targetProfile.qualifyingAudienceIds.includes(aud.id)) {
          targetProfile.qualifyingAudienceIds.push(aud.id);
        }
      } else {
        targetProfile.qualifyingAudienceIds = targetProfile.qualifyingAudienceIds.filter(id => id !== aud.id);
      }

      return {
        ...aud,
        qualifyingProfileCount: this.profiles.filter(p => p.qualifyingAudienceIds.includes(aud.id)).length,
        targetableProfileCount: this.profiles.filter(p => p.qualifyingAudienceIds.includes(aud.id) && p.consent.marketingEmailConsent).length,
        lastCalculated: nowIso
      };
    });

    // Step 5: Real-Time Egress / Automatic Outbound Webhook Dispatching
    let egressCount = 0;
    if (qualifiedAudienceNames.length > 0) {
      const activeDest = this.destinations.filter(d => d.status === 'Connected');
      activeDest.forEach(dest => {
        egressCount++;

        // Automated background HTTP dispatch if an endpoint URL is configured
        if (dest.endpoint && (dest.endpoint.startsWith('http://') || dest.endpoint.startsWith('https://'))) {
          this.dispatchBackgroundWebhook(dest, targetProfile, qualifiedAudienceNames, nowIso);
        } else {
          const syncLog: DestinationSyncLog = {
            id: 'sync_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6),
            timestamp: nowIso,
            destinationId: dest.id,
            destinationName: dest.name,
            audienceId: targetProfile.qualifyingAudienceIds[0] || 'aud_active',
            audienceName: qualifiedAudienceNames[0] || 'Real-Time Segment',
            profilesAttempted: 1,
            profilesSynced: 1,
            profilesBlockedPrivacy: 0,
            sensitiveFieldsRedacted: 0,
            status: 'Success',
            details: [
              `Egress dispatched via ${dest.name} for profile ${targetProfile.id}`,
              `Qualified Audiences: ${qualifiedAudienceNames.join(', ')}`,
              `Deterministic Match: ${matchedIdentifiers.join(' & ')}`
            ]
          };
          this.syncLogs.unshift(syncLog);
          this.broadcast({ type: 'egress:dispatched', log: syncLog });
        }
      });
    }

    // Step 6: Log stream event, record dedup key, and route across Kafka topics
    const resolvedEventId = incomingEventId || ('stream_evt_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6));
    if (incomingEventId) {
      this.recentEventIds.set(incomingEventId, { timestampMs: Date.now(), profileId: targetProfile.id });
    }
    if (validation.dedupKey) {
      this.recentDedupKeys.set(validation.dedupKey, { timestampMs: Date.now(), profileId: targetProfile.id });
    }

    try {
      kafkaBroker.produce(
        'cdp.raw.events',
        [{ key: validation.userKey || targetProfile.id, value: validation.event }],
        sourceChannel
      );
      if (['QuizCompleted', 'PreferenceUpdated', 'ProductView', 'AddToCart', 'Purchase', 'Search'].includes(eventType)) {
        kafkaBroker.produce(
          'cdp.behavioral.events',
          [
            {
              key: validation.userKey || targetProfile.id,
              value: { ...validation.event, preferred_category: targetProfile.attributes.preferredCategory },
            },
          ],
          sourceChannel
        );
      }
      if ((targetProfile.attributes.psychographics || []).length > 0) {
        kafkaBroker.produce(
          'cdp.profile.enrichment',
          [
            {
              key: validation.userKey || targetProfile.id,
              value: {
                schema_version: validation.schemaVersion,
                user_key: validation.userKey,
                profile_id: targetProfile.id,
                psychographics: targetProfile.attributes.psychographics,
              },
            },
          ],
          sourceChannel
        );
      }
      if (validation.event.pact_id) {
        kafkaBroker.produce(
          'pact.outcomes.tracked',
          [{ key: validation.event.pact_id, value: validation.event }],
          sourceChannel
        );
      }
    } catch {
      // non-fatal broker telemetry
    }

    const newStreamEvent: CDPEvent = {
      id: resolvedEventId,
      eventType,
      timestamp: nowIso,
      channel: sourceChannel,
      schemaId,
      identifiers: { email, cookieId, crmId, phone, deviceToken },
      payload: raw,
      stitchingLog: {
        matchedProfileId: targetProfile.id,
        stitchingKey: email || cookieId || 'anon',
        isMerged
      }
    };
    this.streamEvents.push(newStreamEvent);
    if (this.streamEvents.length > 100) this.streamEvents.shift();

    const latencyMs = Number((performance.now() - startTime).toFixed(2));

    // Persist mutated state to disk
    this.persistToDisk();

    // Stream event & unified profile into Databricks Unity Catalog Delta Lakehouse
    const databricksStatus = databricksService.recordEvent(newStreamEvent, targetProfile);
    const dbxLatency = databricksStatus.recentSyncLogs[0]?.latencyMs ?? 1.4;

    // Broadcast compact profile frame (capped events slice) to keep WebSocket delivery instant
    const compactProfile: CustomerProfile = {
      ...targetProfile,
      events: targetProfile.events.slice(0, 25)
    };

    this.broadcast({
      type: 'stream:event',
      event: newStreamEvent,
      profile: compactProfile,
      isMerged,
      isNew,
      latencyMs,
      metrics: this.getMetrics(),
      goldenHealth: this.getGoldenHealth(),
      pactOutcomes: this.getPactOutcomesSnapshot(),
      pactSettlements: this.getPactSettlementsSnapshot(),
      databricks: databricksStatus
    });

    return {
      success: true,
      deduplicated: false,
      eventId: resolvedEventId,
      profileId: targetProfile.id,
      isNew,
      isMerged,
      latencyMs,
      message: isMerged ? `Identity Collision Resolved: 2 profiles merged into ${targetProfile.id}` : (isNew ? `New unified profile created: ${targetProfile.id}` : `Profile ${targetProfile.id} updated`),
      matchedIdentifiers,
      schemaVersion: validation.schemaVersion,
      userKey: validation.userKey,
      consentVerified: validation.event.consent_verified,
      goldenEvent: validation.event,
      audiencesQualified: qualifiedAudienceNames,
      egressDispatched: egressCount,
      databricksSynced: true,
      databricksLatencyMs: dbxLatency
    };
  }

  /**
   * Real-Time Outbound Webhook Test Dispatcher
   */
  public async testDestinationWebhook(
    url: string,
    samplePayload: Record<string, any>
  ): Promise<{
    success: boolean;
    statusCode: number;
    roundtripMs: number;
    responseHeaders: Record<string, string>;
    responseSnippet: string;
    signature: string;
  }> {
    const start = performance.now();
    const payloadStr = JSON.stringify(samplePayload);
    const signature = crypto.createHmac('sha256', 'xlr8_prod_hmac_secret_key').update(payloadStr).digest('hex');

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'XLR8-Realtime-CDP-Egress/1.4',
          'X-XLR8-Signature-256': signature,
          'X-XLR8-Event-Type': 'SegmentQualification',
          'X-XLR8-Timestamp': new Date().toISOString()
        },
        body: payloadStr,
        signal: AbortSignal.timeout(6000)
      });

      const roundtripMs = Number((performance.now() - start).toFixed(2));
      const text = await response.text();

      const headersObj: Record<string, string> = {};
      response.headers.forEach((val, key) => {
        headersObj[key] = val;
      });

      return {
        success: response.ok,
        statusCode: response.status,
        roundtripMs,
        responseHeaders: headersObj,
        responseSnippet: text.substring(0, 300) || '(Empty Response Body)',
        signature
      };
    } catch (err: any) {
      const roundtripMs = Number((performance.now() - start).toFixed(2));
      return {
        success: false,
        statusCode: 0,
        roundtripMs,
        responseHeaders: {},
        responseSnippet: `Connection Failed: ${err?.message || String(err)}`,
        signature
      };
    }
  }
}

export const cdpEngine = new RealTimeCDPEngine();
