# XLR8 Real-Time CDP — Implemented Features Registry

> **Maintenance Rule:** Keep this file continuously updated whenever features, ingestion connectors, API endpoints, governance policies, or UI workflows are added or modified.
> **Last Updated:** 2026-12-09

---

## 1. Universal Golden Schema (`v1`) Validation, Normalization & Schema Drift Engine
- **Canonical Golden Schema `v1` Contracts & JSON Schema** (`src/schemas/goldenSchemaV1.ts`, `GET /api/v1/golden-schema/contracts`):
  - Versioned `schema_version: 'v1'` TypeScript contracts and Draft 2020-12 JSON Schemas for both **Customer Profile (`GoldenCustomerProfileV1`)** (`user_key`, `identifiers`, `attributes`, `consent.consent_verified`, `timestamps`, `extensions`) and **Event & PACT Outcome (`GoldenEventAndPactOutcomeV1`)** (`event_id`, `event_type`, `pact_id`, `user_key`, `timestamp`, `verified`, `verification_status`, `consent_verified`, `value_usd`, `signal_source`, `extensions`).
  - Deterministic normalization via `normalizeAndValidateGoldenRecord()` covering mixed timestamp formats (ISO-8601, Unix seconds/milliseconds, SQL date strings), currency strings, booleans, tiers, email/phone canonicalization, nested/flat consent structures, and safe forward-compatible `extensions` (`x_*` / `custom:*` event types).
  - Strict validation enforcing `schema_version`, primary identity presence, email/phone types, valid ISO timestamps, allowed `event_type` / `customer_tier` enums, non-negative numbers, and `pact_id` requirement on PACT postbacks (`PactOutcomeVerified` / `PactPostback`), routing invalid payloads cleanly to Quarantine / DLQ.
- **Canonical Golden Schema Adapter (21 Fields)** (`src/utils/goldenSchemaAdapter.ts`, `src/components/schemas/GoldenSchemaPageView.tsx`):
  - Standardized Customer 360 XDM model organized into **Identity Spine** (`email`, `phone`, `crmId`, `cookieId`, `deviceToken`), **Person & Location** (`fullName`, `firstName`, `lastName`, `city`, `country`), **Behavior & Spend** (`customerTier`, `totalSpend`, `purchaseCount`, `loyaltyPoints`, `preferredCategory`, `eventType`, `timestamp`), and **Consent & Privacy** (`gdprConsent`, `ccpaOptOut`, `marketingEmailConsent`, `thirdPartySharingConsent`).
  - Built-in **Two-Pass Auto-Mapper** prioritizing saved per-source mapping contracts and exact canonical field names before semantic synonym fallback (preventing collisions like `sku` vs `category`).
  - Automatic data normalization (`lowercase_trim`, `e164_phone`, `currency_number`, `integer_number`, `tier_normalize`, `event_normalize`, `boolean_flag`, `direct_string`) and deterministic dry-run stitching preview.
  - Row quarantine safety check when required Golden `v1` fields or Identity Spine keys fail validation.
  - Updated **Golden Schema v1 Spec** modal featuring Customer Profile (`v1`), Event & PACT Outcome (`v1`), and copyable Draft 2020-12 JSON Schema contracts, plus inline validation health metrics on Step 4 and the header banner.
- **5-Step Guided Golden Ingestion Wizard**:
  1. **Source Type Selection**: E-Commerce Web SDK, Apache Kafka, Offline Store Excel/CSV, Acquired Carrier Registry, External Multi-Store Export, 3rd-Party Vendor Enrichment, or Any CSV/JSON Payload.
  2. **Source Configuration**: Dedicated connectors for Web SDK, Apache Kafka, Cloud APIs, Excel/CSV upload (`.xlsx`, `.xls`, `.csv`, `.json`), and a standalone collapsible **Incoming JSON/CSV Payload** inspection accordion.
  3. **Map Fields**: Interactive mapping table with DULE tags, **Save / Update Contract** persistence, and collapsible **Live Stream Schema Drift** resolver.
  4. **Preview & Check**: Side-by-side Raw vs. Golden `v1` Profile & Event JSON inspection, validation summary (`Valid (v1)`, `Quarantined`, `Consent-Verified`), and profile merge/create dry-run table.
  5. **DULE Governance & Live CDP Ingestion**: Dataset registration, source registration, DULE label assignment, automatic contract persistence, and live profile/event batch ingestion.
