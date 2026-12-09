# XLR8 Real-Time CDP — Implemented Features Registry

> **Maintenance Rule:** Keep this file continuously updated whenever features, ingestion connectors, API endpoints, governance policies, or UI workflows are added or modified.
> **Last Updated:** 2026-12-09

---

## 1. Universal Golden Schema (`v1` -> `v1.1` -> `v2`) Validation, Normalization & Schema Evolution Engine
- **Multi-Version Canonical Contracts & JSON Schema** (`src/schemas/goldenSchemaV1.ts`, `GET /api/v1/golden-schema/contracts`):
  - Backward-compatible version progression (`v1` -> `v1.1` -> `v2`) supporting **Customer Profile (`GoldenCustomerProfileV1`)** and **Event & PACT Outcome (`GoldenEventAndPactOutcomeV1`)**.
  - **Missing & Optional Nullable Fields**: Distinguishes strictly required contract fields (valid identity/match key, valid timestamp, governance/consent state) from nullable optional attributes (`date_of_birth`, `gender`, `loyalty_tier`, enrichment traits) — omitted or null fields never break ingestion and never generate fake placeholder values (e.g. `"Unknown"` or `"1900-01-01"`). Invalid malformed DOBs route cleanly to `INVALID_DATE_OF_BIRTH` quarantine.
  - **Schema Promotion, Field Aliases & Topic Registration APIs**: `POST /api/v1/golden-schema/promote` (non-breaking attribute & version promotion), `POST /api/v1/golden-schema/aliases` (register field aliases like `dob`/`birth_date` -> `date_of_birth` with automatic DLQ replay), and `POST /api/v1/golden-schema/topics` (promote custom event types out of `unregistered_topic` isolation and mark PACT eligibility).
  - **Deterministic Deduplication, Late Arrivals & Survivorship**: Composite `dedup_key` idempotency (`event_id` + `pact_id` + `user_key` + `occurred_at`), `occurred_at` vs. `ingested_at` watermarks (`on_time`, `late_within_window`, `outside_window`), multi-source trust survivorship (`SOURCE_TRUST_RANK` + `attributeProvenance`), and strict **most-restrictive consent wins** policy across stitched feeds.
- **Canonical Golden Schema Adapter & Schema Registry** (`src/utils/goldenSchemaAdapter.ts`, `src/components/schemas/GoldenSchemaPageView.tsx`, `SchemaRegistryView.tsx`):
  - Built-in **Two-Pass Auto-Mapper**, normalization transforms, row quarantine checks, **Golden Schema Spec** modal with `Versions, Aliases & Topics` management tab, and compact version switcher (`v1` / `v1.1` / `v2`) inside XDM Schema Registry.
- **Persistent Source Mapping Contracts & Live Schema Drift Protection** (`src/server/goldenMappingStore.ts`, `/api/v1/golden-mappings/*`):
  - Per-source mapping contracts persisted to `data/golden-mappings.json`, non-destructive `extensible_traits` capture, unregistered event/topic isolation, and one-click **Apply & Replay DLQ** drift resolution.

---

## 2. Real-Time Web SDK & Edge Collection
- **Unified Embeddable Web SDK** (`GET /api/v1/sdk.js`, `GET /api/v1/websdk/*`, `POST /api/v1/collect`):
  - Single-script client SDK (`window.xlr8` + `window.xlr8Track`) supporting automatic page views, SPA route tracking, declarative DOM e-commerce capture (`[data-xlr8-event]`), form-based identity capture, exit-intent cart abandonment beacons (`navigator.sendBeacon`), offline retry queue, and consent gating.
- **3-Step Web SDK Setup UI** (`src/components/schemas/GoldenSchemaPageView.tsx`, `src/components/ingestion/WebSdkSetupPanel.tsx`):
  - **Step 1**: `Storefront Name` and valid `Storefront Website URL` required to unlock embed generation; `Datastream ID` routing.
  - **Step 2**: Unified copyable `<script>` snippet combining initialization and storefront helpers.
  - **Step 3**: Real-time verification listener (`/api/v1/websdk/verify-status`) and demo **Verify Connection** bypass advancing directly into Golden Schema mapping.
- **Edge Rate Limiting & Telemetry**:
  - Cross-origin CORS middleware and sliding-window per-client/datastream rate limiter (`429 RATE_LIMIT_EXCEEDED`).

---

