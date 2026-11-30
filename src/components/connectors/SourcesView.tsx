import React, { useState, useMemo } from 'react';
import { useCDP } from '../../context/CDPContext';
import { PageBackButton } from '../common/PageBackButton';
import { IngestionSource } from '../../types/cdp';
import { SAMPLE_PRESET_PAYLOADS } from '../../data/seedData';
import { BrandIcon } from './BrandLogos';
import {
  Search,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Plus,
  Play,
  Copy,
  Check,
  Server,
  Key,
  ShieldCheck,
  ExternalLink,
  Code,
  Activity,
  Terminal,
  Clock,
  Settings,
  RefreshCw,
  Cpu,
  Layers,
  MoreHorizontal,
  ChevronRight,
  Database,
  Lock,
  Network,
  Handshake,
  ShoppingBag,
  MousePointerClick,
  Sparkles,
  ChevronDown
} from 'lucide-react';

interface CatalogSourceCard {
  id: string;
  name: string;
  brandKey: string;
  category: string;
  type: 'Streaming' | 'Batch' | 'Webhook';
  status: 'Available' | 'Connected' | 'Beta';
  actionType: 'Set up' | 'Add data';
  isBeta?: boolean;
  description: string;
  defaultEndpoint: string;
  defaultSchema: string;
  vertical?: string;
  pactMode?: string;
  purchaseSignals?: string;
  behaviorSignals?: string;
  interestSignals?: string;
}

const CATALOG_ITEMS: CatalogSourceCard[] = [
  // XLR8 applications
  {
    id: 'xpr_analytics',
    name: 'XLR8 Analytics',
    brandKey: 'xpr',
    category: 'XLR8 applications',
    type: 'Streaming',
    status: 'Connected',
    actionType: 'Set up',
    description: 'Bi-directional telemetry feeding web hits, visits, and visitor classifications into XDM.',
    defaultEndpoint: 'https://edge.xprplatform.io/analytics/v2/stream',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'xpr_audience_manager',
    name: 'XLR8 Audience Manager',
    brandKey: 'xpr',
    category: 'XLR8 applications',
    type: 'Streaming',
    status: 'Connected',
    actionType: 'Set up',
    description: '3rd party DMP cookie sync, segment trait qualifications, and device graphs.',
    defaultEndpoint: 'https://edge.xprplatform.io/dmp/v1/sync',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'xpr_campaign_mgr',
    name: 'XLR8 Campaign Manager',
    brandKey: 'xpr',
    category: 'XLR8 applications',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Add data',
    description: 'Email delivery tracking, opens, clicks, unsubscribes, and message interaction events.',
    defaultEndpoint: 'https://edge.xprplatform.io/campaign/v1/deliveries',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'xpr_data_collection',
    name: 'XLR8 Data Collection',
    brandKey: 'xpr',
    category: 'XLR8 applications',
    type: 'Streaming',
    status: 'Connected',
    actionType: 'Add data',
    description: 'Tag management containers, client-side extensions, and Edge Network streaming.',
    defaultEndpoint: 'https://edge.xprplatform.io/ee/v1/interact?configId=xpr_prod_771',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'customer_attributes',
    name: 'Customer Attributes',
    brandKey: 'customer_attributes',
    category: 'XLR8 applications',
    type: 'Batch',
    status: 'Available',
    actionType: 'Add data',
    description: 'Enterprise offline attribute bulk sync mapping CRM IDs to online cookies.',
    defaultEndpoint: 'sftp://upload.xprplatform.io/attributes/daily/',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'marketo_engage',
    name: 'Marketo Engage',
    brandKey: 'marketo',
    category: 'XLR8 applications',
    type: 'Streaming',
    status: 'Connected',
    actionType: 'Add data',
    description: 'B2B lead scores, opportunity stages, marketing activities, and form fills.',
    defaultEndpoint: 'https://app-sj01.marketo.com/rest/v1/leads/sync',
    defaultSchema: 'xdm_b2b_account'
  },

  // Advertising
  {
    id: 'fb_insights',
    name: 'Facebook Insights',
    brandKey: 'facebook',
    category: 'Advertising',
    type: 'Streaming',
    status: 'Beta',
    actionType: 'Add data',
    isBeta: true,
    description: 'Campaign reach, impression logs, social engagement metrics, and ad spend aggregation.',
    defaultEndpoint: 'https://graph.facebook.com/v19.0/act_insights/stream',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'google_ads_beta',
    name: 'Google Ads',
    brandKey: 'google_ads',
    category: 'Advertising',
    type: 'Streaming',
    status: 'Beta',
    actionType: 'Add data',
    isBeta: true,
    description: 'Enhanced conversion adjustments, gclid click attribution, and search campaign performance.',
    defaultEndpoint: 'https://googleads.googleapis.com/v16/customers/stream',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'google_ads',
    name: 'Google Ads',
    brandKey: 'google_ads',
    category: 'Advertising',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Standard Search, Shopping, YouTube, and Display performance dataflow sync.',
    defaultEndpoint: 'https://googleads.googleapis.com/v16/customers/reporting',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'linkedin_ads_beta',
    name: 'Linkedin Ads',
    brandKey: 'linkedin_ads',
    category: 'Advertising',
    type: 'Batch',
    status: 'Beta',
    actionType: 'Set up',
    isBeta: true,
    description: 'B2B sponsored content conversion tracking, account demographic breakdowns, and click events.',
    defaultEndpoint: 'https://api.linkedin.com/rest/adAnalyticsV2',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'meta_ads',
    name: 'Meta Ads',
    brandKey: 'meta_ads',
    category: 'Advertising',
    type: 'Streaming',
    status: 'Connected',
    actionType: 'Set up',
    description: 'Meta Ads Manager telemetry, aggregate event measurement, and Instagram story campaign metrics.',
    defaultEndpoint: 'https://graph.facebook.com/v19.0/act_meta/reporting',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'pinterest_ads_beta',
    name: 'Pinterest Ads',
    brandKey: 'pinterest_ads',
    category: 'Advertising',
    type: 'Streaming',
    status: 'Beta',
    actionType: 'Set up',
    isBeta: true,
    description: 'Promoted Pins engagement, catalog shopping event attributions, and save signals.',
    defaultEndpoint: 'https://api.pinterest.com/v5/ad_accounts/analytics',
    defaultSchema: 'xdm_experience_event'
  },

  // Analytics
  {
    id: 'ga4',
    name: 'Google Analytics 4',
    brandKey: 'google',
    category: 'Analytics',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Real-time GA4 Measurement Protocol streaming for cross-device web and app telemetry.',
    defaultEndpoint: 'https://www.google-analytics.com/mp/collect',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'mixpanel',
    name: 'Mixpanel',
    brandKey: 'doubleclick',
    category: 'Analytics',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Add data',
    description: 'Product behavioral telemetry, user cohort properties, and funnel conversion milestones.',
    defaultEndpoint: 'https://api.mixpanel.com/track',
    defaultSchema: 'xdm_experience_event'
  },

  // Cloud storage
  {
    id: 'aws_s3',
    name: 'Amazon S3',
    brandKey: 'amazon_s3',
    category: 'Cloud storage',
    type: 'Batch',
    status: 'Available',
    actionType: 'Set up',
    description: 'Automated ingestion of parquet, JSON, and CSV files via AWS S3 bucket event notifications.',
    defaultEndpoint: 's3://xpr-enterprise-cdp-datalake/inbound/',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'azure_blob',
    name: 'Azure Blob Storage',
    brandKey: 'xpr',
    category: 'Cloud storage',
    type: 'Batch',
    status: 'Available',
    actionType: 'Set up',
    description: 'Secure Azure Blob container polling with Event Grid blob-created webhook triggers.',
    defaultEndpoint: 'https://xprcdp.blob.core.windows.net/ingest/',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'google_cloud_storage',
    name: 'Google Cloud Storage',
    brandKey: 'google',
    category: 'Cloud storage',
    type: 'Batch',
    status: 'Available',
    actionType: 'Set up',
    description: 'Scheduled and Pub/Sub-triggered ingestion of CSV, Parquet, and NDJSON objects from GCS.',
    defaultEndpoint: 'gs://xlr8-cdp-landing/inbound/',
    defaultSchema: 'xdm_experience_event'
  },

  // Consent & Preferences
  {
    id: 'onetrust_consent',
    name: 'OneTrust Consent',
    brandKey: 'xpr',
    category: 'Consent & Preferences',
    type: 'Webhook',
    status: 'Available',
    actionType: 'Set up',
    description: 'Real-time GDPR, CCPA, and preference center opt-in/opt-out webhook synchronization.',
    defaultEndpoint: 'https://api.onetrust.com/v2/consent-receipts/webhook',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'cookiebot_cmp',
    name: 'Cookiebot CMP',
    brandKey: 'xpr',
    category: 'Consent & Preferences',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Ingest regional cookie consent state signals directly into DULE profile governance flags.',
    defaultEndpoint: 'https://consent.cookiebot.com/api/v1/stream',
    defaultSchema: 'xdm_individual_profile'
  },

  // Databases
  {
    id: 'snowflake_src',
    name: 'Snowflake',
    brandKey: 'snowflake',
    category: 'Databases',
    type: 'Batch',
    status: 'Available',
    actionType: 'Set up',
    description: 'Snowflake Snowpipe automated stream or scheduled federated zero-copy table synchronization.',
    defaultEndpoint: 'snowflake://xy12345.us-east-1.snowflakecomputing.com/CDP_DB',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'bigquery_src',
    name: 'Google BigQuery',
    brandKey: 'google',
    category: 'Databases',
    type: 'Batch',
    status: 'Available',
    actionType: 'Set up',
    description: 'High-throughput Storage Read API extraction and zero-copy dataset mirroring.',
    defaultEndpoint: 'bigquery://enterprise-analytics/cdp_warehouse',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'postgres_cdc',
    name: 'PostgreSQL CDC',
    brandKey: 'xpr',
    category: 'Databases',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Logical replication Change Data Capture stream for operational customer tables.',
    defaultEndpoint: 'postgres://db-prod.internal:5432/customers_cdc',
    defaultSchema: 'xdm_individual_profile'
  },

  // CRM
  {
    id: 'salesforce_crm',
    name: 'Salesforce CRM',
    brandKey: 'salesforce',
    category: 'CRM',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Change Data Capture (CDC) streaming for Contacts, Leads, Accounts, and Opportunities.',
    defaultEndpoint: 'https://enterprise.my.salesforce.com/services/data/v59.0/sobjects',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'hubspot_crm',
    name: 'HubSpot CRM',
    brandKey: 'marketo',
    category: 'CRM',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Real-time webhooks for CRM contact lifecycle stages, deals, and company properties.',
    defaultEndpoint: 'https://api.hubapi.com/crm/v3/objects/contacts',
    defaultSchema: 'xdm_individual_profile'
  },

  // Customer success
  {
    id: 'zendesk_support',
    name: 'Zendesk Support',
    brandKey: 'salesforce',
    category: 'Customer success',
    type: 'Webhook',
    status: 'Available',
    actionType: 'Set up',
    description: 'Stream customer support tickets, CSAT scores, and escalation events to update churn risk.',
    defaultEndpoint: 'https://enterprise.zendesk.com/api/v2/tickets/events',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'intercom_cs',
    name: 'Intercom',
    brandKey: 'xpr',
    category: 'Customer success',
    type: 'Webhook',
    status: 'Available',
    actionType: 'Set up',
    description: 'In-app messenger conversations, onboarding checklists, and customer health webhooks.',
    defaultEndpoint: 'https://api.intercom.io/webhooks/events',
    defaultSchema: 'xdm_experience_event'
  },

  // Data & Identity Partners
  {
    id: 'liveramp_identity',
    name: 'LiveRamp IdentityLink',
    brandKey: 'xpr',
    category: 'Data & Identity Partners',
    type: 'Batch',
    status: 'Available',
    actionType: 'Set up',
    description: 'Deterministic RampID identity resolution and authenticated traffic enrichment.',
    defaultEndpoint: 'https://api.liveramp.com/identity/v2/resolve',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'experian_tapestry',
    name: 'Experian Demographic Sync',
    brandKey: 'customer_attributes',
    category: 'Data & Identity Partners',
    type: 'Batch',
    status: 'Available',
    actionType: 'Add data',
    description: 'Privacy-safe household & regional demographic enrichment mapped to XDM profile traits.',
    defaultEndpoint: 'sftp://exchange.experian.com/inbound/tapestry/',
    defaultSchema: 'xdm_individual_profile'
  },

  // Data sharing
  {
    id: 'snowflake_data_share',
    name: 'Snowflake Data Share',
    brandKey: 'snowflake',
    category: 'Data sharing',
    type: 'Batch',
    status: 'Available',
    actionType: 'Set up',
    description: 'Zero-copy cross-cloud data sharing from partner clean rooms and enterprise warehouses.',
    defaultEndpoint: 'snowflake://share.partner-org.us-east-1/CDP_SHARE',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'aws_data_exchange',
    name: 'AWS Data Exchange',
    brandKey: 'amazon_s3',
    category: 'Data sharing',
    type: 'Batch',
    status: 'Available',
    actionType: 'Add data',
    description: 'Ingest subscribed third-party datasets directly via AWS S3 Data Exchange revisions.',
    defaultEndpoint: 'https://dataexchange.us-east-1.amazonaws.com/v1/data-sets',
    defaultSchema: 'xdm_individual_profile'
  },

  // eCommerce
  {
    id: 'shopify_plus',
    name: 'Shopify Plus',
    brandKey: 'shopify',
    category: 'eCommerce',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Add data',
    description: 'Instant webhooks for orders, carts, checkouts, customers, and fulfillment lifecycle.',
    defaultEndpoint: 'https://shopify-ingress.xprplatform.io/webhooks/orders',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'stripe_commerce',
    name: 'Magento / XLR8 Commerce',
    brandKey: 'shopify',
    category: 'eCommerce',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Real-time storefront cart abandonment, SKU views, and completed order telemetry.',
    defaultEndpoint: 'https://commerce.xprplatform.io/rest/V1/events',
    defaultSchema: 'xdm_experience_event'
  },

  // Local system
  {
    id: 'local_excel_csv',
    name: 'Excel & CSV Batch Upload',
    brandKey: 'customer_attributes',
    category: 'Local system',
    type: 'Batch',
    status: 'Available',
    actionType: 'Add data',
    description: 'Upload .xlsx or .csv customer sheets directly into XDM profiles and stitch identities live.',
    defaultEndpoint: 'local://upload/spreadsheet-importer',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'local_json_stream',
    name: 'Local JSON / NDJSON File',
    brandKey: 'xpr',
    category: 'Local system',
    type: 'Batch',
    status: 'Available',
    actionType: 'Add data',
    description: 'Ingest local NDJSON event archives with automatic schema conformance checks.',
    defaultEndpoint: 'local://upload/ndjson-batch',
    defaultSchema: 'xdm_experience_event'
  },

  // Loyalty
  {
    id: 'loyaltylion_src',
    name: 'LoyaltyLion',
    brandKey: 'shopify',
    category: 'Loyalty',
    type: 'Webhook',
    status: 'Available',
    actionType: 'Set up',
    description: 'Ingest customer tier upgrades, points balances, referrals, and reward redemptions.',
    defaultEndpoint: 'https://api.loyaltylion.com/v2/webhooks/events',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'talon_one_src',
    name: 'Talon.One Promotions',
    brandKey: 'xpr',
    category: 'Loyalty',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Real-time coupon redemptions, loyalty ledgers, and campaign qualification triggers.',
    defaultEndpoint: 'https://integration.talon.one/v1/events/stream',
    defaultSchema: 'xdm_experience_event'
  },

  // Marketing automation
  {
    id: 'braze_ingest',
    name: 'Braze Currents Stream',
    brandKey: 'braze',
    category: 'Marketing automation',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Real-time email sends, push opens, in-app clicks, and SMS engagement streams.',
    defaultEndpoint: 'https://currents.braze.com/v1/xpr-cdp-sink',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'klaviyo_ingest',
    name: 'Klaviyo Events Webhook',
    brandKey: 'klaviyo',
    category: 'Marketing automation',
    type: 'Webhook',
    status: 'Available',
    actionType: 'Set up',
    description: 'Sync subscriber campaign interactions, list subscriptions, and flow events.',
    defaultEndpoint: 'https://a.klaviyo.com/api/events/webhook',
    defaultSchema: 'xdm_experience_event'
  },

  // Payments
  {
    id: 'stripe_payments',
    name: 'Stripe Payments & Billing',
    brandKey: 'stripe',
    category: 'Payments',
    type: 'Webhook',
    status: 'Available',
    actionType: 'Set up',
    description: 'Capture charge.succeeded, invoice.paid, refund, and subscription lifecycle events live.',
    defaultEndpoint: 'https://api.stripe.com/v1/webhook_endpoints/cdp',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'adyen_checkout',
    name: 'Adyen Checkout Webhooks',
    brandKey: 'stripe',
    category: 'Payments',
    type: 'Webhook',
    status: 'Available',
    actionType: 'Set up',
    description: 'Global omnichannel POS and online payment authorization telemetry.',
    defaultEndpoint: 'https://checkout-live.adyen.com/v70/webhooks/cdp',
    defaultSchema: 'xdm_experience_event'
  },

  // Protocols
  {
    id: 'http_collector_api',
    name: 'HTTP Collector REST API',
    brandKey: 'xpr_web_sdk',
    category: 'Protocols',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Direct POST /api/v1/collect REST ingestion endpoint for any custom backend or microservice.',
    defaultEndpoint: '/api/v1/collect',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'generic_webhook_protocol',
    name: 'Generic JSON Webhook',
    brandKey: 'xpr',
    category: 'Protocols',
    type: 'Webhook',
    status: 'Available',
    actionType: 'Set up',
    description: 'HMAC-verified JSON webhook listener for custom third-party event producers.',
    defaultEndpoint: '/api/v1/collect?channel=Webhook',
    defaultSchema: 'xdm_experience_event'
  },

  // Streaming
  {
    id: 'xpr_web_sdk_src',
    name: 'XLR8 Platform Web SDK',
    brandKey: 'xpr_web_sdk',
    category: 'Streaming',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'Unified client-side JavaScript SDK sending streaming events directly to the XLR8 Edge Network.',
    defaultEndpoint: 'https://edge.xprplatform.io/ee/v1/interact?configId=xpr_prod_771',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'apache_kafka',
    name: 'Apache Kafka',
    brandKey: 'xpr',
    category: 'Streaming',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    description: 'High-throughput distributed streaming topics with mTLS and Avro schema registry integration.',
    defaultEndpoint: 'kafka://pkc-4r29z.us-east-2.aws.confluent.cloud:9092/topics/cdp.events',
    defaultSchema: 'xdm_experience_event'
  }
];