- **Persistent Source Mapping Contracts & Live Schema Drift Protection** (`src/server/goldenMappingStore.ts`, `/api/v1/golden-mappings/*`):
  - Per-source mapping contracts (`datastreamId`, `kafka:<topic>`, or preset ID) persisted to `data/golden-mappings.json`.
  - Automatic contract transformation applied before ingestion on `/api/v1/collect`, `/api/v1/kafka/produce`, and `/api/v1/pact/outcomes`.
  - Unknown scalar keys arriving on live streams are non-destructively captured into `extensible_traits` AND logged as `SchemaDriftEntry` records (`UNMAPPED`, `MAPPED`, `EXTENSIBLE`, `IGNORED`).
  - One-click **Apply & Replay DLQ** workflow promotes drifted fields to canonical Golden fields, updates the source's saved contract for future events, and replays matching `PENDING` Dead Letter Queue records (`replayMatchingDlqForField`).
- **Extensible Traits Persistence & Evaluation**:
  - `attributes.extensibleTraits` preserved across profile merge, update, and creation paths in both `realtimeEngine.ts` and `CDPContext.tsx`.
  - Displayed inside `ProfileDetailModal.tsx` and `CustomerProfileModal.tsx`, and queryable directly in Audience Builder attribute rules (`audienceEvaluator.ts`).

---

## 2. Real-Time Web SDK & Edge Collection
- **Unified Embeddable Web SDK** (`GET /api/v1/sdk.js`, `GET /api/v1/websdk/*`, `POST /api/v1/collect`):
  - Single-script client SDK (`window.xlr8` + `window.xlr8Track`) supporting automatic page views, SPA route tracking, declarative DOM e-commerce capture (`[data-xlr8-event]`), form-based identity capture, exit-intent cart abandonment beacons (`navigator.sendBeacon`), offline retry queue, and consent gating.
- **3-Step Web SDK Setup UI** (`src/components/schemas/GoldenSchemaPageView.tsx`, `src/components/ingestion/WebSdkSetupPanel.tsx`):
  - **Step 1**: Three separate input containers (`Storefront Name`, `Storefront Website URL`, `Datastream ID`) with dark blue gradient headers; `Storefront Name` and valid `Storefront Website URL` are required to generate the embed script and unlock Steps 2–3.
  - **Step 2**: Unified copyable `<script>` snippet combining initialization and storefront helpers.
  - **Step 3**: Real-time verification listener (`/api/v1/websdk/verify-status`) and demo-ready **Verify Connection** bypass that emits/loads a live verification beacon and advances directly into Golden Schema mapping.
- **Edge Rate Limiting & Telemetry**:
  - Cross-origin CORS middleware and sliding-window per-client/datastream rate limiter (`429 RATE_LIMIT_EXCEEDED` with `Retry-After`).

---

## 3. Embedded Partitioned Apache Kafka Infrastructure
- **Partitioned Kafka Broker & Consumer Group Engine** (`src/server/kafkaBroker.ts`, `/api/v1/kafka/*`):
  - Persistent disk-backed topic partitions (`cdp.events.raw`, `cdp.ecommerce.orders`, `cdp.identity.updates`), deterministic key hashing across partitions, high-watermarks, and consumer group offset tracking (`earliest` / `latest`, lag calculation).
  - `/api/v1/collect` automatically mirrors ingested edge events into the configured Kafka topic.
- **3-Step Apache Kafka Configuration Flow** (`src/components/schemas/GoldenSchemaPageView.tsx`, `src/components/ingestion/StreamingEndpointStepPanel.tsx`):
  1. **Cluster & Auth**: Bootstrap brokers, security protocol (`PLAINTEXT`, `SASL_SSL`, `SSL`), SASL mechanism/credentials, and live broker connectivity probe (`/api/v1/kafka/connect`).
  2. **Topic & Consumer Group**: Topic binding, partition count, consumer group ID, and offset reset policy.
  3. **Live Consumption**: Poll topic messages (`/api/v1/kafka/consume`), publish test messages (`/api/v1/kafka/produce`), and stream directly into Golden Schema mapping.

---

