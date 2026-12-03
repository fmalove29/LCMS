# Home business expansion: assessment and implementation specification

Date: 3 December 2026 (Asia/Manila). Status: proposed architecture, before production implementation.

This package addresses the twenty pre-implementation deliverables in the supplied master prompt. Proposed tables, commands and screens below are designs, not deployed capabilities. Complete each phase's verification gate before starting the next. No production code or remote data was changed during this assessment.

## 1. Existing system assessment

Reviewed `docs/architecture/clean-architecture.md`, `DESIGN_SYSTEM.md`, root/web package manifests, Next configuration, lending domain contracts, migration SQL, generated database types and live-workflow documentation. Read-only metadata queries inspected the hosted `lendflow` project (`oxooijxeurofgmthoggi`): public/private columns, RLS flags, policy names, function security settings, bucket configuration and migration history. No customer rows, passwords or tokens were read.

| Area | Current evidence | Expansion needed |
| --- | --- | --- |
| Web | Next 16.4.6, React 19.3.1, strict TypeScript workspace; `output: 'export'`; optional catch-all App Router page | Explicit hosting decision before SSR; feature-sized reads and routes |
| Backend | Supabase JS 2.119.2; CLI pinned 3.3.0; hosted PostgreSQL 17; generated database types | Incremental reproducible migrations and regenerated types |
| Identity | Supabase Auth; customers linked by Auth UUID; trusted `private.staff_members` | Configurable staff permissions; enforced account setup |
| Enrollment | Guarded Edge Function creates reserved Auth identity, then customer command | Invitation/setup or trusted password-change gate; current initial password flow has no enforced first-change requirement |
| Catalog | Products, brands, categories; active/version guards; integer centavo price; private photos | Stock policies, separate cost data, suppliers, units, pricing modes |
| Customer orders | `product_orders`: one product, quantity 1–99, Pending only; server price snapshot and idempotency | Unified headers/items, reservation, pre-orders, fulfillment and settlement |
| Lending | Plans, applications/loans, daily installments, immutable terms, review/release | One financed obligation linked to an order; activation with physical release |
| Payments | Pending/post/reverse; installment allocations and history | Cash-order allocation, down payments, refunds and combined statements |
| Inventory/purchasing | No corresponding live tables in inspected schemas | Balances, movements, reservations, suppliers, POs and receipts |
| UI | Shared JSON tokens, React primitives, studio, Flutter companion | Extend existing tokens/status sources and business screens |
| Notifications/reporting | Existing workspace payload includes empty notification arrays; live financial reads | Persisted events, outbox, scoped aggregates, pagination |

Live metadata confirms RLS on all 16 inspected public/private tables. Public command/workspace functions are invokers; privileged guards reside in private with empty search paths. Product-image bucket is private, 5 MiB, JPEG/PNG/WebP; policies allow authorized reads and staff inserts. This is an inventory of controls, not a completed penetration test. Existing test suites cover lending, enrollment, catalog, orders and images; they were not rerun for this documentation-only change.

## 2. Business requirements and scope

Inventory owns physical stock; orders own demand/fulfillment; purchasing owns replenishment; loans own financed receivables; payments own collections. The house is the initial Home Inventory location. Products are sellable SKUs; optional variants become separate SKUs only when needed. Customer access requires administrator enrollment and completed account setup. Anonymous shopping is disabled initially.

MVP includes catalog, one location, integer quantities, stock ledger, regular/pre-order/mixed orders, explicit shortage consent, confirmation/reservation, FIFO allocation, partial receiving/release, cash and daily installment purchases, payments/reversals, in-app notifications and essential reports. Delivery is a fulfillment method, not a courier integration. Multi-location transfers, fractional units, external messaging, gateways, offline financial writes and PWA caching of private data are deferred.

Required invariants:

