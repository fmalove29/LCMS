import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:lendflow/core/supabase/supabase_config.dart';
import 'package:lendflow/features/account/data/supabase_account_repository.dart';
import 'package:lendflow/features/account/domain/account_repository.dart';
import 'package:lendflow/features/account/presentation/account_page.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'configuration supports demo mode and rejects private keys or invalid origins',
    () {
      expect(SupabaseConfig.parse('', '').isConfigured, false);
      expect(
        SupabaseConfig.parse(
          'https://project.supabase.co/',
          'sb_publishable_test',
        ).url,
        'https://project.supabase.co',
      );
      for (final pair in [
        ('', 'sb_publishable_test'),
        ('http://project.supabase.co', 'sb_publishable_test'),
        ('https://project.supabase.co/path', 'sb_publishable_test'),
        ('https://project.supabase.co', 'sb_secret_test'),
      ]) {
        expect(
          () => SupabaseConfig.parse(pair.$1, pair.$2),
          throwsFormatException,
        );
      }
    },
  );
  test(
    'official SDK queries metadata and maps it into a domain entity',
    () async {
      Uri? requested;
      final transport = MockClient((request) async {
        requested = request.url;
        return http.Response(
          jsonEncode({'name': 'LendFlow', 'version': '0.3.0'}),
          200,
          headers: {'content-type': 'application/json'},
          request: request,
        );
      });
      final client = SupabaseClient(
        'https://project.supabase.co',
        'sb_publishable_test',
        httpClient: transport,
      );
      addTearDown(client.dispose);
      final identity = await SupabaseAccountRepository(client).loadIdentity();
      expect(identity.name, 'LendFlow');
      expect(identity.version, '0.3.0');
      expect(requested!.path, '/rest/v1/application_info');
      expect(requested!.queryParameters['id'], 'eq.1');
    },
  );
  test('authentication failures do not expose remote error details', () async {
    final client = SupabaseClient(
      'https://project.supabase.co',
      'sb_publishable_test',
      httpClient: MockClient(
        (_) async => http.Response(
          jsonEncode({'msg': 'private internal details'}),
          400,
          headers: {'content-type': 'application/json'},
        ),
      ),
    );
    addTearDown(client.dispose);
    await expectLater(
      SupabaseAccountRepository(client).signIn('test@example.test', 'not-real'),
      throwsA(
        isA<AccountFailure>().having(
          (error) => error.message,
          'safe message',
          'Sign-in failed. Check your credentials and connection, then try again.',
        ),
      ),
    );
  });
  testWidgets('account screen explains missing Supabase configuration', (
    tester,
  ) async {
    await tester.pumpWidget(
      const ProviderScope(child: MaterialApp(home: AccountPage())),
    );
    await tester.pumpAndSettle();
    expect(find.text('Supabase setup required'), findsOneWidget);
    expect(find.text('Sign in with Supabase'), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
