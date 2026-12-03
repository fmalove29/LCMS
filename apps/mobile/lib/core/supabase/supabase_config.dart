class SupabaseConfig {
  const SupabaseConfig({required this.url, required this.publishableKey});
  final String url, publishableKey;
  bool get isConfigured => url.isNotEmpty && publishableKey.isNotEmpty;
  factory SupabaseConfig.fromEnvironment() => SupabaseConfig.parse(
    const String.fromEnvironment('SUPABASE_URL'),
    const String.fromEnvironment('SUPABASE_PUBLISHABLE_KEY'),
  );
  factory SupabaseConfig.parse(String url, String key) {
    if (url.isEmpty && key.isEmpty) {
      return const SupabaseConfig(url: '', publishableKey: '');
    }
    final uri = Uri.tryParse(url);
    if (uri == null ||
        uri.scheme != 'https' ||
        !uri.hasAuthority ||
        uri.userInfo.isNotEmpty ||
        uri.hasQuery ||
        uri.hasFragment ||
        !['', '/'].contains(uri.path)) {
      throw const FormatException('Supabase URL must be an HTTPS origin.');
    }
    if (!key.startsWith('sb_publishable_') || key.length <= 15) {
      throw const FormatException(
        'Use a Supabase publishable key, never a secret or service-role key.',
      );
    }
    return SupabaseConfig(url: uri.origin, publishableKey: key);
  }
}
