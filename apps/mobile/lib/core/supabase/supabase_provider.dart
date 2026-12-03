import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// The composition root overrides this after successful SDK initialization.
final supabaseClientProvider = Provider<SupabaseClient?>((ref) => null);
