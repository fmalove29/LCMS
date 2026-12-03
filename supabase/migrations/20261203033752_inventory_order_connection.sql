-- Connect existing single-product requests to one physical home location.
create table public.inventory_balances (
 product_id text primary key references public.products(id),
 on_hand integer not null default 0 check(on_hand between 0 and 1000000000),
 reserved integer not null default 0 check(reserved>=0 and reserved<=on_hand),
 version integer not null default 1
);
create table public.inventory_events (
 id uuid primary key default gen_random_uuid(), product_id text not null references public.products(id),
 order_id text references public.product_orders(id), kind text not null check(kind in ('Receipt','Adjustment','Reservation','Cancellation','Release')),
 quantity integer not null, previous_balance integer not null, ending_balance integer not null,
 remarks text not null, actor_id uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create index inventory_events_product_date on public.inventory_events(product_id,created_at desc);
create index inventory_events_order on public.inventory_events(order_id);
create index inventory_events_actor on public.inventory_events(actor_id);
alter table public.inventory_balances enable row level security;
alter table public.inventory_events enable row level security;
create policy inventory_staff_read on public.inventory_balances for select to authenticated using ((select private.is_staff()));
create policy inventory_events_staff_read on public.inventory_events for select to authenticated using ((select private.is_staff()));
revoke all on public.inventory_balances,public.inventory_events from public,anon,authenticated;
grant select on public.inventory_balances,public.inventory_events to authenticated;
alter table public.product_orders drop constraint product_orders_status_check;
alter table public.product_orders add constraint product_orders_status_check check(status in ('Pending','Confirmed','Completed','Cancelled'));
alter table public.product_orders add column version integer not null default 1;

-- Only publish sellable quantity; ledger and physical/reserved counts stay staff-only.
create function private.available_stock(p_product_id text) returns integer
language sql stable security definer set search_path='' as $$
 select coalesce((select b.on_hand-b.reserved from public.inventory_balances b
 where b.product_id=p_product_id and (private.is_staff() or exists(
 select 1 from public.products p join public.brands br on br.id=p.brand_id join public.categories ca on ca.id=p.category_id
 where p.id=p_product_id and p.active and br.active and ca.active and exists(
 select 1 from public.customers c where c.auth_user_id=auth.uid() and c.account_status='Active')))),0);
$$;
revoke all on function private.available_stock(text) from public,anon;
grant execute on function private.available_stock(text) to authenticated;

create function private.inventory_command(p_action text,p_payload jsonb,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 v_actor uuid:=auth.uid(); v_receipt private.command_receipts%rowtype;
 v_order public.product_orders%rowtype; v_balance public.inventory_balances%rowtype;
 v_product text; v_quantity integer; v_before integer; v_kind text; v_id text; v_result jsonb;
begin
 if v_actor is null or not private.is_staff() then raise exception 'Staff access required.' using errcode='42501';end if;
 if p_request_id is null or p_payload is null or jsonb_typeof(p_payload)<>'object' then raise exception 'Invalid request.' using errcode='22023';end if;
 if p_action not in ('inventory.receive','inventory.adjust','order.confirm','order.cancel','order.release') then raise exception 'Unknown inventory action.' using errcode='22023';end if;
 insert into private.command_receipts(actor_id,request_id,action,payload) values(v_actor,p_request_id,p_action,p_payload) on conflict do nothing;
 select * into strict v_receipt from private.command_receipts where actor_id=v_actor and request_id=p_request_id for update;
 if v_receipt.action<>p_action or v_receipt.payload<>p_payload then raise exception 'Request key was reused with different input.' using errcode='22023';end if;
 if v_receipt.result is not null then return v_receipt.result;end if;
 if p_action like 'inventory.%' then
  if p_payload-array['productId','quantity','version','remarks']<>'{}'::jsonb
   or jsonb_typeof(p_payload->'productId') is distinct from 'string'
   or jsonb_typeof(p_payload->'quantity') is distinct from 'number'
   or coalesce(p_payload->>'quantity','') !~ '^-?[0-9]{1,7}$'
   or coalesce(p_payload->>'quantity','0')::integer=0
   or jsonb_typeof(p_payload->'remarks') is distinct from 'string'
   or length(trim(p_payload->>'remarks')) not between 1 and 1000 then
   raise exception 'Enter a whole nonzero quantity and a receipt reference or adjustment reason.' using errcode='22023';end if;
  v_product:=p_payload->>'productId';v_quantity:=(p_payload->>'quantity')::integer;
  if p_action='inventory.receive' and v_quantity<1 then raise exception 'Received quantity must be positive.' using errcode='22023';end if;
 else
  if p_payload-array['id','version','remarks']<>'{}'::jsonb or jsonb_typeof(p_payload->'id') is distinct from 'string'
   or jsonb_typeof(p_payload->'remarks') is distinct from 'string' or length(trim(p_payload->>'remarks')) not between 1 and 1000 then
   raise exception 'Choose an order and enter a reference or reason.' using errcode='22023';end if;
  select * into v_order from public.product_orders where id=p_payload->>'id' for update;
  if not found then raise exception 'Order not found.' using errcode='22023';end if;
  v_product:=v_order.product_id;v_quantity:=v_order.quantity;
 end if;
 if jsonb_typeof(p_payload->'version') is distinct from 'number' or coalesce(p_payload->>'version','') !~ '^[0-9]{1,9}$' then
  raise exception 'Refresh and review this record.' using errcode='40001';end if;
 -- Every stock writer serializes on this balance, including first receipt.
 perform 1 from public.products where id=v_product for share;
 if not found then raise exception 'Product not found.' using errcode='22023';end if;
 insert into public.inventory_balances(product_id) values(v_product) on conflict do nothing;
 select * into strict v_balance from public.inventory_balances where product_id=v_product for update;
 v_before:=v_balance.on_hand;
 if p_action like 'inventory.%' then
  if v_balance.version<>(p_payload->>'version')::integer then raise exception 'Inventory changed. Refresh.' using errcode='40001';end if;
  if v_before::bigint+v_quantity<v_balance.reserved or v_before::bigint+v_quantity>1000000000 then raise exception 'Adjustment would consume reserved stock or exceed the stock limit.' using errcode='22023';end if;
  update public.inventory_balances set on_hand=on_hand+v_quantity,version=version+1 where product_id=v_product;
  v_kind:=case when p_action='inventory.receive' then 'Receipt' else 'Adjustment' end;v_id:=v_product;
 else
  if v_order.version<>(p_payload->>'version')::integer then raise exception 'Order changed. Refresh.' using errcode='40001';end if;
  if p_action='order.confirm' then
   if v_order.status<>'Pending' then raise exception 'Only pending orders can be confirmed.' using errcode='22023';end if;
   if not exists(select 1 from public.customers where id=v_order.customer_id and account_status='Active')
    or not exists(select 1 from public.products p join public.brands b on b.id=p.brand_id join public.categories c on c.id=p.category_id where p.id=v_product and p.active and b.active and c.active) then
    raise exception 'Customer or product is inactive.' using errcode='22023';end if;
   if v_quantity>v_balance.on_hand-v_balance.reserved then raise exception 'Not enough available stock. Receive stock or reduce demand before confirming.' using errcode='22023';end if;
   update public.inventory_balances set reserved=reserved+v_quantity,version=version+1 where product_id=v_product;
   update public.product_orders set status='Confirmed',version=version+1 where id=v_order.id;v_kind:='Reservation';
  elsif p_action='order.cancel' then
   if v_order.status not in ('Pending','Confirmed') then raise exception 'Only unreleased orders can be cancelled.' using errcode='22023';end if;
   if v_order.status='Confirmed' then update public.inventory_balances set reserved=reserved-v_quantity,version=version+1 where product_id=v_product;end if;
   update public.product_orders set status='Cancelled',version=version+1 where id=v_order.id;v_kind:='Cancellation';
  else
   if v_order.status<>'Confirmed' then raise exception 'Confirm and reserve the order before release.' using errcode='22023';end if;
   update public.inventory_balances set on_hand=on_hand-v_quantity,reserved=reserved-v_quantity,version=version+1 where product_id=v_product;
   update public.product_orders set status='Completed',version=version+1 where id=v_order.id;v_kind:='Release';
  end if;
  v_id:=v_order.id;
 end if;
 insert into public.inventory_events(product_id,order_id,kind,quantity,previous_balance,ending_balance,remarks,actor_id)
 values(v_product,v_order.id,v_kind,v_quantity,v_before,(select on_hand from public.inventory_balances where product_id=v_product),trim(p_payload->>'remarks'),v_actor);
 v_result:=jsonb_build_object('id',v_id);
 update private.command_receipts set result=v_result where actor_id=v_actor and request_id=p_request_id;
 return v_result;
end;$$;
revoke all on function private.inventory_command(text,jsonb,uuid) from public,anon;
grant execute on function private.inventory_command(text,jsonb,uuid) to authenticated;
create or replace function private.place_product_order(p_payload jsonb,p_request_id uuid)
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
  if (p_payload->>'quantity')::integer>private.available_stock(v_product.id) then
    raise exception 'Not enough available stock. Refresh the catalog and choose an available quantity.' using errcode='22023';end if;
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
returns jsonb language sql security invoker set search_path='' as $$
 select case when p_action in ('inventory.receive','inventory.adjust','order.confirm','order.cancel','order.release') then private.inventory_command(p_action,p_payload,p_request_id)
 when p_action='customer.enroll' then private.complete_customer_enrollment(p_payload,p_request_id)
 when p_action='order.place' then private.place_product_order(p_payload,p_request_id)
 when p_action in ('brand.save','category.save','product.save') then private.catalog_command(p_action,p_payload,p_request_id)
 else private.lending_command(p_action,p_payload,p_request_id) end;
$$;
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
 'products',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'code',p.code,'name',p.name,'brandId',p.brand_id,'categoryId',p.category_id,'brand',b.name,'category',c.name,'price',p.price,'imagePath',p.image_path,'description',p.description,'active',p.active,'version',p.version,'availableQuantity',private.available_stock(p.id),'status',case when p.active then 'Available' else 'Unavailable' end,'icon','Package') order by lower(p.name),p.id) from public.products p join public.brands b on b.id=p.brand_id join public.categories c on c.id=p.category_id),'[]'::jsonb),'orders',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'customerId',o.customer_id,'productId',o.product_id,'productCode',o.product_code,'productName',o.product_name,'unitPrice',o.unit_price,'quantity',o.quantity,'total',o.total,'status',o.status,'version',o.version,'createdAt',o.created_at) order by o.created_at desc,o.id) from public.product_orders o),'[]'::jsonb),'inventory',coalesce((select jsonb_agg(jsonb_build_object('productId',p.id,'onHand',coalesce(b.on_hand,0),'reserved',coalesce(b.reserved,0),'available',coalesce(b.on_hand-b.reserved,0),'version',coalesce(b.version,1))) from public.products p left join public.inventory_balances b on b.product_id=p.id where private.is_staff()),'[]'::jsonb),
 'inventoryEvents',coalesce((select jsonb_agg(to_jsonb(e)) from (select * from public.inventory_events order by created_at desc,id limit 100) e),'[]'::jsonb),'users','[]'::jsonb,'roles','[]'::jsonb,'notifications','[]'::jsonb,'followUps','[]'::jsonb
);
$$;
revoke all on function public.lending_workspace() from public,anon;
grant execute on function public.lending_workspace() to authenticated;
