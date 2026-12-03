-- Pre-orders remain ordinary product orders with explicit shortage consent.
alter table public.products add column allow_preorder boolean not null default false;
alter table public.product_orders add column preorder_consent boolean not null default false,
 add column allocated_quantity integer not null default 0,
 add column confirmed_at timestamptz;
update public.product_orders o set allocated_quantity=quantity,
 confirmed_at=coalesce((select min(e.created_at) from public.inventory_events e where e.order_id=o.id and e.kind='Reservation'),o.created_at)
 where status='Confirmed';
alter table public.product_orders drop constraint product_orders_status_check;
alter table public.product_orders add constraint product_orders_status_check
 check(status in ('Pending','AwaitingStock','PartiallyAllocated','Confirmed','Completed','Cancelled'));
alter table public.product_orders add constraint product_orders_allocation_check check(
 allocated_quantity between 0 and quantity and
 ((status in ('Pending','Completed','Cancelled') and allocated_quantity=0)
 or (status='AwaitingStock' and allocated_quantity=0 and preorder_consent and confirmed_at is not null)
 or (status='PartiallyAllocated' and allocated_quantity>0 and allocated_quantity<quantity and preorder_consent and confirmed_at is not null)
 or (status='Confirmed' and allocated_quantity=quantity and confirmed_at is not null)));
-- Refuse to hide an existing reservation discrepancy during upgrade.
do $$begin
 if exists(select 1 from public.inventory_balances b where b.reserved<>(select coalesce(sum(o.allocated_quantity),0) from public.product_orders o where o.product_id=b.product_id)) then
  raise exception 'Inventory reservations must be reconciled before enabling pre-orders.';
 end if;
end$$;
create index product_orders_allocation_queue on public.product_orders(product_id,confirmed_at,id)
 where status in ('AwaitingStock','PartiallyAllocated');
alter table public.inventory_events drop constraint inventory_events_kind_check;
alter table public.inventory_events add constraint inventory_events_kind_check
 check(kind in ('Receipt','Adjustment','Reservation','Confirmation','Cancellation','Release'));

-- Internal only. Every caller holds the product balance lock before touching order rows.
create function private.allocate_preorders(p_product text,p_remarks text) returns void
language plpgsql security invoker set search_path='' as $$
declare b public.inventory_balances%rowtype; o public.product_orders%rowtype; n integer;
begin
 select * into strict b from public.inventory_balances where product_id=p_product for update;
 for o in select * from public.product_orders where product_id=p_product
  and status in ('AwaitingStock','PartiallyAllocated') order by confirmed_at,id for update loop
  n:=least(o.quantity-o.allocated_quantity,b.on_hand-b.reserved);
  exit when n=0;
  update public.inventory_balances set reserved=reserved+n,version=version+1 where product_id=p_product;
  update public.product_orders set allocated_quantity=allocated_quantity+n,
   status=case when allocated_quantity+n=quantity then 'Confirmed' else 'PartiallyAllocated' end,
   version=version+1 where id=o.id;
  insert into public.inventory_events(product_id,order_id,kind,quantity,previous_balance,ending_balance,remarks,actor_id)
   values(p_product,o.id,'Reservation',n,b.on_hand,b.on_hand,p_remarks,auth.uid());
  b.reserved:=b.reserved+n;
 end loop;
