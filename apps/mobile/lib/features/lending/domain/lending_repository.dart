import '../../demo/domain/demo_models.dart';

class LendingPlan {
  const LendingPlan({
    required this.id,
    required this.name,
    required this.interestKind,
    required this.interestValue,
    required this.termDays,
    required this.active,
    required this.version,
  });
  final String id, name, interestKind;
  final num interestValue;
  final int termDays, version;
  final bool active;
}

class LendingProduct {
  const LendingProduct({
    required this.id,
    required this.code,
    required this.name,
    required this.brand,
    required this.description,
    required this.price,
    required this.version,
    required this.active,
    this.imagePath,
    this.imageUrl,
  });
  final String? imagePath, imageUrl;
  final String id, code, name, brand, description;
  final int price, version;
  final bool active;
}

class ProductOrder {
  const ProductOrder({
    required this.id,
    required this.customerId,
    required this.productName,
    required this.unitPrice,
    required this.quantity,
    required this.total,
    required this.status,
    required this.createdAt,
  });
  final String id, customerId, productName, status, createdAt;
  final int unitPrice, quantity, total;
}

class LendingWorkspace {
  const LendingWorkspace({
    required this.data,
    required this.currentCustomerId,
    required this.isStaff,
    required this.isOwner,
    required this.plans,
    required this.products,
    required this.orders,
  });
  final DemoSnapshot data;
  final String? currentCustomerId;
  final bool isStaff, isOwner;
  final List<LendingPlan> plans;
  final List<LendingProduct> products;
  final List<ProductOrder> orders;
}

class LendingFailure implements Exception {
  const LendingFailure(this.message);
  final String message;
}

abstract interface class LendingRepository {
  Future<LendingWorkspace> load();
  Future<String> execute(
    String action,
    Map<String, dynamic> payload,
    String requestId,
  );
}

class LoadLendingWorkspace {
  const LoadLendingWorkspace(this.repository);
  final LendingRepository repository;
  Future<LendingWorkspace> call() => repository.load();
}
