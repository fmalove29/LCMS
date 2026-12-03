import '../domain/demo_models.dart';

DemoSnapshot decodeDemoSnapshot(Map<String, dynamic> json) => DemoSnapshot(
  asOf: json['asOf'] as String,
  customers: (json['customers'] as List)
      .map(
        (c) => DemoCustomer(
          id: c['id'] as String,
          name: c['name'] as String,
          mobile: c['mobile'] as String,
          email: c['email'] as String,
          creditLimit: c['creditLimit'] as int,
          accountStatus: c['accountStatus'] as String,
        ),
      )
      .toList(),
  loans: (json['loans'] as List)
      .map(
        (l) => DemoLoan(
          id: l['id'] as String,
          customerId: l['customerId'] as String,
          type: l['type'] as String,
          principal: l['principal'] as int,
          interest: l['interest'] as int,
          approvalStatus: l['approvalStatus'] as String,
          loanStatus: l['loanStatus'] as String?,
          ratePeriod: l['ratePeriod'] as String,
          planName: l['planName'] as String? ?? '',
          remarks: l['remarks'] as String? ?? '',
          schedule: (l['schedule'] as List)
              .map(
                (s) => DemoInstallment(
                  id: s['id'] as String,
                  number: s['number'] as int,
                  dueDate: s['dueDate'] as String,
                  amount: s['amount'] as int,
                ),
              )
              .toList(),
          history: (l['history'] as List)
              .map(
                (h) => DemoHistoryEvent(
                  action: h['action'] as String,
                  actor: h['actor'] as String,
                  date: h['date'] as String,
                  remarks: h['remarks'] as String,
                ),
              )
              .toList(),
          items: (l['items'] as List)
              .map(
                (i) => DemoLoanItem(
                  productId: i['productId'] as String,
                  quantity: i['quantity'] as int,
                  unitPrice: i['unitPrice'] as int,
                ),
              )
              .toList(),
        ),
      )
      .toList(),
  payments: (json['payments'] as List)
      .map(
        (p) => DemoPayment(
          id: p['id'] as String,
          customerId: p['customerId'] as String,
          date: p['date'] as String,
          amount: p['amount'] as int,
          method: p['method'] as String,
          status: p['status'] as String,
          reference: p['reference'] as String? ?? '',
          remarks: p['remarks'] as String? ?? '',
          reversalReason: p['reversalReason'] as String?,
          allocations: (p['allocations'] as List)
              .map(
                (a) => DemoAllocation(
                  loanId: a['loanId'] as String,
                  installmentId: a['installmentId'] as String,
                  amount: a['amount'] as int,
                ),
              )
              .toList(),
        ),
      )
      .toList(),
  products: (json['products'] as List)
      .map(
        (p) => DemoProduct(
          id: p['id'] as String,
          name: p['name'] as String,
          brand: p['brand'] as String,
          price: p['price'] as int,
        ),
      )
      .toList(),
  notifications: (json['notifications'] as List)
      .map(
        (n) => DemoNotification(
          id: n['id'] as String,
          title: n['title'] as String,
          description: n['description'] as String,
          date: n['date'] as String,
        ),
      )
      .toList(),
);
