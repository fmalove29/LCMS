# Live lending validation · 2026-11-24

Next.js and Flutter use the hosted LendFlow Supabase project. Business routes use committed server snapshots; synthetic fixtures are confined to catalogs and tests. The .NET backend is absent.

| Check | Result |
| --- | --- |
| Next.js TypeScript and production static export | Passed |
| React/domain/Supabase adapter tests | 23 passed |
| Flutter analyzer | No issues |
| Flutter app and Supabase adapter tests | 16 passed; 5 lending tests rechecked after sharing the canonical fixture |
| Shared Flutter UI analyzer and tests | No issues; 7 passed |
| Configured Flutter web build | Passed |
| Token and catalog generation drift | Passed |
| Domain/shared UI architecture boundaries | Passed |
| Hosted PostgreSQL lending and RLS integration | Passed; all synthetic records/users rolled back |
| Hosted owner authorization | Confirmed isOwner=true and isStaff=true for the newly created account |
| Production npm dependency audit | Zero vulnerabilities at integration verification |
| Static browser workflows, session isolation, responsive layouts and accessibility | 9 passed; light/dark at 1440, 768, 390 and 320px; no axe violations in the four tested forms |

The PostgreSQL integration covers whole-term pricing and daily centavo rounding, immutable saved terms after plan maintenance, stale plan/record versions, idempotency, loan review/release, pending payment behavior, posting with current balances, overpayment rejection, reversal and customer/staff/anonymous authorization. The hosted database has one active owner and no seeded customers, loans or payments.

Browser tests use intercepted Supabase HTTP responses to exercise the production static UI. SDK adapter tests also use synthetic HTTP responses. They verify request/response contracts; the SQL integration separately exercises actual hosted transactions and RLS. A real-user password sign-in has not been exercised, and no password was requested or read. The owner's actual database access was verified using authenticated role/identity claims in a rollback-only SQL query.

