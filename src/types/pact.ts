export type PactSourceType =
  | 'Store App'
  | 'Loyalty Program'
  | 'Property & Home Records'
  | 'Web & App Signals'
  | 'Retail Card Feed';

export type PactConsentStatus = 'Verified' | 'Passed' | 'Needs Review';

export type PactPricingModel = 'Flat Fee' | 'CPM';

export type PactPackCategory =
  | 'Shoppers & Retail'
  | 'Home & Movers'
  | 'Loyalty & High-Spend'
  | 'Travel & Dining'
  | 'Tech & Electronics';

export type PactReturnStatus = 'Worth It' | 'Watch Cost' | 'Low Return';

export type PactOutcomeType =
  | 'Reach Guarantee'
  | 'Action Guarantee'
  | 'Conversion Guarantee';

export type PactAttainmentStatus = 'On Track' | 'Needs Attention' | 'At Risk';

export interface PactAuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  event: string;
  detail: string;
}

export interface PactMakeGoodEntry {
  id: string;
  date: string;
  trigger: string;
  shortfallUnits: number;
  creditRateUsd: number;
  creditIssuedUsd: number;
  status: 'Protected' | 'Auto-Credited' | 'Pending Review';
}

export interface PactSupplier {
  id: string;
  name: string;
  sourceType: PactSourceType;
  rawRecordsIn: number;
  consentCheck: PactConsentStatus;
  consentNote: string;
  cleanRecordsReady: number;
  revenueSharePct: number;
  addedAt: string;
}

export interface PactAudiencePack {
  id: string;
  name: string;
  category: PactPackCategory;
  description: string;
  supplierIds: string[];
  supplierNames: string[];
  audienceCount: number;
  pricingModel: PactPricingModel;
  price: number; // Flat dollar amount if 'Flat Fee', or dollar per 1,000 ads if 'CPM'
  privacyStatus: 'Consent Verified · Privacy-Safe';
  createdAt: string;
  psychographicTags?: string[];
  requiresDateOfBirth?: boolean;
}

export interface PactCampaignRecord {
  id: string;
  campaignName: string;
  packId: string;
  packName: string;
  pricingModel: PactPricingModel;
  totalBudget: number;
  dataCostPaid: number;
  supplierSharePct: number;
  adMiddlemanFeePct: number;
  workingMediaSpend: number;
  conversionsCount: number;
  salesRevenue: number;
  deliveredToCdp: boolean;
  launchedAt: string;
  // Outcome-Guaranteed Data PACT fields
  buyerCompany?: string;
  outcomeType?: PactOutcomeType;
  targetVolume?: number;
  actualVolume?: number;
  unitLabel?: string;
  durationDays?: number;
  daysRemaining?: number;
  attainmentStatus?: PactAttainmentStatus;
  statusReason?: string;
  makeGoodRateUsd?: number;
  makeGoodCreditUsd?: number;
  attributionWindow?: string;
  holdoutPct?: number;
  destination?: string;
  conversionSignal?: string;
  freshnessLabel?: string;
  consentPassRatePct?: number;
  eligibleProfilesActivated?: number;
  guaranteeClause?: string;
  auditEvents?: PactAuditEvent[];
  makeGoodLedger?: PactMakeGoodEntry[];
  // Attribution window & PACT eligibility visibility
  attributionState?: 'Provisional' | 'Finalized';
  windowClosesAt?: string;
  finalizedAt?: string;
  lateEventsCount?: number;
  psychographicTags?: string[];
  requiresDateOfBirth?: boolean;
  excludedCount?: number;
  excludedBreakdown?: Array<{ reason: string; count: number }>;
}


