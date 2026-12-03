# LendFlow workspace instructions

- Read docs/architecture/clean-architecture.md and DESIGN_SYSTEM.md before changes.
- Supabase is the hosted backend. There is no .NET API or separate API host.
- Flutter domain must remain free of Flutter, Supabase, Riverpod, DTOs and data imports.
- Repository contracts belong in domain; Supabase adapters belong in data; inject adapters in feature composition files. Presentation never imports data implementations.
- Next.js is a static-export client. Supabase access belongs in feature data adapters using the browser singleton, never shared UI or domain code. Do not add SSR cookie helpers or server routes without deliberately changing the hosting model.
- Public clients use publishable keys only. Never put secret/service-role keys in web or Flutter configuration. Local configuration is ignored by Git.
- Enable RLS on exposed tables and grant only intended operations. Authorization and financial transactions must be enforced in database functions or Edge Functions, not client UI.
- Review live schema before migrations. Keep SQL migrations in supabase/migrations and commit reproducible changes. Never execute destructive remote operations without an explicit task.
- Keep App UI names and tokens shared. Edit JSON sources, regenerate outputs and verify drift; never patch generated files independently.
- Business routes and the default Flutter entry use features/lending and Supabase. Never fall back to sample data after missing configuration, failed authentication, empty data or a network failure. Keep fixtures only in the explicit design studio/Widgetbook and tests.
- Owner-managed interest covers the whole loan term. Plans use daily calendar-day installments, starting the day after release. Monetary values are integer centavos; the server creates the exact schedule and balances the final installment.
- Copy loan-plan terms when saving applications; owner plan updates must not rewrite existing loans. New saves must supply the reviewed planVersion and updates must supply the record version.
- Financial writes must use execute_lending_command with a stable request UUID. Never directly mutate client state or financial tables as a substitute for a committed server command. Live refresh is read-only; never wire prototype Reset to production deletion.
- Authorization comes from private.staff_members and customer Auth linkage. Never auto-promote the first signup or trust user_metadata for roles. Customer clients read only their own data; only owners maintain plans.
- Shared UI packages must not import feature providers, Supabase clients, repositories or business rules.
- Use synthetic fixtures; never log credentials, tokens or private customer data.
- Run web typecheck/tests/build, Flutter analyze/tests, and architecture/token checks for relevant changes. Record unavailable toolchains and unverified live paths honestly.
