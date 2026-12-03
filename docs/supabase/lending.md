# Live lending workflow

Next.js business routes and the default Flutter app use the hosted Supabase project. The design studio and Widgetbook retain isolated sample fixtures. No customer, loan or payment fixture is seeded into the hosted project.

## First owner and customer access

1. In Supabase **Authentication → Users**, create your actual owner login. Copy its Auth user UUID.
2. As the project administrator, run `supabase/bootstrap-owner.sql` in the Supabase SQL Editor after replacing the UUID placeholder. This is intentionally a privileged setup step; signing up does not grant staff or owner access.
3. Sign in at web `/account` or the Flutter account screen. Open the lending workspace.
4. Under **Settings → Interest & payment terms**, add the first active loan plan.
5. Enroll customers with their email address and an initial password (6–128 characters). Saving a new enrollment creates their Supabase Auth account and links it to the saved customer. Staff should confirm the email belongs to the customer and share the initial password securely.

Owners and staff can manage customer/loan/payment records. Only owners can maintain loan plans. Linked customer accounts can read their own records and schedules; they cannot mutate financial records. Staff membership is maintained through the project administrator's SQL Editor, not through user-editable JWT metadata or an open signup endpoint.

## Owner-managed interest and payment terms

A plan has a name, an active flag, whole-term interest and a calendar-day duration such as 45 days. It supports either a percentage of principal for the whole term or a fixed PHP amount for the whole term. Fixed amounts are stored as centavos. Rates are stored to four decimal places.

Interest is charged **once for the whole period**. The server calculates total payable as principal plus whole-term interest. The number of daily installments equals the number of calendar days. Each installment except the last uses integer division in centavos; the last absorbs the remainder so all installments sum exactly to total payable.

Example, after the owner selects 10% for the whole term:

- Principal: ₱20,000.00
- Whole-term interest: ₱2,000.00
- Term: 45 daily calendar-day payments
- Total payable: ₱22,000.00
- First 44 payments: ₱488.88 each
- Final payment: ₱489.28

A loan copies the selected plan's name, interest basis/value, duration and daily count. Updating or deactivating a plan does not rewrite existing loans. Explicitly editing and saving an open application can reprice it using the selected active plan; approved/released terms cannot be edited. Daily due dates start the day after release. Draft schedules are provisional until release. Weekends and holidays are included; no late fees, compounding or separate monthly/daily interest accrual are implemented.

## Saved workflow

- Enroll a customer and create their linked Auth login together; edit existing customer details without creating another login.
- Save an open loan application using an active owner-managed plan.
- Submit for review; approve, reject or return to open. Rejection/return needs remarks.
- Release an approved, unreleased loan with a date and reference. This records the release; it does not send money through a payment gateway.
- Record a pending payment with a unique reference. The web form allocates oldest outstanding daily installments first.
- Review and post the payment. Only posted allocations reduce balances.
- Reverse a posted payment with a reason. Allocation history is retained and balances are restored; a completed loan reopens when a reversal restores an outstanding balance.

All customer/financial commits use `execute_lending_command`. New customer enrollment goes through the `enroll-customer` Edge Function, which provisions Auth before invoking the guarded `customer.enroll` command. The database serializes financial mutations for a customer with a row lock, validates allocations again at posting, verifies record versions and the quoted plan version, and records results by actor/request UUID. Retrying the same request key with the same payload returns the previous result. Reusing it with different input is rejected. Direct client table inserts/updates/deletes are denied, including for authenticated users.

## Customer Auth provisioning

`supabase/functions/enroll-customer` verifies the caller with `auth.getUser`, then calls the staff-guarded `prepare_customer_enrollment` RPC before using any Auth admin operation. Authorization comes from `private.staff_members`; neither user metadata nor client role flags grant access.

The database reserves one Auth UUID per staff actor/request UUID. The Edge Function uses the server-only Auth admin client to create that exact UUID with the supplied email/password and `email_confirm: true`. This is staff-assisted account activation; it sends no invitation email. The browser's staff session is retained. The new user receives no staff membership and can read only customer data allowed by RLS.

