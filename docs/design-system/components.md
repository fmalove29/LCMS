# Component contracts

The registry below covers owned implementations. Official shadcn aliases (checkbox, radio, switch, tabs, sheet, calendar, tooltip and progress) retain their upstream typed contracts. Flutter uses Material equivalents. Date ranges, form sections and action groups are feature compositions, not separate public widgets. All examples assume imports and feature-owned values/callbacks.

Both studios cover the shared catalog. Some platform-only cards use AppCard compositions on the other platform; an identical exported symbol is not implied.

## AppApprovalTimeline

AppApprovalTimeline provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `packages/flutter-ui/lib/src/composites/app_financial_widgets.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=approval-timeline`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppApprovalTimeline events={history} />
```

Flutter example for this pattern:

```dart
AppApprovalTimeline(events: history)
```

## AppBalanceCard

AppBalanceCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/business/record-cards.tsx`.
- Flutter: `packages/flutter-ui/lib/src/composites/app_financial_widgets.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppButton

AppButton provides reusable action presentation. Features supply values and callbacks.

- Category: Actions; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_components.dart`.
- Variants: primary, secondary, outline, ghost, destructive, link. Sizes: small, medium, large, icon (React).
- States: default, focus, disabled, loading.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible name, keyboard activation, disabled duplicate submission and focus visibility.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=buttons`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.

## AppCard

AppCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_components.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppChart

AppChart provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/composites/chart.tsx`.
- Flutter: `packages/flutter-ui/lib/src/composites/app_chart.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=charts`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppChart title="Collections vs expected" data={series} kind="area" />
```

Flutter example for this pattern:

```dart
AppChart(title: 'Collections vs expected', data: series, kind: AppChartKind.area)
```

## AppChartDatum

AppChartDatum provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `native/composed equivalent; no owned wrapper`.
- Flutter: `packages/flutter-ui/lib/src/composites/app_chart.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppCodeExample

AppCodeExample provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/composites/selection.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppCombobox

AppCombobox provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/composites/selection.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_selection.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=customer-selector`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCombobox label="Customer" options={customerOptions} value={customerId} onChange={setCustomerId} />
```

Flutter example for this pattern:

```dart
AppCombobox(label: 'Customer', options: customerNames, value: selectedCustomer, onSelected: (value) => setState(() => selectedCustomer = value))
```

## AppCurrencyInput

AppCurrencyInput provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/components/financial-inputs.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_currency_input.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=currency-input`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCurrencyInput label="Payment amount" valueMinor={amount} onValueChange={setAmount} minMinor={1} />
```

Flutter example for this pattern:

```dart
AppCurrencyInput(label: 'Payment amount', valueMinor: amount, minMinor: 1, onValueChanged: (value) => setState(() => amount = value))
```

## AppCustomerCard

AppCustomerCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/business/record-cards.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=customer-card`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppDataTable

AppDataTable provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/composites/data-table.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=data-tables`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppDataTable data={rows} columns={columns} searchLabel="Search installments" />
```

Flutter example for this pattern:

```dart
AppPaymentSchedule(entries: entries, masked: privacyEnabled)
```

## AppDialog

AppDialog provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=dialogs`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppDialog open={open} onOpenChange={setOpen} title="Submit demo application?">{confirmation}</AppDialog>
```

Flutter example for this pattern:

```dart
showAppConfirmation(context, title: 'Submit demo application?', description: 'This changes demonstration state only.', confirmLabel: 'Submit demo')
```

## AppEmailInput

AppEmailInput provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/components/financial-inputs.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=inputs`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppInput label="Customer name" required description="Fictional details only." />
```

Flutter example for this pattern:

```dart
AppInput(label: 'Customer name', required: true, helper: 'Fictional details only.')
```

## AppFileUpload

AppFileUpload provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/composites/selection.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_selection.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=inputs`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppInput label="Customer name" required description="Fictional details only." />
```

Flutter example for this pattern:

```dart
AppInput(label: 'Customer name', required: true, helper: 'Fictional details only.')
```

## AppFinancialAmount

AppFinancialAmount provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_components.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=data-display`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppFinancialAmount value={1287500} large masked={privacyEnabled} />
```

Flutter example for this pattern:

```dart
AppFinancialAmount(value: 1287500, large: true, masked: privacyEnabled)
```

## AppFinancialSummary

AppFinancialSummary provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_components.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=financial-summary`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppFinancialSummary rows={[{label: "Principal", value: 1250000}, {label: "Total payable", value: 1287500, emphasis: true}]} />
```

Flutter example for this pattern:

```dart
AppFinancialSummary(rows: [(label: 'Principal', value: 1250000), (label: 'Total payable', value: 1287500)])
```

## AppIconButton

AppIconButton provides reusable action presentation. Features supply values and callbacks.

- Category: Actions; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: default, focus, disabled, loading.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible name, keyboard activation, disabled duplicate submission and focus visibility.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=buttons`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.

