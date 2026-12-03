# Implementation checklist

## Completed prototype phases

- [x] One LendFlow workspace; Next.js and Flutter clients with hosted Supabase.
- [x] Shared foundation tokens, generated outputs, Inter assets and separate status namespaces.
- [x] React and Flutter studios with catalog navigation, live controls, viewport previews and copyable examples.
- [x] Shared actions, labeled inputs, currency fields, surfaces, statuses, selection and feedback patterns.
- [x] Composite tables/adaptive schedules, charts, timelines and financial summaries.
- [x] Web ERP shell, dashboard, customers, cash/item applications, review, release, payment, collections, products, reports and settings.
- [x] Flutter login/password-change scenarios, customer home, loans/details/schedules, payments/receipts, profile/privacy and notifications.
- [x] Central fictional fixture source and resettable, in-memory workflow transitions.
- [x] Storybook and Widgetbook source catalogs, component registry and usage contracts.

## Validation and review

Executed automated checks, build results, screenshot coverage and limitations are
recorded in [validation.md](validation.md). Stakeholder approval, manual assistive-
technology review and physical-device review remain human acceptance tasks.

## Future production integration

- [x] Define whole-term owner-managed interest and daily calendar-day repayment plans.
- [x] Implement core customer/loan/payment schemas, RLS and guarded transactional commands in Supabase.
- [x] Add Supabase Auth, owner/staff/customer access, core audit events, idempotency and record/plan versions.
- [ ] Add further organization-specific permissions and external integrations when requested.
- [x] Replace default business adapters with authenticated Supabase repositories; retain fixtures only in catalogs.
- [ ] Verify real transaction invariants, deployment security and native signing.

These are outside this frontend mockup phase. Default prototype entry points must
remain disconnected from production APIs and services.