Supabase security advisors report no schema/RLS/function findings. Auth reports **Leaked Password Protection Disabled**; see [Supabase's setting documentation](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). This project-level Auth setting remains unchanged. The missing composite allocation foreign-key index was added; unused-index informational notices are expected on the empty business database.

The screenshot gallery distinguishes current live UI tests from historical prototype captures. Automated accessibility checks and responsive screenshots are review evidence, not complete WCAG conformance or stakeholder acceptance.

Android SDK command-line tools/licenses, full Xcode and CocoaPods remain incomplete on this machine. Native Android/iOS builds, signing and physical-device tests have not been executed. Flutter web is the verified build target.

## Customer Auth enrollment · 2026-12-02

The initial-password minimum is now 6 characters (maximum 128) in the form and deployed Edge Function version 2. The 31-test suite and production build passed; the browser enrollment/reload case passed with a six-character password. The handler tests also reject passwords shorter than six characters. Browser validation uses synthetic intercepted responses and creates no live Auth account.

- Hosted migration `20261202073217_customer_auth_enrollment.sql` is applied and the `enroll-customer` Edge Function is deployed. The local migration filename matches hosted history. Public TypeScript schema types were regenerated from the hosted database.
- Web typecheck and webpack production build passed. The unit/adapter suite passed 31 tests, including seven Edge handler cases for authentication, authorization, replay, failed-commit recovery, duplicates, concurrent creation and invalid input. The Edge entrypoint was typechecked against the installed pinned Supabase SDK; a standalone Deno CLI is unavailable locally.
- PostgreSQL enrollment and existing lending integration suites passed on the hosted schema inside transactions that rolled back all synthetic records. These verify private reservation denial, metadata-independent staff checks, customer isolation, missing Auth rejection, password-free SQL storage and idempotent completion.
- Browser checks use intercepted synthetic Auth/Edge/RPC responses. Enrollment, reload, duplicate email rejection, stable request UUID retry, retained staff session and existing loan/payment workflows are covered. No real customer Auth account or invitation email was created during validation; a real staff enrollment remains the live end-to-end check.
- The deployed endpoint returned 204 for CORS and 401 for missing/invalid credentials. Schema/RLS/function advisors reported no new findings; the existing Auth leaked-password-protection warning remains unchanged.

## Page skeleton loading · 2026-12-02

`AppSkeleton` and `AppPageSkeleton` are registered in the shared 51-entry catalog, with examples, Storybook and Widgetbook previews. Web route navigation, Suspense, account/workspace initialization and simulated page loading now show skeleton layouts with the existing top loader. Flutter account, lending and plans pages use the native counterpart. Components contain no feature providers, data fetching or synthetic customer records.

Web typecheck, 31 unit/adapter tests, the webpack production build and all 20 browser tests passed. Browser checks cover layout selection, mobile width, reduced motion, navigation/account loading, and clearing placeholders on success and error. Flutter app/shared-UI analysis passed; all 16 app tests and eight shared-UI tests passed, including native skeleton semantics and reduced motion. Architecture, token and generated catalog/example drift checks passed. The mobile form skeleton was visually inspected in dark mode.

## Page-only loading boundaries · 2026-12-02

The web shell and live provider now live above routed pages in `AppProviders`. The sidebar/header remain mounted during initial/session loading, errors and client navigation. Page skeletons, route overlays and top progress bars are confined to the positioned main page container. The mobile drawer stays mounted while hidden so its pending links can continue rendering feedback in the page.

Web typecheck, the 31-test unit/adapter suite and the webpack production build passed. All 24 browser tests passed, including static navigation before hydration, expanded/collapsed sidebar interaction and persistence through navigation, page-bound loader geometry, and mobile drawer interaction while a destination is pending. Architecture, formatting, token and generated-catalog checks passed. Flutter code was unchanged; its loading content already sits outside the navigation rail/bottom bar.

## Product catalog maintenance · 2026-12-02

Staff maintenance is available at `/products`, `/products/brands` and `/products/categories`. The hosted migration `20261202092951_product_catalog_maintenance.sql` adds RLS-protected catalog tables, a guarded private command handler and catalog records in the workspace snapshot. The local filename matches hosted migration history, and public TypeScript types were regenerated from the hosted schema.

Web typecheck, 35 unit/adapter tests and the webpack production static export passed. All 29 browser tests passed, including five catalog checks with synthetic intercepted Supabase responses: setup and creation, edited prices saved in centavos, reload, renamed references, linked brand/status filters, deactivation guards, duplicate names/codes, stale versions, customer denial and 320px light/dark form accessibility. Existing enrollment, lending, payment, session-isolation and page-only loading checks passed. Desktop catalog and narrow dark form screenshots were visually inspected.

Flutter app and shared-UI analysis passed with no issues; all 16 app tests and eight shared-UI tests passed. Architecture boundaries, token drift, generated catalog/status drift, four token tests and changed TypeScript formatting checks passed. Shared status JSON now supplies catalog Active/Inactive labels to both platforms; native catalog maintenance screens are not part of this change.

The hosted catalog SQL suite and existing lending/enrollment suites passed inside rollback-only transactions. They cover actual database commands, record versions, centavo validation, unique names/codes, reference dependencies, request replay, metadata-independent staff checks, RLS and denied direct writes. No synthetic users or business records were retained. Security/performance advisors reported no new findings; the existing Auth leaked-password-protection warning remains unchanged. A real staff browser save against hosted Auth remains unverified; browser tests use intercepted requests.

## Customer loan access and product ordering · 2026-12-02

The hosted migration `20261202101028_customer_product_orders.sql` is applied and matches local migration history. Active enrolled customers can browse the active catalog and submit pending single-product order requests on web and Flutter. Web has customer navigation and a Home screen; staff see product orders at `/orders`. Orders snapshot the reviewed catalog price and derive customer identity on the server. Orders do not create loans, payments or inventory reservations.

Web typecheck, all 36 unit/adapter tests and the Turbopack production static export passed. Five customer browser tests passed against the production export: customer navigation and own-loan details, order confirmation/history after reload, stable UUID retries without false success, unlinked-account denial, and 390px light/dark review accessibility with no axe violations. The five existing catalog browser tests and four page-loading/sidebar regression tests also passed. Light/dark review screenshots were visually inspected. Browser Auth/RPC responses are synthetic; an actual enrolled-customer browser sign-in and order against hosted Auth remain unverified.

Flutter analysis passed with no issues and all 19 app tests passed. The new tests cover reviewed product version/quantity, retained request UUID after a failed submission, committed confirmation, and 390px product screens with 200% text in light/dark themes. Physical devices and native builds were not exercised for this change. Architecture, token drift, generated catalog/status drift and four token tests passed.

All four hosted SQL suites passed: lending core, customer enrollment, catalog maintenance and customer orders. Customer-order integration checks two customer identities against loan/detail/schedule/event RLS, own-order visibility, server totals and saved price snapshots, replay and changed-key rejection, invalid quantities/overrides, stale product versions, inactive products, disabled/unlinked/anonymous accounts, and denied direct writes. Every suite rolls back its synthetic rows; a separate query confirmed no ordering-test Auth users or customers remained. Security advisors found no new schema/RLS/function issues; the existing Auth leaked-password-protection setting remains unchanged.


## Customer product storefront · 2026-12-03

Only the customer `/products` page changed to a Shopify-inspired collection view. Staff keep the existing catalog table, forms and maintenance routes. The storefront uses saved catalog records with category tabs, responsive product cards, search, brand/centavo price filters, name/price sorting, removable filter chips and 12-product pagination. Cards preserve the existing guarded order review and request-UUID retry flow. No schema, Auth, repository, financial-command or Flutter changes were required. Product imagery remains explicitly labeled placeholders because the current catalog has no image field.

Web typecheck and the Turbopack production static export passed, along with all 36 unit/adapter tests. Customer browser cases cover search/category/brand/price combinations, invalid ranges, reset, sorting, pagination, inactive-product exclusion, keyboard product selection, order confirmation/history/retry and unlinked-account denial. The six storefront accessibility cases passed at 1440, 390 and 320px in light/dark themes with reduced motion, including expanded mobile filters and no horizontal overflow. Five staff catalog cases and four persistent-navigation/loading cases also passed. The final six responsive cases were rechecked after the scoped dark hover-contrast correction.

The image action has an inset focus outline and independent decorative media captions. The existing shell account button now uses hidden text to name its action, while the brand link uses its visible wordmark. These semantic changes preserve the staff UI appearance. Architecture, token/catalog drift and changed-file formatting checks passed. Desktop and mobile grid/filter screenshots were visually inspected and saved in the screenshot gallery. Browser Auth and catalog responses are synthetic; no live customer data was created or changed. Flutter checks were not rerun for this web-only presentation change.


## Product image upload · 2026-12-03

Hosted migrations `20261203022022_product_images.sql` and `20261203022218_product_image_visibility.sql` are applied and match local history. Public TypeScript types were regenerated. The product form supports preview, upload on save, replacement and reference removal for JPG/PNG/WebP up to 5 MB. Web catalog thumbnails, customer storefront/order review and Flutter product cards display private signed photos. Customers have no upload controls or Storage write authorization.

Web typecheck and the production static export passed. All 39 unit/adapter tests passed, including exact-byte replay after an ambiguous upload, rejected MIME/size inputs and partial signed-image failures without loss of financial records. Browser cases passed for upload/preview/reload, replacement, removal and same-file reselection; customer display and order review; retained form values after upload/save failures; upload-path reuse; invalid/oversized files; and cancellation without upload. The 18 customer storefront/existing catalog checks also passed, including 1440/390/320px light/dark accessibility. Photo previews and saved-photo customer screenshots were visually inspected. Browser Storage and Auth responses use synthetic intercepted data and a synthetic PNG; no live file was uploaded by these tests.

Flutter analysis passed with no issues; all 20 app tests passed. The added SDK test checks private photo signing and recovery from a signing outage while preserving loan records. Native device builds were not exercised. Architecture, generated token/catalog drift and changed TypeScript formatting checks passed.

The hosted photo SQL suite passed against actual RLS/catalog functions using rollback-only synthetic Storage metadata. It checks bucket restrictions, trusted staff actor folders, customer active-product reads, denied customer/unlinked/anonymous access, invalid/nonexistent references, preserved image paths for older clients, replay, reference removal and denied overwrite. Existing catalog and customer-order SQL suites passed. A separate query confirmed no synthetic Auth users or image metadata remained. The SQL test creates no physical Storage files; a real Auth-to-Storage upload remains a manual end-to-end check. Security advisors reported no new schema/RLS/function findings; the previously recorded Auth password-protection setting is unchanged.

## Inventory/order connection · 2026-12-03

Implemented locally: `/inventory`, receipts/opening counts, signed stock adjustments, staff confirmation/reservation, cancellation, whole-order physical release, customer sellable quantities, stock-aware submission, order versions, shared status badges and guarded SQL commands. Existing requests and prices are preserved. Release completes physical fulfillment only; order settlement, item-loan activation, pre-orders and partial fulfillment remain outside this increment.

Validation passed: web typecheck, 39 unit/adapter tests, production static export including `/inventory`, architecture checks and token drift; Flutter analysis and all 20 app tests; 13 existing customer-portal browser cases plus two inventory cases for receipt submission and reserve/release. The inventory browser case checks 390px overflow and a visually inspected screenshot. Browser sessions/RPC responses are intercepted synthetic data.

All six SQL suites passed in a fresh disposable PostgreSQL 17 database with minimal Auth/Storage stubs: enrollment, customer orders, inventory/orders, lending core, catalog and product images. A separate two-session test competed for one available unit: one reservation committed, the other failed with a stock conflict, with physical/reserved/available 1/1/0. These tests do not establish hosted Auth/Storage service behavior. Generated TypeScript types were regenerated through the installed CLI from the locally migrated schema, not the unchanged hosted schema.

Hosted migration application was rejected by automatic approval review because production constraint/function replacement requires explicit approval of the exact deployment. No migration or business-data write occurred on hosted Supabase. Therefore hosted inventory transactions and post-migration advisors remain unverified. Read-only baseline security/performance advisors reported the existing disabled leaked-password protection, multiple permissive catalog SELECT policies and unused-index notices; no unrelated settings or indexes were changed. Password-protection remediation: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection . Policy/index guidance: https://supabase.com/docs/guides/database/database-linter .

Pending deployment: apply `supabase/migrations/20261203033752_inventory_order_connection.sql` to the hosted lendflow project after explicit approval; compare generated types against hosted output; verify table grants/RLS, function signatures and workspace payload with read-only queries; rerun advisors. Staff must then enter real physical opening counts. No production stock is inferred or seeded.

New files: the inventory migration; `apps/web/src/features/lending/presentation/inventory-page.tsx`; `supabase/tests/inventory_orders.sql`; `supabase/tests/inventory_concurrency.py`; `tests/e2e/inventory-orders.spec.ts`.

Modified files: lending domain contracts; generated web database types; customer shop/storefront and workspace routing; application provider boundary, sidebar and static route list; shared status JSON and generated Flutter status registry; customer-order SQL tests; architecture, workflow and validation documentation. No Flutter feature implementation changed.


## Hosted inventory migration · 2026-12-03

After explicit user deployment approval, applied `20261203033752_inventory_order_connection.sql` to hosted LendFlow. The MCP assigned version is reflected in the local filename to keep migration history aligned. This supersedes the earlier pending-deployment note. Both existing orders retained the same IDs, customer/product references, quantities, prices, totals, status and timestamps (aggregate checksum matched); versions initialized to 1. No stock, inventory events, loans or payments were created.

Verified hosted RLS, authenticated SELECT-only inventory grants, anonymous function denial, invoker public wrappers, guarded private functions and fixed search paths. Read-only authenticated-role smoke checks passed for staff workspace shape, product availability, order versions, unlinked inventory isolation and forbidden inventory commands. No live stock transaction or actual-browser Auth session was exercised.

Post-migration advisors reported no new security findings. Existing leaked-password protection warning and catalog permissive-policy warnings remain; unused inventory indexes are expected before activity. Staff must enter physical opening counts through Inventory before stock can be reserved.

Hosted TypeScript types were regenerated via the Supabase connector after CLI type generation failed, replacing the locally generated schema types. Web typecheck, all 39 unit/adapter tests, architecture isolation and generated-token/status drift checks passed after regeneration.

## Pre-orders connected to inventory · 2026-12-03

Implemented versioned per-product pre-order policy, explicit customer shortage consent, confirmed-demand queue, partial stock allocation, oldest-confirmation-first receipt allocation, cancellation handoff and fully-allocated-only release. Existing order IDs/prices and financial modules are preserved. Shared status JSON defines Awaiting stock and Partially allocated; Flutter output was regenerated. Web-only submission controls use existing primitives and feature adapters; there is no new hosting model or client-authorized stock calculation.

All seven SQL suites passed on disposable PostgreSQL 17 with minimal Auth/Storage stubs. New tests cover disabled policies, boolean consent, no negative stock, two-customer isolation, inaccessible allocator, zero/partial inventory, FIFO allocation, repeated receipts, premature release rejection, cancellation handing stock to the next order, reconciliation and injected allocation failure rolling back stock, events and demand. A separate two-session test verified competing receipts post once and receipt/cancellation serialize without deadlock. A legacy-schema upgrade test preserved an existing confirmed order, saved prices and physical/reserved counts while populating allocation fields. No synthetic fixtures were written to hosted Supabase.

Web typecheck, all 39 unit/adapter tests, architecture isolation and generated-token/status checks passed. Flutter analysis and all 20 app tests passed. Browser and production build results are recorded below once complete. Types were initially generated from the locally migrated schema pending hosted deployment.

New files: pre-order migration, `supabase/tests/preorder_inventory.sql`, `supabase/tests/preorder_concurrency.py`, local support/bootstrap and upgrade SQL, `tests/e2e/preorders.spec.ts`. Modified: catalog/order domain fields and generated database types; catalog editor, customer storefront/review/order table, staff stock-action controls and inventory overview; shared status JSON and generated Flutter status registry; architecture/workflow/validation docs. No new dependencies, financial rules or native feature implementations.

Pre-deployment verification: seven pre-order browser cases passed after correcting responsive-card test locators; 23 existing customer/catalog/inventory browser cases also passed. Coverage includes explicit consent and stable request UUID on retry, partial shortage review, disabled ordering, receipt allocation, staff policy persistence and staff demand confirmation. Mobile consent review was visually inspected and passed scoped axe checks. The production static export passed; stock availability and release remain server-enforced.

Deployment status: automatic approval review rejected applying `20261203035228_preorder_inventory_allocation.sql` because this exact hosted production deployment requires explicit user approval. No hosted schema or business data was changed by this feature. The local migration/types and full source remain ready for deployment. A workspace capability flag keeps old-backend catalog saves compatible until migration; new preorder fields are only submitted when supported. Hosted transaction paths and post-migration advisors remain unverified.

Final compatibility checks passed: old-backend catalog saves omit unsupported policy fields; migrated workspaces publish a tested capability flag; policy toggle persistence and ordinary stock-only concurrent confirmation remain verified. Hosted deployment is still pending explicit approval.


## Account UI refinement · 2026-12-03

Redesigned the web account route with a desktop business overview, focused sign-in card, compact mobile layout, shared theme toggle, signed-in account summary and distinct sign-out action. The primary action now reads Sign in; browser fixtures/assertions were updated accordingly. Existing Supabase composition/adapters and authentication semantics are retained. Connection retry reinitializes the account view without reloading the document; error summaries receive focus and preserve form values. Setup instructions are disclosed only in the unconfigured state. Password managers, paste, autocomplete and the shared password-visibility toggle remain available. No public signup, password reset implementation, database change or new dependency was introduced.

Passed web typecheck, all 39 unit/adapter tests, production static export, architecture and token drift checks. All 13 targeted browser checks passed: 1440/390/320px light/dark account layouts with axe and overflow assertions; password visibility; failed-login retry and error focus; signed-in mobile state; connection retry; theme switching; existing sign-out access clearing; initial loading and pending navigation. Light desktop and dark mobile screenshots were visually inspected and stored in the screenshot gallery. Browser Auth/database responses are synthetic; actual hosted sign-in and missing-configuration rendering were not exercised by these browser checks. Flutter was unchanged and its tests were not rerun for this web-only change.

Changed files: account presentation, scoped account styles, authentication browser labels/fixtures, new account browser suite, validation notes and screenshots. The pending pre-order migration was not deployed as part of this UI work.

## Installment payment schedule markers · 2026-12-03

Loan details now project posted payment allocations into paid/remaining centavos, Paid/Partially Paid/Unpaid settlement badges and a separate due-state column. Provisional applications display Not released. The overview daily schedule uses the same settlement classification. Shared installment status JSON and its generated Flutter registry preserve the distinction between payment-record posting state, installment settlement and delinquency. Dropdown status filters use exact categorical matching so Paid excludes Partially Paid and Unpaid.

The read-only domain projection sums only Posted allocations belonging to the displayed loan/instalment. It changes no schedules, receipts, balances or posting rules and never redistributes payment totals in the client. Pending and Reversed allocations are excluded; reversals restore the displayed balance. No migration or hosted financial write was required.

Passed 44 unit/adapter tests including the exact 266.66/two 133.33 example, multiple partial payments, pending/reversed/other-loan exclusion, reversal restoration, date states and unreleased schedules. Four browser cases cover real post/reverse UI commands with synthetic intercepted responses, partial/unpaid rows, status filtering, overview parity and 390px light/dark layouts with axe checks. Mobile schedule captures were visually inspected. Flutter analysis and all 20 tests passed for shared-status compatibility. Web typecheck/build, architecture and token/status drift checks passed; final filter regression results are recorded after verification. Actual hosted payment posting was not exercised and no customer financial records were changed.

Final filter regression passed: choosing Paid displays exactly the two paid installments and excludes both partially paid and unpaid rows; choosing Partially Paid isolates the partial installment. The existing catalog maintenance browser case and the final production build passed after the shared categorical-filter correction.
