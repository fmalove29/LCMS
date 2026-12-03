# AppStatePanel

Reusable native feedback surface. Import `package:lendflow_ui/app_ui.dart`.
No API calls, domain entities, or feature providers are allowed in this component.

| Parameter | Type | Default | Purpose |
| --- | --- | --- | --- |
| title | String | required | Semantic heading |
| description | String | required | Wrapping explanatory text |
| icon | IconData? | null | Decorative icon; title carries meaning |
| action | Widget? | null | Caller-provided button or progress indicator |
| liveRegion | bool | false | Announce changing feedback when appropriate |

The single default variant inherits light/dark Material 3 themes from AppTheme.
Content wraps, height grows with text, and parent pages own scrolling and width.
The caller owns disabled/loading/error behavior, action focus, and async state.
There is no required interaction when `action` is absent. Buttons passed as
actions use native keyboard/touch semantics. Keep mobile touch targets >=48.

```dart
AppStatePanel(
  title: 'Unable to connect',
  description: 'Check your connection and try again.',
  liveRegion: true,
  action: FilledButton(onPressed: retry, child: const Text('Try again')),
)
```

Use safe, actionable messages. Do not pass raw backend errors or private
information as descriptions. Do not give an adjacent decorative icon a duplicate
spoken label. Avoid unnecessary live announcements for static informational text.

Executable examples live in `apps/mobile/lib/features/account/presentation/`.
Widget tests in `packages/flutter-ui/test/app_ui_test.dart` cover both themes and
actions. App tests cover loading, retry, narrow layout and 200% text. Widgetbook
examples, screen-reader review, and visual regression baselines remain planned.