## 4. Real-Time Ingestion, Live Edge Console & Dead Letter Queue (DLQ)
- **Express + WebSocket Real-Time Engine** (`server.ts`, `src/server/realtimeEngine.ts`):
  - Bi-directional WebSocket gateway (`ws://0.0.0.0:3000`) broadcasting `init`, `stream:event`, `dlq:new`, `dlq:updated`, `egress:dispatched`, `kafka:message`, `schema:drift`, `databricks:synced`, and reset/clear events (including live `goldenHealth` and `pactOutcomes` snapshots).
  - Idempotent `event_id` deduplication cache and canonical Golden Schema `v1` validation gating (`GET /api/v1/golden-schema/health`, `GET/POST /api/v1/pact/outcomes`) ensuring malformed payloads never corrupt profile or PACT attainment metrics.
- **Data Ingestion Hub & Live Console** (`src/components/ingestion/DataIngestionView.tsx`, `LiveEdgeStreamConsole.tsx`, `LiveXDMTesterView.tsx`, `DayZeroIngestionLaunchpad.tsx`):
  - Live streaming event monitor, Kafka partition telemetry, interactive XDM event tester, cloud warehouse connector panel, and Excel/CSV/JSON upload modal.
- **Dead Letter Queue (DLQ)** (`/api/v1/dlq*`):
  - Captures `UNSUPPORTED_SCHEMA_VERSION`, `MISSING_PRIMARY_IDENTITY`, `INVALID_EMAIL_FORMAT`, `INVALID_TIMESTAMP`, `INVALID_EVENT_TYPE`, `INVALID_NUMERIC_VALUE`, `INVALID_BOOLEAN_FLAG`, `INVALID_CUSTOMER_TIER`, `MISSING_PACT_ID`, `SCHEMA_VALIDATION_FAILED`, `INVALID_JSON_FORMAT`, and `RATE_LIMIT_EXCEEDED` events with manual payload editing, individual replay, schema-drift auto-replay, and discard actions.

---

## 5. XDM Schema Registry, Datasets & DULE Privacy Governance
- **XDM Schema Registry & Editor** (`src/components/schemas/SchemaRegistryView.tsx`, `CreateSchemaPageView.tsx`, `SchemaEditorPageView.tsx`):
  - Standard and custom XDM Profile & ExperienceEvent schemas, tenant mixins, field-level DULE labels, and Profile-enablement controls.
- **Datasets & Onboarding** (`src/components/datasets/DatasetsView.tsx`, `CreateDatasetPageView.tsx`):
  - Dataset catalog with ingestion modes (`Streaming`, `Batch`, `Federated Zero-Copy`), format tracking, record/size metrics, and DULE tags.
- **DULE Privacy & Consent Governance** (`src/components/governance/DataGovernanceView.tsx`, `src/components/privacy/PrivacyServiceView.tsx`):
  - Full `C-Series`, `I-Series`, `S-Series`, and `R-Series` taxonomy.
  - Real-time policy enforcement engine (`Block`, `Mask SHA-256`, `Consent Gated`) across outbound destinations and audiences.
  - Privacy Service / DSAR request management (`ACCESS_EXPORT`, `DELETE_FORGET`, `OPT_OUT_SALE`) for GDPR, CCPA/CPRA, LGPD, and HIPAA.

---

## 6. Customer 360 Profiles, Identity Graph & B2B Edition
- **Real-Time Identity Resolution Graph** (`src/components/identities/IdentityGraphView.tsx`, `realtimeEngine.ts`):
  - Deterministic stitching across `email`, `phone`, `crmId`, `cookie`, and `device` identifiers with automatic collision merge (`isMerged`), strong-vs-weak cookie isolation (preventing cross-user pollution on shared browsers), and identity linkage audit trail.
- **Customer 360 Unified Profiles** (`src/components/profiles/ProfileExplorerView.tsx`, `ProfileDetailModal.tsx`, `CustomerProfileModal.tsx`):
  - Unified profile explorer displaying stitched identities, spend/purchase metrics, active/abandoned cart state, predictive ML scores (`churnRisk`, `predictedLtv`, `upsellPropensity`, `nextBestAction`), `extensibleTraits`, chronological event timelines, and live consent toggles.
- **B2B Account Explorer** (`src/components/b2b/B2BAccountExplorerView.tsx`):
  - Account-level health scores, buying group members, pipeline opportunities, and matched leads.

