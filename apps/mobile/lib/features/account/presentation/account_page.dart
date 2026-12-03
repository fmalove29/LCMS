import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lendflow_ui/app_ui.dart';
import '../composition.dart';
import '../domain/account_repository.dart';

final identityProvider = FutureProvider<ApplicationIdentity?>(
  (ref) async => ref.watch(accountRepositoryProvider)?.loadIdentity(),
);
final signedInUserProvider = StreamProvider<AccountUser?>((ref) async* {
  final repository = ref.watch(accountRepositoryProvider);
  if (repository == null) {
    yield null;
    return;
  }
  yield await repository.currentUser();
  yield* repository.watchUser();
});

class AccountPage extends ConsumerStatefulWidget {
  const AccountPage({super.key});
  @override
  ConsumerState<AccountPage> createState() => _AccountPageState();
}

class _AccountPageState extends ConsumerState<AccountPage> {
  final email = TextEditingController(), password = TextEditingController();
  final form = GlobalKey<FormState>();
  bool busy = false;
  String? error;
  @override
  void dispose() {
    email.dispose();
    password.dispose();
    super.dispose();
  }

  Future<void> act(Future<void> Function() action) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await action();
      password.clear();
      ref.invalidate(signedInUserProvider);
    } on AccountFailure catch (failure) {
      if (mounted) setState(() => error = failure.message);
    } catch (_) {
      if (mounted) {
        setState(() => error = 'Unable to connect to Supabase. Please retry.');
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final repository = ref.watch(accountRepositoryProvider),
        identity = ref.watch(identityProvider),
        user = ref.watch(signedInUserProvider);
    if (repository != null && (identity.isLoading || user.isLoading)) {
      return Scaffold(
        appBar: AppBar(title: const Text('LendFlow account')),
        body: const SafeArea(
          child: Column(
            children: [
              AppTopLoader(label: 'Loading account'),
              Expanded(
                child: AppPageSkeleton(
                  variant: AppPageSkeletonVariant.account,
                  label: 'Loading account',
                ),
              ),
            ],
          ),
        ),
      );
    }
    return Scaffold(
      appBar: AppBar(title: const Text('LendFlow account')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppTokens.spacingS4),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 560),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  AppCard(
                    title: 'Connect with Supabase',
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (repository == null)
                          const AppStatePanel(
                            title: 'Supabase setup required',
                            description:
                                'Run with --dart-define-from-file=supabase.local.json. See the project README for the URL and publishable-key configuration.',
                          )
                        else ...[
                          identity.when(
                            data: (info) => Text(
                              info == null
                                  ? ''
                                  : '${info.name} ${info.version} · Database connected',
                            ),
                            loading: () => const SizedBox.shrink(),
                            error: (_, _) => AppStatePanel(
                              title: 'Database connection unavailable',
                              description:
                                  'Check your project configuration and connection.',
                              action: AppButton(
                                label: 'Retry connection',
                                onPressed: () =>
                                    ref.invalidate(identityProvider),
                              ),
                            ),
                          ),
                          const SizedBox(height: AppTokens.spacingS4),
                          user.when(
                            data: (account) => account != null
                                ? Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      Text('Signed in as ${account.email}'),
                                      AppButton(
                                        label: 'Open lending workspace',
                                        onPressed: () => context.go('/home'),
                                      ),
                                      AppButton(
                                        label: 'Sign out',
                                        loading: busy,
                                        onPressed: () =>
                                            act(repository.signOut),
                                      ),
                                    ],
                                  )
                                : Form(
                                    key: form,
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.stretch,
                                      children: [
                                        AppInput(
                                          label: 'Email address',
                                          controller: email,
                                          enabled: !busy,
                                          keyboardType:
                                              TextInputType.emailAddress,
                                          validator: (value) =>
                                              value != null &&
                                                  value.contains('@')
                                              ? null
                                              : 'Enter your email address.',
                                        ),
                                        const SizedBox(
                                          height: AppTokens.spacingS4,
                                        ),
                                        AppInput(
                                          label: 'Password',
                                          controller: password,
                                          enabled: !busy,
                                          obscureText: true,
                                          validator: (value) =>
                                              value == null || value.isEmpty
                                              ? 'Enter your password.'
                                              : null,
                                        ),
                                        const SizedBox(
                                          height: AppTokens.spacingS4,
                                        ),
                                        AppButton(
                                          label: 'Sign in with Supabase',
                                          loading: busy,
                                          onPressed: () {
                                            if (form.currentState!.validate()) {
                                              act(
                                                () => repository.signIn(
                                                  email.text,
                                                  password.text,
                                                ),
                                              );
                                            }
                                          },
                                        ),
                                      ],
                                    ),
                                  ),
                            loading: () => const SizedBox.shrink(),
                            error: (_, _) => AppStatePanel(
                              title: 'Session unavailable',
                              description:
                                  'Please check your connection and retry.',
                              action: AppButton(
                                label: 'Retry session',
                                onPressed: () =>
                                    ref.invalidate(signedInUserProvider),
                              ),
                            ),
                          ),
                          const SizedBox(height: AppTokens.spacingS4),
                          const Text(
                            'Use an existing Supabase Auth account. Demonstration credentials do not work here.',
                          ),
                        ],
                        if (error != null)
                          Semantics(
                            liveRegion: true,
                            child: Text(
                              error!,
                              style: TextStyle(
                                color: Theme.of(context).colorScheme.error,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: AppTokens.spacingS4),
                  const Text(
                    'Customers, loans and payments use your authorized Supabase records.',
                  ),
                  AppButton(
                    label: 'Open design studio',
                    variant: AppButtonVariant.outline,
                    onPressed: () => context.go('/design-system'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
