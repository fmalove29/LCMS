import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lendflow_ui/app_ui.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:lendflow/app/live_app.dart';
import 'package:lendflow/features/lending/data/supabase_lending_repository.dart';
import 'package:lendflow/features/lending/domain/lending_repository.dart';
import 'package:lendflow/features/lending/composition.dart';
import 'package:lendflow/features/lending/presentation/products_page.dart';
import 'package:lendflow/features/lending/presentation/lending_page.dart';
import 'package:lendflow/features/lending/presentation/lending_providers.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  Map<String, dynamic> fixture() =>
      jsonDecode(
            File(
              '../../tests/fixtures/lending-workspace.json',
            ).readAsStringSync(),
          )
          as Map<String, dynamic>;
  test(
    'live workspace maps server schedules and posted balances without adding seed records',
    () {
      final state = decodeLendingWorkspace(fixture());
      expect(state.data.customers.single.name, 'Integration Customer');
      expect(state.data.loans.single.schedule.length, 45);
      expect(state.data.loans.single.totalPayable, 2200000);
      expect(state.data.balanceFor('CUS-test'), 2151112);
      final empty = fixture()
        ..['customers'] = []
        ..['loans'] = []
        ..['payments'] = [];
      expect(decodeLendingWorkspace(empty).data.customers, isEmpty);
    },
  );
  test(
    'official SDK calls the guarded command with a stable request key',
    () async {
      Map<String, dynamic>? payload;
      String? path;
      final client = SupabaseClient(
        'https://project.supabase.co',
        'sb_publishable_test',
        httpClient: MockClient((request) async {
          path = request.url.path;
          payload = jsonDecode(request.body) as Map<String, dynamic>;
          return http.Response(
            '{"id":"PLAN-saved"}',
            200,
            headers: {'content-type': 'application/json'},
            request: request,
          );
        }),
      );
      addTearDown(client.dispose);
      final id = await SupabaseLendingRepository(client).execute('plan.save', {
        'name': '45 days',
      }, '00000000-0000-4000-8000-000000000001');
      expect(id, 'PLAN-saved');
      expect(path, '/rest/v1/rpc/execute_lending_command');
      expect(payload!['p_request_id'], '00000000-0000-4000-8000-000000000001');
    },
  );
  testWidgets('default business routes do not fall back to the demo login', (
    tester,
  ) async {
    await tester.pumpWidget(
      const ProviderScope(child: LendFlowLiveApp(initialLocation: '/home')),
    );
    await tester.pumpAndSettle();
    expect(find.text('Supabase setup required'), findsOneWidget);
    expect(find.text('Amara'), findsNothing);
    expect(find.text('Sign in to demo'), findsNothing);
  });
  testWidgets('customer home displays the loaded server account', (
    tester,
  ) async {
    final data = fixture()
      ..['isStaff'] = false
      ..['isOwner'] = false;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          lendingWorkspaceProvider.overrideWith(
            (ref) async => decodeLendingWorkspace(data),
          ),
        ],
        child: MaterialApp(
          theme: AppTheme.light,
          home: const LendingPage(location: '/home'),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Integration Customer'), findsOneWidget);
    expect(find.text('Amara'), findsNothing);
    expect(find.text('₱21,511.12'), findsWidgets);
    expect(tester.takeException(), isNull);
  });
  testWidgets('unlinked account has an empty live state', (tester) async {
    final data = fixture()
      ..['isStaff'] = false
      ..['isOwner'] = false
      ..['currentCustomerId'] = null
      ..['customers'] = []
      ..['loans'] = []
      ..['payments'] = [];
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          lendingWorkspaceProvider.overrideWith(
            (ref) async => decodeLendingWorkspace(data),
          ),
        ],
        child: MaterialApp(
          theme: AppTheme.light,
          home: const LendingPage(location: '/home'),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Your customer account is not linked'), findsOneWidget);
    expect(find.text('Amara'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  test(
    'product images are signed through the SDK without leaking signing failures into financial records',
    () async {
      final state = fixture()
        ..['products'] = [
          {
            'id': 'PRD-photo',
            'code': 'PHOTO',
            'name': 'Photo product',
            'brand': 'Test Brand',
            'description': '',
            'price': 100,
            'active': true,
            'version': 1,
            'imagePath': 'staff/photo.png',
          },
        ];
      final calls = <String>[];
      var failSigning = false;
      final client = SupabaseClient(
        'https://project.supabase.co',
        'sb_publishable_test',
        httpClient: MockClient((request) async {
          calls.add(request.url.path);
          final Object response;
          if (request.url.path.contains('/auth/')) {
            response = {
              'id': '00000000-0000-4000-8000-000000000002',
              'email': 'customer@integration.invalid',
              'aud': 'authenticated',
              'created_at': '2026-01-01T00:00:00Z',
            };
          } else if (request.url.path.contains('/object/sign/')) {
            if (failSigning) {
              return http.Response(
                '{"error":"Unavailable"}',
                503,
                request: request,
              );
            }
            expect(jsonDecode(request.body), {
              'paths': ['staff/photo.png'],
              'expiresIn': 3600,
            });
            response = [
              {
                'path': 'staff/photo.png',
                'signedURL':
                    '/object/sign/product-images/staff/photo.png?token=synthetic',
              },
            ];
          } else {
            response = state;
          }
          return http.Response(
            jsonEncode(response),
            200,
            headers: {'content-type': 'application/json'},
            request: request,
          );
        }),
      );
      addTearDown(client.dispose);
      final token =
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${base64Url.encode(utf8.encode(jsonEncode({'sub': '00000000-0000-4000-8000-000000000002', 'exp': 4102444800}))).replaceAll('=', '')}.test';
      await client.auth.setSession('synthetic-refresh', accessToken: token);
      final workspace = await SupabaseLendingRepository(client).load();
      expect(
        workspace.products.single.imageUrl,
        contains('photo.png?token=synthetic'),
      );
      expect(workspace.products.single.imagePath, 'staff/photo.png');
      expect(workspace.data.loans, hasLength(1));
      expect(calls, contains('/storage/v1/object/sign/product-images'));
      failSigning = true;
      final unavailable = await SupabaseLendingRepository(client).load();
      expect(unavailable.products.single.imageUrl, isNull);
      expect(unavailable.data.loans, hasLength(1));
    },
  );

  Map<String, dynamic> productFixture() => fixture()
    ..['isStaff'] = false
    ..['isOwner'] = false
    ..['products'] = [
      {
        'id': 'PRD-test',
        'code': 'TEST-01',
        'name': 'Test Product',
        'brand': 'Test Brand',
        'description': 'Synthetic product',
        'price': 12345,
        'version': 1,
        'active': true,
      },
    ];

  testWidgets(
    'customer product review saves once with server price version and a stable retry key',
    (tester) async {
      final repository = OrderTestRepository();
      final workspace = decodeLendingWorkspace(productFixture());
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            lendingRepositoryProvider.overrideWithValue(repository),
            lendingWorkspaceProvider.overrideWith((ref) async => workspace),
          ],
          child: MaterialApp(
            theme: AppTheme.light,
            home: Scaffold(
              body: ProductOrderReview(product: workspace.products.single),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextFormField), '2');
      await tester.pumpAndSettle();
      expect(find.text('Total: ₱246.90'), findsOneWidget);
      await tester.tap(find.text('Place order'));
      await tester.pumpAndSettle();
      expect(find.text('Connection lost. Retry.'), findsOneWidget);
      await tester.tap(find.text('Place order'));
      await tester.pumpAndSettle();
      expect(repository.requests.length, 2);
      expect(repository.requests.first, repository.requests.last);
      expect(repository.requests.first, matches(RegExp(r'^[a-f0-9-]{36}$')));
      expect(repository.payload, {
        'productId': 'PRD-test',
        'productVersion': 1,
        'quantity': 2,
      });
      expect(find.text('Order placed'), findsOneWidget);
      expect(find.text('Order reference: ORD-test'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  for (final theme in [AppTheme.light, AppTheme.dark]) {
    testWidgets(
      'products support large text at compact width in ${theme.brightness.name}',
      (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              lendingWorkspaceProvider.overrideWith(
                (ref) async => decodeLendingWorkspace(productFixture()),
              ),
            ],
            child: MaterialApp(
              theme: theme,
              builder: (context, child) => MediaQuery(
                data: MediaQuery.of(
                  context,
                ).copyWith(textScaler: const TextScaler.linear(2)),
                child: child!,
              ),
              home: const LendingPage(location: '/products'),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(find.text('Test Product'), findsOneWidget);
        expect(find.text('Order Test Product'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );
  }
}

class OrderTestRepository implements LendingRepository {
  final requests = <String>[];
  Map<String, dynamic>? payload;
  @override
  Future<LendingWorkspace> load() => throw UnimplementedError();
  @override
  Future<String> execute(
    String action,
    Map<String, dynamic> values,
    String requestId,
  ) async {
    expect(action, 'order.place');
    requests.add(requestId);
    payload = values;
    if (requests.length == 1) {
      throw const LendingFailure('Connection lost. Retry.');
    }
    return 'ORD-test';
  }
}
