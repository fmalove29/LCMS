# LendFlow architecture

LendFlow has a Next.js static-export client, a Flutter client and a hosted Supabase project. The .NET solution, backend projects and application-info HTTP adapter have been removed.

```text
apps/web/src/
  core/supabase/             # validated public configuration and browser singleton
  features/lending/         # live domain, data, presentation and composition
  features/account/
    domain/                  # SDK-independent contracts and display entities
    data/                    # Supabase adapter
    presentation/            # account screen
    composition.ts           # connects adapter to presentation
apps/mobile/lib/
  core/supabase/             # compile-time config and injected SDK client
  features/lending/         # live domain, data, presentation and composition
  features/account/
    domain/                  # pure Dart contracts/entities/failures
    data/                    # Supabase SDK adapter and safe error translation
    presentation/            # Riverpod state and account screen
    composition.dart         # injection bridge
  features/demo/             # independent fictional prototype
supabase/
  config.toml
  migrations/
packages/                    # shared tokens, presentation libraries, mock domain
```

Dependencies point toward domain contracts. Flutter domain imports no Flutter, Supabase, Riverpod or data code. Data translates Supabase responses into domain entities. Presentation imports contracts and composition, never concrete adapters. Shared UI has no feature, Supabase or permission dependencies.

Next.js is statically exported. Supabase requests run in the browser; there is no Next.js server session or middleware authorization. Do not import this browser singleton into Server Components. Flutter initializes its SDK at startup only when configuration is supplied; missing configuration leaves the studio usable and the account screen explains setup.

Both `/account` screens use Supabase Auth. Business routes use features/lending repositories and the lending_workspace / execute_lending_command RPCs. Public configuration contains only the project URL and publishable key. Local keys are ignored; templates are tracked. User identity in the UI is not an authorization boundary. Supabase RLS and server-side functions enforce production access.

The database includes customers, owner-maintained loan plans, loans with immutable term snapshots, daily installments, payments, allocations, audit events and staff-maintained products/brands/categories. Authenticated clients have SELECT-only access under RLS. Staff commands run through a public SECURITY INVOKER wrapper into explicitly guarded functions in the unexposed private schema. Catalog commands share actor/request receipts, require record versions on updates, and lock references to prevent active products from using inactive classifications. Staff can read the full catalog; active enrolled customers can read active products, brands and categories. Product orders use server-derived customer identity, reviewed product versions, immutable price snapshots and actor/request receipts. Orders are pending fulfillment requests and do not create loans or payments. RLS restricts customers to their own orders and loans. Internal staff membership and idempotency tables deny direct client access.

Server commands validate monetary values, versions, reviewed plan versions and ownership. Customer row locks serialize financial mutations; command receipts make retries idempotent. Pending payments do not affect balances. Posting checks current outstanding amounts; reversal retains history and restores balances. Owner plan maintenance applies to future application saves, never retroactively to approved/released loans.

The Next.js live provider supplies committed server snapshots and clears state during session changes. Browser focus and explicit refresh reload data. Existing shared display helpers format/sum the returned schedule; they do not authorize or commit financial rules. The Flutter live app has its own router and Supabase repository, with customer views and owner plan maintenance. It never falls back to the separate demo app. Shared Dart display models are reused without importing fixture factories into the live feature.

Only `/design-system`, Storybook, Widgetbook and explicit tests use fixtures. The old demo feature remains a catalog harness, not the default business application. No synthetic data is seeded into the hosted project. See [lending contracts and setup](../supabase/lending.md).

`node scripts/check-architecture.mjs` checks feature boundaries and shared Flutter UI isolation. Web and Flutter tests exercise the actual SDK adapters with HTTP stubs, configuration validation and error handling. Native builds still need the Android/Xcode toolchains described in validation notes.

Customer enrollment runs through the `enroll-customer` Edge Function. It verifies the caller with Supabase Auth, reserves an Auth UUID through a trusted staff-guarded RPC, creates the login using a server-only admin client, and commits the customer/linkage through `execute_lending_command`. Passwords never enter customer data, database RPCs or command receipts. Postgres reservations make retries recoverable across Auth/command failures without client-side financial mutations or automated account deletion.

The live workspace shell is composed above routed pages in AppProviders and stays mounted during navigation, initial/session loading and errors. It receives presentation-only navigation counts and notifications independently of the ready-only workspace context. Suspense and route-loading portals are scoped to the main page panel; navigation contains no loading placeholders and retains its collapsed/mobile state.


Product photos live in a private Supabase Storage bucket. Staff upload immutable actor/UUID objects through the lending data adapter; `product.save` validates and commits the reference with normal record versions and receipts. Both clients' data adapters sign RLS-authorized image paths, so presentation receives display URLs without importing Storage clients. Photo failures do not hide otherwise authorized financial records. Domain contracts carry only image paths/URLs and upload bytes/MIME types. Storage writes remain staff-only and database catalog visibility controls customer image reads.

Inventory extends the existing single-product order aggregate through guarded `inventory.receive`, `inventory.adjust`, `order.confirm`, `order.cancel` and `order.release` commands. The database owns balances, reservation/release transitions, optimistic versions and immutable activity history. Raw stock rows remain staff-only; customer workspace products expose guarded available quantities. The web route `/inventory` belongs to the persistent live workspace provider. No new server host or SSR boundary is introduced. Physical release is separate from payment and loan accounting; financial integration is not inferred from completed fulfillment.

Pre-orders extend `product_orders` with explicit shortage consent, current allocated quantity and confirmation timestamp. Product catalog policy is versioned; existing requests retain their consent and price snapshots. Stock-in and cancellation atomically allocate confirmed waiting demand by confirmation time/ID under a product balance lock. All stock writers lock product, then balance, then affected order rows; the internal allocator is not executable by clients. Awaiting/partial states cannot release physical stock. Existing cash-loan and payment commands are unchanged.
