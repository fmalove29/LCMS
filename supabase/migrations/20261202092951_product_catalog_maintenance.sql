create table public.brands (
  id text primary key default ('BRD-' || gen_random_uuid()::text),
  name text not null check (name=trim(name) and length(name) between 1 and 100),
  description text not null default '' check (length(description)<=2000),
  active boolean not null default true,
  version integer not null default 1 check (version>0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index brands_name_unique on public.brands(lower(name));
create table public.categories (
  id text primary key default ('CAT-' || gen_random_uuid()::text),
  name text not null check (name=trim(name) and length(name) between 1 and 100),
  description text not null default '' check (length(description)<=2000),
  active boolean not null default true,
  version integer not null default 1 check (version>0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index categories_name_unique on public.categories(lower(name));
create table public.products (
  id text primary key default ('PRD-' || gen_random_uuid()::text),
  code text not null unique check (code=upper(trim(code)) and code ~ '^[A-Z0-9][A-Z0-9._-]{0,49}$'),
  name text not null check (name=trim(name) and length(name) between 1 and 100),
  brand_id text not null references public.brands(id),
  category_id text not null references public.categories(id),
  price bigint not null check (price between 1 and 1000000000000),
  description text not null default '' check (length(description)<=2000),
  active boolean not null default true,
  version integer not null default 1 check (version>0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_brand_idx on public.products(brand_id);
create index products_category_idx on public.products(category_id);

alter table public.brands enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
create policy brands_staff_read on public.brands for select to authenticated using ((select private.is_staff()));
create policy categories_staff_read on public.categories for select to authenticated using ((select private.is_staff()));
create policy products_staff_read on public.products for select to authenticated using ((select private.is_staff()));
revoke all on public.brands, public.categories, public.products from public, anon, authenticated;
grant select on public.brands, public.categories, public.products to authenticated;

-- Catalog maintenance uses the same actor/request receipts as financial commands.
-- Clients cannot insert/update/delete these tables directly.
create function private.catalog_command(p_action text, p_payload jsonb, p_request_id uuid)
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
begin
  if v_actor is null or not private.is_staff() then
    raise exception 'Staff access is required.' using errcode='42501';
  end if;
  if p_request_id is null or p_payload is null or jsonb_typeof(p_payload)<>'object'
    or p_action is null or p_action not in ('brand.save','category.save','product.save') then
    raise exception 'Invalid catalog command.' using errcode='22023';
  end if;
  if (p_action='product.save' and p_payload-array['id','version','name','description','active','code','brandId','categoryId','price']<>'{}'::jsonb)
    or (p_action<>'product.save' and p_payload-array['id','version','name','description','active']<>'{}'::jsonb)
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
      insert into public.products(code,name,brand_id,category_id,price,description,active)
        values(v_code,v_name,v_brand.id,v_category.id,v_price,v_description,v_active) returning id into v_id;
    else
      select * into v_product from public.products where id=v_id for update;
      if not found then raise exception 'Product not found.' using errcode='22023'; end if;
      if v_product.version::numeric is distinct from (p_payload->>'version')::numeric then
        raise exception 'Product changed. Refresh before saving.' using errcode='40001';
      end if;
      update public.products set code=v_code,name=v_name,brand_id=v_brand.id,category_id=v_category.id,
        price=v_price,description=v_description,active=v_active,version=version+1,updated_at=now() where id=v_id;
    end if;
  end if;
  v_result:=jsonb_build_object('id',v_id);
  update private.command_receipts set result=v_result where actor_id=v_actor and request_id=p_request_id;
  return v_result;
end;
$$;
revoke all on function private.catalog_command(text,jsonb,uuid) from public,anon;
grant execute on function private.catalog_command(text,jsonb,uuid) to authenticated;

create or replace function public.execute_lending_command(p_action text,p_payload jsonb,p_request_id uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select case when p_action='customer.enroll' then private.complete_customer_enrollment(p_payload,p_request_id)
    when p_action in ('brand.save','category.save','product.save') then private.catalog_command(p_action,p_payload,p_request_id)
    else private.lending_command(p_action,p_payload,p_request_id) end;
$$;
revoke all on function public.execute_lending_command(text,jsonb,uuid) from public,anon;
grant execute on function public.execute_lending_command(text,jsonb,uuid) to authenticated;

-- Preserve the lending snapshot and append RLS-scoped catalog records.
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
 'products',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'code',p.code,'name',p.name,'brandId',p.brand_id,'categoryId',p.category_id,'brand',b.name,'category',c.name,'price',p.price,'description',p.description,'active',p.active,'version',p.version,'status',case when p.active then 'Available' else 'Unavailable' end,'icon','Package') order by lower(p.name),p.id) from public.products p join public.brands b on b.id=p.brand_id join public.categories c on c.id=p.category_id),'[]'::jsonb),'users','[]'::jsonb,'roles','[]'::jsonb,'notifications','[]'::jsonb,'followUps','[]'::jsonb
);
$$;
revoke all on function public.lending_workspace() from public,anon;
grant execute on function public.lending_workspace() to authenticated;
