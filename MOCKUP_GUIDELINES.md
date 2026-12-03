# LendFlow prototype contract

This phase is a local, interactive design review prototype in the existing
workspace. No hosted publication, production API, database, authentication,
payment processing, email, SMS, or financial services are part of this phase.
Supabase is the hosted backend. Business routes now use persisted data through features/lending. These mockup guidelines apply to the explicit design studio, Storybook and Widgetbook only; they do not define production financial rules.

## Visual direction

Inter for headings, body and controls; tabular numerals for financial data.
Teal #0F766E, slate #0F172A, canvas #F8FAFC, surfaces #FFFFFF, muted #F1F5F9,
and intentional dark equivalents. Shared JSON remains the source of truth.
Use compact section-based forms, quiet borders, 8px controls and 12px surfaces.
The dashboard's collection summary and next-action queue connect the design to
day-to-day loan operations. No decorative images on transaction screens.

## Boundaries and data

- Web: Next.js App Router in `apps/web`, UI in `packages/react-ui`.
- Flutter: `apps/mobile` retains feature-based Clean Architecture; prototype
  data and domain code remain separate from widgets.
- Both platforms use `packages/demo-data/seed.json`, generated into Dart.
- All changes stay in memory and reset when reloaded or when Reset Demo is used.
- Dates are fixed to the demonstration day, 24 November 2026, Asia/Manila.
- Money is stored as integer centavos. Demo installment totals and posted payment
  allocations drive every balance. Reversal removes the posted allocation effect.
- A demo loan uses a disclosed flat 3% charge per whole loan term. It is an
  illustrative assumption, not a production calculation or approved credit policy.
- Approval, account lifecycle, payment and delinquency statuses use separate namespaces.
- Disable duplicate submissions while the simulated operation is pending.
- Show success only after the simulated action has completed.

## Implementation and review order

1. Foundations: extend shared tokens, semantic pairs, charts, typography and statuses;
   run generator, drift and contrast checks.
2. Playground: build and test shared actions, fields, surfaces, dialogs, navigation
   and feedback; expose `/design-system` on both platforms.
3. Composites: tables, charts, forms, timelines and financial presentation.
4. Web: dashboard, customers, applications, approval/release, payments, collections,
   products and reports using one deterministic mock provider.
5. Flutter: mock login/password change, dashboard, loans/details, history/receipt,
   profile/theme/privacy and adaptive navigation.
6. Validate interactions, responsive sizes, themes, keyboard/semantics and screenshots.
7. Complete catalogs, registry, component/screen inventory and review documentation.

## Screen inventory

Web: Studio, Login, Dashboard, Customer List, Enrollment/Edit, Customer Profile,
Application List, Cash/Item Application, Approval, Release, Active/Completed Loans,
Payment Recording/History/Receipt, Collections, Product Catalog/Add/Edit, Brands,
Categories, Reports, User Management, Roles and Settings.

Flutter: Studio, Login, Mandatory Password Change, Home, My Loans, Loan Details,
Payment History, Receipt, Profile, Notifications, Statement and Help.

## Acceptance

Use visible “Demo workspace” labels and synthetic fixtures throughout. Forms need
real labels, actionable validation, safe fake uploads and no real credentials.
Confirm approval/release/post/reversal actions. Never edit a posted payment.
Tables become readable lists on small screens. Keep 48px mobile targets, wrapping
amounts, semantic labels, chart table alternatives, reduced motion and large text.
Catalogs and studio include code examples and variants. Tests and visual checks
must be executed before marking a group verified; record outstanding limits.