end;$$;
revoke all on function private.allocate_preorders(text,text) from public,anon,authenticated;
create or replace function private.inventory_command(p_action text,p_payload jsonb,p_request_id uuid) returns jsonb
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
  select * into v_order from public.product_orders where id=p_payload->>'id';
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
 if p_action like 'order.%' then
  select * into strict v_order from public.product_orders where id=p_payload->>'id' for update;
 end if;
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
   -- Serve older confirmed demand before admitting a new reservation.
   perform private.allocate_preorders(v_product,'Allocated before order confirmation');
   select * into strict v_balance from public.inventory_balances where product_id=v_product;
   if v_quantity>v_balance.on_hand-v_balance.reserved and not v_order.preorder_consent then
    raise exception 'Not enough available stock. Receive stock or reduce demand before confirming.' using errcode='22023';end if;
   v_quantity:=least(v_quantity,v_balance.on_hand-v_balance.reserved);
   update public.inventory_balances set reserved=reserved+v_quantity,version=version+1 where product_id=v_product;
   update public.product_orders set allocated_quantity=v_quantity,confirmed_at=clock_timestamp(),
    status=case when v_quantity=quantity then 'Confirmed' when v_quantity=0 then 'AwaitingStock' else 'PartiallyAllocated' end,
    version=version+1 where id=v_order.id;
   v_kind:=case when v_quantity=0 then 'Confirmation' else 'Reservation' end;
  elsif p_action='order.cancel' then
   if v_order.status not in ('Pending','AwaitingStock','PartiallyAllocated','Confirmed') then raise exception 'Only unreleased orders can be cancelled.' using errcode='22023';end if;
   v_quantity:=v_order.allocated_quantity;
   if v_quantity>0 then update public.inventory_balances set reserved=reserved-v_quantity,version=version+1 where product_id=v_product;end if;
   update public.product_orders set status='Cancelled',allocated_quantity=0,version=version+1 where id=v_order.id;v_kind:='Cancellation';
  else
   if v_order.status<>'Confirmed' or v_order.allocated_quantity<>v_order.quantity then raise exception 'Confirm and reserve the order before release.' using errcode='22023';end if;
   update public.inventory_balances set on_hand=on_hand-v_quantity,reserved=reserved-v_quantity,version=version+1 where product_id=v_product;
   update public.product_orders set status='Completed',allocated_quantity=0,version=version+1 where id=v_order.id;v_kind:='Release';
  end if;
  v_id:=v_order.id;
 end if;
 insert into public.inventory_events(product_id,order_id,kind,quantity,previous_balance,ending_balance,remarks,actor_id)
 values(v_product,v_order.id,v_kind,v_quantity,v_before,(select on_hand from public.inventory_balances where product_id=v_product),trim(p_payload->>'remarks'),v_actor);
 if p_action='inventory.receive' or (p_action='inventory.adjust' and v_quantity>0) or p_action='order.cancel' then
  perform private.allocate_preorders(v_product,'Automatic allocation: '||trim(p_payload->>'remarks'));
 end if;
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
    or p_payload-array['productId','productVersion','quantity','preorderConsent']<>'{}'::jsonb
    or (p_payload ? 'preorderConsent' and jsonb_typeof(p_payload->'preorderConsent') is distinct from 'boolean')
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
  if coalesce((p_payload->>'preorderConsent')::boolean,false) and not v_product.allow_preorder then
    raise exception 'Pre-orders are not enabled for this product.' using errcode='22023';end if;
  if (p_payload->>'quantity')::integer>private.available_stock(v_product.id) and not coalesce((p_payload->>'preorderConsent')::boolean,false) then
    raise exception 'Not enough available stock. Refresh the catalog and choose an available quantity.' using errcode='22023';end if;
  v_quantity:=(p_payload->>'quantity')::integer;
  insert into public.product_orders(customer_id,product_id,product_code,product_name,unit_price,quantity,total,preorder_consent)
    values(v_customer.id,v_product.id,v_product.code,v_product.name,v_product.price,v_quantity,v_product.price*v_quantity,coalesce((p_payload->>'preorderConsent')::boolean,false))
    returning id into v_id;
  v_result:=jsonb_build_object('id',v_id);
  update private.command_receipts set result=v_result where actor_id=v_actor and request_id=p_request_id;
  return v_result;
end;
$$;
revoke all on function private.place_product_order(jsonb,uuid) from public,anon;
grant execute on function private.place_product_order(jsonb,uuid) to authenticated;

