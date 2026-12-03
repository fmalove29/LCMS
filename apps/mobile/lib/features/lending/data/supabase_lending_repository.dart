import 'package:supabase_flutter/supabase_flutter.dart';
import '../../demo/data/demo_snapshot_mapper.dart';
import '../domain/lending_repository.dart';

LendingWorkspace decodeLendingWorkspace(Map<String, dynamic> row) =>
    LendingWorkspace(
      data: decodeDemoSnapshot(row),
      currentCustomerId: row['currentCustomerId'] as String?,
      isStaff: row['isStaff'] as bool,
      isOwner: row['isOwner'] as bool,
      products: (row['products'] as List).map((value) {
        final p = value as Map<String, dynamic>;
        return LendingProduct(
          id: p['id'] as String,
          code: p['code'] as String,
          name: p['name'] as String,
          brand: p['brand'] as String,
          description: p['description'] as String,
          price: p['price'] as int,
          version: p['version'] as int,
          active: p['active'] as bool,
          imagePath: p['imagePath'] as String?,
          imageUrl: p['imageUrl'] as String?,
        );
      }).toList(),
      orders: (row['orders'] as List).map((value) {
        final o = value as Map<String, dynamic>;
        return ProductOrder(
          id: o['id'] as String,
          customerId: o['customerId'] as String,
          productName: o['productName'] as String,
          unitPrice: o['unitPrice'] as int,
          quantity: o['quantity'] as int,
          total: o['total'] as int,
          status: o['status'] as String,
          createdAt: o['createdAt'] as String,
        );
      }).toList(),
      plans: (row['plans'] as List).map((value) {
        final p = value as Map<String, dynamic>;
        return LendingPlan(
          id: p['id'] as String,
          name: p['name'] as String,
          interestKind: p['interestKind'] as String,
          interestValue: p['interestValue'] as num,
          termDays: p['termDays'] as int,
          active: p['active'] as bool,
          version: p['version'] as int,
        );
      }).toList(),
    );

class SupabaseLendingRepository implements LendingRepository {
  const SupabaseLendingRepository(this.client);
  final SupabaseClient client;
  @override
  Future<LendingWorkspace> load() async {
    try {
      final user = await client.auth.getUser();
      if (user.user == null) {
        throw const LendingFailure('Sign in to load your saved account.');
      }
      final data = await client.rpc('lending_workspace');
      final row = Map<String, dynamic>.from(data as Map);
      final products = (row['products'] as List)
          .map((p) => Map<String, dynamic>.from(p as Map))
          .toList();
      final paths = products
          .map((p) => p['imagePath'])
          .whereType<String>()
          .toSet()
          .toList();
      final urls = <String, String>{};
      if (paths.isNotEmpty) {
        try {
          final signed = await client.storage
              .from('product-images')
              .createSignedUrlsResult(paths, 3600);
          for (final image in signed) {
            if (image is SignedUrlSuccess) urls[image.path] = image.signedUrl;
          }
        } catch (_) {
          /* Missing photos must not block authorized financial records. */
        }
      }
      row['products'] = products
          .map((p) => {...p, 'imageUrl': urls[p['imagePath']]})
          .toList();
      return decodeLendingWorkspace(row);
    } on LendingFailure {
      rethrow;
    } catch (_) {
      throw const LendingFailure(
        'Unable to load saved records. Check your connection and account access.',
      );
    }
  }

  @override
  Future<String> execute(
    String action,
    Map<String, dynamic> payload,
    String requestId,
  ) async {
    try {
      final result = await client.rpc(
        'execute_lending_command',
        params: {
          'p_action': action,
          'p_payload': payload,
          'p_request_id': requestId,
        },
      );
      return (result as Map)['id'] as String;
    } on PostgrestException catch (error) {
      if (error.code == '42501') {
        throw const LendingFailure(
          'You do not have permission for this action.',
        );
      }
      if (error.code == '40001') {
        throw const LendingFailure(
          'This record changed. Refresh before saving.',
        );
      }
      if (error.code == '23505') {
        throw const LendingFailure(
          'This reference or linked Auth account is already in use.',
        );
      }
      if (error.code == '22023') throw LendingFailure(error.message);
      throw const LendingFailure(
        'Unable to save this change. Check the values and retry.',
      );
    } catch (_) {
      throw const LendingFailure('Unable to save this change. Please retry.');
    }
  }
}
