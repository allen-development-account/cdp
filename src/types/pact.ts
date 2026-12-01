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
}