const PARTNERSHIP_PACT_BRANDS: CatalogSourceCard[] = [
  {
    id: 'pact_flipkart_india',
    name: 'Flipkart Commerce Pact',
    brandKey: 'flipkart',
    category: 'Partnerships',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    vertical: 'horizontal-marketplace.in',
    pactMode: 'Mutual Clean-Room Data Pact',
    description: 'Mutual data-sharing pact enriching unified profiles with electronics, home, and festive marketplace signals.',
    purchaseSignals: 'UPI/EMI orders, AOV, category basket spend',
    behaviorSignals: 'Wishlist velocity, Big Billion browsing, cart actions',
    interestSignals: 'Electronics, appliances & smart-home brand affinity',
    defaultEndpoint: 'https://cleanroom.flipkart.com/v2/cdp-pact/stream',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'pact_amazon_india',
    name: 'Amazon India Retail Exchange',
    brandKey: 'amazon_in',
    category: 'Partnerships',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    vertical: 'marketplace-prime.in',
    pactMode: 'Hashed Identity Clean-Room Pact',
    description: 'Privacy-safe SHA-256 identity pact sharing high-intent marketplace purchase cadence and search behavior signals.',
    purchaseSignals: 'Prime repeat cadence, Subscribe & Save basket',
    behaviorSignals: 'Product detail dwell time, search refinements',
    interestSignals: 'Cross-category lifestyle & tech tier propensity',
    defaultEndpoint: 'https://cleanroom.amazon.in/exchange/v1/pact-sync',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'pact_myntra_india',
    name: 'Myntra Fashion & Lifestyle',
    brandKey: 'myntra',
    category: 'Partnerships',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    vertical: 'fashion-lifestyle.in',
    pactMode: '1st-Party Clean-Room Alliance',
    description: 'Co-marketing audience pact uniting apparel purchase history, visual discovery behavior, and seasonal style taxonomy.',
    purchaseSignals: 'Brand spend, size/fit order history, D2C loyalty',
    behaviorSignals: 'Lookbook swipes, visual search, wishlist saves',
    interestSignals: 'Ethnic, streetwear, luxury & seasonal style affinity',
    defaultEndpoint: 'https://partners.myntra.com/cdp-pact/v1/events',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'pact_nykaa_india',
    name: 'Nykaa Beauty & Wellness',
    brandKey: 'nykaa',
    category: 'Partnerships',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    vertical: 'beauty-wellness.in',
    pactMode: 'Consent-Gated Partner Pact',
    description: 'Verified DPDP-compliant partner pact delivering replenishment cycles, beauty diagnostics, and skin-care intent.',
    purchaseSignals: 'Replenishment intervals, premium skincare basket',
    behaviorSignals: 'Shade finder usage, ingredient review depth',
    interestSignals: 'Clean beauty, luxury cosmetics & wellness affinity',
    defaultEndpoint: 'https://pact.nykaa.com/cleanroom/v1/signals',
    defaultSchema: 'xdm_individual_profile'
  },
  {
    id: 'pact_swiggy_instamart',
    name: 'Swiggy Instamart Pact',
    brandKey: 'swiggy_instamart',
    category: 'Partnerships',
    type: 'Streaming',
    status: 'Available',
    actionType: 'Set up',
    vertical: 'quick-commerce.in',
    pactMode: 'Real-Time Signal Exchange',
    description: 'High-frequency urban household pact surfacing hyperlocal purchase baskets, time-of-day behavior, and FMCG preferences.',
    purchaseSignals: '10-min basket frequency, UPI wallet order value',
    behaviorSignals: 'Late-night vs morning ordering, instant reorder loops',
    interestSignals: 'Gourmet snacks, personal care & organic FMCG intent',
    defaultEndpoint: 'https://cleanroom.swiggy.com/instamart/v1/pact',
    defaultSchema: 'xdm_experience_event'
  },
  {
    id: 'pact_tata_neu_ajio',
    name: 'Tata Neu & AJIO Ecosystem',
    brandKey: 'tata_neu',
    category: 'Partnerships',
    type: 'Batch',
    status: 'Available',
    actionType: 'Set up',
    vertical: 'omnichannel-retail.in',
    pactMode: 'Enterprise Zero-Copy Coalition',
    description: 'Cross-vertical retail coalition uniting store + online transactions, super-app engagement, and tiered loyalty affinity.',
    purchaseSignals: 'NeuCoin redemptions, Croma/AJIO omnichannel spend',
    behaviorSignals: 'Multi-vertical super-app traversal, store check-ins',
    interestSignals: 'Electronics, luxury retail & travel reward affinity',
    defaultEndpoint: 'snowflake://coalition.tata-ajio.in/CDP_PACT_SHARE',
    defaultSchema: 'xdm_individual_profile'
  }
];