## AppInput

AppInput provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_components.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=inputs`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppInput label="Customer name" required description="Fictional details only." />
```

Flutter example for this pattern:

```dart
AppInput(label: 'Customer name', required: true, helper: 'Fictional details only.')
```

## AppKpiCard

AppKpiCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=kpi-card`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppFinancialAmount value={1287500} large masked={privacyEnabled} />
```

Flutter example for this pattern:

```dart
AppFinancialAmount(value: 1287500, large: true, masked: privacyEnabled)
```

## AppLoanCard

AppLoanCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/business/record-cards.tsx`.
- Flutter: `packages/flutter-ui/lib/src/composites/app_financial_widgets.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=loan-card`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppLoanCard reference="LA-2026-000001" title="Cash loan" totalPayable={1287500} remaining={1030000} status={<AppStatusBadge namespace="loan" code="Active" />} />
```

Flutter example for this pattern:

```dart
AppLoanCard(reference: 'LA-2026-000001', title: 'Cash loan', totalPayable: 1287500, remaining: 1030000, status: appStatus('loan', 'Active'), onTap: openLoan)
```

## AppMultiSelect

AppMultiSelect provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `native/composed equivalent; no owned wrapper`.
- Flutter: `packages/flutter-ui/lib/src/components/app_selection.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppNotificationCard

AppNotificationCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/business/record-cards.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppNumberInput

AppNumberInput provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/components/financial-inputs.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=inputs`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppInput label="Customer name" required description="Fictional details only." />
```

Flutter example for this pattern:

```dart
AppInput(label: 'Customer name', required: true, helper: 'Fictional details only.')
```

## AppPageHeader

AppPageHeader provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=transaction-header`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppPageHeader title="Loan application" description="Demonstration data" actions={actions} />
```

Flutter example for this pattern:

```dart
AppBar(title: const Text('Loan application'), actions: actions)
```

## AppPasswordInput

AppPasswordInput provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=inputs`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppInput label="Customer name" required description="Fictional details only." />
```

Flutter example for this pattern:

```dart
AppInput(label: 'Customer name', required: true, helper: 'Fictional details only.')
```

## AppPaymentCard

AppPaymentCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/business/record-cards.tsx`.
- Flutter: `packages/flutter-ui/lib/src/composites/app_financial_widgets.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppPaymentSchedule

AppPaymentSchedule provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `native/composed equivalent; no owned wrapper`.
- Flutter: `packages/flutter-ui/lib/src/composites/app_financial_widgets.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=payment-schedule`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppDataTable data={rows} columns={columns} searchLabel="Search installments" />
```

Flutter example for this pattern:

```dart
AppPaymentSchedule(entries: entries, masked: privacyEnabled)
```

## AppPercentageInput

AppPercentageInput provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/components/financial-inputs.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=inputs`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppInput label="Customer name" required description="Fictional details only." />
```