- `available = on_hand - reserved - unavailable`; all components nonnegative and `reserved + unavailable <= on_hand`.
- Incoming supplier quantities never count as available; pre-order demand never makes stock negative.
- Submission creates demand; confirmation reserves sellable stock; actual release deducts physical stock exactly once.
- Price is snapshotted at customer submission. A changed price requires customer re-review, never silent administrator repricing.
- Whole-term interest and calendar-day installments remain existing rules: first due date is release + 1 day; integer centavos; final installment absorbs remainder. No new monthly frequency in MVP.
- Financed merchandise generates one receivable in the loan; the order's settlement projection references that receivable instead of duplicating it.
- Posted stock and financial records remain immutable; corrections use compensating commands and audit history.
- Missing config, network errors, empty results and unauthorized sessions never substitute fixtures.

## 3. Architecture and hosting decision

Preserve the current static-export client for the first inventory/order increments. Browser Supabase access stays in feature data adapters using `core/supabase/client.ts`; domain owns contracts; composition injects adapters. All financial writes use `execute_lending_command(action, payload, requestUuid)`. Supabase PostgreSQL owns transactions and authorization; narrowly scoped Edge Functions handle Auth administration and any later external delivery.

The master prompt also requests cookie SSR, Server Actions and Route Handlers. These require a deliberate change from static hosting, not an incidental auth edit. Proposed later ADR: deploy Next.js to a runtime-capable host, remove static export, add `@supabase/ssr` browser/server adapters, cookie refresh handling, per-request verified identity and uncached private responses. Server Actions remain thin calls to the same guarded commands. Until that ADR is implemented and verified, no server helper, cookie auth or dynamic route handler belongs in the app. The requested web product requires no additional Flutter development; preserve the existing client and existing RPC compatibility while migrating.

