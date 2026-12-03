// GENERATED from shared demo seed and status JSON. DO NOT EDIT.
// dart format off
class AppStatusSpec {
  const AppStatusSpec(this.namespace, this.code, this.label, this.tone, this.icon, this.accessibleLabel);
  final String namespace, code, label, tone, icon, accessibleLabel;
}
const appStatusRegistry = <String, Map<String, AppStatusSpec>> {
  'approval': {
    'Open': AppStatusSpec('approval', 'Open', 'Open', 'neutral', 'File', 'Approval status: Open'),
    'ForReview': AppStatusSpec('approval', 'ForReview', 'For Review', 'warning', 'ClipboardCheck', 'Approval status: For Review'),
    'Approved': AppStatusSpec('approval', 'Approved', 'Approved', 'success', 'CircleCheck', 'Approval status: Approved'),
    'Rejected': AppStatusSpec('approval', 'Rejected', 'Rejected', 'danger', 'CircleX', 'Approval status: Rejected'),
    'Cancelled': AppStatusSpec('approval', 'Cancelled', 'Cancelled', 'neutral', 'Ban', 'Approval status: Cancelled'),
  },
  'loan': {
    'Active': AppStatusSpec('loan', 'Active', 'Active', 'information', 'Activity', 'Loan status: Active'),
    'Completed': AppStatusSpec('loan', 'Completed', 'Completed', 'success', 'CheckCheck', 'Loan status: Completed'),
    'WrittenOff': AppStatusSpec('loan', 'WrittenOff', 'Written Off', 'neutral', 'Archive', 'Loan status: Written Off'),
  },
  'payment': {
    'Pending': AppStatusSpec('payment', 'Pending', 'Pending', 'neutral', 'Clock', 'Payment status: Pending'),
    'PartiallyPaid': AppStatusSpec('payment', 'PartiallyPaid', 'Partially Paid', 'warning', 'CircleDashed', 'Payment status: Partially Paid'),
    'Paid': AppStatusSpec('payment', 'Paid', 'Paid', 'success', 'CircleCheck', 'Payment status: Paid'),
    'Posted': AppStatusSpec('payment', 'Posted', 'Posted', 'success', 'Check', 'Payment status: Posted'),
    'Reversed': AppStatusSpec('payment', 'Reversed', 'Reversed', 'danger', 'Undo2', 'Payment status: Reversed'),
  },
  'delinquency': {
    'Current': AppStatusSpec('delinquency', 'Current', 'Current', 'neutral', 'CircleCheck', 'Delinquency status: Current'),
    'DueToday': AppStatusSpec('delinquency', 'DueToday', 'Due Today', 'warning', 'CalendarDays', 'Delinquency status: Due Today'),
    'Overdue': AppStatusSpec('delinquency', 'Overdue', 'Overdue', 'danger', 'ClockAlert', 'Delinquency status: Overdue'),
  },
  'account': {
    'Active': AppStatusSpec('account', 'Active', 'Active', 'success', 'CircleCheck', 'Account status: Active'),
    'Disabled': AppStatusSpec('account', 'Disabled', 'Disabled', 'neutral', 'Ban', 'Account status: Disabled'),
  },
  'catalog': {
    'Active': AppStatusSpec('catalog', 'Active', 'Active', 'success', 'CircleCheck', 'Catalog status: Active'),
    'Inactive': AppStatusSpec('catalog', 'Inactive', 'Inactive', 'neutral', 'Ban', 'Catalog status: Inactive'),
  },
  'order': {
    'Pending': AppStatusSpec('order', 'Pending', 'Pending', 'warning', 'Clock', 'Order fulfillment status: Pending'),
    'Confirmed': AppStatusSpec('order', 'Confirmed', 'Confirmed', 'information', 'ClipboardCheck', 'Order fulfillment status: Confirmed'),
    'Completed': AppStatusSpec('order', 'Completed', 'Completed', 'success', 'CheckCheck', 'Order fulfillment status: Completed'),
    'Cancelled': AppStatusSpec('order', 'Cancelled', 'Cancelled', 'neutral', 'Ban', 'Order fulfillment status: Cancelled'),
    'AwaitingStock': AppStatusSpec('order', 'AwaitingStock', 'Awaiting stock', 'warning', 'Clock', 'Order fulfillment status: Awaiting stock'),
    'PartiallyAllocated': AppStatusSpec('order', 'PartiallyAllocated', 'Partially allocated', 'warning', 'Clock', 'Order fulfillment status: Partially allocated'),
  },
  'installment': {
    'Unpaid': AppStatusSpec('installment', 'Unpaid', 'Unpaid', 'neutral', 'Clock', 'Installment payment status: Unpaid'),
    'PartiallyPaid': AppStatusSpec('installment', 'PartiallyPaid', 'Partially Paid', 'warning', 'CircleDashed', 'Installment payment status: Partially Paid'),
    'Paid': AppStatusSpec('installment', 'Paid', 'Paid', 'success', 'CircleCheck', 'Installment payment status: Paid'),
    'NotReleased': AppStatusSpec('installment', 'NotReleased', 'Not released', 'neutral', 'CalendarDays', 'Installment payment status: Not released'),
  },
};
AppStatusSpec appStatus(String namespace, String code) {
  final value=appStatusRegistry[namespace]?[code];
  if (value == null) throw ArgumentError('Invalid status namespace or code.');
  return value;
}
