-- Enrolled customers can browse active catalog records and place pending orders.
-- All writes remain server commands; an order does not create a loan or payment.
create policy brands_customer_read on public.brands for select to authenticated
using (active and exists(select 1 from public.customers c where c.auth_user_id=(select auth.uid()) and c.account_status='Active'));
create policy categories_customer_read on public.categories for select to authenticated
using (active and exists(select 1 from public.customers c where c.auth_user_id=(select auth.uid()) and c.account_status='Active'));
create policy products_customer_read on public.products for select to authenticated
using (active
  and exists(select 1 from public.customers c where c.auth_user_id=(select auth.uid()) and c.account_status='Active')
  and exists(select 1 from public.brands b where b.id=brand_id and b.active)
  and exists(select 1 from public.categories c where c.id=category_id and c.active));

create table public.product_orders (
  id text primary key default ('ORD-' || gen_random_uuid()::text),
  customer_id text not null references public.customers(id),
  product_id text not null references public.products(id),
  product_code text not null,
  product_name text not null,
  unit_price bigint not null check (unit_price between 1 and 1000000000000),
  quantity integer not null check (quantity between 1 and 99),
  total bigint not null check (total=unit_price*quantity),
  status text not null default 'Pending' check (status='Pending'),
  created_at timestamptz not null default now()
);
create index product_orders_customer_created_idx on public.product_orders(customer_id,created_at);
create index product_orders_product_idx on public.product_orders(product_id);
alter table public.product_orders enable row level security;
create policy product_orders_read on public.product_orders for select to authenticated
using ((select private.is_staff()) or exists(select 1 from public.customers c where c.id=customer_id and c.auth_user_id=(select auth.uid())));
revoke all on public.product_orders from public,anon,authenticated;
grant select on public.product_orders to authenticated;

create function private.place_product_order(p_payload jsonb,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_customer public.customers%rowtype;
  v_product public.products%rowtype;
  v_receipt private.command_receipts%rowtype;
  v_quantity integer;
  v_id text;
  v_result jsonb;
begin
  if v_actor is null then raise exception 'Sign in to order products.' using errcode='42501'; end if;
  select * into v_customer from public.customers where auth_user_id=v_actor for update;
  if not found or v_customer.account_status<>'Active' then
    raise exception 'An active enrolled customer account is required.' using errcode='42501';
  end if;
  if p_request_id is null or p_payload is null or jsonb_typeof(p_payload)<>'object'
    or p_payload-array['productId','productVersion','quantity']<>'{}'::jsonb
    or jsonb_typeof(p_payload->'productId') is distinct from 'string'
    or jsonb_typeof(p_payload->'quantity') is distinct from 'number'
    or coalesce(p_payload->>'quantity','') !~ '^[0-9]{1,2}$'
    or (p_payload->>'quantity')::integer not between 1 and 99 then
    raise exception 'Choose a product and a quantity from 1 to 99.' using errcode='22023';
  end if;
  if jsonb_typeof(p_payload->'productVersion') is distinct from 'number'
    or coalesce(p_payload->>'productVersion','') !~ '^[0-9]{1,10}$' then
    raise exception 'Product changed. Refresh and review the price before ordering.' using errcode='40001';
  end if;
  insert into private.command_receipts(actor_id,request_id,action,payload)
    values(v_actor,p_request_id,'order.place',p_payload) on conflict do nothing;
  select * into strict v_receipt from private.command_receipts where actor_id=v_actor and request_id=p_request_id for update;
  if v_receipt.action<>'order.place' or v_receipt.payload<>p_payload then
    raise exception 'Request key was reused with different input.' using errcode='22023';
  end if;
  if v_receipt.result is not null then return v_receipt.result; end if;
  select * into v_product from public.products where id=p_payload->>'productId' for share;
  if not found or not v_product.active then raise exception 'This product is unavailable.' using errcode='22023'; end if;
  perform 1 from public.brands where id=v_product.brand_id and active for share;
  if not found then raise exception 'This product is unavailable.' using errcode='22023'; end if;
  perform 1 from public.categories where id=v_product.category_id and active for share;
  if not found then raise exception 'This product is unavailable.' using errcode='22023'; end if;
  if v_product.version::numeric<>(p_payload->>'productVersion')::numeric then
    raise exception 'Product changed. Refresh and review the price before ordering.' using errcode='40001';
  end if;
  v_quantity:=(p_payload->>'quantity')::integer;
  insert into public.product_orders(customer_id,product_id,product_code,product_name,unit_price,quantity,total)
    values(v_customer.id,v_product.id,v_product.code,v_product.name,v_product.price,v_quantity,v_product.price*v_quantity)
    returning id into v_id;
  v_result:=jsonb_build_object('id',v_id);
  update private.command_receipts set result=v_result where actor_id=v_actor and request_id=p_request_id;
  return v_result;
end;
$$;
revoke all on function private.place_product_order(jsonb,uuid) from public,anon;
grant execute on function private.place_product_order(jsonb,uuid) to authenticated;

create or replace function public.execute_lending_command(p_action text,p_payload jsonb,p_request_id uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select case when p_action='customer.enroll' then private.complete_customer_enrollment(p_payload,p_request_id)
    when p_action='order.place' then private.place_product_order(p_payload,p_request_id)
    when p_action in ('brand.save','category.save','product.save') then private.catalog_command(p_action,p_payload,p_request_id)
    else private.lending_command(p_action,p_payload,p_request_id) end;
$$;
revoke all on function public.execute_lending_command(text,jsonb,uuid) from public,anon;
grant execute on function public.execute_lending_command(text,jsonb,uuid) to authenticated;

create or replace function public.lending_workspace() returns jsonb language sql stable security invoker set search_path = '' as $$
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
 'brands',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'name',b.name,'description',b.description,'active',b.active,'version',b.version) order by lower(b.name),b.id) from public.brands b),'[]'::jsonb),
 'categories',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'description',c.description,'active',c.active,'version',c.version) order by lower(c.name),c.id) from public.categories c),'[]'::jsonb),
 'products',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'code',p.code,'name',p.name,'brandId',p.brand_id,'categoryId',p.category_id,'brand',b.name,'category',c.name,'price',p.price,'description',p.description,'active',p.active,'version',p.version,'status',case when p.active then 'Available' else 'Unavailable' end,'icon','Package') order by lower(p.name),p.id) from public.products p join public.brands b on b.id=p.brand_id join public.categories c on c.id=p.category_id),'[]'::jsonb),'orders',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'customerId',o.customer_id,'productId',o.product_id,'productCode',o.product_code,'productName',o.product_name,'unitPrice',o.unit_price,'quantity',o.quantity,'total',o.total,'status',o.status,'createdAt',o.created_at) order by o.created_at desc,o.id) from public.product_orders o),'[]'::jsonb),'users','[]'::jsonb,'roles','[]'::jsonb,'notifications','[]'::jsonb,'followUps','[]'::jsonb
);
$$;
revoke all on function public.lending_workspace() from public,anon;
grant execute on function public.lending_workspace() to authenticated;