Official references checked on the assessment date: [Next static export restrictions](https://nextjs.org/docs/app/guides/static-exports), [Supabase Next.js SSR](https://supabase.com/docs/guides/auth/server-side/nextjs), [Supabase changelog](https://supabase.com/changelog.md). Installed package versions, rather than examples targeting newer releases, control implementation. Do not upgrade dependencies merely to implement this plan.

## 4. Module dependency diagram

```mermaid
flowchart TD
 UI[Admin and customer presentation] --> C[Feature composition and application services]
 C --> D[Domain contracts and validation]
 C --> A[Supabase data adapters]
 A --> R[Read projections and guarded command RPC]
 R --> O[Orders and fulfillment]
 R --> I[Inventory ledger and reservations]
 R --> P[Purchasing and receiving]
 R --> L[Existing loans and payments]
 O --> I
 P --> I
 O --> L
 R --> N[Audit events and notification outbox]
```

Shared UI receives values/callbacks only. New feature domains must not import SDKs or another feature's concrete adapter. Cross-module transactions live in SQL, avoiding a chain of independent SDK mutations.

## 5. End-to-end process

```mermaid
flowchart LR
 E[Staff enrolls customer] --> S[Customer completes setup]
 S --> B[Browse safe catalog]
 B --> Q[Review price and shortage choice]
 Q --> O[Submit order]
 O --> C[Staff confirms]
 C --> A[Reserve available units]
 C --> P[Procure outstanding demand]
 P --> G[Receive physical stock]
 G --> A
 A --> V[Verify payment or approved financing]
 V --> F[Release goods atomically]
 F --> H[Complete fulfillment]
 H --> X[Collect remaining installments]
```

## 6. Order and pre-order workflow

One header and item model handles all demand. Order type is derived from stock/pre-order intent at confirmation and retained in history. Settlement and overdue are independent of fulfillment.

- Pending confirmation → Confirmed → Allocated / Partially Allocated / Awaiting Stock → Preparing → Ready for Pickup or Ready for Delivery → optional Out for Delivery → Partially Fulfilled / Completed.
- Pending may be rejected or cancelled. Confirmed unreleased quantities may be cancelled, releasing reservations. Released quantities require a return/refund workflow rather than cancellation.
- For 5 requested with 2 available, customer chooses available-only (2), split (2 plus 3 preorder), or full preorder (5) when enabled. Record the selected policy per line. Stock changes at confirmation that violate that policy return a review conflict.
- Outstanding demand equals requested minus cancelled minus released minus currently reserved. Full-preorder intent queues the whole quantity for future allocation according to its recorded policy.
- Allocation processes confirmed demand by confirmation timestamp then item ID; authorized priority override requires a reason and audit event. Supplier receipts can allocate eligible demand within the same transaction.
- Loan rejection/cancellation and reservation expiry cancel eligible unreleased reservations atomically. Expiry uses server timestamps and a guarded scheduled worker; concurrent release locks the same rows.

## 7. Inventory lifecycle

```mermaid
flowchart LR
 R[Beginning balance or goods receipt] --> H[On hand]
 H --> A[Available]
 A --> V[Reserved: physical count unchanged]
 V --> F[Released: on hand and reserved decrease]
 V --> A
 A --> D[Unavailable or damaged]
 D --> A
 H --> J[Authorized adjustment or supplier return]
```

Physical movements and reservation events are separate ledgers. Every movement captures number/type/date, product/location, quantity in/out, unit cost, previous/ending on-hand balance, reference, remarks, actor and timestamp. Weighted-average cost uses server decimal precision internally; posted value/cost snapshots round to centavos under one documented rule. Release records cost of goods at that time. Gross profit never uses the latest catalog cost or treats loan principal collection as new sales.

## 8. Entity relationship diagram

Existing names and text primary keys are retained; new entities use UUIDs and reference existing text IDs without conversion.

```mermaid
erDiagram
 customers ||--o{ product_orders : places
 product_orders ||--|{ order_items : contains
 products ||--o{ order_items : requested
 brands ||--o{ products : classifies
 categories ||--o{ products : classifies
 products ||--o{ inventory_balances : stocked
 stock_locations ||--o{ inventory_balances : holds
 order_items ||--o{ stock_reservations : reserves
 inventory_balances ||--o{ stock_reservations : supplies
 inventory_balances ||--o{ inventory_transactions : records
 product_orders ||--o{ order_fulfillments : releases
 order_fulfillments ||--|{ order_fulfillment_items : contains
 order_items ||--o{ order_fulfillment_items : fulfills
 suppliers ||--o{ purchase_orders : supplies
 purchase_orders ||--|{ purchase_order_items : contains
 purchase_order_items ||--o{ purchase_order_demand_allocations : covers
 order_items ||--o{ purchase_order_demand_allocations : demands
 purchase_orders ||--o{ goods_receipts : receives
 goods_receipts ||--|{ goods_receipt_items : contains
 purchase_order_items ||--o{ goods_receipt_items : received
 product_orders |o--o| loans : finances
 customers ||--o{ loans : borrows
 loan_plans ||--o{ loans : snapshots
 loans ||--|{ loan_installments : schedules
 customers ||--o{ payments : pays
 payments ||--o{ payment_allocations : allocates
 loan_installments ||--o{ payment_allocations : settles
 product_orders ||--o{ payment_allocations : settles_cash
```

The optional order allocation link and installment link are mutually exclusive per allocation. Financing relationship is unique for an order, with application decisions/history on the existing loan record.

## 9. Table specifications and integration migration

Conventions: UUID for new entity PKs, bigint centavos, integer quantities, timestamptz audit timestamps, server business dates in Asia/Manila, integer version on mutable aggregates. Every FK gets an access-path index; history uses `(parent_id, created_at, id)`. Exposed tables require RLS and explicit grants. No cascade deletion of posted records.

| Table / change | Required fields and constraints |
| --- | --- |
| products (extend) | barcode, unit, min/target stock, supplier lead days, preorder/cash/installment/track flags, installment price; nonnegative levels and prices; unique SKU remains |
| private.product_costs (new) | product_id PK/FK, purchase_cost; no customer grants; never add cost to customer-readable products |
| suppliers / supplier_products | supplier contact, active/version; unique supplier/product, supplier code, cost and lead time; staff-only |
| stock_locations | UUID, unique code, name, active; one Home Inventory row through migration |
| inventory_balances | composite unique product/location; on_hand/reserved/unavailable, cost value, version; checks enforce stock invariant |
| inventory_transactions | UUID, unique number and posting source, product/location, in/out, cost, before/after, reference, actor/date/reason; append only |
| stock_reservations | UUID, item/location, reserved/released/cancelled quantities, expiry; nonnegative remainder; append-only reservation events capture changes |
| product_orders (evolve) | existing ID/customer/date preserved; number, method, fulfillment/payment states, subtotal/discount/fee/total, expected date, remarks/version |
| order_items | UUID, header/product FK, immutable SKU/name/price snapshots, requested/cancelled/released counts, shortage choice, expected date; positive requested; terminal counts <= requested |
| order_status_history | UUID, order, from/to, actor/reason/time; append only |
| order_fulfillments / items | UUID, order, release number/date/reference; item/quantity and inventory movement link; unique source prevents repeated stock-out |
| purchase_orders / items | supplier, number, status/version, expected date; product, ordered/cancelled/received quantities, cost; receipt cannot exceed outstanding |
| purchase_order_demand_allocations | PO item/order item/quantity, unique pair; exclude already covered demand from procurement totals |
| goods_receipts / items | PO, supplier reference, status/version, posted time; PO item, location, accepted/rejected quantities, actual cost; unique posting source |
| stock_adjustments / items | location, reason, review status/version; product, signed quantity or damage/recovery action; atomic post and compensating reversal |
| loans (extend) | nullable unique order_id, activation state, verified down payment; reuse existing term snapshots and installment tables |
| payment_allocations (extend) | optional order_id or installment target, exactly one; positive amount; posted totals <= payment and target due; preserve legacy installment links |
| payments/events (extend) | distinguish payment/refund/reversal, original reference; never delete history or silently change posted allocations |
| notifications | recipient Auth UUID, event ID, type, safe message/reference, created/read time; unique recipient/event/type |
| private.notification_outbox | event payload, dedupe key, attempt/retry/delivered time; workers only |
| private.staff_permissions | staff FK, permission code; unique pair; trusted owner maintenance only |
| private.account_setup | Auth UUID, setup requirement, completion evidence/time; never password storage; guards and read policies enforce setup |
| private.audit_events / settings / sequences | guarded audit, versioned business policies and document counters; no client writes |

Migration sequence: add nullable header fields and child tables; backfill one item per legacy `product_orders` row preserving ID, price, total and Pending intent; compare counts and sums; implement compatible reads and `order.place` translation; update UI/adapters to multi-item shape; validate constraints; only later retire legacy single-item columns after all clients migrate. Existing pending requests have no historic inventory allocation: require explicit stock-aware confirmation after opening balances are reconciled. Never infer physical stock from historical order totals.

Do not create duplicate customers/profiles/roles, loan applications, payment schedules or idempotency tables. Reuse `customers`, `private.staff_members`, `loans`, `loan_installments`, `payments`, `payment_events`, `private.command_receipts` and the enrollment function. A multiple-image relation and structured address table may be added when their screen requirements are implemented.

## 10. RLS policy matrix

All new exposed tables: RLS on; authenticated SELECT only where specified; no direct transactional INSERT/UPDATE/DELETE, including staff. Writes occur through guarded commands. Anonymous access is denied except existing non-sensitive application metadata.

| Resource | Owner | Assigned staff | Customer |
| --- | --- | --- | --- |
| Safe products/brands/categories | All | Catalog read | Active published rows after setup |
| Costs/suppliers/inventory/POs/receipts | All | Explicit module permission | None |
| Customers | All | Customer read permission | Own Auth-linked row |
| Orders/items/status/fulfillments | All | Order read permission | Own header and children via header ownership |
| Loans/installments/events | All | Lending read permission | Own via customer linkage |
| Payments/allocations/events | All | Finance read permission | Own; ownership must hold for every allocation target |
| Plans | All; maintain owner only | Read | Safe quoted terms needed for application only |
| Notifications | Own/inbox scope | Own/inbox scope | Own recipient UUID |
| Membership/permissions/receipts/outbox/setup | Guarded internal operations | No direct access | No direct access |

Customer availability is a safe projection of sellable quantity and ETA, never raw ledger/cost rows. Use a narrowly guarded projection RPC if base-row/column grants cannot safely express the result. A security-invoker view alone cannot hide costs if customers retain SELECT on the underlying cost columns. Keep cost fields in private tables and audit all RPC/workspace/realtime serialization paths. Setup gating must apply to direct queries and storage, not only routing. Disabled customers retain historical records under existing policy but cannot submit new orders.

## 11. Role and permission matrix

Owner has all capabilities; only owner maintains plans and staff grants. Staff defaults to no new module permissions until granted. Customer can submit/cancel eligible own demand, read own obligations and mark own notifications read, never approve or post.

| Permission | Staff when assigned | Customer |
| --- | --- | --- |
| catalog.read / catalog.write | Browse / encode | Safe read only |
| inventory.read / inventory.receive | View / receive goods | No |
| inventory.adjust / inventory.release | Reviewed adjustments / release | No |
| orders.read / orders.process | View / confirm/reject/cancel | Own submit and eligible cancel commands |
| purchasing.read / purchasing.write | View / draft and confirm POs | No |
| customers.read / customers.enroll | View / protected enrollment | Own profile read |
| lending.read / lending.review | View / approve within policy | Own view/application |
| finance.read / finance.post | View / record/post | Own history |
| finance.reverse / reports.read | Reverse with reason / reports | Own statement only |

Private staff membership and permissions are checked each operation. Neither user_metadata nor hidden navigation grants authority.

## 12. Command and read RPC specifications

Expose existing `execute_lending_command(p_action text, p_payload jsonb, p_request_id uuid)` as invoker; route to fixed-search-path private functions with explicit actor/permission checks and revoked default execution. Preserve response compatibility (`id`), adding version/status where clients support it. Use stable structured errors for forbidden, invalid input, stale version, availability conflict, duplicate reference and invalid transition. Map to safe UI messages without SQL details.

| Action family | Inputs beyond request UUID | Atomic result |
| --- | --- | --- |
| product.save / references | Reviewed record version, allowed catalog fields | Validate active references; no cost serialization |
| order.place | Lines with product/version/quantity/shortage consent, method/payment type | Derive customer, server price snapshots, pending header/items; reject unsupported client totals |
| order.confirm | order/version, fulfillment policy | Lock stock, reserve permitted quantity, queue outstanding demand, status/audit |
| order.cancel / reject | order/version, reason, eligible item quantities | Guard ownership/state, release reservations and demand |
| purchase.save / confirm | PO/version, supplier, lines/costs | Persist procurement, incoming from confirmed outstanding only |
| receipt.post | receipt/version, PO/version, accepted lines/location | Physical stock-in, costing, PO received count, demand allocation, events |
| inventory.adjust / reverse | adjustment/version, quantities/reason, original reference | Enforce nonnegative sellable stock; compensating movement |
| order.fulfill | order/version, release lines, date/reference | Verify reservation and payment/financing; deduct stock once; activate linked loan/schedule where applicable |
| loan.save / decide | Existing inputs plus unique order link and reviewed planVersion | Preserve term snapshot; rejection releases eligible reservations |
| payment.save / post / reverse / refund | Existing version/reference plus explicit order or installment targets | Validate same customer, available payment/due totals, retain history |
| notification.read | own notification ID/version | Mark own notification read only |

Read RPCs: paged safe catalog, inventory availability, inventory ledger, procurement requirements, order details, customer statement and dashboard/report aggregates. Inputs use bounded page size, stable cursor, allowlisted sort/filter, date range and permission scope. Keep `lending_workspace` compatible during transition but stop extending its whole-dataset payload for reports.

Global transaction protocol: authenticate and authorize; validate payload shape; claim actor/request receipt and verify identical action/payload on retry; acquire aggregate and stock locks in one documented order; recheck versions/state; perform movements, allocations, status, audit and outbox; commit result receipt in the same transaction. Sort stock locks by location/product IDs; use one shared lock-order specification across confirm, receipt, cancel, adjustment and fulfillment. Lock affected demand/order sets in stable ID order before balance rows; retry deadlock/serialization failure with the same request ID. Missing balance rows must be inserted safely before locking. Any required failure raises and rolls back the entire command. Database uniqueness also guards source postings across different UUIDs. No network operation inside a SQL transaction.

## 13. Storage specification

| Bucket | Read | Write and lifecycle |
| --- | --- | --- |
| product-images (existing private) | Staff or customer authorized for referenced active product; signed URLs | Staff immutable actor/UUID objects, JPEG/PNG/WebP <=5 MiB; replacement creates new object; removal clears reference |
| payment-proofs (proposed private) | Same customer or finance permission via linked payment | Validated upload reservation binds owner/payment; image/PDF <=5 MiB; no arbitrary relinking |
| purchase-documents (proposed private) | Purchasing permission | Authorized staff invoice/PO attachment; image/PDF <=10 MiB |
| customer-documents (proposed private, only if needed) | Linked customer or designated enrollment reviewer | Narrow document purpose, validated image/PDF <=5 MiB |

Validate extension-independent MIME/bytes and size server-side, object path and target ownership; short-lived signed downloads; no public private-document URLs. No overwrite/delete of evidence objects from clients. Orphan cleanup is an audited retention task after a grace period, never a client Reset operation. Product-image public access is unnecessary because shopping requires enrollment.

## 14. Next.js folder structure and dependency plan

Retain `apps/web/app/[[...path]]/page.tsx` and existing route mapping initially. Add explicit routes only with the hosting/routing ADR.

```text
apps/web/src/core/supabase/       config, browser singleton, generated types
apps/web/src/features/lending/   existing financial contracts/adapters/composition
apps/web/src/features/catalog/   domain/, data/, presentation/, composition.ts
apps/web/src/features/inventory/ domain/, data/, presentation/, composition.ts
apps/web/src/features/orders/    domain/, data/, presentation/, composition.ts
apps/web/src/features/purchasing/domain/, data/, presentation/, composition.ts
apps/web/src/features/reports/   domain/, data/, presentation/, composition.ts
apps/web/src/features/notifications/ same feature boundaries
packages/react-ui/              presentation-only components
packages/design-tokens/tokens/  JSON sources, regenerate outputs
supabase/migrations/            reproducible additive changes
supabase/tests/                 rollback-only synthetic SQL suites
supabase/functions/             enrollment and justified workers
```

Extract existing catalog code gradually with re-exports to avoid a parallel implementation. Add pinned React Hook Form + Zod for client validation, TanStack Query for paged synchronization, TanStack Table for controlled server-paged tables, Recharts for aggregate reporting and Lucide icons if not already supplied by shared UI. Confirm exact lockfile versions before installation. Server validation remains authoritative. Add `@supabase/ssr` only with runtime migration. Every dependency must have an actual consuming feature and lockfile change.

## 15. Administrative screen inventory

| Navigation | Screens and main actions |
| --- | --- |
| Dashboard | Inventory/order/financial KPIs; drill-down; overdue and deliveries |
| Catalog | Existing products, brands, categories; extend pricing/photos/policies |
| Inventory | Overview, movements, reservations, adjustment review, replenishment |
| Sales | Orders, filtered pre-orders, order detail, confirmation, pick/release |
| Purchasing | Suppliers, PO editor/detail, receiving and partial receipt review |
| Customers | Existing enrollment/list; detail, statement and setup status |
| Lending | Existing applications/review/loans/schedules; linked financed-order summary |
| Finance | Existing payments/post/reverse; cash allocations, refunds, collections |
| Reports | Stock/value/movements, sales/margin, demand, PO, customer and collection reports |
| Settings | Owner plan maintenance; permissions, stock/release/expiry/notification policies |

## 16. Customer screen inventory

Desktop: Home, Shop, My Orders, My Loans, Payments, Profile; header cart/notifications. Mobile: Home, Shop, Orders, My Loans, Account with header cart/inbox. Screens: existing login plus setup/reset, catalog/search/filter, product details, cart, checkout, review, order timeline with partial allocation/release, financed application/terms, loan schedules, payment history, statement, inbox and profile. Administrative navigation is absent for customers.

## 17. Wireframes and interaction rules

Reuse teal/Inter/spacing/status tokens, existing 256px collapsible sidebar and 64px header. New status names originate in shared JSON and generated outputs. Text accompanies every status. Tables become readable cards on compact widths; preserve 48px touch targets and keyboard/focus behavior.

```text
ADMIN INVENTORY (wide)
[Sidebar] [Inventory                 Search     Account]
          [On hand] [Reserved] [Available] [Incoming]
          [Search SKU] [Brand] [Availability] [Location]
          Product | On hand | Reserved | Available | ETA | Actions
          [Pagination]                         [Receive stock]

CUSTOMER SHOP (390px)
[Shop                         Cart(2)  Inbox]
[Search products                           ]
[Category] [Brand] [Availability] [Price]
[Photo] Name / brand
        PHP price  [In stock: 2]
        [View product / Order now]
[Home] [Shop] [Orders] [My loans] [Account]

CHECKOUT SHORTAGE REVIEW
Requested: 5    Available now: 2
( ) Buy 2 only
( ) Buy 2 and pre-order 3
( ) Pre-order 5 (when policy permits)
[Pickup / Delivery] [Cash / Installment]
[Server-reviewed totals and daily loan terms]
[Back] [Confirm order]

ADMIN ORDER DETAIL
[Order number] [Fulfillment] [Settlement] [Overdue separately]
Customer | delivery/pickup | expected date
Item | requested | reserved | awaiting | released | cancelled
Timeline: submitted > confirmed > received > ready > released
[Confirm] [Receive linked PO] [Release selected quantities]
Confirmation shows exact quantity, payment requirement and stock effect.
```

All screens need scoped loading, empty, error/retry, invalid input, success, unauthorized and stale-review states. The shell stays mounted. After a committed command invalidate/read affected projections; retain request UUID for ambiguous response retries. Realtime is a read invalidation hint, never permission or stock enforcement. Reset filters must never mutate business records. Private data is never cached for offline PWA use.

## 18. Phased implementation roadmap

| Phase | Implementation increment | Gate before next phase |
| --- | --- | --- |
| 1 Foundation | Hosting ADR, permission guards, account setup gate, types and migration rehearsal; reuse Auth/enrollment | Owner/staff/customer/anonymous/setup tests; no automatic promotion; compatibility smoke tests |
| 2 Products | Extend policies/prices/units/suppliers; isolate cost; images | Cost inaccessible via Data API/RPC/storage/realtime; catalog version tests |
| 3 Inventory | Home location, counted opening stock, ledger/reservations/adjustments, availability | Stock invariants, immutable ledger, rollback and competing-reservation tests |
| 4 Orders | Header/item migration, cart/shortage consent, confirmation/cancel/partial release | Legacy preservation; regular/preorder/mixed/concurrent order acceptance tests |
| 5 Purchasing | Demand netting, POs, partial receipts, FIFO allocation | No duplicate procurement coverage or receiving; atomic receive/allocation |
| 6 Loan integration | Unique financed order, approval/down-payment requirement, release activation | One receivable; one stock-out; exact daily schedule; rejection/expiry releases stock |
| 7 Payments | Order/loan allocations, down payments, refunds/reversals, statements | No over-allocation/cross-customer targets; history and balance restoration |
| 8 Reports/notifications | Server aggregates, valuation/COGS, outbox/inbox/reminders | Reconcile totals to ledgers, dedupe events, recipient isolation and timezone checks |
| 9 Release | RLS/concurrency/E2E/accessibility/performance, backup/restore rehearsal and UAT | All acceptance tests, advisors, reproducible migrations and deployment runbook |

Each phase delivers complete source, created/modified file manifest, migrations/RLS/functions, regenerated types, Zod schemas, error mapping, meaningful automated tests, setup instructions, architecture decisions and explicit known limitations. No placeholder buttons or fabricated dashboard values count as completion. Do not deploy unverified phases as production-ready.

## 19. Acceptance criteria

Map these directly to the supplied sixteen acceptance tests:

| Test | Required evidence |
| --- | --- |
| 1 In-stock order | 10 physical, confirm 3 => 10/3/7; release => 7/0/7 |
| 2 Zero stock | Enabled preorder accepts demand, all stock quantities remain zero |
| 3 Replenishment | Receive 10 against confirmed demand 3 => on-hand 10/reserved 3/available 7 |
| 4 Partial availability | Request 5, stock 2, explicit split => reserved 2/outstanding 3 |
| 5 Cancellation | Cancel unreleased reservation 3 => physical 10/reserved 0/available 10 |
| 6 Concurrency | Two distinct customers compete for 1 unit; exactly one allocation, other gets explicit conflict/preorder choice |
| 7 Item loan | Approved/down-payment-satisfied release posts one movement; later collections post none |
| 8 Duplicate receipt | Same UUID retry and different UUID repeated posting both leave one stock-in |
| 9 Partial receipt | PO 10, receive 4 => incoming 6, Partially Received |
| 10 Cross-customer | A cannot read B's headers, child rows, loans, payments, inbox or private objects through direct APIs |
| 11 Direct stock writes | Customer INSERT/UPDATE/DELETE denied; unauthorized RPC denied |
| 12 Price tampering | Submitted PHP100 for PHP500 product rejected or authoritative PHP500 used; no receipt with tampered price |
| 13 Rollback | Inject failure after movement insertion; no balance, PO, allocation, audit or outbox partial commit |
| 14 Disabled preorder | Zero stock and disabled flag rejects requested demand |
| 15 Mixed basket | One header tracks separate stocked and outstanding quantities correctly |
| 16 Cost privacy | No cost from table grants, projection, workspace, RPC, image metadata or realtime payload |

Additional gates: stale product/order/plan versions, duplicate financed obligation, cancellation racing release, receipt racing reservation, payment reversal racing fulfillment, repeated outbox delivery, disabled/setup-required accounts and backward-compatible legacy clients. Test partial releases and returns across multiple receipts, including cost snapshots and prohibition on cancelling already released goods.

## 20. Security, testing and operational strategy

Run SQL suites in isolated local/staging environments with synthetic users and rollback fixtures, never seed live customer data. Exercise RLS as actual anon, customer A/B, staff with/without each permission, inactive staff and owner; test direct SQL/Data API/RPC/Storage paths, not only UI. Use two independent database sessions for race tests; transaction rollback tests must assert every dependent table. Reconcile balance caches to immutable movement/reservation ledgers and investigate mismatches rather than clamping negatives.

Run web typecheck, Vitest, build, relevant Playwright flows, architecture and token drift checks for each applicable code phase; Flutter analyze/tests when shared contracts or RPC serialization affect that client. Inspect security/performance advisors after schema changes. Check bounded queries/index plans and pagination under realistic synthetic volume. Test keyboard flow, focus return, screen-reader labels, contrast, 320/390px layouts and reduced motion. Human UAT, assistive technology, native device tests, runtime hosting and live transactional paths remain unverified until exercised.

Setup/runbook for implementation: install locked dependencies with npm ci; configure ignored publishable-key-only client environment from existing templates; run local Supabase via installed CLI help-discovered commands; apply migrations from a clean database; deploy the protected enrollment function where required; bootstrap the owner only through the explicit administrator procedure; generate database types; run SQL and application gates; rehearse additive upgrade against a sanitized schema copy. Before production deployment capture backup/restore evidence, migration checksums, configuration and advisor results. Prefer forward corrective migrations; never delete posted records to roll back a release.

Account setup requires trusted completion evidence: a browser flag or ordinary profile update cannot clear the gate. Prefer a single-use invitation/setup flow verified by a protected Edge Function, or verify a required Auth password update before clearing a server-owned requirement. Auth/Postgres operations remain recoverable across partial failures; do not store credentials in receipts or logs. Rate-limit sensitive enrollment/setup endpoints, restrict public signup, and validate every command independently.

### Assessment validation and limitations

Only this planning document was created. Live access was metadata-only; no migrations, Auth changes, storage writes or commands were executed. Source/test documentation was inspected, but the full application test suite, security advisors and transaction tests were not executed during planning. Live function bodies, all grants, Auth dashboard settings and all deployment infrastructure were not exhaustively audited. Re-inspect exact definitions, constraints, privileges and schema drift before writing a migration. The repository resolves Git at a parent home directory; avoid broad git add/status operations and use workspace-scoped paths for subsequent work.
