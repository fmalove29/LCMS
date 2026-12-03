# LendFlow Unified Application Design System · 0.2

LendFlow combines a compact financial ERP on web with a native customer experience on Flutter. Shared tokens define identity; each platform uses its own navigation, focus, input and sheet conventions. Financial information takes priority over decoration.

## Foundations

The single visual source is `packages/design-tokens/tokens/foundations.json`. It uses a documented DTCG-inspired subset with typed values and aliases. The generator rejects unknown types, missing references and cycles. Edit the JSON and run `node scripts/generate-tokens.mjs`; never edit generated CSS, TypeScript, JSON or Dart outputs.

| Foundation | Contract |
| --- | --- |
| Brand | Teal #0F766E, hover #115E59, dark primary #2DD4BF; accent #14B8A6 |
| Light | Background #F8FAFC, surface white, text #0F172A, secondary #475569 |
| Dark | Background #0B1120, surface #111827, elevated #1E293B, text #F8FAFC |
| Semantics | Success, warning, danger, information and neutral each have foreground/background/border/hover pairs |
| Typography | Bundled Inter on both platforms; native sans-serif fallback. Body 14px, reading text 16px, page title 24px, display 36px, KPI 28–32px |
| Numbers | PHP, two decimals, tabular numerals; domain amounts are integer centavos |
| Spacing | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 |
| Radius | 4, 6, 8, 12, 16 and full; controls 8, cards 12 |
| Elevation | Subtle token shadows; avoid decorative gradients on transaction screens |
| Icons | Lucide registries; decorative glyphs hidden from web accessibility trees, named icon actions |
| Motion | Short functional transitions, reduced-motion handling, no animated chart entrances |

Muted foreground and control boundaries use stronger light-theme values than the original brief where needed for contrast. Tests require 4.5:1 for semantic normal text and 3:1 for control boundaries. Decorative separators are not control boundaries.

## Themes and responsive behavior

Web uses generated CSS custom properties, Tailwind 4 aliases, shadcn tokens and next-themes. Flutter uses generated constants, Material 3 ThemeData/ColorScheme and AppSemanticColors ThemeExtension. Inter is bundled through @fontsource on web and a licensed variable font asset on Flutter.

The web shell has a 256px sidebar, 72px collapsed rail and 64px top bar. Compact layouts use a drawer and vertically stacked actions. The studio previews actual iframe widths of 1440, 1280, 768, 390 and 320px. Flutter uses safe areas, at least 48px touch targets, bottom navigation on compact layouts and a navigation rail at expanded widths. Wide schedules become readable cards; text scaling remains enabled.

Page loading, top loaders and skeletons stay inside the page content panel. The sidebar and application header remain mounted and interactive throughout loading.

## Component layers

1. Generated foundations and semantic aliases.
2. Official shadcn/Radix primitives on React; Material primitives on Flutter.
3. App components with owned contracts, labels, states and tokens.
4. Composite tables, charts, selectors, financial summaries and timelines.
5. Feature templates and navigable demonstration screens.

Shared libraries accept presentation values and callbacks. They must not import feature providers, repositories, authorization rules or API clients. Mock calculations and state transitions belong in the demo domain. Flutter domain code remains free of Flutter, Riverpod and HTTP dependencies.

The current interactions are covered by official primitives and native controls. UI SDK documentation was reviewed; no advanced custom behavior required adding its beta runtime. Do not invent SDK APIs or install JavaScript packages into Flutter.

## Status language

`status.json` keeps approval, loan lifecycle, payment, delinquency, customer account and catalog states separate. Catalog maintenance uses Active/Inactive with success/neutral semantics. Labels are generated for Flutter and imported by React. Use both text and optional icons, never color alone. An approved application is not automatically an active loan; a pending payment does not reduce balances; reversal restores the posted allocation.

## Studio, catalogs and documentation

Both apps expose `/design-system`, with 51 entries across foundations, components, business patterns, templates and screen mockups. Controls preview theme, width, variant, size, disabled/loading/error, icons and full width. Copyable examples come from shared `examples.json`; variables such as `rows`, `history` and callbacks represent values supplied by a host feature.

Storybook is available through `npm run storybook`; Widgetbook through `flutter run -t tool/widgetbook.dart`. These catalogs complement the full studio and screen workflows.

See [component contracts](docs/design-system/components.md), [machine-readable registry](docs/design-system/component-registry.json), [platform comparison](docs/design-system/cross-platform.md), [gallery](docs/screenshots/README.md), and [validation](docs/architecture/validation.md). Passing automated checks does not establish full WCAG conformance; assistive-technology and stakeholder review remain explicit review tasks.