Passwords are sent only in the authenticated Edge Function request and to Supabase Auth. They are excluded from RPC payloads, reservation rows, command receipts, pending-request signatures, logs and customer records. Server credentials come from Edge Function environment variables (`SUPABASE_SECRET_KEYS`, with the platform's legacy service-role variable as a compatibility fallback); public clients continue using publishable keys only.

After Auth creation, the function commits the customer and linkage through `execute_lending_command('customer.enroll', ...)`. A duplicate email is rejected; existing Auth accounts are never claimed by matching an email. An administrator must review existing accounts before linking a legacy customer. Editing a linked customer preserves their Auth UUID and sign-in email, without resetting credentials.

Auth and Postgres are separate services. If the customer commit fails after account creation, the reserved Auth account can temporarily exist without a linked customer. The form reports the incomplete enrollment; retry with the same details in the same form to reuse the request UUID and finish linking without creating or resetting an account. No automated deletion runs as compensation. Reloading/closing the form discards the in-memory request key; an administrator can inspect `private.customer_enrollments` to recover an unfinished request. No synthetic Auth accounts are provisioned by live tests.

For another environment, apply the migrations and deploy this function alongside the static client. `verify_jwt = false` delegates authentication to the function's explicit `auth.getUser` check, supporting publishable keys and modern Auth signing keys; the SQL guard still rejects anonymous, customer and inactive staff callers. The platform supplies the server environment variables. Do not add them to web or mobile configuration.

## Product catalog maintenance

Staff maintain **Product Catalog**, **Brands** and **Categories** at `/products`, `/products/brands` and `/products/categories`. Create an active brand and category first, then save products with a unique code, name, classification, selling price and optional description. Prices are integer centavos; product codes are normalized to uppercase. Each page supports search and status filters; products also filter by brand and category.

Records can be edited, deactivated and reactivated. Brand/category names are unique without regard to case. An active product requires active references, and a brand/category with active products cannot be deactivated until those products are reassigned or deactivated. Records are retained rather than deleted.

The `brand.save`, `category.save` and `product.save` commands use `execute_lending_command`, actor/request UUID receipts and optimistic record versions. The guarded private function validates input and locks references during product saves. RLS permits staff to read all catalog records and active enrolled customers to browse active products and classifications. Only staff can maintain the catalog; anonymous and unlinked clients have no catalog access. Browser state refreshes from the committed workspace after saves. Catalog maintenance does not track inventory or change item-loan pricing or schedules.

## Product photos

Staff can choose a JPG, PNG or WebP image up to 5 MB in the Add/Edit product form. Selection shows a local preview; Save product uploads the file and commits its path through the existing versioned `product.save` command. Canceling before save sends no image bytes. Replacing selects a new immutable object, while Remove image clears the saved reference. Removing and reselecting the same file is supported.

The private `product-images` bucket is created by `20261203022022_product_images.sql`; `20261203022218_product_image_visibility.sql` qualifies its customer-read predicate. Upload policies require trusted staff membership and an actor-scoped UUID path. Customers can read only images referenced by products visible through catalog RLS. Customers, unlinked accounts and anonymous callers cannot upload. Clients cannot overwrite or delete stored objects. The catalog command validates that a referenced object exists with an allowed MIME type and size; arbitrary external URLs are rejected. Existing clients that omit `imagePath` preserve the product's saved photo.

Web and Flutter data adapters batch-sign authorized photo paths for one hour when loading the workspace. The URL is never stored on the product or in command receipts. Refreshing the workspace renews links. Signing/download failures show an unavailable-image state without blocking loans or other saved records. Thumbnails appear in the staff table, customer storefront and order review; Flutter product cards also display saved photos.

An upload and a catalog commit are separate operations. The form retains a successful upload for retries after a failed save. If the upload response is lost, retry verifies the existing object's exact bytes before reusing it. Files from replaced/removed photos or abandoned failed saves remain private and are retained; automated cleanup is outside this feature. No server credentials or public bucket are used.

## Customer loans and product orders

An enrolled customer signs in with the Auth login created during enrollment. Web provides Home, My loans, Products, My orders and Payment history. Flutter adds Products and My orders alongside the existing loan and payment views. Loan lists, details, schedules and payment records remain scoped by RLS to the linked customer. Staff maintenance routes are unavailable to customer users.

The customer `/products` page uses a collection storefront with category tabs, search, brand and price filters, price/name sorting and 12 products per page. Cards show saved catalog details and open the existing order review. Empty results offer a filter reset. Filters only change the displayed collection; they never write data. Product photos use private Supabase Storage and short-lived signed URLs; missing or unavailable photos show labeled placeholders. Staff keep the existing catalog maintenance table.

Customers with an Active account can browse active products and place a single-product order with a quantity from 1 to 99. Review shows the unit price and total before confirmation. Both clients call `execute_lending_command('order.place', {productId, productVersion, quantity}, requestUuid)` and retain the request UUID for retries while the review is open. The server derives customer identity from Auth, locks the account and catalog records, checks active classifications and the reviewed product version, computes the total in integer centavos, and snapshots the name, code and price. Client-supplied customer IDs, prices and totals are rejected. A retry returns the saved order instead of inserting another one.

Orders are Pending fulfillment requests, visible only to the customer and authorized staff. Staff can view them at `/orders`. This release does not reserve inventory, take payment, convert orders into loans or provide fulfillment status transitions. Catalog updates never rewrite saved order snapshots. Disabled accounts cannot browse or order products but retain access to their own historical financial records and orders.

## Tables and boundaries

| Table | Purpose |
| --- | --- |
| customers | Contact, credit reference and Auth-account linkage |
| brands / categories | Staff-maintained product classifications and active status |
| products | Unique codes, classification references and selling prices in centavos |
| product_orders | Customer-owned pending requests with immutable product/price snapshots |
| loan_plans | Owner-managed interest and daily payment terms |
| loans | Applications, saved term snapshots and lifecycle |
| loan_installments | Exact daily amounts and due dates |
| payments | Pending, posted and reversed payment records |
| payment_allocations | Payment portions assigned to installments |
| loan_events / payment_events | Append-only workflow history |
| private.staff_members | Trusted owner/staff authorization |
| private.command_receipts | Transactional idempotency results |
| private.customer_enrollments | Staff-scoped Auth UUID reservations without passwords |

Public tables have RLS and SELECT-only grants for authenticated clients. Customer row visibility follows Auth linkage; staff have workspace access. Privileged writes and membership checks live in the **unexposed private schema**, with fixed search paths, explicit identity checks and revoked public/anonymous execution. The exposed command wrapper is a SECURITY INVOKER function. Internal tables have explicit deny-all client policies.

The web owns staff enrollment, loan workflow and payment processing screens. Flutter reads the same authorized accounts, balances, daily schedules and receipts, supports refresh and privacy preferences, and provides owner plan maintenance. Data refreshes on web focus and mobile pull/refresh; a realtime subscription is not required for correctness.

Document uploads, messaging, complex organizational permissions and payment gateways are outside this release. Item loans record an agreed principal and description; they are not integrated with catalog selections or inventory. Financial records are never deleted by a Reset button: the live UI offers refresh only.

## Validation

`supabase/tests/lending_core.sql` tests real PostgreSQL functions and RLS in a transaction that rolls back all synthetic records and users. It covers daily rounding, plan changes versus saved terms, new-plan pricing, idempotency, missing/stale versions, pending/posting/reversal, changed-balance rejection and customer/staff/anonymous access. `supabase/tests/customer_enrollment.sql` additionally covers reservation/completion idempotency, password rejection in SQL, Auth linkage, and customer/anonymous authorization. Both suites roll back synthetic users and records. Do not turn these synthetic tests into production seed data.

`supabase/tests/product_catalog.sql` covers catalog creation/updates, centavo validation, unique names/codes, inactive references, in-use deactivation guards, idempotency, stale versions, direct-write denial and staff/customer/anonymous access. It also rolls back all synthetic records and users.

`supabase/tests/customer_orders.sql` verifies two-customer loan/order isolation, related loan rows, active catalog reads, reviewed prices, server totals, snapshot preservation, idempotent retries, invalid payloads and quantities, direct-write denial, and disabled/unlinked/anonymous access. All synthetic records roll back.

Web browser tests intercept Supabase requests and validate UI contracts and refresh behavior; they do not create live financial or catalog records. Dart/TypeScript adapter tests use synthetic HTTP fixtures. See `docs/architecture/validation.md` for the executed results and remaining human/device review.

## Inventory connected to product orders

The `inventory_order_connection` migration adds Home Inventory balances and append-only activity records. Apply it before using `/inventory`; an older backend displays an explicit setup-required state. Inventory starts at zero: staff must record a real opening count or receipt with its reference. Catalog publication never manufactures stock. All inventory/order transitions use the existing idempotent command entry point and trusted staff authorization.

Staff use **Inventory** to receive units or post a signed adjustment with a reason. A negative adjustment cannot consume units reserved for orders. The overview separates on-hand, reserved and available counts; the activity table shows the latest 100 events with physical balances before/after. Products without a balance have zero available units and an initial balance version of 1. Inventory is one logical Home Inventory location in this increment.

Customers see available units and cannot request more than current sellable stock. Submission still creates a Pending request without reserving units. Staff **Confirm stock** reserves the full quantity while leaving on-hand unchanged. **Cancel order** frees a confirmed reservation without changing physical stock. **Release** confirms actual handover, reduces both on-hand and reserved, and sets fulfillment to Completed. Every transition requires the reviewed record version and a reference/reason. Competing confirmations lock the same product balance, preventing overselling; stable request UUIDs make response retries safe. A new UUID cannot release an already completed order.

Example: receive 10, confirm an order for 3 => on-hand 10, reserved 3, available 7. Release => on-hand 7, reserved 0, available 7. Cancel before release instead => on-hand 10, reserved 0, available 10. Existing Pending orders retain their IDs and price snapshots and need explicit stock-aware confirmation.

Raw balances and events are staff-only under RLS with SELECT-only grants; customers receive only an explicitly guarded sellable-quantity projection. No purchase costs are added to customer-readable records. Shared order status names are generated from `packages/design-tokens/tokens/status.json`.

This increment covers existing single-product orders and whole-order releases. It does not implement pre-orders, unavailable/damaged quantities, multiple locations, purchasing, partial releases, returns, valuation, order payment collection or item-loan activation. Release records physical fulfillment only; it does not imply payment, create a receivable or mutate existing lending records. Do not use it to release a financed order expecting automatic financial integration.

Validation: `supabase/tests/inventory_orders.sql` and the updated customer-order SQL suite cover counts, retries, stale versions, stock conflicts, rollback and access denial. `supabase/tests/inventory_concurrency.py` runs a two-session race against the disposable local `lendflow-inventory-test` container; never point these fixtures at production. Playwright `inventory-orders.spec.ts` covers receipt submission, confirmation/release commands and mobile layout. Local PostgreSQL testing uses minimal Auth/Storage schema stubs, so it does not verify hosted Auth or Storage service behavior.

## Pre-orders and automatic receipt allocation

Staff enable **Allow pre-orders when stock is unavailable** in the product editor. Existing products default to disabled; ordinary product saves from older clients preserve the current setting when they omit it. Changes use the reviewed product version and existing catalog command receipts.

Customers see **For pre-order / Pre-order now** for enabled zero-stock products. In review they must explicitly consent to pre-order the unavailable quantity. For a request of five when two are available, review explains the three-unit shortage; lowering quantity to two places a regular order. The server rejects missing/invalid consent, disabled pre-order policies, stale reviewed prices, inactive accounts/products and client price overrides. Consent is stored with the immutable request, alongside the existing authoritative price snapshot. A later product policy change does not remove an already accepted order's consent.

Submission remains Pending and changes no stock. Staff **Confirm pre-order** reserves any currently available units, records confirmation time and queues the remainder. Status becomes Awaiting stock (none reserved), Partially allocated (some reserved), or Confirmed (all reserved). Order lists show reserved and awaiting-stock quantities; Inventory shows confirmed outstanding demand per product. Pending, cancelled and completed requests are excluded from demand.

Receiving stock atomically increases physical on-hand and allocates sellable units to confirmed waiting orders by `confirmed_at`, then order ID. Partial receipts allocate as much as possible without negative inventory. Positive stock adjustments and cancellation of allocated demand also serve the same queue; cancelled units can immediately go to the next waiting order. Each allocation increments order/balance versions and appends a reservation event without deducting physical stock. Clients refresh committed state after commands; customers can refresh or refocus their browser for the latest allocation.

Only fully allocated Confirmed orders can be released. Cancellation frees the actual allocated quantity, including partial allocations; it never subtracts unreceived demand from physical stock. Completed/cancelled orders retain history. Idempotency covers the physical receipt and every allocation in one transaction, and any allocation failure rolls back the entire receipt. All stock writers use product → balance → order locking; the allocator is an internal function with no client execution grant.

No separate pre-order transaction table, loan, payment, purchase order or sales receivable is created. This release still uses one SKU per order and whole-order product release. Multi-item carts, partial physical releases, supplier purchasing, guaranteed arrival estimates and notification delivery remain separate features. New fields are additive; the existing Flutter client can read the extended envelope and status strings but pre-order submission controls in this increment are web-only.

Local validation: apply migrations to a disposable PostgreSQL 17 database initialized with `supabase/tests/support/local-bootstrap.sql`, then run the top-level SQL suites. The support schema is a minimal test stub, not a production Supabase replacement. `supabase/tests/preorder_inventory.sql` covers consent, disabled policy, price/version preservation, customer isolation, queue ordering, partial receipts, cancellation handoff, retries and injected rollback. `preorder_concurrency.py` targets only `lendflow-preorder-test` and checks competing receipts plus receipt/cancellation serialization. Support upgrade fixture/verification SQL tests an existing Confirmed order across the migration. Never run committed concurrency or upgrade fixtures on hosted production.

## Installment payment markers

Loan details and the overview's daily schedule show allocated paid amounts, remaining balances and installment settlement badges. A fully covered installment is Paid; a positive payment below its scheduled amount is Partially Paid; zero posted allocations is Unpaid. Overdue/Due Today is shown separately from settlement. Provisional schedules are labeled Not released.

For example, a posted PHP 266.66 payment allocated to two PHP 133.33 installments marks both Paid. PHP 50.00 applied to a PHP 133.33 installment leaves PHP 83.33 and shows Partially Paid. Amounts are read from the existing committed per-installment allocations, not inferred from receipt dates or payment totals. Pending records do not mark installments paid; reversing a posted payment restores the remaining balance. Posting, allocation validation, idempotency and ledger history remain existing server commands. The schedule refreshes with the committed workspace after commands, explicit refresh and browser focus.
