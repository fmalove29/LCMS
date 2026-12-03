# LendFlow

One workspace for Next.js, Flutter and a hosted Supabase backend. The .NET API scaffold has been removed. Both clients connect directly to Supabase with the official SDKs. Business routes use persisted customers, owner-managed loan plans, loans, payments and a staff-maintained product catalog. Sample data is isolated to the design studio.

## Run the web prototype

Requires Node 22.14+ and npm.

```sh
npm ci
npm run dev
```

Open [LendFlow](http://localhost:3000) to sign in, then open the lending workspace. Open [Design System Studio](http://localhost:3000/design-system), [Business Overview](http://localhost:3000/dashboard), or [demo login](http://localhost:3000/login). The studio uses fictional specimens. Business routes require Supabase Auth and appropriate access. Saved records survive refresh; there is no live-data Reset action. Theme selection remains local to the browser.

```sh
npm run build
npm run preview
```

The production build exports static routes into `apps/web/out`. The included preview server serves those routes on port 3000.

### Deploy the web app to Vercel

Import the GitHub repository with the **Next.js** framework preset and **Root Directory** set to `apps/web`. Enable **Include source files outside of the Root Directory in the Build Step** so the shared packages and design tokens are available. The checked-in `apps/web/vercel.json` runs `npm --prefix ../.. ci --include=dev` to install from the workspace root, including its build tooling. Use `npm run build` for the build command and leave the output directory at the Next.js default. Use Node.js 22.14 or newer.

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the Vercel project before building, using the same public configuration described below. Keep secret and service-role keys out of Vercel's client environment. Supabase continues to host the backend.

After changing dependency declarations or install settings, redeploy without the existing build cache to verify a fresh install.

## Run Flutter

Verified SDK: Flutter 3.35.3 / Dart 3.9.2. Chrome is the simplest available target on this machine.

```sh
cd apps/mobile
flutter pub get
flutter run -d chrome --web-port 5173 --dart-define-from-file=supabase.local.json
```

The app opens `/account`. Without configuration, this screen explains setup; the explicit `/design-system` catalog remains available offline. Use your real Supabase Auth login. The customer views read the same saved loans, schedules and payment records as the web app, with refresh and privacy preferences. Authorized owners can also maintain interest and payment terms in Flutter. No separately hosted API is needed.

For a configured simulator or device, use `flutter devices`, then `flutter run -d <device-id>`. Android builds require the Android SDK command-line tools and accepted licenses. iOS builds require full Xcode and CocoaPods; these toolchains are incomplete on the current machine.

## Component catalogs

```sh
npm run storybook
```

Storybook runs on port 6006. Flutter Widgetbook runs separately:

```sh
cd apps/mobile
flutter run -d chrome -t tool/widgetbook.dart --web-port 6007
```

## Workspace boundaries

- `apps/web`: App Router staff workspace, Supabase repositories, account screens and isolated studio.
- `apps/mobile`: Flutter domain contracts, Supabase data adapters, use cases, Riverpod views and GoRouter composition.
- `packages/react-ui`: owned wrappers around official shadcn/Radix primitives, forms, tables, charts and business presentation.
- `packages/flutter-ui`: native Material 3 widgets, theme extensions and adaptive financial components.
- `packages/design-tokens`: common foundations, status namespaces, catalog and usage examples.
- `packages/demo-data`: central fictional seed, deterministic domain rules and workflow transitions.
- `supabase`: local configuration and tracked PostgreSQL migrations.

## Supabase project

The `lendflow` project is hosted in Singapore (`ap-southeast-1`) in **fmalove29's Org**:

- [Project dashboard](https://supabase.com/dashboard/project/oxooijxeurofgmthoggi)
- Project URL: `https://oxooijxeurofgmthoggi.supabase.co`
- PostgreSQL database name: `postgres` (Supabase's managed default); project name: `lendflow`.

The ignored `apps/web/.env.local` and `apps/mobile/supabase.local.json` are configured locally with the project URL and **publishable** key. For a fresh checkout, copy `apps/web/.env.example` to `.env.local` and `apps/mobile/supabase.example.json` to `supabase.local.json`, then enter the project's publishable key from the dashboard. Never use a secret or service-role key in either client.

Next.js reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` at build time. Flutter reads `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` through Dart defines. Rebuild after changing them. Flutter `APP_START_PATH` selects `/account` or `/design-system`.

`/account` on both platforms supports Supabase Auth email/password sign-in, session restoration and local sign-out. The owner account created for this project has been authorized. No shared default password is committed. For another environment, follow [owner setup](docs/supabase/lending.md).

The migrations create customers, loan plans, loans, daily installments, payments, allocations and audit events, with protected staff membership and command receipts. Customer enrollment creates the linked Supabase Auth login through the deployed `enroll-customer` Edge Function, using an email and staff-entered initial password. Server credentials stay in the function environment. Authenticated clients read through RLS; writes use guarded, transactional RPCs. Linked customers see their own records; staff manage the workspace; only owners change interest and payment terms.

Start under **Settings → Interest & payment terms** (web) or **Interest & payment terms** (Flutter owner view). Set whole-term interest and a duration such as 45 days. The total payable is divided into daily calendar-day installments; the final installment absorbs centavo rounding. New loans copy these terms. Updating a plan does not rewrite existing loans. No default rate or fictional business records are seeded.

See [the lending workflow and access model](docs/supabase/lending.md) for setup, daily-payment examples, posting/reversal behavior and scope.

Web staff can maintain **Product Catalog**, **Brands** and **Categories** under `/products`. Create an active brand and category first, then add products with unique codes and PHP selling prices. Search, filters, editing and active/inactive status use persisted Supabase records. Catalog maintenance does not change item-loan pricing or track inventory.

No .NET service needs hosting. Host the Next.js static export, distribute Flutter, and keep Supabase available. Client UI checks do not authorize financial writes: financial actions use RLS, server-side commands, version checks and idempotency. Payment gateways and fund transfers are not implemented.

### Database migrations

The checked-in migrations match the hosted project's migration history. Use `npx supabase --help` and the relevant subcommand help before CLI operations. A local stack needs Docker; none is needed to use the hosted project. Do not reapply an already-recorded migration manually. Authenticate and link the CLI to the project before later hosted migrations.

## Verification and design documentation

```sh
npm run typecheck
npm test
npm run test:e2e
npm run build-storybook
node scripts/generate-tokens.mjs --check
node scripts/generate-demo.mjs --check
node --test scripts/tokens.test.mjs
node scripts/check-architecture.mjs
```

Run `flutter analyze` and `flutter test` in both `apps/mobile` and `packages/flutter-ui`. `scripts/verify.sh` combines the source checks. Browser checks use the installed Chrome channel.

Read [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), [mockup guidelines](MOCKUP_GUIDELINES.md), [component contracts](docs/design-system/components.md), [architecture](docs/architecture/clean-architecture.md), and the [screenshot gallery](docs/screenshots/README.md). Executed results and remaining review limits are recorded in [validation](docs/architecture/validation.md).