---

## 7. Audiences, Journeys, Edge Decisioning & Outbound Activation
- **Rule-Based Audience Builder & Overlap Explorer** (`src/components/audiences/AudienceBuilderView.tsx`, `AudienceOverlapExplorerView.tsx`, `src/utils/audienceEvaluator.ts`):
  - Supports `ALL` / `ANY` rule matching across standard attributes, `extensibleTraits`, behavioral events with lookback windows, predictive AI scores, calculated attributes, and consent flags.
- **Real-Time Edge Decisioning & Personalization Simulator** (`src/components/edge/EdgeSimulatorView.tsx`, `POST /api/v1/edge/decide`, `GET /api/v1/edge/personalize`):
  - Sub-10ms dynamic offer eligibility evaluation across edge placements.
- **Journey Orchestration Canvas** (`src/components/journeys/JourneyCanvasView.tsx`):
  - Visual multi-step customer journey triggers and channel actions.
- **Sources & Outbound Destinations** (`src/components/connectors/SourcesView.tsx`, `DestinationsView.tsx`):
  - Real-time webhook egress (`X-XLR8-Signature-256` HMAC signing) on audience qualification, destination credential verification (`/api/v1/destinations/:id/verify`), and connector test dispatcher (`/api/v1/destinations/test-webhook`).

---

## 8. Federated Warehouses, Databricks Lakehouse, Data Distiller & Clean Room
- **Databricks Unity Catalog & Delta Lakehouse** (`src/server/databricksService.ts`, `src/components/federated/DatabricksWarehouseView.tsx`, `/api/v1/databricks/*`):
  - Supports both **Live Cloud SQL Warehouse** connection and **Embedded Local Lakehouse**, syncing Golden `v1` Bronze raw events and Silver unified profiles (`schema_version`, `user_key`, `pact_id`, `verified`, `consent_verified`) plus Gold cart-abandonment marts with interactive SQL execution.
- **Federated Zero-Copy Audience Composition** (`src/components/federated/FederatedCompositionView.tsx`):
  - Visual pushdown SQL composer across Snowflake, Databricks, BigQuery, Redshift, and S3.
- **Data Distiller SQL Runner & Calculated Attributes** (`src/components/distiller/DataDistillerView.tsx`, `src/components/attributes/CalculatedAttributesView.tsx`):
  - Interactive SQL templates and rolling-window calculated attribute definitions.
- **Sensei AI Lookalike Studio & Data Clean Room** (`src/components/cleanroom/SenseiStudioView.tsx`):
  - Lookalike feature-importance modeling and differential-privacy overlap queries.

---

## 9. AI Features, Live E-Commerce Demo Storefront & Enterprise Operations
- **Agentic AI Studio** (`src/components/ai/AgenticStudioView.tsx`):
  - Natural-language audience/PQL/SQL generation, anomaly/drift alerts, and campaign copy variants.
- **XLR8 AI Support Copilot** (`src/components/ai/XLR8AISupportView.tsx`, `POST /api/support/chat`):
  - Server-side Gemini integration (`gemini-4-hydrogen`) supporting multi-turn troubleshooting and screenshot image diagnostics.
- **Apex Online Gadgets Storefront** (`src/components/ecommerce/LiveEcommerceStorefrontView.tsx`):
  - Live interactive e-commerce storefront wired directly to the XLR8 Web SDK for real-time end-to-end event streaming, cart abandonment, and profile stitching demos.
- **PACT Transparency Hub, Audit Logs & Workspace Controls** (`src/components/pact/*`, `src/components/audit/AuditLogsView.tsx`, `src/components/home/HomePageView.tsx`, `src/components/dashboard/DashboardView.tsx`, `src/components/comparison/WhyChooseExcelR8View.tsx`):
  - Enterprise compliance audit trail, PACT transparency workflows (Buyer Onboarding, Feasibility Verifier, Active Tracker with Golden Schema `v1` validation health, consent-verified eligibility gating, quarantined signal counts, and collapsible live postback tester, plus Admin Panel), platform comparison view, demo seed reset (`/api/v1/reset-demo`), Day-0 workspace clear (`/api/v1/clear`), and live-events reset (`/api/v1/live-events/reset`).