## 3. Embedded Partitioned Apache Kafka Infrastructure
- **Partitioned Kafka Broker & Consumer Group Engine** (`src/server/kafkaBroker.ts`, `/api/v1/kafka/*`):
  - Persistent disk-backed topic architecture (`cdp.raw.events`, `cdp.behavioral.events`, `cdp.profile.enrichment`, `pact.audience.eligibility`, `pact.outcomes.tracked`, `cdp.events.raw`), deterministic key hashing across partitions, high-watermarks, and consumer group offset tracking (`earliest` / `latest`, lag calculation).
- **3-Step Apache Kafka Configuration Flow** (`src/components/schemas/GoldenSchemaPageView.tsx`, `src/components/ingestion/StreamingEndpointStepPanel.tsx`):
  1. **Cluster & Auth**: Bootstrap brokers, security protocol (`PLAINTEXT`, `SASL_SSL`, `SSL`), SASL credentials, and live connectivity probe (`/api/v1/kafka/connect`).
  2. **Topic & Consumer Group**: Topic binding, partition count, consumer group ID, and offset reset policy.
  3. **Live Consumption**: Poll topic messages (`/api/v1/kafka/consume`), publish test messages (`/api/v1/kafka/produce`), and stream directly into Golden Schema mapping.

---

## 4. Real-Time Ingestion, Live Edge Console & Dead Letter Queue (DLQ)
- **Express + WebSocket Real-Time Engine** (`server.ts`, `src/server/realtimeEngine.ts`):
  - Bi-directional WebSocket gateway (`ws://0.0.0.0:3000`) broadcasting `init`, `stream:event`, `dlq:new`, `dlq:updated`, `egress:dispatched`, `kafka:message`, `schema:drift`, `schema:evolved`, `pact:settled`, `databricks:synced`, and reset/clear events.
  - Canonical validation gating (`GET /api/v1/golden-schema/health`, `GET/POST /api/v1/pact/outcomes`) ensuring malformed payloads never corrupt profile or PACT attainment metrics.
- **Dead Letter Queue (DLQ) & Quarantine Replay** (`/api/v1/dlq*`, `POST /api/v1/lakehouse/replay`):
  - Captures malformed/invalid records including `INVALID_DATE_OF_BIRTH`, `MISSING_PRIMARY_IDENTITY`, `INVALID_TIMESTAMP`, `UNSUPPORTED_SCHEMA_VERSION`, `MISSING_PACT_ID`, and `SCHEMA_VALIDATION_FAILED`, with manual payload editing, individual replay, alias/drift replay, and idempotent bulk DLQ/Bronze replay.

---

## 5. XDM Schema Registry, Datasets & DULE Privacy Governance
- **XDM Schema Registry & Editor** (`src/components/schemas/SchemaRegistryView.tsx`, `CreateSchemaPageView.tsx`, `SchemaEditorPageView.tsx`):
  - Standard and custom XDM Profile & ExperienceEvent schemas, non-breaking Golden Schema contract version switcher (`v1`/`v1.1`/`v2`), field-level DULE labels, and Profile-enablement controls.
- **Datasets & Onboarding** (`src/components/datasets/DatasetsView.tsx`, `CreateDatasetPageView.tsx`):
  - Dataset catalog with ingestion modes (`Streaming`, `Batch`, `Federated Zero-Copy`), format tracking, record/size metrics, and DULE tags.
- **DULE Privacy & Consent Governance** (`src/components/governance/DataGovernanceView.tsx`, `src/components/privacy/PrivacyServiceView.tsx`):
  - Full `C-Series`, `I-Series`, `S-Series`, and `R-Series` taxonomy, real-time policy enforcement (`Block`, `Mask SHA-256`, `Consent Gated`), and DSAR request handling (`ACCESS_EXPORT`, `DELETE_FORGET`, `OPT_OUT_SALE`).

---

## 6. Customer 360 Profiles, Identity Graph & B2B Edition
- **Real-Time Identity Resolution Graph** (`src/components/identities/IdentityGraphView.tsx`, `realtimeEngine.ts`):
  - Deterministic stitching across `email`, `phone`, `crmId`, `cookie`, and `device` identifiers with automatic collision merge (`isMerged`), strong-vs-weak cookie isolation, and identity linkage audit trail.
- **Customer 360 Unified Profiles** (`src/components/profiles/ProfileDetailModal.tsx`, `ProfileExplorerView.tsx`):
  - Displays nullable attributes (`Date of Birth`, `Gender`, `Loyalty Tier`) showing `Not provided` when absent plus source attribution (`attributeProvenance`), and **Psychographics & Affinities** with `Active · Eligible`, `Expired · Suppressed`, and `Unconsented · Suppressed` status badges plus expandable source/confidence/purpose/TTL inspection.
