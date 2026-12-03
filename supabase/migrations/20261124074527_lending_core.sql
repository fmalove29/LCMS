-- LendFlow: one organization's staff workspace plus linked customer self-service.
-- Monetary values are integer centavos; privileged mutations run only through guarded RPCs.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
create table private.staff_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','staff')),
  active boolean not null default true
);
revoke all on private.staff_members from public, anon, authenticated;
create function private.is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists(select 1 from private.staff_members where user_id = auth.uid() and active);
$$;
create function private.is_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists(select 1 from private.staff_members where user_id = auth.uid() and active and role = 'owner');
$$;
revoke all on function private.is_staff(), private.is_owner() from public, anon;
grant execute on function private.is_staff(), private.is_owner() to authenticated;

create table public.customers (
  id text primary key default ('CUS-' || gen_random_uuid()::text),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  first_name text not null check (length(trim(first_name)) between 1 and 100),
  last_name text not null check (length(trim(last_name)) between 1 and 100),
  mobile text not null default '' check (length(mobile) <= 40),
  email text not null default '' check (length(email) <= 254),
  address text not null default '' check (length(address) <= 1000),
  credit_limit bigint not null default 0 check (credit_limit between 0 and 1000000000000),
  account_status text not null default 'Active' check (account_status in ('Active','Disabled')),
  version integer not null default 1,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.loan_plans (
  id text primary key default ('PLAN-' || gen_random_uuid()::text),
  name text not null check (length(trim(name)) between 1 and 100),
  interest_kind text not null check (interest_kind in ('flat_percent','fixed_amount')),
  interest_value numeric(14,4) not null check (interest_value between 0 and 1000000000),
  term_days integer not null check (term_days between 1 and 3650),
  installments integer not null check (installments between 1 and 3650 and installments = term_days),
  active boolean not null default true, version integer not null default 1,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (interest_kind <> 'flat_percent' or interest_value <= 1000),
  check (interest_kind <> 'fixed_amount' or interest_value = trunc(interest_value))
);
create table public.loans (
  id text primary key default ('LN-' || gen_random_uuid()::text),
  customer_id text not null references public.customers(id),
  plan_id text not null references public.loan_plans(id),
  plan_name text not null, interest_kind text not null, interest_value numeric(14,4) not null,
  term_days integer not null, installments integer not null,
  type text not null check(type in ('Cash','Item')),
  principal bigint not null check (principal between 1 and 1000000000000),
  interest bigint not null check (interest between 0 and 1000000000000),
  total_payable bigint generated always as (principal + interest) stored,
  approval_status text not null default 'Open' check(approval_status in ('Open','ForReview','Approved','Rejected','Cancelled')),
  loan_status text check(loan_status in ('Active','Completed','WrittenOff')),
  start_date date not null, release_date date, release_method text, release_reference text,
  remarks text not null default '' check(length(remarks) <= 2000),
  version integer not null default 1, created_at timestamptz not null default now(),
  check ((loan_status is null and release_date is null) or (loan_status is not null and release_date is not null and approval_status = 'Approved'))
);
create index loans_customer_idx on public.loans(customer_id);
create index loans_plan_idx on public.loans(plan_id);
create index loans_status_idx on public.loans(approval_status,loan_status);
create table public.loan_installments (
  id text primary key default ('INS-' || gen_random_uuid()::text),
  loan_id text not null references public.loans(id), number integer not null check(number > 0),
  due_date date not null, amount bigint not null check(amount > 0),
  unique(loan_id,number), unique(id,loan_id)
);
create index installments_due_idx on public.loan_installments(due_date);
create table public.payments (
  id text primary key default ('PAY-' || gen_random_uuid()::text),
  customer_id text not null references public.customers(id),
  date date not null, amount bigint not null check(amount between 1 and 2000000000000),
  method text not null check(method in ('Cash','Bank Transfer','GCash','Maya','Other')),
  reference text not null unique check(length(trim(reference)) between 1 and 100),
  remarks text not null default '' check(length(remarks) <= 2000),
  status text not null default 'Pending' check(status in ('Pending','Posted','Reversed')),
  reversal_reason text, received_by uuid not null references auth.users(id),
  version integer not null default 1, created_at timestamptz not null default now(),
  check(status <> 'Reversed' or length(trim(reversal_reason)) > 0)
);
create index payments_customer_date_idx on public.payments(customer_id,date);
create index payments_received_by_idx on public.payments(received_by);
create table public.payment_allocations (
  payment_id text not null references public.payments(id),
  installment_id text not null, loan_id text not null references public.loans(id),
  amount bigint not null check(amount > 0), primary key(payment_id,installment_id),
  foreign key(installment_id,loan_id) references public.loan_installments(id,loan_id)
);
create index allocations_installment_idx on public.payment_allocations(installment_id);
create index allocations_loan_idx on public.payment_allocations(loan_id);
create table public.loan_events (
  id bigint generated always as identity primary key, loan_id text not null references public.loans(id),
  actor_id uuid not null references auth.users(id), action text not null,
  remarks text not null default '', created_at timestamptz not null default now()
);
create index loan_events_loan_idx on public.loan_events(loan_id,id);
create index loan_events_actor_idx on public.loan_events(actor_id);
create table public.payment_events (
  id bigint generated always as identity primary key, payment_id text not null references public.payments(id),
  actor_id uuid not null references auth.users(id), action text not null,
  remarks text not null default '', created_at timestamptz not null default now()
);
create index payment_events_payment_idx on public.payment_events(payment_id,id);
create index payment_events_actor_idx on public.payment_events(actor_id);
create table private.command_receipts (
  actor_id uuid not null references auth.users(id), request_id uuid not null,
  action text not null, payload jsonb not null, result jsonb,
  primary key(actor_id,request_id)
);
revoke all on private.command_receipts from public,anon,authenticated;

alter table public.customers enable row level security;
create policy customers_read on public.customers for select to authenticated
  using ((select private.is_staff()) or (select auth.uid()) = auth_user_id);
alter table public.loan_plans enable row level security;
create policy plans_staff_read on public.loan_plans for select to authenticated using ((select private.is_staff()));
alter table public.loans enable row level security;
create policy loans_read on public.loans for select to authenticated
  using (exists(select 1 from public.customers c where c.id = customer_id));
alter table public.loan_installments enable row level security;
create policy installments_read on public.loan_installments for select to authenticated
  using (exists(select 1 from public.loans l where l.id = loan_id));
alter table public.payments enable row level security;
create policy payments_read on public.payments for select to authenticated
  using (exists(select 1 from public.customers c where c.id = customer_id));
alter table public.payment_allocations enable row level security;
create policy allocations_read on public.payment_allocations for select to authenticated
  using (exists(select 1 from public.payments p where p.id = payment_id));
alter table public.loan_events enable row level security;
create policy loan_events_read on public.loan_events for select to authenticated
  using (exists(select 1 from public.loans l where l.id = loan_id));
alter table public.payment_events enable row level security;
create policy payment_events_read on public.payment_events for select to authenticated
  using (exists(select 1 from public.payments p where p.id = payment_id));
revoke all on public.customers,public.loan_plans,public.loans,public.loan_installments,public.payments,public.payment_allocations,public.loan_events,public.payment_events from public,anon,authenticated;
grant select on public.customers,public.loan_plans,public.loans,public.loan_installments,public.payments,public.payment_allocations,public.loan_events,public.payment_events to authenticated;

create function private.installment_paid(p_id text) returns bigint language sql stable set search_path = '' as $$
  select coalesce(sum(a.amount),0)::bigint from public.payment_allocations a join public.payments p on p.id=a.payment_id where a.installment_id=p_id and p.status='Posted';
$$;
revoke all on function private.installment_paid(text) from public,anon;
grant execute on function private.installment_paid(text) to authenticated;
-- All mutation privileges stay in a non-exposed schema. Every invocation verifies staff membership.
create function private.lending_command(p_action text,p_payload jsonb,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid(); v_customer public.customers%rowtype; v_plan public.loan_plans%rowtype;
  v_loan public.loans%rowtype; v_payment public.payments%rowtype;
  v_receipt private.command_receipts%rowtype; v_id text; v_customer_id text;
  v_interest bigint; v_total bigint; v_principal bigint; v_term integer; v_n integer;
  v_date date; v_today date := (now() at time zone 'Asia/Manila')::date;
  v_alloc jsonb; v_sum bigint; v_balance bigint; v_row record; v_result jsonb;
begin
  if v_actor is null or not private.is_staff() then raise exception 'Staff access is required.' using errcode='42501'; end if;
  if p_request_id is null or p_payload is null or jsonb_typeof(p_payload)<>'object' then raise exception 'Invalid command.' using errcode='22023'; end if;
  insert into private.command_receipts(actor_id,request_id,action,payload) values(v_actor,p_request_id,p_action,p_payload) on conflict do nothing;
  select * into strict v_receipt from private.command_receipts where actor_id=v_actor and request_id=p_request_id for update;
  if v_receipt.action<>p_action or v_receipt.payload<>p_payload then raise exception 'Request key was reused with different input.' using errcode='22023'; end if;
  if v_receipt.result is not null then return v_receipt.result; end if;

  if p_action='customer.save' then
    if nullif(p_payload->>'id','') is null then
      insert into public.customers(first_name,last_name,mobile,email,address,credit_limit,auth_user_id,account_status)
      values(trim(p_payload->>'firstName'),trim(p_payload->>'lastName'),coalesce(p_payload->>'mobile',''),coalesce(p_payload->>'email',''),coalesce(p_payload->>'address',''),coalesce((p_payload->>'creditLimit')::bigint,0),nullif(p_payload->>'authUserId','')::uuid,coalesce(p_payload->>'accountStatus','Active')) returning id into v_id;
    else
      select * into strict v_customer from public.customers where id=p_payload->>'id' for update;
      if v_customer.version is distinct from (p_payload->>'version')::integer then raise exception 'Record changed. Refresh before saving.' using errcode='40001'; end if;
      update public.customers set first_name=trim(p_payload->>'firstName'),last_name=trim(p_payload->>'lastName'),mobile=coalesce(p_payload->>'mobile',''),email=coalesce(p_payload->>'email',''),address=coalesce(p_payload->>'address',''),credit_limit=coalesce((p_payload->>'creditLimit')::bigint,0),auth_user_id=nullif(p_payload->>'authUserId','')::uuid,account_status=coalesce(p_payload->>'accountStatus','Active'),version=version+1,updated_at=now() where id=v_customer.id returning id into v_id;
    end if;
  elsif p_action='plan.save' then
    if not private.is_owner() then raise exception 'Only the owner can maintain loan plans.' using errcode='42501'; end if;
    v_term := (p_payload->>'termDays')::integer;
    if nullif(p_payload->>'id','') is null then
      insert into public.loan_plans(name,interest_kind,interest_value,term_days,installments,active)
      values(trim(p_payload->>'name'),p_payload->>'interestKind',(p_payload->>'interestValue')::numeric,v_term,v_term,coalesce((p_payload->>'active')::boolean,true)) returning id into v_id;
    else
      select * into strict v_plan from public.loan_plans where id=p_payload->>'id' for update;
      if v_plan.version is distinct from (p_payload->>'version')::integer then raise exception 'Plan changed. Refresh before saving.' using errcode='40001'; end if;
      update public.loan_plans set name=trim(p_payload->>'name'),interest_kind=p_payload->>'interestKind',interest_value=(p_payload->>'interestValue')::numeric,term_days=v_term,installments=v_term,active=coalesce((p_payload->>'active')::boolean,true),version=version+1,updated_at=now() where id=v_plan.id returning id into v_id;
    end if;
  elsif p_action in ('loan.save','loan.submit','loan.decide','loan.release') then
    if p_action='loan.save' then v_customer_id:=p_payload->>'customerId';
    else select customer_id into strict v_customer_id from public.loans where id=p_payload->>'id'; end if;
    select * into strict v_customer from public.customers where id=v_customer_id for update;
    if p_action='loan.save' then
      if v_customer.account_status<>'Active' then raise exception 'Customer account is disabled.' using errcode='22023'; end if;
      select * into strict v_plan from public.loan_plans where id=p_payload->>'planId' and active for share;
      v_principal := (p_payload->>'principal')::bigint;
      v_interest := case when v_plan.interest_kind='flat_percent' then round(v_principal::numeric*v_plan.interest_value/100)::bigint else v_plan.interest_value::bigint end;
      v_total := v_principal+v_interest;
      if v_principal is null or v_principal<=0 or v_total<v_plan.installments then raise exception 'Principal must support positive daily installments.' using errcode='22023'; end if;
      if nullif(p_payload->>'id','') is null then
        insert into public.loans(customer_id,plan_id,plan_name,interest_kind,interest_value,term_days,installments,type,principal,interest,start_date,remarks)
        values(v_customer.id,v_plan.id,v_plan.name,v_plan.interest_kind,v_plan.interest_value,v_plan.term_days,v_plan.installments,coalesce(p_payload->>'type','Cash'),v_principal,v_interest,v_today,coalesce(p_payload->>'remarks','')) returning * into v_loan;
      else
        select * into strict v_loan from public.loans where id=p_payload->>'id' for update;
        if v_loan.customer_id<>v_customer.id or v_loan.approval_status<>'Open' or v_loan.loan_status is not null then raise exception 'Only an open application for the same customer can be edited.' using errcode='22023'; end if;
        if v_loan.version is distinct from (p_payload->>'version')::integer then raise exception 'Loan changed. Refresh before saving.' using errcode='40001'; end if;
        delete from public.loan_installments where loan_id=v_loan.id;
        update public.loans set plan_id=v_plan.id,plan_name=v_plan.name,interest_kind=v_plan.interest_kind,interest_value=v_plan.interest_value,term_days=v_plan.term_days,installments=v_plan.installments,type=coalesce(p_payload->>'type','Cash'),principal=v_principal,interest=v_interest,remarks=coalesce(p_payload->>'remarks',''),version=version+1 where id=v_loan.id returning * into v_loan;
      end if;
      insert into public.loan_installments(loan_id,number,due_date,amount)
      select v_loan.id,n,v_loan.start_date+n,case when n=v_loan.installments then v_total-(v_total/v_loan.installments)*(v_loan.installments-1) else v_total/v_loan.installments end from generate_series(1,v_loan.installments) n;
      insert into public.loan_events(loan_id,actor_id,action,remarks) values(v_loan.id,v_actor,'Application saved',v_loan.remarks);
      v_id := v_loan.id;
    else
      select * into strict v_loan from public.loans where id=p_payload->>'id' for update;
      if v_loan.version is distinct from (p_payload->>'version')::integer then raise exception 'Loan changed. Refresh before continuing.' using errcode='40001'; end if;
      if p_action='loan.submit' then
        if v_loan.approval_status<>'Open' then raise exception 'Only open applications can be submitted.' using errcode='22023'; end if;
        update public.loans set approval_status='ForReview',version=version+1 where id=v_loan.id;
        insert into public.loan_events(loan_id,actor_id,action) values(v_loan.id,v_actor,'Submitted for review');
      elsif p_action='loan.decide' then
        if v_loan.approval_status<>'ForReview' or coalesce(p_payload->>'decision','') not in ('Approved','Rejected','Open') then raise exception 'Invalid review decision.' using errcode='22023'; end if;
        if p_payload->>'decision'<>'Approved' and length(trim(coalesce(p_payload->>'remarks','')))=0 then raise exception 'Decision remarks are required.' using errcode='22023'; end if;
        update public.loans set approval_status=p_payload->>'decision',version=version+1 where id=v_loan.id;
        insert into public.loan_events(loan_id,actor_id,action,remarks) values(v_loan.id,v_actor,p_payload->>'decision',coalesce(p_payload->>'remarks',''));
      else
        if v_customer.account_status<>'Active' or v_loan.approval_status<>'Approved' or v_loan.loan_status is not null then raise exception 'Only an approved, unreleased loan for an active customer can be released.' using errcode='22023'; end if;
        v_date := (p_payload->>'date')::date;
        if v_date is null or v_date>v_today or v_date<(v_loan.created_at at time zone 'Asia/Manila')::date or length(trim(coalesce(p_payload->>'reference','')))=0 then raise exception 'Enter a valid release date and reference.' using errcode='22023'; end if;
        update public.loans set loan_status='Active',start_date=v_date,release_date=v_date,release_method=p_payload->>'method',release_reference=p_payload->>'reference',version=version+1 where id=v_loan.id;
        update public.loan_installments set due_date=v_date+number where loan_id=v_loan.id;
        insert into public.loan_events(loan_id,actor_id,action,remarks) values(v_loan.id,v_actor,'Loan released',coalesce(p_payload->>'remarks',''));
      end if;
      v_id:=v_loan.id;
    end if;
  elsif p_action in ('payment.save','payment.post','payment.reverse') then
    if p_action='payment.save' then v_customer_id:=p_payload->>'customerId';
    else select customer_id into strict v_customer_id from public.payments where id=p_payload->>'id'; end if;
    -- Serializing all postings for a customer prevents concurrent over-allocation across loans.
    select * into strict v_customer from public.customers where id=v_customer_id for update;
    if p_action='payment.save' then
      v_date:=(p_payload->>'date')::date;
      if v_date is null or v_date>v_today then raise exception 'Payment date cannot be in the future.' using errcode='22023'; end if;
      v_alloc:=p_payload->'allocations';
      if v_alloc is null or jsonb_typeof(v_alloc)<>'array' or jsonb_array_length(v_alloc) not between 1 and 3650 then raise exception 'Allocate the payment to outstanding installments.' using errcode='22023'; end if;
      if (select count(distinct a->>'installmentId') from jsonb_array_elements(v_alloc) a)<>jsonb_array_length(v_alloc) then raise exception 'Duplicate installment allocations.' using errcode='22023'; end if;
      v_sum:=0;
      for v_row in select a->>'installmentId' as installment_id,a->>'loanId' as loan_id,(a->>'amount')::bigint as amount from jsonb_array_elements(v_alloc) a loop
        select s.amount-private.installment_paid(s.id) into v_balance from public.loan_installments s join public.loans l on l.id=s.loan_id where s.id=v_row.installment_id and s.loan_id=v_row.loan_id and l.customer_id=v_customer.id and l.loan_status='Active' and l.release_date<=v_date;
        if v_balance is null or v_row.amount is null or v_row.amount<=0 or v_row.amount>v_balance then raise exception 'Allocation exceeds the outstanding balance or belongs to another customer.' using errcode='22023'; end if;
        v_sum:=v_sum+v_row.amount;
      end loop;
      if v_sum is distinct from (p_payload->>'amount')::bigint then raise exception 'Allocations must equal the payment amount.' using errcode='22023'; end if;
      if nullif(p_payload->>'id','') is null then
        insert into public.payments(customer_id,date,amount,method,reference,remarks,received_by) values(v_customer.id,v_date,v_sum,p_payload->>'method',trim(p_payload->>'reference'),coalesce(p_payload->>'remarks',''),v_actor) returning * into v_payment;
      else
        select * into strict v_payment from public.payments where id=p_payload->>'id' for update;
        if v_payment.customer_id<>v_customer.id or v_payment.status<>'Pending' then raise exception 'Only pending payments for the same customer can be edited.' using errcode='22023'; end if;
        if v_payment.version is distinct from (p_payload->>'version')::integer then raise exception 'Payment changed. Refresh before saving.' using errcode='40001'; end if;
        delete from public.payment_allocations where payment_id=v_payment.id;
        update public.payments set date=v_date,amount=v_sum,method=p_payload->>'method',reference=trim(p_payload->>'reference'),remarks=coalesce(p_payload->>'remarks',''),version=version+1 where id=v_payment.id returning * into v_payment;
      end if;
      insert into public.payment_allocations(payment_id,installment_id,loan_id,amount) select v_payment.id,a->>'installmentId',a->>'loanId',(a->>'amount')::bigint from jsonb_array_elements(v_alloc) a;
      insert into public.payment_events(payment_id,actor_id,action) values(v_payment.id,v_actor,'Payment saved');
      v_id:=v_payment.id;
    else
      select * into strict v_payment from public.payments where id=p_payload->>'id' for update;
      if v_payment.version is distinct from (p_payload->>'version')::integer then raise exception 'Payment changed. Refresh before continuing.' using errcode='40001'; end if;
      if p_action='payment.post' then
        if v_payment.status<>'Pending' then raise exception 'Only pending payments can be posted.' using errcode='22023'; end if;
        for v_row in select a.*,s.amount as due_amount,l.loan_status from public.payment_allocations a join public.loan_installments s on s.id=a.installment_id join public.loans l on l.id=a.loan_id where a.payment_id=v_payment.id loop
          if v_row.loan_status is distinct from 'Active' or v_row.amount>v_row.due_amount-private.installment_paid(v_row.installment_id) then raise exception 'Balance changed. Reallocate the pending payment.' using errcode='22023'; end if;
        end loop;
        select coalesce(sum(amount),0) into v_sum from public.payment_allocations where payment_id=v_payment.id;
        if v_sum<>v_payment.amount then raise exception 'Payment allocations do not reconcile.' using errcode='22023'; end if;
        update public.payments set status='Posted',version=version+1 where id=v_payment.id;
        update public.loans l set loan_status='Completed',version=version+1 where l.customer_id=v_customer.id and l.loan_status='Active' and not exists(select 1 from public.loan_installments s where s.loan_id=l.id and s.amount>private.installment_paid(s.id));
        insert into public.payment_events(payment_id,actor_id,action) values(v_payment.id,v_actor,'Payment posted');
      else
        if v_payment.status<>'Posted' or length(trim(coalesce(p_payload->>'reason','')))=0 then raise exception 'A posted payment and reversal reason are required.' using errcode='22023'; end if;
        update public.payments set status='Reversed',reversal_reason=trim(p_payload->>'reason'),version=version+1 where id=v_payment.id;
        update public.loans set loan_status='Active',version=version+1 where customer_id=v_customer.id and loan_status='Completed' and id in(select loan_id from public.payment_allocations where payment_id=v_payment.id);
        insert into public.payment_events(payment_id,actor_id,action,remarks) values(v_payment.id,v_actor,'Payment reversed',trim(p_payload->>'reason'));
      end if;
      v_id:=v_payment.id;
    end if;
  else raise exception 'Unsupported lending command.' using errcode='22023'; end if;
  v_result:=jsonb_build_object('id',v_id);
  update private.command_receipts set result=v_result where actor_id=v_actor and request_id=p_request_id;
  return v_result;
end;
$$;
revoke all on function private.lending_command(text,jsonb,uuid) from public,anon;
grant execute on function private.lending_command(text,jsonb,uuid) to authenticated;
create function public.execute_lending_command(p_action text,p_payload jsonb,p_request_id uuid) returns jsonb language sql security invoker set search_path = '' as $$
  select private.lending_command(p_action,p_payload,p_request_id);
$$;
revoke all on function public.execute_lending_command(text,jsonb,uuid) from public,anon;
grant execute on function public.execute_lending_command(text,jsonb,uuid) to authenticated;
create function public.lending_workspace() returns jsonb language sql stable security invoker set search_path = '' as $$
select jsonb_build_object(
 'asOf', (now() at time zone 'Asia/Manila')::date,
 'isStaff',private.is_staff(),'isOwner',private.is_owner(),
 'currentCustomerId',(select id from public.customers where auth_user_id=auth.uid()),
 'customers',coalesce((select jsonb_agg(jsonb_build_object(
   'id',c.id,'authUserId',c.auth_user_id,'firstName',c.first_name,'lastName',c.last_name,'name',c.first_name||' '||c.last_name,
   'mobile',c.mobile,'email',c.email,'address',c.address,'creditLimit',c.credit_limit,'accountStatus',c.account_status,'version',c.version,
   'enrollmentDate',(c.created_at at time zone 'Asia/Manila')::date,
   'barangay','','municipality','','province','','birthDate','','civilStatus','','employment','','employer','','occupation','','monthlyIncome',0,'creditStatus','','username',''
 ) order by c.created_at,c.id) from public.customers c),'[]'::jsonb),
 'plans',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'interestKind',p.interest_kind,'interestValue',p.interest_value,'termDays',p.term_days,'installments',p.installments,'active',p.active,'version',p.version) order by p.created_at,p.id) from public.loan_plans p),'[]'::jsonb),
 'loans',coalesce((select jsonb_agg(jsonb_build_object(
   'id',l.id,'customerId',l.customer_id,'planId',l.plan_id,'planName',l.plan_name,'interestKind',l.interest_kind,'interestValue',l.interest_value,'termDays',l.term_days,'installments',l.installments,'version',l.version,
   'type',l.type,'principal',l.principal,'interest',l.interest,'fees',0,'discount',0,'downPayment',0,
   'rateBasisPoints',case when l.interest_kind='flat_percent' then round(l.interest_value*100) else 0 end,'ratePeriod','per whole loan term',
   'frequency','Daily','createdAt',(l.created_at at time zone 'Asia/Manila')::date,'approvalStatus',l.approval_status,'loanStatus',l.loan_status,'releaseDate',l.release_date,'releaseMethod',l.release_method,'remarks',l.remarks,'items','[]'::jsonb,
   'schedule',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'number',s.number,'dueDate',s.due_date,'amount',s.amount) order by s.number) from public.loan_installments s where s.loan_id=l.id),'[]'::jsonb),
   'history',coalesce((select jsonb_agg(jsonb_build_object('action',e.action,'actor','Staff','date',e.created_at,'remarks',e.remarks) order by e.id) from public.loan_events e where e.loan_id=l.id),'[]'::jsonb)
 ) order by l.created_at,l.id) from public.loans l),'[]'::jsonb),
 'payments',coalesce((select jsonb_agg(jsonb_build_object(
   'id',p.id,'customerId',p.customer_id,'date',p.date,'amount',p.amount,'method',p.method,'reference',p.reference,'receivedBy','Staff','remarks',p.remarks,'status',p.status,'reversalReason',p.reversal_reason,'version',p.version,
   'allocations',coalesce((select jsonb_agg(jsonb_build_object('loanId',a.loan_id,'installmentId',a.installment_id,'amount',a.amount) order by a.installment_id) from public.payment_allocations a where a.payment_id=p.id),'[]'::jsonb)
 ) order by p.date,p.created_at,p.id) from public.payments p),'[]'::jsonb),
 'products','[]'::jsonb,'users','[]'::jsonb,'roles','[]'::jsonb,'notifications','[]'::jsonb,'followUps','[]'::jsonb
);
$$;
revoke all on function public.lending_workspace() from public,anon;
grant execute on function public.lending_workspace() to authenticated;
alter table private.staff_members enable row level security;
alter table private.command_receipts enable row level security;
comment on table public.loan_plans is 'Owner-maintained whole-term interest and daily calendar-day repayment plans. New loans snapshot terms; changes are not retroactive.';
comment on function public.execute_lending_command(text,jsonb,uuid) is 'Authenticated staff commands. Financial writes are serialized per customer and idempotent per actor/request UUID.';
