# LendFlow Flutter

Run from this directory:

```sh
flutter pub get
flutter run -d chrome --web-port 5173 --dart-define-from-file=supabase.local.json
```

Copy `supabase.example.json` to `supabase.local.json` on a fresh checkout and supply the project URL and publishable key. `/account` signs in through Supabase Auth. Home, loans, schedules, payments and receipts read authorized saved records. Owners can maintain whole-term interest and daily payment plans. `/design-system` and Widgetbook alone use sample fixtures. No .NET service is required.

Domain contracts remain Dart-only. Supabase adapters live in feature data; Riverpod providers inject them through composition. See the root README for project setup, catalogs and validation commands.
