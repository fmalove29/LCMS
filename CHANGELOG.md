# Changelog

## 0.4.0 — 2026-11-24

- Added hosted customers, owner-managed whole-term interest plans, loans, daily schedules, payments, allocations and audit events with RLS.
- Added guarded transactional commands with per-customer locks, idempotency keys, record/plan version checks, posting and reversal validation.
- Connected default Next.js and Flutter business routes to saved Supabase data; removed business-route fixture fallbacks and live Reset actions.
- Added owner plan maintenance on web and Flutter. Existing loan terms are preserved when plans change.
- Added PostgreSQL rollback integration tests, SDK/quote/live-route tests and browser contract checks.

## 0.3.0 — 2026-11-24

- Removed the .NET backend, solution, SDK pin and API-specific Flutter adapter, tests and editor tasks.
- Created the hosted lendflow Supabase project in Singapore and an RLS-protected public application metadata table.
- Added official Supabase clients, public-key configuration, domain repository adapters and real account sign-in/session/sign-out screens for Next.js and Flutter.
- Preserved the design studio and fictional financial workflows independently of live account state.
- Updated workspace checks and setup documentation for Supabase-only hosting.

## 0.1.0 — 2026-11-24

- Created the LendFlow .NET 10 / Flutter workspace with independent Clean Architecture boundaries.
- Added application-info use case, configuration adapter, controller, health, development OpenAPI,
  sanitized Problem Details and development browser CORS.
- Added Flutter repository/use case, Dio adapter, Riverpod composition, GoRouter,
  loading/connected/error states and explicit retry.
- Added shared JSON foundations, deterministic Dart/CSS generation and Material 3 themes.
- Added unit, HTTP integration, widget, contrast, drift and architecture checks.
- No prior API or component contracts existed. React and the full UADS catalog remain planned.

## 0.2.0 — 2026-11-24

- Added the Next.js ERP prototype and React component package with official shadcn primitives, shared tokens, responsive studio, Storybook, tables, charts and forms.
- Added native Flutter studio, Widgetbook and customer experience with mock login scenarios, mandatory password change, loans, schedules, payments, receipts, profile, notifications and privacy preferences.
- Centralized fictional fixtures, status namespaces, catalog and code examples with deterministic Dart generation.
- Implemented in-memory enrollment, application, review, release, allocation, posting, receipt and reversal workflows with reset and simulated view states.
- Added workflow, component, responsive and accessibility checks, component registry, usage contracts and screenshot gallery.
- Preserved the independent .NET Clean Architecture scaffold and original connected Flutter entry.