create or replace function private.catalog_command(p_action text, p_payload jsonb, p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_receipt private.command_receipts%rowtype;
  v_brand public.brands%rowtype;
  v_category public.categories%rowtype;
  v_product public.products%rowtype;
  v_id text;
  v_name text;
  v_description text;
  v_active boolean;
  v_code text;
  v_price bigint;
  v_result jsonb;
  v_image_path text;
begin
  if v_actor is null or not private.is_staff() then
    raise exception 'Staff access is required.' using errcode='42501';
  end if;
  if p_request_id is null or p_payload is null or jsonb_typeof(p_payload)<>'object'
    or p_action is null or p_action not in ('brand.save','category.save','product.save') then
    raise exception 'Invalid catalog command.' using errcode='22023';
  end if;
  if (p_action='product.save' and p_payload-array['id','version','name','description','active','code','brandId','categoryId','price','imagePath','allowPreorder']<>'{}'::jsonb)
    or (p_action<>'product.save' and p_payload-array['id','version','name','description','active']<>'{}'::jsonb)
    or (p_payload ? 'allowPreorder' and jsonb_typeof(p_payload->'allowPreorder') is distinct from 'boolean')
    or jsonb_typeof(p_payload->'name') is distinct from 'string'
    or length(trim(p_payload->>'name')) not between 1 and 100
    or (p_payload ? 'description' and jsonb_typeof(p_payload->'description') is distinct from 'string')
    or length(coalesce(p_payload->>'description',''))>2000
    or (p_payload ? 'active' and jsonb_typeof(p_payload->'active') is distinct from 'boolean')
    or (p_payload ? 'id' and jsonb_typeof(p_payload->'id') not in ('string','null')) then
    raise exception 'Enter a valid name, description and status.' using errcode='22023';
  end if;
  v_name:=trim(p_payload->>'name');
  v_description:=trim(coalesce(p_payload->>'description',''));
  v_active:=coalesce((p_payload->>'active')::boolean,true);
  v_id:=nullif(trim(p_payload->>'id'),'');
  if v_id is not null and (jsonb_typeof(p_payload->'version') is distinct from 'number'
    or coalesce(p_payload->>'version','') !~ '^[0-9]+$') then
    raise exception 'Record changed. Refresh before saving.' using errcode='40001';
  end if;

  insert into private.command_receipts(actor_id,request_id,action,payload)
    values(v_actor,p_request_id,p_action,p_payload) on conflict do nothing;
  select * into strict v_receipt from private.command_receipts
    where actor_id=v_actor and request_id=p_request_id for update;
  if v_receipt.action<>p_action or v_receipt.payload<>p_payload then
    raise exception 'Request key was reused with different input.' using errcode='22023';
  end if;
  if v_receipt.result is not null then return v_receipt.result; end if;

  if p_action='brand.save' then
    if v_id is null then
      insert into public.brands(name,description,active) values(v_name,v_description,v_active) returning id into v_id;
    else
      select * into v_brand from public.brands where id=v_id for update;
      if not found then raise exception 'Brand not found.' using errcode='22023'; end if;
      if v_brand.version::numeric is distinct from (p_payload->>'version')::numeric then
        raise exception 'Brand changed. Refresh before saving.' using errcode='40001';
      end if;
      if not v_active and exists(select 1 from public.products where brand_id=v_id and active) then
        raise exception 'Deactivate or reassign active products before making this brand inactive.' using errcode='22023';
      end if;
      update public.brands set name=v_name,description=v_description,active=v_active,version=version+1,updated_at=now() where id=v_id;
    end if;
  elsif p_action='category.save' then
    if v_id is null then
      insert into public.categories(name,description,active) values(v_name,v_description,v_active) returning id into v_id;
    else
      select * into v_category from public.categories where id=v_id for update;
      if not found then raise exception 'Category not found.' using errcode='22023'; end if;
      if v_category.version::numeric is distinct from (p_payload->>'version')::numeric then
        raise exception 'Category changed. Refresh before saving.' using errcode='40001';
      end if;
      if not v_active and exists(select 1 from public.products where category_id=v_id and active) then
        raise exception 'Deactivate or reassign active products before making this category inactive.' using errcode='22023';
      end if;
      update public.categories set name=v_name,description=v_description,active=v_active,version=version+1,updated_at=now() where id=v_id;
    end if;
  else
    if jsonb_typeof(p_payload->'code') is distinct from 'string'
      or upper(trim(p_payload->>'code')) !~ '^[A-Z0-9][A-Z0-9._-]{0,49}$'
      or jsonb_typeof(p_payload->'brandId') is distinct from 'string'
      or jsonb_typeof(p_payload->'categoryId') is distinct from 'string'
      or jsonb_typeof(p_payload->'price') is distinct from 'number'
      or coalesce(p_payload->>'price','') !~ '^[0-9]+$' then
      raise exception 'Enter a product code, brand, category and positive selling price in centavos.' using errcode='22023';
    end if;
    if (p_payload->>'price')::numeric not between 1 and 1000000000000 then
      raise exception 'Selling price is outside the allowed range.' using errcode='22023';
    end if;
    if p_payload ? 'imagePath' then
      if jsonb_typeof(p_payload->'imagePath') not in ('string','null') then
        raise exception 'Choose a valid product image.' using errcode='22023';
      end if;
      v_image_path:=nullif(p_payload->>'imagePath','');
      if v_image_path is not null then
        if v_image_path !~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$' then
          raise exception 'Choose an uploaded product image.' using errcode='22023';
        end if;
        perform 1 from storage.objects where bucket_id='product-images' and name=v_image_path
          and metadata->>'mimetype' in ('image/jpeg','image/png','image/webp')
          and (metadata->>'size')::numeric between 1 and 5242880 for share;
        if not found then raise exception 'Upload the product image before saving.' using errcode='22023'; end if;
      end if;
    end if;
    v_code:=upper(trim(p_payload->>'code'));
    v_price:=(p_payload->>'price')::bigint;
    -- Shared parent locks serialize active-product saves with parent deactivation.
    select * into v_brand from public.brands where id=p_payload->>'brandId' for share;
    if not found then raise exception 'Choose an existing brand.' using errcode='22023'; end if;
    select * into v_category from public.categories where id=p_payload->>'categoryId' for share;
    if not found then raise exception 'Choose an existing category.' using errcode='22023'; end if;
    if v_active and (not v_brand.active or not v_category.active) then
      raise exception 'Active products require an active brand and category.' using errcode='22023';
    end if;
    if v_id is null then
      insert into public.products(code,name,brand_id,category_id,price,description,active,image_path,allow_preorder)
        values(v_code,v_name,v_brand.id,v_category.id,v_price,v_description,v_active,v_image_path,coalesce((p_payload->>'allowPreorder')::boolean,false)) returning id into v_id;
    else
      select * into v_product from public.products where id=v_id for update;
      if not found then raise exception 'Product not found.' using errcode='22023'; end if;
      if v_product.version::numeric is distinct from (p_payload->>'version')::numeric then
        raise exception 'Product changed. Refresh before saving.' using errcode='40001';
      end if;
      update public.products set code=v_code,name=v_name,brand_id=v_brand.id,category_id=v_category.id,
        allow_preorder=case when p_payload ? 'allowPreorder' then (p_payload->>'allowPreorder')::boolean else allow_preorder end,price=v_price,description=v_description,active=v_active,image_path=case when p_payload ? 'imagePath' then v_image_path else image_path end,version=version+1,updated_at=now() where id=v_id;
    end if;
  end if;
  v_result:=jsonb_build_object('id',v_id);
  update private.command_receipts set result=v_result where actor_id=v_actor and request_id=p_request_id;
  return v_result;
end;
$$;
revoke all on function private.catalog_command(text,jsonb,uuid) from public,anon;
grant execute on function private.catalog_command(text,jsonb,uuid) to authenticated;


create or replace function public.lending_workspace() returns jsonb language sql stable security invoker set search_path = '' as $$
select jsonb_build_object(
 'preordersEnabled',true,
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
 'products',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'code',p.code,'name',p.name,'brandId',p.brand_id,'categoryId',p.category_id,'brand',b.name,'category',c.name,'price',p.price,'imagePath',p.image_path,'description',p.description,'active',p.active,'version',p.version,'allowPreorder',p.allow_preorder,'availableQuantity',private.available_stock(p.id),'status',case when p.active then 'Available' else 'Unavailable' end,'icon','Package') order by lower(p.name),p.id) from public.products p join public.brands b on b.id=p.brand_id join public.categories c on c.id=p.category_id),'[]'::jsonb),'orders',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'customerId',o.customer_id,'productId',o.product_id,'productCode',o.product_code,'productName',o.product_name,'unitPrice',o.unit_price,'quantity',o.quantity,'total',o.total,'preorderConsent',o.preorder_consent,'allocatedQuantity',o.allocated_quantity,'outstandingQuantity',case when o.status in ('AwaitingStock','PartiallyAllocated') then o.quantity-o.allocated_quantity else 0 end,'confirmedAt',o.confirmed_at,'status',o.status,'version',o.version,'createdAt',o.created_at) order by o.created_at desc,o.id) from public.product_orders o),'[]'::jsonb),'inventory',coalesce((select jsonb_agg(jsonb_build_object('productId',p.id,'onHand',coalesce(b.on_hand,0),'reserved',coalesce(b.reserved,0),'available',coalesce(b.on_hand-b.reserved,0),'outstanding',coalesce((select sum(o.quantity-o.allocated_quantity) from public.product_orders o where o.product_id=p.id and o.status in ('AwaitingStock','PartiallyAllocated')),0),'version',coalesce(b.version,1))) from public.products p left join public.inventory_balances b on b.product_id=p.id where private.is_staff()),'[]'::jsonb),
 'inventoryEvents',coalesce((select jsonb_agg(to_jsonb(e)) from (select * from public.inventory_events order by created_at desc,id limit 100) e),'[]'::jsonb),'users','[]'::jsonb,'roles','[]'::jsonb,'notifications','[]'::jsonb,'followUps','[]'::jsonb
);
$$;
revoke all on function public.lending_workspace() from public,anon;
grant execute on function public.lending_workspace() to authenticated;
