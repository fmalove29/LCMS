# Cross-platform UI comparison

| Concern | React / Next.js | Flutter |
| --- | --- | --- |
| Visual source | Generated CSS/TypeScript, semantic Tailwind aliases | Generated Dart, ThemeData and ThemeExtension |
| Primary audience | Operations staff, dense financial ERP workflows | Customer self-service, readable banking experience |
| Navigation | Grouped sidebar, collapsed rail, compact drawer, breadcrumbs | Bottom navigation, expanded navigation rail, native back |
| Inputs | Labeled shadcn inputs, RHF/Zod forms, searchable command popovers | Material form fields, native autocomplete and selection controls |
| Confirmation | Radix dialog with focus trap, Escape and focus restoration | Material confirmation dialog and safe-area bottom sheets |
| Wide data | TanStack search/filter/sort/select/paginate/export | Card/list transformation; expanded schedules use DataTable |
| Charts | Recharts, textual data alternative, tooltips and series filters | FL Chart, textual data alternative, native rendering |
| Financial display | PHP, integer-centavo values, tabular numerals | Same Supabase records, PHP, tabular numerals and privacy masking |
| Statuses | Typed namespace and code | Generated AppStatusSpec namespace registry |
| Studio | 51 entries, actual-width iframe, copyable examples | Same 51 entries, native constrained preview, copyable examples |
| Catalog | Storybook | Widgetbook |
| Business changes | Guarded Supabase RPCs and committed server snapshots | Authorized customer views, owner plan maintenance and local display preferences |
| Attachments | Local browser filename preview; no upload | Explicit simulated attachment picker; no device file access |

The Next.js workspace persists enrollment → application → review → release → payment → reversal in Supabase. Flutter reads the same authorized loans and payments and supports owner plan maintenance. It does not submit real payment transactions. These experiences intentionally serve different roles.

Shared design tokens are generated into Flutter. Business refresh reloads persisted Supabase records. Reset remains a catalog-only control. Both clients use /account for Supabase Auth and the live lending feature for business data. Sample fixtures are isolated to the design studio. The .NET scaffold and old connected entry were removed.

## Replacing mocks later

Define approved API contracts and authentication separately. Implement repositories behind existing feature boundaries, translate transport DTOs at data adapters, and preserve typed presentation props. Replace deterministic demo charges and dates with server-authoritative schedules and validated transaction commands. Add authorization, concurrency, audit, idempotency and persistence in the production application layer. No part of this prototype supplies those services.

UI SDK was considered after checking its actual documentation. Official Radix/shadcn primitives already provide the required web behaviors, so no beta SDK dependency was added.

## Review checklist

- Compare shared colors, Inter typography, spacing, status language and PHP formatting in light and dark screenshots.
- Review narrow 320/390px layouts, 768px tablet and 1280/1440px desktop layouts.
- Check meaningful names, keyboard focus, dialog return focus, inline errors and clear destructive confirmations.
- Validate Flutter large text, native back, safe areas, privacy and retry states on a real device before acceptance.
- Obtain stakeholder visual approval; automated checks do not substitute for that decision.