const SOURCE_CATEGORIES = [
  'XLR8 applications',
  'Partnerships',
  'Advertising',
  'Analytics',
  'Cloud storage',
  'Consent & Preferences',
  'CRM',
  'Customer success',
  'Databases',
  'Data & Identity Partners',
  'Data sharing',
  'eCommerce',
  'Local system',
  'Loyalty',
  'Marketing automation',
  'Payments',
  'Protocols',
  'Streaming'
];

export const SourcesView: React.FC = () => {
  const {
    ingestionSources,
    schemas,
    systemMetrics,
    isDemoMode,
    ingestEvent,
    streamEcommerceEvent,
    addSource,
    addAuditLog,
    addTerminalLog,
    setActiveTab: setParentActiveTab
  } = useCDP();

  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'Catalog' | 'Dataflows' | 'Accounts' | 'Key pairs' | 'Private endpoints' | 'System view'>('Catalog');

  // Filter states
  const [sourceFilter, setSourceFilter] = useState<'all' | 'my'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('XLR8 applications');
  const [searchQuery, setSearchQuery] = useState('');

  // Simulator & Config Modals
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [selectedPresetIndex, setSelectedPresetIndex] = useState(0);
  const [customJsonPayload, setCustomJsonPayload] = useState(SAMPLE_PRESET_PAYLOADS[0]?.rawJson || '');
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationSuccessMsg, setSimulationSuccessMsg] = useState<string | null>(null);
  const [simulationErrorMsg, setSimulationErrorMsg] = useState<string | null>(null);

  // Setup / Add data Modal
  const [wizardOpen, setWizardOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<CatalogSourceCard | null>(null);
  const [sourceName, setSourceName] = useState('');
  const [sourceEndpoint, setSourceEndpoint] = useState('');
  const [sourceSchemaId, setSourceSchemaId] = useState('xdm_experience_event');
  const [wizardStep, setWizardStep] = useState(1);
  const [isTestingStream, setIsTestingStream] = useState(false);
  const [streamTestResult, setStreamTestResult] = useState<string | null>(null);

  // Quick action popover
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedPactSignals, setExpandedPactSignals] = useState<Record<string, boolean>>({});

  // Multi-step Real-Time Brand Partnership Pact Wizard
  const [pactModalOpen, setPactModalOpen] = useState(false);
  const [pactStep, setPactStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedPactBrand, setSelectedPactBrand] = useState<CatalogSourceCard | null>(null);
  const [pactBrandName, setPactBrandName] = useState('');
  const [pactVertical, setPactVertical] = useState('commerce-partner.in');
  const [pactAgreementType, setPactAgreementType] = useState('Mutual Clean-Room Data Pact');
  const [pactEndpoint, setPactEndpoint] = useState('');
  const [pactSchemaId, setPactSchemaId] = useState('xdm_experience_event');
  const [includePurchaseData, setIncludePurchaseData] = useState(true);
  const [includeBehaviorData, setIncludeBehaviorData] = useState(true);
  const [includeInterestData, setIncludeInterestData] = useState(true);
  const [ingestInitialSignals, setIngestInitialSignals] = useState(true);
  const [isFormingPact, setIsFormingPact] = useState(false);
  const [pactFormationResult, setPactFormationResult] = useState<{
    brandName: string;
    latencyMs: number;
    profileId: string;
    signals: string;
    eventId?: string;
  } | null>(null);

  const safeSources = ingestionSources || [];

  const isCatalogCardConnected = (item: CatalogSourceCard) => {
    return safeSources.some(
      s =>
        s.id === item.id ||
        s.id === `src_${item.id}` ||
        s.name.toLowerCase() === item.name.toLowerCase() ||
        s.name.toLowerCase().includes(item.name.toLowerCase())
    );
  };

  // Filtered catalog cards
  const filteredCatalog = useMemo(() => {
    if (selectedCategory === 'Partnerships' && !searchQuery.trim()) {
      return [];
    }
    return CATALOG_ITEMS.filter(item => {
      // Search match
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesQuery = item.name.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query);
        if (!matchesQuery) return false;
      }

      // My sources toggle (derived dynamically from live connected ingestionSources)
      if (sourceFilter === 'my') {
        const connected = isCatalogCardConnected(item);
        if (!connected) return false;
        if (!searchQuery.trim() && selectedCategory) {
          return item.category === selectedCategory;
        }
        return true;
      }

      // If category selected and no search query active, match category
      if (!searchQuery.trim() && selectedCategory) {
        return item.category === selectedCategory;
      }

      return true;
    });
  }, [searchQuery, sourceFilter, selectedCategory, safeSources]);

  // Filtered India E-Commerce Brand Partnerships (presets + custom brought-in pacts)
  const filteredPartnerships = useMemo(() => {
    const customPacts: CatalogSourceCard[] = safeSources
      .filter(
        s =>
          s.id.startsWith('src_pact_') &&
          !PARTNERSHIP_PACT_BRANDS.some(p => s.id === `src_${p.id}` || p.name.toLowerCase() === s.name.toLowerCase())
      )
      .map(s => ({
        id: s.id,
        name: s.name,
        brandKey: s.icon || 'brand_pact',
        category: 'Partnerships',
        type: s.type,
        status: 'Connected',
        actionType: 'Add data',
        vertical: 'Custom E-Commerce Partner · India',
        pactMode: s.authMethod || 'Mutual Clean-Room Data Pact',
        description: s.description,
        purchaseSignals: 'Marketplace order basket, frequency & spend value',
        behaviorSignals: 'Search, wishlist & cart telemetry signals',
        interestSignals: 'Category propensity & brand affinity profile',
        defaultEndpoint: s.dataFlowUrl || 'https://cleanroom.partner-india.in/v1/cdp-pact/stream',
        defaultSchema: s.targetSchemaId || 'xdm_experience_event'
      }));

    const allPacts = [...customPacts, ...PARTNERSHIP_PACT_BRANDS];
    const query = searchQuery.trim().toLowerCase();
    return allPacts.filter(item => {
      if (sourceFilter === 'my' && !isCatalogCardConnected(item)) {
        return false;
      }
      if (query) {
        const haystack = [
          item.name,
          item.vertical,
          item.description,
          item.purchaseSignals,
          item.behaviorSignals,
          item.interestSignals,
          'india partnership pact ecommerce'
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      }
      return true;
    });
  }, [searchQuery, sourceFilter, safeSources]);

  // Group by category when viewing all or searching
  const groupedCategories = useMemo(() => {
    if (searchQuery.trim() || sourceFilter === 'my') {
      const groups: { [key: string]: CatalogSourceCard[] } = {};
      filteredCatalog.forEach(item => {
        if (!groups[item.category]) groups[item.category] = [];
        groups[item.category].push(item);
      });
      return groups;
    }
    if (selectedCategory === 'Partnerships') {
      return {};
    }
    return { [selectedCategory]: filteredCatalog };
  }, [filteredCatalog, searchQuery, sourceFilter, selectedCategory]);

  const handleOpenSetup = (item: CatalogSourceCard) => {
    if (item.id === 'local_excel_csv') {
      setParentActiveTab('create_dataset');
      setMenuOpenId(null);
      return;
    }
    setSelectedItem(item);
    setSourceName(item.name);
    setSourceEndpoint(item.defaultEndpoint);
    setSourceSchemaId(item.defaultSchema || schemas[0]?.id || 'xdm_experience_event');
    setWizardStep(1);
    setStreamTestResult(null);
    setWizardOpen(true);
    setMenuOpenId(null);
  };

  const handleTestConnection = () => {
    setIsTestingStream(true);
    setStreamTestResult(null);
    setTimeout(() => {
      setIsTestingStream(false);
      setStreamTestResult(`200 OK: Validated SSL handshake and protocol mapping with target schema. Stream throughput test passed (2.8ms latency).`);
    }, 500);
  };

  const mapCatalogCategoryToIngestionCategory = (cat: string): IngestionSource['category'] => {
    if (cat === 'CRM' || cat === 'Customer success' || cat === 'Marketing automation') return 'Enterprise CRM';
    if (cat === 'Databases' || cat === 'Cloud storage' || cat === 'Data sharing') return 'Data Warehouses';
    if (cat === 'eCommerce' || cat === 'Payments' || cat === 'Loyalty') return 'Commerce & Retail';
    if (cat === 'Streaming' || cat === 'Protocols') return 'Event Streams';
    return 'Web & Mobile';
  };

  const handleSaveConnection = () => {
    if (!selectedItem) return;
    const trimmedName = sourceName.trim() || selectedItem.name;
    const targetSchema = schemas.find(s => s.id === sourceSchemaId);

    const newSource: IngestionSource = {
      id: `src_${selectedItem.id}_${Date.now().toString(36)}`,
      name: trimmedName,
      type: selectedItem.type,
      status: 'Healthy',
      ratePerSec: selectedItem.type === 'Streaming' ? 12 : 0,
      todayEventCount: 0,
      latencyMs: selectedItem.type === 'Streaming' ? 18 : 120,
      description: selectedItem.description,
      icon: selectedItem.brandKey,
      category: mapCatalogCategoryToIngestionCategory(selectedItem.category),
      targetSchemaId: sourceSchemaId,
      targetSchemaName: targetSchema?.name || 'XDM Experience Event',
      authMethod: selectedItem.type === 'Batch' ? 'Service Role' : 'OAuth 2.0 Bearer',
      lastEventReceived: new Date().toISOString(),
      errorRatePercent: 0,
      dataFlowUrl: sourceEndpoint.trim() || selectedItem.defaultEndpoint,
    };

    addSource(newSource);

    addAuditLog({
      userId: 'usr_admin_session@xlr8.cdp',
      userName: 'Platform Admin',
      userRole: 'Super Admin',
      category: 'Data Ingestion & Streaming',
      action: 'Configured Inbound Source Connector',
      targetEntity: `Source: ${trimmedName}`,
      status: 'SUCCESS',
      ipAddress: '10.24.0.1',
      client: 'XLR8 Platform Source Catalog',
      summary: `Activated inbound source dataflow for ${trimmedName} bound to schema ${targetSchema?.name || sourceSchemaId}.`,
      complianceFlags: ['SOC2 Ingestion Audit', 'TLS 1.3 Verified']
    });

    addTerminalLog('success', 'SOURCE_ACTIVATE', `Successfully activated source connection: "${trimmedName}"`);
    setWizardOpen(false);
    setActiveTab('Dataflows');
  };

  const handleOpenPactModal = (brand?: CatalogSourceCard) => {
    if (brand) {
      setSelectedPactBrand(brand);
      setPactBrandName(brand.name);
      setPactVertical(brand.vertical || 'commerce-partner.in');
      setPactAgreementType(brand.pactMode || 'Mutual Clean-Room Data Pact');
      setPactEndpoint(brand.defaultEndpoint);
      setPactSchemaId(brand.defaultSchema || schemas[0]?.id || 'xdm_experience_event');
    } else {
      setSelectedPactBrand(null);
      setPactBrandName('');
      setPactVertical('commerce-partner.in');
      setPactAgreementType('Mutual Clean-Room Data Pact');
      setPactEndpoint('https://cleanroom.partner-india.in/v1/cdp-pact/stream');
      setPactSchemaId(schemas[0]?.id || 'xdm_experience_event');
    }
    setIncludePurchaseData(true);
    setIncludeBehaviorData(true);
    setIncludeInterestData(true);
    setIngestInitialSignals(true);
    setIsFormingPact(false);
    setPactFormationResult(null);
    setPactStep(1);
    setPactModalOpen(true);
    setMenuOpenId(null);
  };

  const handleActivatePartnershipPact = async () => {
    const trimmedBrand = pactBrandName.trim() || 'E-Commerce Partner Pact';
    const targetSchema = schemas.find(s => s.id === pactSchemaId);
    const activeScopes = [
      includePurchaseData ? 'Purchase Data' : null,
      includeBehaviorData ? 'Behavior Data' : null,
      includeInterestData ? 'Interest Data' : null
    ].filter(Boolean) as string[];

    const scopeSummary = activeScopes.length > 0 ? activeScopes.join(', ') : 'Profile Metadata';

    setIsFormingPact(true);
    const startMs = performance.now();

    const newPactSource: IngestionSource = {
      id: selectedPactBrand ? `src_${selectedPactBrand.id}` : `src_pact_${Date.now().toString(36)}`,
      name: trimmedBrand,
      type: selectedPactBrand?.type || 'Streaming',
      status: 'Healthy',
      ratePerSec: 18,
      todayEventCount: ingestInitialSignals ? 1 : 0,
      latencyMs: 14,
      description: `${pactAgreementType} (${pactVertical}) · Signals: ${scopeSummary}.`,
      icon: selectedPactBrand?.brandKey || 'brand_pact',
      category: 'Commerce & Retail',
      targetSchemaId: pactSchemaId,
      targetSchemaName: targetSchema?.name || 'XDM Experience Event',
      authMethod: selectedPactBrand?.type === 'Batch' ? 'Service Role' : 'OAuth 2.0 Bearer',
      lastEventReceived: new Date().toISOString(),
      errorRatePercent: 0,
      dataFlowUrl: pactEndpoint.trim() || 'https://cleanroom.partner-india.in/v1/cdp-pact/stream'
    };

    addSource(newPactSource);

    let liveProfileId = 'prof_71z_5521';
    let liveLatencyMs = 0;
    let liveEventId: string | undefined;

    if (ingestInitialSignals) {
      const slug = trimmedBrand.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const eventPayload = {
        eventType: 'Purchase',
        customer_email: 'aarav.mehta@globalfin.co.uk',
        firstName: 'Aarav',
        lastName: 'Mehta',
        fullName: 'Aarav Mehta',
        city: 'Bengaluru',
        partner_pact_brand: trimmedBrand,
        partner_domain: pactVertical,
        pact_agreement_type: pactAgreementType,
        category: 'Electronics & Lifestyle',
        order_total: includePurchaseData ? 249.0 : 0,
        shared_signals: scopeSummary,
        purchase_signals: includePurchaseData ? (selectedPactBrand?.purchaseSignals || 'Marketplace order basket & UPI spend') : undefined,
        behavior_signals: includeBehaviorData ? (selectedPactBrand?.behaviorSignals || 'Category browsing, wishlist & cart events') : undefined,
        interest_signals: includeInterestData ? (selectedPactBrand?.interestSignals || 'Brand affinity & high-intent product interests') : undefined,
        partner_source_slug: slug
      };

      try {
        const ack = await streamEcommerceEvent({
          ...eventPayload,
          schemaId: pactSchemaId
        });
        if (ack?.profileId) liveProfileId = ack.profileId;
        if (typeof ack?.latencyMs === 'number') liveLatencyMs = ack.latencyMs;
        if (ack?.eventId) liveEventId = ack.eventId;
      } catch {
        const localRes = ingestEvent(eventPayload, 'Web SDK', pactSchemaId);
        if (localRes?.profileId) liveProfileId = localRes.profileId;
      }
    }

    if (!liveLatencyMs) {
      liveLatencyMs = Number(Math.max(2.1, performance.now() - startMs).toFixed(1));
    }

    addAuditLog({
      userId: 'usr_admin_session@xlr8.cdp',
      userName: 'Platform Admin',
      userRole: 'Super Admin',
      category: 'Partner Clean-Room Pact',
      action: 'Activated E-Commerce Brand Partnership Pact',
      targetEntity: `Partner: ${trimmedBrand}`,
      status: 'SUCCESS',
      ipAddress: '10.24.0.1',
      client: 'XLR8 Partner Exchange',
      summary: `Established ${pactAgreementType} with ${trimmedBrand} sharing ${scopeSummary}.`,
      complianceFlags: ['DPDP Act Consent Verified', 'SHA-256 Clean-Room Pact']
    });

    addTerminalLog('success', 'PARTNERSHIP_PACT', `Formed real-time brand pact with "${trimmedBrand}" (${scopeSummary})`);

    setIsFormingPact(false);
    setPactFormationResult({
      brandName: trimmedBrand,
      latencyMs: liveLatencyMs,
      profileId: liveProfileId,
      signals: scopeSummary,
      eventId: liveEventId
    });
    setPactStep(4);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSimulateSend = () => {
    setSimulationErrorMsg(null);
    setSimulationSuccessMsg(null);
    try {
      JSON.parse(customJsonPayload);
    } catch (err: any) {
      setSimulationErrorMsg(`Invalid JSON payload: ${err.message}`);
      return;
    }

    setIsSimulating(true);
    const chosenPreset = SAMPLE_PRESET_PAYLOADS[selectedPresetIndex];
    setTimeout(() => {
      const res = ingestEvent(
        customJsonPayload,
        (chosenPreset?.channel as any) || 'Web SDK',
        chosenPreset?.schemaId || 'xdm_individual_profile'
      );
      setIsSimulating(false);
      if (res && res.success === false) {
        setSimulationErrorMsg(res.message || 'Payload rejected by XDM validator and routed to Dead-Letter Queue.');
      } else {
        setSimulationSuccessMsg(`Successfully ingested into pipeline (${res?.message || '200 OK'}). Edge profile and identity graph updated.`);
        setTimeout(() => setSimulationSuccessMsg(null), 5000);
      }
    }, 250);
  };

  return (
    <div className="flex flex-col h-full bg-[#FFFFFF] text-[#2C2C2C] overflow-hidden select-none" id="sources-view-root">
      {/* Top Header */}
      <div className="px-8 pt-6 pb-0 border-b border-[#0E4DA4] bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white shrink-0">
        <div className="flex items-center justify-between pb-4">
          <div className="flex items-center space-x-3">
            <PageBackButton fallbackTab="hub_connections" fallbackLabel="Connections" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Sources</h1>
          </div>
          <div className="flex items-center space-x-2.5">
            <button
              onClick={() => setSimulatorOpen(true)}
              className="flex items-center space-x-1.5 bg-white hover:bg-[#F2F4F7] text-[#0D66D0] border border-white/25 font-semibold text-xs px-3.5 py-1.5 rounded-full shadow-2xs transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-[#1473E6]" />
              <span>Test Stream Ingestion</span>
            </button>
          </div>
        </div>

        {/* Horizontal Navigation Tabs */}
        <div className="flex items-center space-x-6 text-sm font-medium">
          {(['Catalog', 'Dataflows', 'Accounts', 'Key pairs', 'Private endpoints', 'System view'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-2.5 transition-all relative cursor-pointer ${
                activeTab === tab
                  ? 'text-white font-bold border-b-2 border-white'
                  : 'text-blue-100 hover:text-white border-b-2 border-transparent'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Main Body Area */}
      <div className="flex-1 overflow-hidden">
        {/* ================= CATALOG TAB (MATCHES IMAGE 1) ================= */}
        {activeTab === 'Catalog' && (
          <div className="flex h-full overflow-hidden">
            {/* Left Filter Sidebar */}
            <div className="w-56 border-r border-[#E1E5EA] bg-[#FFFFFF] p-5 overflow-y-auto shrink-0 flex flex-col justify-between">
              <div>
                {/* Radio: All sources vs My sources */}
                <div className="space-y-2.5 mb-6">
                  <label className="flex items-center space-x-2.5 cursor-pointer text-xs font-medium text-[#2C2C2C]">
                    <input
                      type="radio"
                      name="source_filter"
                      checked={sourceFilter === 'all'}
                      onChange={() => setSourceFilter('all')}
                      className="w-3.5 h-3.5 text-[#1473E6] focus:ring-[#1473E6]"
                    />
                    <span>All sources</span>
                  </label>

                  <label className="flex items-center space-x-2.5 cursor-pointer text-xs font-medium text-[#2C2C2C]">
                    <input
                      type="radio"
                      name="source_filter"
                      checked={sourceFilter === 'my'}
                      onChange={() => setSourceFilter('my')}
                      className="w-3.5 h-3.5 text-[#1473E6] focus:ring-[#1473E6]"
                    />
                    <span>My sources</span>
                  </label>
                </div>

                {/* Categories Header */}
                <div className="mb-2">
                  <span className="text-xs font-semibold text-[#1E2229]">Categories</span>
                </div>

                {/* Category List */}
                <div className="space-y-0.5">
                  {SOURCE_CATEGORIES.map(cat => {
                    const isSelected = selectedCategory === cat && !searchQuery;
                    return (
                      <button
                        key={cat}
                        onClick={() => {
                          setSelectedCategory(cat);
                          setSearchQuery('');
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          isSelected
                            ? 'bg-[#E8ECEF] text-[#2C2C2C] font-semibold'
                            : 'text-[#1A1D23] hover:bg-[#F2F4F7] hover:text-[#2C2C2C]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Status Note */}
              <div className="pt-4 mt-4 border-t border-[#E1E5EA] text-[11px] text-[#262A33]">
                <span>XLR8 Ingestion Hub v4.2</span>
              </div>
            </div>

            {/* Right Main Content Panel */}
            <div className="flex-1 overflow-y-auto p-6 bg-[#FFFFFF]">
              {/* Search Bar matching Image 1 */}
              <div className="mb-6">
                <div className="relative w-72">
                  <Search className="w-4 h-4 text-[#262A33] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-1.5 bg-[#FFFFFF] border border-[#D5D5D5] rounded-full text-xs text-[#2C2C2C] placeholder-[#888888] focus:border-[#1473E6] focus:outline-none shadow-2xs"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#262A33] hover:text-[#2C2C2C]"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Categories and Cards */}
              <div className="space-y-8">
                {(Object.entries(groupedCategories) as [string, CatalogSourceCard[]][]).map(([catName, cards]) => {
                  if (cards.length === 0) return null;
                  return (
                    <div key={catName}>
                      <h2 className="rounded-xl px-5 py-3 mb-4 bg-gradient-to-r from-[#051636] via-[#0A2B60] to-[#1460C4] border border-[#0E4DA4] text-sm font-bold text-white shadow-2xs flex items-center justify-between">
                        <span>{catName}</span>
                        <span className="text-[11px] font-medium text-blue-100 tabular-nums">
                          {cards.length} {cards.length === 1 ? 'Connector' : 'Connectors'}
                        </span>
                      </h2>

                      {/* 3 to 4 column grid of cards matching Image 1 */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {cards.map(card => {
                          const isConnected = isCatalogCardConnected(card);
                          return (
                            <div
                              key={card.id}
                              className={`bg-[#FFFFFF] border rounded-xl p-4 flex flex-col justify-between h-[155px] shadow-2xs transition-all relative group ${
                                isConnected ? 'border-[#93C5FD] hover:border-[#1473E6]' : 'border-[#E5E7EB] hover:border-[#93C5FD]'
                              }`}
                            >
                              {/* Top row: Brand Icon + Title */}
                              <div className="flex items-start space-x-3">
                                <BrandIcon name={card.brandKey} className="w-9 h-9 shrink-0" />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-bold text-[#2C2C2C] leading-snug truncate">
                                      {card.name}
                                    </span>
                                    {isConnected && (
                                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] shrink-0">
                                        Connected
                                      </span>
                                    )}
                                  </div>
                                  {card.isBeta && (
                                    <span className="text-[10px] text-[#1E2229] block">(Beta)</span>
                                  )}
                                  <p className="text-[11px] text-[#1E2229] line-clamp-2 mt-1 leading-tight">
                                    {card.description}
                                  </p>
                                </div>
                              </div>

                              {/* Bottom action row: Pill Button + '...' menu */}
                              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#F2F4F7]">
                                <button
                                  onClick={() => handleOpenSetup(card)}
                                  className="px-4 py-1 rounded-full border border-[#D5D5D5] hover:border-[#888888] hover:bg-[#F2F4F7] text-xs font-semibold text-[#2C2C2C] transition-all shadow-2xs"
                                >
                                  {isConnected ? 'Add data' : card.actionType}
                                </button>

                                <div className="relative">
                                  <button
                                    onClick={() => setMenuOpenId(menuOpenId === card.id ? null : card.id)}
                                    className="p-1 rounded-full hover:bg-[#F2F4F7] text-[#1E2229] hover:text-[#2C2C2C] transition-colors"
                                  >
                                    <MoreHorizontal className="w-4 h-4" />
                                  </button>

                                  {/* Popover Menu */}
                                  {menuOpenId === card.id && (
                                    <div className="absolute right-0 bottom-full mb-1 w-44 bg-[#FFFFFF] border border-[#E1E5EA] rounded-lg shadow-lg py-1 z-30 text-xs">
                                      <button
                                        onClick={() => handleOpenSetup(card)}
                                        className="w-full text-left px-3 py-1.5 hover:bg-[#F2F4F7] text-[#2C2C2C]"
                                      >
                                        Configure dataflow
                                      </button>
                                      <button
                                        onClick={() => {
                                          handleCopy(card.id, card.defaultEndpoint);
                                          setMenuOpenId(null);
                                        }}
                                        className="w-full text-left px-3 py-1.5 hover:bg-[#F2F4F7] text-[#2C2C2C]"
                                      >
                                        {copiedId === card.id ? 'Copied endpoint!' : 'Copy endpoint'}
                                      </button>
                                      <button
                                        onClick={() => {
                                          setSimulatorOpen(true);
                                          setMenuOpenId(null);
                                        }}
                                        className="w-full text-left px-3 py-1.5 hover:bg-[#F2F4F7] text-[#2C2C2C]"
                                      >
                                        Test stream ping
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* Dedicated India E-Commerce Brand Partnerships Section inside the focused Catalog panel */}
                {(selectedCategory === 'Partnerships' || filteredPartnerships.length > 0) && (
                  <div className={Object.keys(groupedCategories).length > 0 ? 'pt-2' : ''}>
                    <div className="rounded-xl px-5 py-3.5 mb-4 bg-gradient-to-r from-[#051636] via-[#0A2B60] to-[#1460C4] border border-[#0E4DA4] text-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center text-white shrink-0 mt-0.5">
                          <Handshake className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-sm font-bold text-white">
                              Brand Partnerships (India E-Commerce Data Pact)
                            </h2>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/15 text-blue-100 border border-white/25">
                              Purchase · Behavior · Interest
                            </span>
                          </div>
                          <p className="text-xs text-blue-100 mt-0.5">
                            Establish clean-room data pacts with major Indian e-commerce brands to enrich audience purchase history, behavioral signals, and category interests.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenPactModal()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-[#F2F4F7] text-[#0D66D0] border border-white/25 text-xs font-semibold shadow-2xs transition-colors shrink-0 cursor-pointer self-start sm:self-center"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#1473E6]" />
                        <span>Bring In Brand Pact</span>
                      </button>
                    </div>

                    {filteredPartnerships.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
                        {filteredPartnerships.map(brand => {
                          const isConnected = isCatalogCardConnected(brand);
                          const isSignalsOpen = Boolean(expandedPactSignals[brand.id]);
                          return (
                            <div
                              key={brand.id}
                              className={`bg-[#FFFFFF] border rounded-xl p-4 flex flex-col justify-between shadow-2xs transition-all relative ${
                                isConnected
                                  ? 'border-[#93C5FD] hover:border-[#1473E6]'
                                  : 'border-[#E5E7EB] hover:border-[#93C5FD]'
                              }`}
                            >
                              <div className="space-y-3">
                                <div className="flex items-start space-x-3">
                                  <BrandIcon name={brand.brandKey} className="w-10 h-10 shrink-0" />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <h3 className="text-sm font-bold text-[#1E2229] leading-snug truncate">
                                        {brand.name}
                                      </h3>
                                      {isConnected && (
                                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] shrink-0">
                                          Pact Active
                                        </span>
                                      )}
                                    </div>
                                    <span className="inline-block px-2 py-0.5 mt-1 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] font-mono font-medium text-[#0D66D0] truncate max-w-full">
                                      {brand.vertical}
                                    </span>
                                    <p className="text-[11px] text-[#334155] line-clamp-2 mt-1.5 leading-snug">
                                      {brand.description}
                                    </p>
                                  </div>
                                </div>

                                {/* Data Pact Signals Accordion (collapsed by default) */}
                                <div className="rounded-lg bg-[#F8FAFC] border border-[#E9EEF5] overflow-hidden">
                                  <button
                                    type="button"
                                    aria-expanded={isSignalsOpen}
                                    onClick={() =>
                                      setExpandedPactSignals(prev => ({
                                        ...prev,
                                        [brand.id]: !prev[brand.id]
                                      }))
                                    }
                                    className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold text-[#1473E6] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                                  >
                                    <span>Read More</span>
                                    <ChevronDown
                                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                        isSignalsOpen ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </button>

                                  {isSignalsOpen && (
                                    <div className="px-2.5 pb-2.5 pt-2 border-t border-[#E9EEF5] space-y-1.5 text-[11px]">
                                      <div className="flex items-start gap-1.5 text-[#1E2229]">
                                        <ShoppingBag className="w-3.5 h-3.5 text-[#1473E6] shrink-0 mt-0.5" />
                                        <span className="leading-tight">
                                          <strong className="font-semibold text-[#0F172A]">Purchase:</strong> {brand.purchaseSignals}
                                        </span>
                                      </div>
                                      <div className="flex items-start gap-1.5 text-[#1E2229]">
                                        <MousePointerClick className="w-3.5 h-3.5 text-[#0284C7] shrink-0 mt-0.5" />
                                        <span className="leading-tight">
                                          <strong className="font-semibold text-[#0F172A]">Behavior:</strong> {brand.behaviorSignals}
                                        </span>
                                      </div>
                                      <div className="flex items-start gap-1.5 text-[#1E2229]">
                                        <Sparkles className="w-3.5 h-3.5 text-[#0A3D82] shrink-0 mt-0.5" />
                                        <span className="leading-tight">
                                          <strong className="font-semibold text-[#0F172A]">Interest:</strong> {brand.interestSignals}
                                        </span>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#F2F4F7]">
                                <span className="text-[10px] font-medium text-[#64748B] truncate pr-2">
                                  {brand.pactMode}
                                </span>

                                <div className="flex items-center space-x-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenPactModal(brand)}
                                    className="px-3.5 py-1 rounded-full border border-[#D5D5D5] hover:border-[#1473E6] hover:bg-[#EBF3FC] text-xs font-semibold text-[#2C2C2C] hover:text-[#0D66D0] transition-all shadow-2xs cursor-pointer"
                                  >
                                    {isConnected ? 'Sync Pact' : 'Form Pact'}
                                  </button>

                                  <div className="relative">
                                    <button
                                      type="button"
                                      onClick={() => setMenuOpenId(menuOpenId === brand.id ? null : brand.id)}
                                      className="p-1 rounded-full hover:bg-[#F2F4F7] text-[#1E2229] hover:text-[#2C2C2C] transition-colors cursor-pointer"
                                    >
                                      <MoreHorizontal className="w-4 h-4" />
                                    </button>

                                    {menuOpenId === brand.id && (
                                      <div className="absolute right-0 bottom-full mb-1 w-48 bg-[#FFFFFF] border border-[#E1E5EA] rounded-lg shadow-lg py-1 z-30 text-xs">
                                        <button
                                          type="button"
                                          onClick={() => handleOpenPactModal(brand)}
                                          className="w-full text-left px-3 py-1.5 hover:bg-[#F2F4F7] text-[#2C2C2C]"
                                        >
                                          Configure brand pact
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            handleCopy(brand.id, brand.defaultEndpoint);
                                            setMenuOpenId(null);
                                          }}
                                          className="w-full text-left px-3 py-1.5 hover:bg-[#F2F4F7] text-[#2C2C2C]"
                                        >
                                          {copiedId === brand.id ? 'Copied endpoint!' : 'Copy clean-room endpoint'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSimulatorOpen(true);
                                            setMenuOpenId(null);
                                          }}
                                          className="w-full text-left px-3 py-1.5 hover:bg-[#F2F4F7] text-[#2C2C2C]"
                                        >
                                          Test signal ingestion
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-10 bg-[#F9FAFB] rounded-xl border border-dashed border-[#E1E5EA] space-y-2">
                        <Handshake className="w-7 h-7 text-[#1473E6] mx-auto" />
                        <p className="text-xs font-semibold text-[#2C2C2C]">
                          {sourceFilter === 'my'
                            ? 'No active India e-commerce brand pacts yet'
                            : 'No matching brand partnerships'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            if (sourceFilter === 'my') setSourceFilter('all');
                            else handleOpenPactModal();
                          }}
                          className="px-3.5 py-1.5 rounded-full bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold cursor-pointer"
                        >
                          {sourceFilter === 'my' ? 'Browse India Brand Pacts' : 'Bring In Custom Brand Pact'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {filteredCatalog.length === 0 && filteredPartnerships.length === 0 && (
                  <div className="text-center py-16 bg-[#F9FAFB] rounded-xl border border-dashed border-[#E1E5EA] space-y-3">
                    <Search className="w-8 h-8 text-[#1473E6] mx-auto" />
                    <h3 className="text-sm font-bold text-[#2C2C2C]">
                      {sourceFilter === 'my' ? 'No connected sources yet' : 'No sources found'}
                    </h3>
                    <p className="text-xs text-[#1E2229] max-w-md mx-auto">
                      {sourceFilter === 'my'
                        ? 'You have not configured any inbound sources in this clean account yet. Switch to All sources to explore and connect pipelines.'
                        : `No matching sources found in "${selectedCategory}". Try changing your search query or switching category.`}
                    </p>
                    {sourceFilter === 'my' && (
                      <button
                        onClick={() => setSourceFilter('all')}
                        className="px-4 py-1.5 rounded-full bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold shadow-2xs cursor-pointer"
                      >
                        Browse All Sources
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= DATAFLOWS TAB ================= */}
        {activeTab === 'Dataflows' && (
          <div className="p-8 space-y-6 overflow-y-auto h-full max-w-7xl mx-auto">
            <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white rounded-xl border border-[#0E4DA4] px-5 py-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">Active Ingestion Dataflows</h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  Real-time streaming and batch pipelines feeding XDM schemas with validation status.
                </p>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <span className="text-xs font-mono font-bold bg-white/15 text-white px-2.5 py-1 rounded border border-white/25 tabular-nums">
                  {systemMetrics.ratePerSec.toLocaleString()} events/sec
                </span>
              </div>
            </div>

            {safeSources.length === 0 ? (
              <div className="bg-[#F9FAFB] rounded-xl border border-dashed border-[#D0D7DE] p-12 text-center space-y-3">
                <Radio className="w-8 h-8 text-[#1473E6] mx-auto" />
                <h3 className="text-sm font-bold text-[#2C2C2C]">No Active Ingestion Dataflows</h3>
                <p className="text-xs text-[#596780] max-w-md mx-auto">
                  Connect an inbound source from the Catalog or ingest a live JSON/CSV payload to activate real-time dataflows.
                </p>
                <div className="flex items-center justify-center space-x-2 pt-1">
                  <button
                    onClick={() => setActiveTab('Catalog')}
                    className="px-4 py-1.5 rounded-full bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold cursor-pointer"
                  >
                    Explore Source Catalog
                  </button>
                  <button
                    onClick={() => setSimulatorOpen(true)}
                    className="px-4 py-1.5 rounded-full border border-[#D5D5D5] bg-white hover:bg-[#F2F4F7] text-[#2C2C2C] text-xs font-semibold cursor-pointer"
                  >
                    Send Test Event
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#FFFFFF] rounded-xl border border-[#E1E5EA] overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8F9FA] border-b border-[#E1E5EA] text-[#1E2229] font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Source Dataflow</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Target Schema</th>
                      <th className="px-5 py-3 text-right">Throughput</th>
                      <th className="px-5 py-3 text-right">Records Today</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E5EA]">
                    {safeSources.map(src => (
                      <tr key={src.id} className="hover:bg-[#F9FAFB] transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center space-x-3">
                            <BrandIcon name={src.icon || (src.id.includes('web') ? 'xpr_web_sdk' : src.id.includes('kafka') ? 'xpr' : 'salesforce')} className="w-7 h-7 shrink-0" />
                            <div>
                              <span className="font-bold text-[#2C2C2C] block">{src.name}</span>
                              <span className="text-[10px] text-[#1E2229] font-mono">{src.id}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#EBF3FC] text-[#0D66D0]">
                            {src.type}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[#E0F2FE] text-[#0369A1]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7] animate-pulse" />
                            <span>{src.status}</span>
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-[#2C2C2C] font-medium font-mono text-[11px]">
                          {src.targetSchemaName || 'XDM Experience Event'}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-bold text-[#1473E6]">
                          {src.ratePerSec} evt/s
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-[#2C2C2C]">
                          {(src.todayEventCount ?? 0).toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => setSimulatorOpen(true)}
                            className="px-3 py-1 rounded border border-[#D5D5D5] hover:bg-[#F2F4F7] text-[#2C2C2C] text-xs font-medium"
                          >
                            Test Stream
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ================= ACCOUNTS TAB ================= */}
        {activeTab === 'Accounts' && (
          <div className="p-8 space-y-6 overflow-y-auto h-full max-w-7xl mx-auto">
            <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white rounded-xl border border-[#0E4DA4] px-5 py-3.5 shadow-2xs flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Connected Source Accounts</h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  Authorized provider credentials, OAuth 2.0 refresh tokens, and service principal connections.
                </p>
              </div>
            </div>

            {safeSources.length === 0 ? (
              <div className="bg-[#F9FAFB] rounded-xl border border-dashed border-[#D0D7DE] p-12 text-center space-y-3">
                <ShieldCheck className="w-8 h-8 text-[#1473E6] mx-auto" />
                <h3 className="text-sm font-bold text-[#2C2C2C]">No Source Accounts Authorized Yet</h3>
                <p className="text-xs text-[#596780] max-w-md mx-auto">
                  Configure a connector in the Source Catalog to register OAuth 2.0 tokens or service accounts here.
                </p>
                <button
                  onClick={() => setActiveTab('Catalog')}
                  className="px-4 py-1.5 rounded-full bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold cursor-pointer"
                >
                  Open Source Catalog
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {safeSources.map(src => (
                  <div key={src.id} className="bg-white p-5 rounded-xl border border-[#E1E5EA] shadow-2xs">
                    <div className="flex items-center space-x-3 mb-3">
                      <BrandIcon name={src.icon || 'xpr'} className="w-8 h-8" />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-[#2C2C2C] block truncate">{src.name}</span>
                        <span className="text-[10px] text-[#0369A1] font-semibold">{src.authMethod || 'OAuth 2.0 Active'}</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#1E2229] font-mono truncate">{src.dataFlowUrl || src.id}</p>
                    <div className="mt-3 pt-3 border-t border-[#F2F4F7] flex justify-between items-center text-[10px] text-[#262A33]">
                      <span>Status: {src.status}</span>
                      <span className="text-[#1473E6] font-semibold">{src.type}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= KEY PAIRS TAB ================= */}
        {activeTab === 'Key pairs' && (
          <div className="p-8 space-y-6 overflow-y-auto h-full max-w-7xl mx-auto">
            <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white rounded-xl border border-[#0E4DA4] px-5 py-3.5 shadow-2xs">
              <h2 className="text-base font-bold text-white">Cryptographic Key Pairs & mTLS</h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Public and private key certificates utilized for SFTP batch ingestion and Kafka mTLS handshakes.
              </p>
            </div>

            {safeSources.length === 0 && !isDemoMode ? (
              <div className="bg-[#F9FAFB] rounded-xl border border-dashed border-[#D0D7DE] p-12 text-center space-y-2">
                <Key className="w-8 h-8 text-[#0284C7] mx-auto" />
                <h3 className="text-sm font-bold text-[#2C2C2C]">No Active Key Pairs Provisioned</h3>
                <p className="text-xs text-[#596780] max-w-md mx-auto">
                  Provision SFTP or Kafka mTLS sources from the Catalog to generate client key pairs.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-[#E1E5EA] p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                  <div className="flex items-center space-x-3">
                    <Key className="w-5 h-5 text-[#1473E6]" />
                    <div>
                      <span className="text-xs font-bold text-[#2C2C2C] block">xpr-prod-sftp-ed25519</span>
                      <span className="text-[10px] text-[#1E2229] font-mono">Fingerprint: SHA256:d8a9f24...b83a</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#E0F2FE] text-[#0369A1] rounded">Valid (Expires 2027)</span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center space-x-3">
                    <Lock className="w-5 h-5 text-[#0284C7]" />
                    <div>
                      <span className="text-xs font-bold text-[#2C2C2C] block">kafka-mtls-client-cert</span>
                      <span className="text-[10px] text-[#1E2229] font-mono">Issuer: DigiCert Global Root G2</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#E0F2FE] text-[#0369A1] rounded">Active</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= PRIVATE ENDPOINTS TAB ================= */}
        {activeTab === 'Private endpoints' && (
          <div className="p-8 space-y-6 overflow-y-auto h-full max-w-7xl mx-auto">
            <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white rounded-xl border border-[#0E4DA4] px-5 py-3.5 shadow-2xs">
              <h2 className="text-base font-bold text-white">Private Endpoints & VPC Peering</h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Direct private network paths bypassing the public internet via AWS PrivateLink and Azure Private Link.
              </p>
            </div>

            {safeSources.length === 0 && !isDemoMode ? (
              <div className="bg-[#F9FAFB] rounded-xl border border-dashed border-[#D0D7DE] p-12 text-center space-y-2">
                <Network className="w-8 h-8 text-[#1D4ED8] mx-auto" />
                <h3 className="text-sm font-bold text-[#2C2C2C]">No VPC Peering Endpoints Configured</h3>
                <p className="text-xs text-[#596780] max-w-md mx-auto">
                  Connect an AWS S3, Snowflake, or Kafka source to establish private VPC ingress routes.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-[#E1E5EA] p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Network className="w-5 h-5 text-[#1473E6]" />
                    <div>
                      <span className="text-xs font-bold text-[#2C2C2C] block">AWS PrivateLink (vpce-038299104812f)</span>
                      <span className="text-[10px] text-[#1E2229]">Connected to VPC vpc-08a8e1 (us-east-1)</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 text-[10px] font-bold bg-[#E0F2FE] text-[#0369A1] rounded">
                    Connected (0.8ms Latency)
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= SYSTEM VIEW TAB ================= */}
        {activeTab === 'System view' && (
          <div className="p-8 space-y-6 overflow-y-auto h-full max-w-7xl mx-auto">
            <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white rounded-xl border border-[#0E4DA4] px-5 py-3.5 shadow-2xs">
              <h2 className="text-base font-bold text-white">Inbound Ingestion Topology</h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Architectural data flow from upstream partner sources to the XLR8 Edge network and XDM schema validation.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#E1E5EA] p-6 shadow-2xs">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                <div className="p-4 bg-[#F8F9FA] rounded-lg border border-[#E1E5EA] text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E2229] block mb-1">Upstream Sources</span>
                  <span className="text-xs font-bold text-[#2C2C2C]">Web SDK, Mobile, Kafka, CRM</span>
                </div>
                <div className="text-center font-bold text-[#1473E6] flex justify-center items-center">
                  <ChevronRight className="w-6 h-6 animate-pulse" />
                </div>
                <div className="p-4 bg-[#EBF3FC] rounded-lg border border-[#C5DCFA] text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0D66D0] block mb-1">Edge Validation & Ingest</span>
                  <span className="text-xs font-bold text-[#0D66D0]">Flink Stream Parser + DULE</span>
                </div>
                <div className="p-4 bg-[#E0F2FE] rounded-lg border border-[#BAE6FD] text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0369A1] block mb-1">Canonical Storage</span>
                  <span className="text-xs font-bold text-[#0369A1]">XDM Experience Event Lake</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= SETUP / ADD DATA WIZARD MODAL ================= */}
      {wizardOpen && selectedItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-[#E1E5EA] max-w-lg w-full overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#E1E5EA] flex items-center justify-between bg-[#F8F9FA]">
              <div className="flex items-center space-x-2.5">
                <BrandIcon name={selectedItem.brandKey} className="w-6 h-6" />
                <h3 className="text-sm font-bold text-[#2C2C2C]">
                  {selectedItem.actionType}: {selectedItem.name}
                </h3>
              </div>
              <button
                onClick={() => setWizardOpen(false)}
                className="text-[#1E2229] hover:text-[#2C2C2C] text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#2C2C2C] block mb-1">Connector Name</label>
                <input
                  type="text"
                  value={sourceName}
                  onChange={e => setSourceName(e.target.value)}
                  className="w-full px-3 py-1.5 border border-[#D5D5D5] rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-[#2C2C2C] block mb-1">Ingestion Target Endpoint</label>
                <input
                  type="text"
                  value={sourceEndpoint}
                  onChange={e => setSourceEndpoint(e.target.value)}
                  className="w-full px-3 py-1.5 border border-[#D5D5D5] rounded-lg text-xs font-mono bg-[#F9FAFB]"
                />
              </div>

              <div>
                <label className="font-bold text-[#2C2C2C] block mb-1">Target XDM Schema</label>
                <select
                  value={sourceSchemaId}
                  onChange={e => setSourceSchemaId(e.target.value)}
                  className="w-full px-3 py-1.5 border border-[#D5D5D5] rounded-lg text-xs"
                >
                  {schemas.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.id})
                    </option>
                  ))}
                </select>
              </div>

              {streamTestResult && (
                <div className="p-3 bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD] rounded-lg text-xs">
                  {streamTestResult}
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-[#E1E5EA] bg-[#F8F9FA] flex justify-between items-center">
              <button
                onClick={handleTestConnection}
                disabled={isTestingStream}
                className="px-3.5 py-1.5 rounded-lg border border-[#D5D5D5] hover:bg-[#FFFFFF] text-[#2C2C2C] font-semibold text-xs transition-colors"
              >
                {isTestingStream ? 'Validating...' : 'Test Connection'}
              </button>

              <div className="flex space-x-2">
                <button
                  onClick={() => setWizardOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg text-[#1E2229] hover:text-[#2C2C2C] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveConnection}
                  className="px-4 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold shadow-2xs transition-colors"
                >
                  Activate Dataflow
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= CLEAN MULTI-STEP REAL-TIME BRAND PACT WIZARD ================= */}
      {pactModalOpen && (
        <div className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-[#DCE3EE] max-w-lg w-full overflow-hidden flex flex-col">
            {/* Minimalist Gradient Header + Step Indicator */}
            <div className="px-6 py-4 bg-gradient-to-r from-[#051636] via-[#0A2B60] to-[#1460C4] text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <BrandIcon name={selectedPactBrand?.brandKey || 'brand_pact'} className="w-8 h-8" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {pactBrandName.trim() || 'Form Brand Partnership Pact'}
                  </h3>
                  <p className="text-[11px] text-blue-100">
                    {pactStep < 4 ? `Step ${pactStep} of 3` : 'Real-Time Pact Active'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPactModalOpen(false)}
                className="text-white/80 hover:text-white text-sm font-bold p-1 cursor-pointer"
                aria-label="Close pact wizard"
              >
                ✕
              </button>
            </div>

            {/* Clean Step Progress Bar */}
            {pactStep < 4 && (
              <div className="px-6 py-3 bg-[#F8FAFC] border-b border-[#E9EEF5] flex items-center justify-between text-[11px]">
                {[
                  { num: 1, label: 'Partner & Pact' },
                  { num: 2, label: 'Data Signals' },
                  { num: 3, label: 'Form Real-Time Pact' }
                ].map((step, i) => {
                  const isCurrent = pactStep === step.num;
                  const isDone = pactStep > step.num;
                  return (
                    <React.Fragment key={step.num}>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                            isDone
                              ? 'bg-[#059669] text-white'
                              : isCurrent
                              ? 'bg-[#1473E6] text-white'
                              : 'bg-[#E2E8F0] text-[#64748B]'
                          }`}
                        >
                          {isDone ? '✓' : step.num}
                        </span>
                        <span
                          className={`font-semibold ${
                            isCurrent ? 'text-[#0F172A]' : isDone ? 'text-[#059669]' : 'text-[#64748B]'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                      {i < 2 && <div className="flex-1 h-px bg-[#DCE3EE] mx-2.5" />}
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Step Body */}
            <div className="p-6 text-xs min-h-[250px] flex flex-col justify-between">
              {pactStep === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-[#1E2229] block mb-1">Partner Brand</label>
                      <input
                        type="text"
                        placeholder="e.g. Flipkart, Zepto, Lenskart"
                        value={pactBrandName}
                        onChange={e => setPactBrandName(e.target.value)}
                        className="w-full px-3 py-2 border border-[#D5D5D5] rounded-lg text-xs focus:border-[#1473E6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-[#1E2229] block mb-1">Category Domain</label>
                      <input
                        type="text"
                        placeholder="e.g. horizontal-marketplace.in"
                        value={pactVertical}
                        onChange={e => setPactVertical(e.target.value)}
                        className="w-full px-3 py-2 border border-[#D5D5D5] rounded-lg text-xs font-mono text-[#0D66D0] focus:border-[#1473E6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-[#1E2229] block mb-2">Choose Pact Structure</label>
                    <div className="space-y-2">
                      {[
                        {
                          title: 'Mutual Clean-Room Data Pact',
                          desc: 'Zero-PII SHA-256 identity matching with consent gating.'
                        },
                        {
                          title: 'Real-Time Signal Exchange',
                          desc: 'Sub-second event stream sync directly into Customer 360.'
                        },
                        {
                          title: 'Zero-Copy Warehouse Coalition',
                          desc: 'Federated query sharing without moving raw customer tables.'
                        }
                      ].map(opt => {
                        const selected = pactAgreementType === opt.title;
                        return (
                          <button
                            key={opt.title}
                            type="button"
                            onClick={() => setPactAgreementType(opt.title)}
                            className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                              selected
                                ? 'border-[#1473E6] bg-[#EFF6FF]'
                                : 'border-[#E1E5EA] hover:border-[#93C5FD] bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#0F172A]">{opt.title}</span>
                              <span
                                className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                  selected ? 'border-[#1473E6] bg-[#1473E6]' : 'border-[#CBD5E1]'
                                }`}
                              >
                                {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#64748B] mt-0.5">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {pactStep === 2 && (
                <div className="space-y-3">
                  <p className="text-[11px] text-[#4B5563]">
                    Select the audience telemetry layers to exchange with{' '}
                    <strong className="text-[#0F172A]">{pactBrandName.trim() || 'this partner'}</strong>:
                  </p>

                  {[
                    {
                      label: 'Purchase Data',
                      desc: selectedPactBrand?.purchaseSignals || 'Order frequency, UPI/card spend & basket value',
                      checked: includePurchaseData,
                      toggle: () => setIncludePurchaseData(v => !v),
                      icon: <ShoppingBag className="w-4 h-4 text-[#1473E6]" />
                    },
                    {
                      label: 'Behavior Data',
                      desc: selectedPactBrand?.behaviorSignals || 'Search queries, wishlist saves & cart telemetry',
                      checked: includeBehaviorData,
                      toggle: () => setIncludeBehaviorData(v => !v),
                      icon: <MousePointerClick className="w-4 h-4 text-[#0284C7]" />
                    },
                    {
                      label: 'Interest Data',
                      desc: selectedPactBrand?.interestSignals || 'Category affinity, brand propensity & festive intent',
                      checked: includeInterestData,
                      toggle: () => setIncludeInterestData(v => !v),
                      icon: <Sparkles className="w-4 h-4 text-[#0A3D82]" />
                    }
                  ].map(sig => (
                    <button
                      key={sig.label}
                      type="button"
                      onClick={sig.toggle}
                      className={`w-full text-left flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                        sig.checked
                          ? 'border-[#1473E6] bg-[#F8FBFF]'
                          : 'border-[#E1E5EA] bg-white opacity-75'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">{sig.icon}</div>
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold text-[#0F172A] block">{sig.label}</span>
                        <span className="text-[11px] text-[#64748B] block mt-0.5">{sig.desc}</span>
                      </div>
                      <div
                        className={`w-4 h-4 mt-0.5 rounded flex items-center justify-center text-[10px] font-bold shrink-0 ${
                          sig.checked ? 'bg-[#1473E6] text-white' : 'border border-[#CBD5E1] bg-white'
                        }`}
                      >
                        {sig.checked && '✓'}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {pactStep === 3 && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#64748B]">Partner Brand</span>
                      <span className="font-bold text-[#0F172A]">{pactBrandName.trim() || 'E-Commerce Partner Pact'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#64748B]">Domain Vertical</span>
                      <span className="font-mono text-[11px] text-[#0D66D0]">{pactVertical}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#64748B]">Pact Model</span>
                      <span className="font-medium text-[#1E2229]">{pactAgreementType}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#64748B]">Shared Signals</span>
                      <span className="font-semibold text-[#1473E6]">
                        {[
                          includePurchaseData ? 'Purchase' : null,
                          includeBehaviorData ? 'Behavior' : null,
                          includeInterestData ? 'Interest' : null
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Profile Metadata'}
                      </span>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E1E5EA] bg-white text-[11px] font-medium text-[#1E2229] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ingestInitialSignals}
                      onChange={e => setIngestInitialSignals(e.target.checked)}
                      className="text-[#1473E6]"
                    />
                    <span>Stream live partner audience enrichment event right after handshake</span>
                  </label>
                </div>
              )}

              {pactStep === 4 && pactFormationResult && (
                <div className="py-2 text-center space-y-4">
                  <div className="w-11 h-11 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-[#0F172A]">Real-Time Pact Formed</h4>
                    <p className="text-xs text-[#4B5563] mt-1">
                      <strong>{pactFormationResult.brandName}</strong> is now live and streaming into Customer 360.
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-3.5 text-left space-y-1.5 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Handshake Latency</span>
                      <span className="font-mono font-semibold text-[#059669]">{pactFormationResult.latencyMs} ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Enriched Profile</span>
                      <span className="font-mono font-semibold text-[#0F172A]">{pactFormationResult.profileId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Active Signals</span>
                      <span className="font-semibold text-[#1473E6]">{pactFormationResult.signals}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Minimalist Footer Actions */}
            <div className="px-6 py-3.5 border-t border-[#E1E5EA] bg-[#F8FAFC] flex items-center justify-between">
              {pactStep === 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPactModalOpen(false)}
                    className="px-3.5 py-1.5 rounded-lg text-[#4B5563] hover:text-[#0F172A] text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setPactStep(2)}
                    disabled={!pactBrandName.trim() && !selectedPactBrand}
                    className="px-4 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Next: Data Signals →
                  </button>
                </>
              )}

              {pactStep === 2 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPactStep(1)}
                    className="px-3.5 py-1.5 rounded-lg text-[#4B5563] hover:text-[#0F172A] text-xs font-medium cursor-pointer"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setPactStep(3)}
                    disabled={!includePurchaseData && !includeBehaviorData && !includeInterestData}
                    className="px-4 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Next: Review & Form Pact →
                  </button>
                </>
              )}

              {pactStep === 3 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPactStep(2)}
                    disabled={isFormingPact}
                    className="px-3.5 py-1.5 rounded-lg text-[#4B5563] hover:text-[#0F172A] text-xs font-medium cursor-pointer"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={handleActivatePartnershipPact}
                    disabled={isFormingPact}
                    className="px-4 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] disabled:opacity-60 text-white text-xs font-semibold shadow-2xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Zap className={`w-3.5 h-3.5 ${isFormingPact ? 'animate-spin' : ''}`} />
                    <span>{isFormingPact ? 'Forming Real-Time Pact...' : 'Form Real-Time Pact'}</span>
                  </button>
                </>
              )}

              {pactStep === 4 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPactModalOpen(false);
                      setActiveTab('Dataflows');
                    }}
                    className="px-3.5 py-1.5 rounded-lg border border-[#D5D5D5] bg-white hover:bg-[#F1F5F9] text-[#1E2229] text-xs font-semibold cursor-pointer"
                  >
                    Inspect Dataflows
                  </button>
                  <button
                    type="button"
                    onClick={() => setPactModalOpen(false)}
                    className="px-4 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= TEST INGESTION SIMULATOR MODAL ================= */}
      {simulatorOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-[#E1E5EA] max-w-2xl w-full overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 border-b border-[#E1E5EA] flex items-center justify-between bg-[#F8F9FA]">
              <div className="flex items-center space-x-2">
                <Zap className="w-5 h-5 text-[#1473E6]" />
                <h3 className="text-sm font-bold text-[#2C2C2C]">Live Event Stream Ingestion Simulator</h3>
              </div>
              <button
                onClick={() => setSimulatorOpen(false)}
                className="text-[#1E2229] hover:text-[#2C2C2C] text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#2C2C2C] block mb-1">Preset Payload</label>
                <div className="flex space-x-2">
                  {SAMPLE_PRESET_PAYLOADS.map((preset, idx) => (
                    <button
                      key={preset.name}
                      onClick={() => {
                        setSelectedPresetIndex(idx);
                        setCustomJsonPayload(preset.rawJson);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        selectedPresetIndex === idx
                          ? 'bg-[#1473E6] text-white shadow-2xs font-semibold'
                          : 'bg-[#F2F4F7] text-[#1A1D23] hover:bg-[#E8ECEF]'
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-[#2C2C2C] block mb-1">JSON Payload (XDM Conforming)</label>
                <textarea
                  rows={10}
                  value={customJsonPayload}
                  onChange={e => setCustomJsonPayload(e.target.value)}
                  className="w-full p-3 font-mono text-[11px] bg-[#0F172A] text-[#7DD3FC] rounded-lg border border-[#1E293B] focus:outline-none"
                />
              </div>

              {simulationErrorMsg && (
                <div className="p-3 bg-[#EFF6FF] text-[#0A3D82] border border-[#93C5FD] rounded-lg text-xs flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span>{simulationErrorMsg}</span>
                </div>
              )}

              {simulationSuccessMsg && (
                <div className="p-3 bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD] rounded-lg text-xs flex items-center space-x-2">
                  <Check className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span>{simulationSuccessMsg}</span>
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-[#E1E5EA] bg-[#F8F9FA] flex justify-end space-x-2">
              <button
                onClick={() => setSimulatorOpen(false)}
                className="px-4 py-1.5 rounded-lg text-[#1E2229] hover:text-[#2C2C2C] text-xs font-medium"
              >
                Close
              </button>
              <button
                onClick={handleSimulateSend}
                disabled={isSimulating}
                className="px-5 py-1.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-bold shadow-2xs transition-colors flex items-center space-x-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isSimulating ? 'Ingesting...' : 'Send Event Stream'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