Flutter example for this pattern:

```dart
AppInput(label: 'Customer name', required: true, helper: 'Fictional details only.')
```

## AppPhoneInput

AppPhoneInput provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/components/financial-inputs.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=inputs`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppInput label="Customer name" required description="Fictional details only." />
```

Flutter example for this pattern:

```dart
AppInput(label: 'Customer name', required: true, helper: 'Fictional details only.')
```

## AppProductCard

AppProductCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/business/record-cards.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppProgressCard

AppProgressCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/business/record-cards.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppRecordCard

AppRecordCard provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/business/record-cards.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=cards`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppCard title="Customer information" description="Demonstration account">{content}</AppCard>
```

Flutter example for this pattern:

```dart
AppCard(title: 'Customer information', description: 'Demonstration account', child: content)
```

## AppSelect

A labeled single-choice field composed from the [shadcn/Radix Select](https://ui.shadcn.com/docs/components/radix/select). Flutter keeps its native `DropdownButtonFormField` presentation.

- React: `packages/react-ui/src/components/base.tsx`; primitives: `packages/react-ui/src/primitives/select.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_components.dart`.
- States: placeholder, selected, open, disabled, error; React also supports disabled options.
- Props: `label`, `options`, `value`, `defaultValue`, `onValueChange`, `placeholder`, `disabled`, `required`, `name`, `description`, `error`; React trigger refs and blur handlers support form controllers. Flutter uses `onChanged` and `optionLabels`.
- Accessibility: linked label and helper/error text, keyboard navigation, typeahead, disabled options and Escape focus restoration.
- Styling: semantic surface, text, border and focus tokens; full container width and token-based control height. React menus use a portal and align below the trigger.
- Preview: `/design-system?section=select`; Storybook: `Catalog/Patterns/Select`; Flutter uses the same catalog label.
- Applied to existing app fields, studio controls, table filters/pagination and chart controls through `AppSelect`.

Use `placeholder` and `value=""` for an empty choice. Option values must be non-empty strings. React callers receive a string through `onValueChange`; React Hook Form fields use `Controller` with `field.value`, `field.onChange`, `field.onBlur` and `field.ref`. Keep values and loading state in the feature; disable the control while options load.

React example:

```tsx
<AppSelect label="Payment method" placeholder="Choose a payment method" value={method} onValueChange={setMethod} options={[{ value: "cash", label: "Cash" }, { value: "bank", label: "Bank Transfer" }]} />
```

For custom composition, `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectGroup`, `SelectLabel`, `SelectItem` and `SelectSeparator` are exported from `@lendflow/react-ui`.

Flutter example:

```dart
AppSelect(label: 'Payment method', value: method, options: const ['Cash', 'Bank Transfer'], onChanged: (value) => setState(() => method = value))
```

## AppStatePanel

AppStatePanel provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_state_panel.dart`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=feedback`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppStatePanel kind="error" title="Unable to load records" description="Try loading the demonstration again." onRetry={retry} />
```

Flutter example for this pattern:

```dart
AppStatePanel(title: 'Unable to load records', description: 'Try loading the demonstration again.', action: AppButton(label: 'Retry', onPressed: retry))
```

## AppStatusBadge

AppStatusBadge provides reusable display presentation. Features supply values and callbacks.

- Category: Presentation; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_components.dart`.
- Variants: soft, outline, solid. Sizes: Content-responsive.
- States: data-driven; host composes loading/empty/error where needed.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Text labels accompany color; amounts remain readable and layouts adapt to available width.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=badges`; Flutter uses the same catalog label.
- Platform behavior: Owned implementations on both platforms; native layout and interaction conventions apply.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppStatusBadge namespace="approval" code="ForReview" variant="soft" />
```

Flutter example for this pattern:

```dart
AppStatusBadge(status: appStatus('approval', 'ForReview'), variant: AppBadgeVariant.soft)
```

## AppTextArea

AppTextArea provides reusable labeled input presentation. Features supply values and callbacks.

- Category: Forms; version: 0.2.0.
- React: `packages/react-ui/src/components/base.tsx`.
- Flutter: `Material/AppCard composition; no owned wrapper`.
- Variants: See typed source contract. Sizes: Content-responsive.
- States: empty, populated, disabled, read-only, error.
- Usage: Connect callbacks to feature state; use synthetic values in catalogs.
- Accessibility: Visible label, associated helper/error and native keyboard input.
- Tokens: semantic colors, typography, spacing, radius, component dimensions.
- Preview: `/design-system?section=inputs`; Flutter uses the same catalog label.
- Platform behavior: Platform-specific component; use the documented native composition rather than assuming an identical wrapper API.

Do: Pass typed values and meaningful accessible names. Keep domain decisions in the feature.

Don't: Do not fetch data, enforce permissions, or calculate production lending rules inside presentation.


React example for this pattern:

```tsx
<AppInput label="Customer name" required description="Fictional details only." />
```

Flutter example for this pattern:

```dart
AppInput(label: 'Customer name', required: true, helper: 'Fictional details only.')
```

## Flutter selector display labels

`AppSelect.optionLabels` optionally maps stored IDs to readable labels. The selected label uses a single-line display while the menu retains the full label. Keep financial values out of abbreviated selector labels; show full details on the selected record.

## AppTopLoader

A 4px indeterminate progress bar for route navigation and initial data loading. React anchors it to the top of its positioned page container; Flutter hosts position it at the top of the page body.

- React: `packages/react-ui/src/components/top-loader.tsx`. Flutter: `packages/flutter-ui/lib/src/components/app_top_loader.dart`.
- Props: optional `label`, defaulting to `Loading page`. Mount inside a positioned page container only while the host is loading.
- Tokens: primary color and `spacing.s1` height. Both themes are supported.
- Accessibility: descriptive progress label, no fabricated percentage, no pointer interception; reduced motion uses a static bar.
- Preview: `/design-system?section=top-loader`; Storybook: `Catalog/Patterns/TopLoader`.
- Applied on web inside page content for pending route links, route Suspense, and initial account/workspace loading. The sidebar, header and navigation stay mounted and interactive.

```tsx
{loading && <AppTopLoader label="Loading page" />}
```

```dart
if (loading) const AppTopLoader(label: 'Loading page')
```

## AppSkeleton and AppPageSkeleton

`AppSkeleton` is the shared decorative placeholder block. `AppPageSkeleton` composes account, form and workspace layouts with one named loading status. The Skeleton catalog entry includes an interactive layout selector and completion control; Storybook and Widgetbook use the same components.

- React: `packages/react-ui/src/primitives/skeleton.tsx` and `packages/react-ui/src/components/page-skeleton.tsx`.
- Flutter: `packages/flutter-ui/lib/src/components/app_skeleton.dart`.
- React page props: `variant` (`account`, `form`, `workspace`) and `label`. Native variants use `AppPageSkeletonVariant`; `scrollable: false` supports an existing scroll host.
- Tokens: muted surfaces, shared spacing, radius and motion. Reduced motion renders static placeholders.
- Accessibility: one named page status; individual blocks expose no content, values or controls.
- Applied to web navigation, route Suspense, initial account/workspace loading, native account/lending/plans loading, and simulated page-loading states. The existing top loader accompanies actual page loading within the same page container; loading UI never covers or replaces the sidebar.
- Preview: `/design-system?section=skeleton`; Storybook: `Catalog/Patterns/Skeleton`.

```tsx
<AppPageSkeleton variant="workspace" label="Loading page" />
```

```dart
const AppPageSkeleton(variant: AppPageSkeletonVariant.workspace, label: 'Loading page')
```

Mount only during pending work, and remove on success or failure. Use the skeleton for page content and button loading states for submissions; do not add artificial delays or replace errors with endless placeholders.
