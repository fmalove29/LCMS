import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lendflow_ui/app_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'app/live_app.dart';
import 'core/supabase/supabase_config.dart';
import 'core/supabase/supabase_provider.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    final config = SupabaseConfig.fromEnvironment();
    SupabaseClient? client;
    if (config.isConfigured) {
      await Supabase.initialize(
        url: config.url,
        publishableKey: config.publishableKey,
      );
      client = Supabase.instance.client;
    }
    runApp(
      ProviderScope(
        overrides: [supabaseClientProvider.overrideWithValue(client)],
        child: const LendFlowLiveApp(
          initialLocation: String.fromEnvironment(
            'APP_START_PATH',
            defaultValue: '/account',
          ),
        ),
      ),
    );
  } catch (_) {
    runApp(
      MaterialApp(
        theme: AppTheme.light,
        home: const Scaffold(
          body: SafeArea(
            child: Padding(
              padding: EdgeInsets.all(24),
              child: AppStatePanel(
                title: 'Supabase setup could not start',
                description:
                    'Check SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and device storage, then restart the app.',
              ),
            ),
          ),
        ),
      ),
    );
  }
}
