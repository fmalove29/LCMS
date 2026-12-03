-- Integration tests use synthetic users and records inside a transaction that is always rolled back.
begin;
insert into auth.users(id,aud,role,email) values
 ('00000000-0000-4000-8000-000000000001','authenticated','authenticated','owner@integration.invalid'),
 ('00000000-0000-4000-8000-000000000002','authenticated','authenticated','customer-a@integration.invalid'),
 ('00000000-0000-4000-8000-000000000003','authenticated','authenticated','customer-b@integration.invalid'),
 ('00000000-0000-4000-8000-000000000004','authenticated','authenticated','staff@integration.invalid');
insert into private.staff_members(user_id,role) values
 ('00000000-0000-4000-8000-000000000001','owner'),('00000000-0000-4000-8000-000000000004','staff');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$
declare c text; other_c text; plan text; loan text; ins text; second_ins text; pay text; pay2 text; pay3 text; allpay text;
  key uuid := gen_random_uuid(); result jsonb; payload jsonb; total bigint; allocations jsonb; rejected boolean;
  today date := (now() at time zone 'Asia/Manila')::date;
begin
  c:=(public.execute_lending_command('customer.save','{"firstName":"Integration","lastName":"Customer A","creditLimit":10000000,"authUserId":"00000000-0000-4000-8000-000000000002"}',gen_random_uuid()))->>'id';
  other_c:=(public.execute_lending_command('customer.save','{"firstName":"Integration","lastName":"Customer B","authUserId":"00000000-0000-4000-8000-000000000003"}',gen_random_uuid()))->>'id';
  plan:=(public.execute_lending_command('plan.save','{"name":"45 days","interestKind":"flat_percent","interestValue":10,"termDays":45}',gen_random_uuid()))->>'id';
  payload:=jsonb_build_object('customerId',c,'planId',plan,'planVersion',1,'principal',2000000,'type','Cash');
  result:=public.execute_lending_command('loan.save',payload,key);loan:=result->>'id';
  if public.execute_lending_command('loan.save',payload,key)<>result or (select count(*) from public.loans where id=loan)<>1 then raise exception 'Idempotency failed';end if;
  if (select interest from public.loans where id=loan)<>200000 or (select sum(amount) from public.loan_installments where loan_id=loan)<>2200000 then raise exception 'Whole-term interest or daily schedule failed';end if;
  if (select count(*) from public.loan_installments where loan_id=loan)<>45 then raise exception 'Expected 45 daily payments';end if;
  if (select amount from public.loan_installments where loan_id=loan and number=45)<>48928 then raise exception 'Final rounding installment failed';end if;
  perform public.execute_lending_command('plan.save',jsonb_build_object('id',plan,'version',1,'name','60 days','interestKind','flat_percent','interestValue',20,'termDays',60),gen_random_uuid());
  if (select term_days from public.loans where id=loan)<>45 or (select interest from public.loans where id=loan)<>200000 then raise exception 'Plan update changed an existing loan';end if;
  rejected:=false;
  begin perform public.execute_lending_command('loan.save',payload,gen_random_uuid());exception when serialization_failure then rejected:=true;end;
  if not rejected then raise exception 'A stale quoted loan plan was accepted';end if;
  result:=public.execute_lending_command('loan.save',jsonb_build_object('customerId',c,'planId',plan,'planVersion',2,'principal',2000000,'type','Cash'),gen_random_uuid());
  if (select interest from public.loans where id=result->>'id')<>400000 or (select term_days from public.loans where id=result->>'id')<>60 then raise exception 'New loan did not use the updated owner plan';end if;
  rejected:=false;
  begin perform public.execute_lending_command('loan.submit',jsonb_build_object('id',loan,'version',null),gen_random_uuid());exception when serialization_failure then rejected:=true;end;
  if not rejected then raise exception 'Missing version bypassed concurrency control';end if;
  perform public.execute_lending_command('loan.submit',jsonb_build_object('id',loan,'version',1),gen_random_uuid());
  perform public.execute_lending_command('loan.decide',jsonb_build_object('id',loan,'version',2,'decision','Approved'),gen_random_uuid());
  perform public.execute_lending_command('loan.release',jsonb_build_object('id',loan,'version',3,'date',today,'method','Cash','reference','TEST-RELEASE'),gen_random_uuid());
  if (select max(due_date) from public.loan_installments where loan_id=loan)<>today+45 then raise exception 'Release did not establish calendar-day schedule';end if;
  select id into ins from public.loan_installments where loan_id=loan and number=1;
  select id into second_ins from public.loan_installments where loan_id=loan and number=2;
  payload:=jsonb_build_object('customerId',c,'amount',48888,'date',today,'method','Cash','reference','TEST-PAY-1','allocations',jsonb_build_array(jsonb_build_object('loanId',loan,'installmentId',ins,'amount',48888)));
  pay:=(public.execute_lending_command('payment.save',payload,gen_random_uuid()))->>'id';
  if private.installment_paid(ins)<>0 then raise exception 'Pending payment reduced a balance';end if;
  perform public.execute_lending_command('payment.post',jsonb_build_object('id',pay,'version',1),gen_random_uuid());
  if private.installment_paid(ins)<>48888 then raise exception 'Posted payment was not applied';end if;
  rejected:=false;
  begin perform public.execute_lending_command('payment.post',jsonb_build_object('id',pay,'version',2),gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
  if not rejected then raise exception 'Double posting was allowed';end if;
  payload:=jsonb_build_object('customerId',c,'amount',48888,'date',today,'method','Cash','reference','TEST-PAY-2','allocations',jsonb_build_array(jsonb_build_object('loanId',loan,'installmentId',second_ins,'amount',48888)));
  pay2:=(public.execute_lending_command('payment.save',payload,gen_random_uuid()))->>'id';
  pay3:=(public.execute_lending_command('payment.save',payload||'{"reference":"TEST-PAY-3"}',gen_random_uuid()))->>'id';
  perform public.execute_lending_command('payment.post',jsonb_build_object('id',pay2,'version',1),gen_random_uuid());
  rejected:=false;
  begin perform public.execute_lending_command('payment.post',jsonb_build_object('id',pay3,'version',1),gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
  if not rejected then raise exception 'Changed balance did not block stale pending payment';end if;
  rejected:=false;
  begin perform public.execute_lending_command('payment.save',payload||jsonb_build_object('customerId',other_c,'reference','TEST-CROSS-CUSTOMER'),gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
  if not rejected then raise exception 'Cross-customer allocation succeeded';end if;
  select sum(s.amount-private.installment_paid(s.id)),jsonb_agg(jsonb_build_object('loanId',loan,'installmentId',s.id,'amount',s.amount-private.installment_paid(s.id))) into total,allocations from public.loan_installments s where s.loan_id=loan and s.amount>private.installment_paid(s.id);
  allpay:=(public.execute_lending_command('payment.save',jsonb_build_object('customerId',c,'amount',total,'date',today,'method','Cash','reference','TEST-FINAL','allocations',allocations),gen_random_uuid()))->>'id';
  perform public.execute_lending_command('payment.post',jsonb_build_object('id',allpay,'version',1),gen_random_uuid());
  if (select loan_status from public.loans where id=loan)<>'Completed' then raise exception 'Fully repaid loan did not complete';end if;
  rejected:=false;
  begin perform public.execute_lending_command('payment.reverse',jsonb_build_object('id',allpay,'version',2,'reason',''),gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
  if not rejected then raise exception 'Reversal without reason succeeded';end if;
  perform public.execute_lending_command('payment.reverse',jsonb_build_object('id',allpay,'version',2,'reason','Integration test correction'),gen_random_uuid());
  if (select loan_status from public.loans where id=loan)<>'Active' then raise exception 'Reversal did not restore loan lifecycle';end if;
  if (select sum(s.amount-private.installment_paid(s.id)) from public.loan_installments s where loan_id=loan)<>total then raise exception 'Reversal balance is incorrect';end if;
  perform set_config('test.customer_id',c,true);perform set_config('test.loan_id',loan,true);perform set_config('test.plan_id',plan,true);
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$declare rejected boolean:=false; begin
 if (select count(*) from public.customers)<>1 or (select id from public.customers)<>current_setting('test.customer_id') then raise exception 'Customer row isolation failed';end if;
 if (select count(*) from public.loans)<>2 then raise exception 'Customer cannot read own loan';end if;
 if (select count(*) from public.loan_plans)<>0 then raise exception 'Customer read internal plans';end if;
 begin perform public.execute_lending_command('customer.save','{"firstName":"Bad","lastName":"Write"}',gen_random_uuid());exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Customer could execute a staff mutation';end if;
 rejected:=false;
 begin update public.customers set first_name='Bad';exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Direct client write was allowed';end if;
 if jsonb_array_length(public.lending_workspace()->'customers')<>1 then raise exception 'Workspace escaped RLS';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
do $$begin if (select count(*) from public.loans)<>0 or (select count(*) from public.payments)<>0 then raise exception 'Another customer saw private financial records';end if;end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
set local role authenticated;
do $$declare rejected boolean:=false;begin
 begin perform public.execute_lending_command('plan.save','{"name":"Bad","interestKind":"flat_percent","interestValue":1,"termDays":45}',gen_random_uuid());exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Staff changed owner-maintained plans';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{}',true);
set local role anon;
do $$declare rejected boolean:=false;begin
 begin perform * from public.customers;exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Anonymous customer access was allowed';end if;
end $$;
reset role;
rollback;
select 'Lending workflow, daily terms, idempotency, stale balances, reversal and access-control tests passed; fixtures rolled back.' as result;
