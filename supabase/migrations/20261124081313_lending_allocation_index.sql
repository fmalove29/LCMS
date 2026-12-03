create index allocations_installment_loan_idx on public.payment_allocations(installment_id,loan_id);
drop index public.allocations_installment_idx;