- **B2B Account Explorer** (`src/components/b2b/B2BAccountExplorerView.tsx`):
  - Account-level health scores, buying group members, pipeline opportunities, and matched leads.

---

## 7. Audiences, Journeys, Edge Decisioning & Outbound Activation
- **Rule-Based Audience Builder & Overlap Explorer** (`src/components/audiences/AudienceBuilderView.tsx`, `AudienceOverlapExplorerView.tsx`, `src/utils/audienceEvaluator.ts`):
  - Supports `ALL` / `ANY` rule matching across standard attributes, `extensibleTraits`, behavioral events, predictive AI scores, calculated attributes, and consent flags.
- **Real-Time Edge Decisioning, Journey Canvas & Outbound Destinations** (`EdgeSimulatorView.tsx`, `JourneyCanvasView.tsx`, `SourcesView.tsx`, `DestinationsView.tsx`):
  - Sub-10ms dynamic offer eligibility, visual journey triggers, and `X-XLR8-Signature-256` HMAC-signed webhook egress.

---

## 8. Federated Warehouses, Databricks Lakehouse, Data Distiller & Clean Room
- **Databricks Unity Catalog & Delta Lakehouse** (`src/server/databricksService.ts`, `src/components/federated/DatabricksWarehouseView.tsx`, `/api/v1/databricks/*`, `POST /api/v1/lakehouse/replay`):
  - Syncs Bronze raw events and Silver unified profiles (`schema_version`, `user_key`, `pact_id`, `verified`, `consent_verified`) plus Gold cart-abandonment marts with interactive SQL execution and **Safe Idempotent Lakehouse & Quarantine Replay** (`dlq` and `databricks_bronze` modes using composite `dedup_key` deduplication).
- **Federated Composition, Data Distiller & Sensei Clean Room** (`FederatedCompositionView.tsx`, `DataDistillerView.tsx`, `CalculatedAttributesView.tsx`, `SenseiStudioView.tsx`):
  - Pushdown SQL composer, rolling-window calculated attributes, lookalike modeling, and differential-privacy overlap queries.

---

## 9. PACT Outcome-Guaranteed Data Exchange, AI Studio & Live Storefront
- **Streamlined 3-Step PACT Guided Builder** (`src/components/pact/PactBuyerOnboardingWizard.tsx`, `PactTransparencyView.tsx`):
  1. **Goal & Budget**: Campaign setup, outcome objective (`Reach`, `Qualified Lead`, `Purchase / ROAS`), target volume, and duration.
  2. **Data & Audience**: Region selector, sorted audience packs, **Psychographics & Interests** filter chips (`Eco-Conscious`, `Tech Early Adopters`, `Value Seekers`, `Wellness & Outdoor`, `Luxury & VIP`), **Require Verified Date of Birth (21+ Gate)** toggle, and live backend eligibility check (`POST /api/v1/pact/eligibility`) reporting consent-verified vs. itemized exclusions (`missing date_of_birth`, `expired psychographic TTL`, `missing consent`).
  3. **Guarantee & Launch**: Plain-English make-good guarantee clause, `Provisional` attribution window indicator, destinations, budget breakdown, and collapsed-by-default feasibility & SLA accordions.
- **PACT Active Tracker & Provisional Attribution Settlement** (`src/components/pact/PactActiveTrackerView.tsx`, `/api/v1/pact/*`):
  - Displays `Provisional` vs. `Finalized` attribution badges, consent-verified delivery progress, quarantined/late-arrival diagnostics drawer, **Simulate Late-Arriving Outcome (-6h)** (`POST /api/v1/pact/simulate-late-event`), **Close Attribution Window & Finalize Make-Good** (`POST /api/v1/pact/finalize-window`), and **Safe Idempotent Replay (DLQ)**.
- **Agentic AI Studio, Support Copilot & Live Storefront** (`AgenticStudioView.tsx`, `XLR8AISupportView.tsx`, `LiveEcommerceStorefrontView.tsx`, `AuditLogsView.tsx`):
  - Gemini-backed AI troubleshooting, interactive Apex Online Gadgets storefront wired to the Web SDK, audit trail, demo reset (`/api/v1/reset-demo`), and Day-0 clear (`/api/v1/clear`).

