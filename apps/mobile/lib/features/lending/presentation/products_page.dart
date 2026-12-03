import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lendflow_ui/app_ui.dart';
import '../composition.dart';
import '../domain/lending_repository.dart';
import 'lending_providers.dart';

class LiveProductsContent extends StatelessWidget {
  const LiveProductsContent({
    super.key,
    required this.workspace,
    this.ordersOnly = false,
  });
  final LendingWorkspace workspace;
  final bool ordersOnly;
  @override
  Widget build(BuildContext context) {
    final customers = workspace.data.customers.where(
      (c) => c.id == workspace.currentCustomerId,
    );
    final customer = customers.isEmpty ? null : customers.first;
    final canOrder = customer?.accountStatus == 'Active';
    final products = workspace.products.where((p) => p.active).toList();
    final orders = workspace.orders
        .where((o) => o.customerId == workspace.currentCustomerId)
        .toList();
    if (customer == null) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          ordersOnly ? 'My orders' : 'Products',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: AppTokens.spacingS4),
        AppButton(
          label: ordersOnly ? 'Browse products' : 'My orders',
          variant: AppButtonVariant.outline,
          onPressed: () => context.go(ordersOnly ? '/products' : '/orders'),
        ),
        const SizedBox(height: AppTokens.spacingS4),
        if (ordersOnly) ...[
          const Text(
            'Saved order requests. Staff will arrange fulfillment with you.',
          ),
          if (orders.isEmpty)
            const AppStatePanel(
              title: 'No orders yet',
              description: 'Your saved product orders will appear here.',
            ),
          for (final order in orders)
            Padding(
              padding: const EdgeInsets.only(top: AppTokens.spacingS4),
              child: AppCard(
                title: order.productName,
                description: order.id,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Quantity: ${order.quantity} · ${order.status}'),
                    AppFinancialAmount(value: order.total),
                    Text('Unit price: ${appMoney(order.unitPrice)}'),
                  ],
                ),
              ),
            ),
        ] else if (!canOrder)
          const AppStatePanel(
            title: 'Your account is inactive',
            description: 'Contact staff to restore product ordering access.',
          )
        else ...[
          if (products.isEmpty)
            const AppStatePanel(
              title: 'No products available',
              description:
                  'Available products will appear here when staff publish them.',
            ),
          for (final product in products)
            Padding(
              padding: const EdgeInsets.only(bottom: AppTokens.spacingS4),
              child: AppCard(
                title: product.name,
                description: '${product.brand} · ${product.code}',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (product.imagePath != null) ...[
                      _ProductPhoto(product: product),
                      const SizedBox(height: AppTokens.spacingS3),
                    ],
                    if (product.description.isNotEmpty)
                      Text(product.description),
                    AppFinancialAmount(value: product.price),
                    const SizedBox(height: AppTokens.spacingS3),
                    AppButton(
                      label: 'Order ${product.name}',
                      onPressed: () => showModalBottomSheet<void>(
                        context: context,
                        isScrollControlled: true,
                        useSafeArea: true,
                        isDismissible: false,
                        enableDrag: false,
                        builder: (_) => ProductOrderReview(product: product),
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ],
    );
  }
}

class ProductOrderReview extends ConsumerStatefulWidget {
  const ProductOrderReview({super.key, required this.product});
  final LendingProduct product;
  @override
  ConsumerState<ProductOrderReview> createState() => _ProductOrderReviewState();
}

class _ProductOrderReviewState extends ConsumerState<ProductOrderReview> {
  final quantity = TextEditingController(text: '1');
  bool busy = false;
  String? error, confirmed, requestId;
  int? requestedQuantity;
  int? get count {
    final value = int.tryParse(quantity.text);
    return RegExp(r'^\d{1,2}$').hasMatch(quantity.text) &&
            value != null &&
            value >= 1 &&
            value <= 99
        ? value
        : null;
  }

  @override
  void dispose() {
    quantity.dispose();
    super.dispose();
  }

  Future<void> place() async {
    final number = count;
    if (busy || number == null || confirmed != null) return;
    if (requestedQuantity != number) {
      requestedQuantity = number;
      final random = Random.secure();
      String hex(int length) => List.generate(
        length,
        (_) => random.nextInt(16).toRadixString(16),
      ).join();
      requestId =
          '${hex(8)}-${hex(4)}-4${hex(3)}-${(8 + random.nextInt(4)).toRadixString(16)}${hex(3)}-${hex(12)}';
    }
    setState(() {
      busy = true;
      error = null;
    });
    try {
      final repository = ref.read(lendingRepositoryProvider);
      if (repository == null) {
        throw const LendingFailure('Supabase configuration is required.');
      }
      final result = await repository.execute('order.place', {
        'productId': widget.product.id,
        'productVersion': widget.product.version,
        'quantity': number,
      }, requestId!);
      if (mounted) {
        setState(() => confirmed = result);
        ref.invalidate(lendingWorkspaceProvider);
      }
    } on LendingFailure catch (failure) {
      if (mounted) setState(() => error = failure.message);
    } catch (_) {
      if (mounted) {
        setState(
          () => error =
              'Unable to place your order. Retry with the same quantity.',
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !busy,
    child: SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(
        AppTokens.spacingS4,
        AppTokens.spacingS4,
        AppTokens.spacingS4,
        AppTokens.spacingS4 + MediaQuery.viewInsetsOf(context).bottom,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            confirmed == null ? 'Review your order' : 'Order placed',
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const SizedBox(height: AppTokens.spacingS4),
          if (confirmed != null) ...[
            Semantics(
              liveRegion: true,
              child: Text('Order reference: $confirmed'),
            ),
            const Text('Your pending order request has been saved.'),
            AppButton(label: 'Done', onPressed: () => Navigator.pop(context)),
          ] else ...[
            Text(
              widget.product.name,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            Text('Unit price: ${appMoney(widget.product.price)}'),
            AppInput(
              label: 'Quantity',
              controller: quantity,
              enabled: !busy,
              keyboardType: TextInputType.number,
              onChanged: (_) => setState(() {}),
            ),
            if (count == null)
              const Text('Enter a whole quantity from 1 to 99.'),
            const SizedBox(height: AppTokens.spacingS4),
            Text('Total: ${appMoney(widget.product.price * (count ?? 0))}'),
            const Text(
              'This submits a pending order request. Staff will arrange fulfillment with you.',
            ),
            if (error != null) Semantics(liveRegion: true, child: Text(error!)),
            const SizedBox(height: AppTokens.spacingS4),
            AppButton(
              label: 'Place order',
              loading: busy,
              onPressed: busy || count == null ? null : place,
            ),
            AppButton(
              label: 'Cancel',
              variant: AppButtonVariant.outline,
              onPressed: busy ? null : () => Navigator.pop(context),
            ),
          ],
        ],
      ),
    ),
  );
}

class _ProductPhoto extends StatelessWidget {
  const _ProductPhoto({required this.product});
  final LendingProduct product;
  @override
  Widget build(BuildContext context) {
    Widget unavailable() => const Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [Icon(AppIcons.itemLoan), Text('Image unavailable')],
      ),
    );
    return SizedBox(
      height: 160,
      child: product.imageUrl == null
          ? unavailable()
          : Image.network(
              product.imageUrl!,
              semanticLabel: product.name,
              fit: BoxFit.contain,
              errorBuilder: (_, _, _) => unavailable(),
            ),
    );
  }
}
