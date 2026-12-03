-- Immutable private product photos; existing catalog commands and RLS remain authoritative.
alter table public.products add column image_path text
  check (image_path is null or image_path ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$');
create index products_image_path_idx on public.products(image_path) where image_path is not null;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('product-images','product-images',false,5242880,array['image/jpeg','image/png','image/webp']);

create policy product_images_staff_read on storage.objects for select to authenticated
using (bucket_id='product-images' and (select private.is_staff()));
create policy product_images_customer_read on storage.objects for select to authenticated
using (bucket_id='product-images' and exists(select 1 from public.products p where p.image_path=name));
create policy product_images_staff_insert on storage.objects for insert to authenticated
with check (bucket_id='product-images' and (select private.is_staff())
  and (storage.foldername(name))[1]=(select auth.uid())::text
  and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$');
-- No client UPDATE or DELETE policy: replacing/removing a photo changes the product reference.
-- Storage objects cannot be overwritten while other clients are viewing a saved product.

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
  if (p_action='product.save' and p_payload-array['id','version','name','description','active','code','brandId','categoryId','price','imagePath']<>'{}'::jsonb)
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
      insert into public.products(code,name,brand_id,category_id,price,description,active,image_path)
        values(v_code,v_name,v_brand.id,v_category.id,v_price,v_description,v_active,v_image_path) returning id into v_id;
    else
      select * into v_product from public.products where id=v_id for update;
      if not found then raise exception 'Product not found.' using errcode='22023'; end if;
      if v_product.version::numeric is distinct from (p_payload->>'version')::numeric then
        raise exception 'Product changed. Refresh before saving.' using errcode='40001';
      end if;
      update public.products set code=v_code,name=v_name,brand_id=v_brand.id,category_id=v_category.id,
        price=v_price,description=v_description,active=v_active,image_path=case when p_payload ? 'imagePath' then v_image_path else image_path end,version=version+1,updated_at=now() where id=v_id;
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
 'products',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'code',p.code,'name',p.name,'brandId',p.brand_id,'categoryId',p.category_id,'brand',b.name,'category',c.name,'price',p.price,'imagePath',p.image_path,'description',p.description,'active',p.active,'version',p.version,'status',case when p.active then 'Available' else 'Unavailable' end,'icon','Package') order by lower(p.name),p.id) from public.products p join public.brands b on b.id=p.brand_id join public.categories c on c.id=p.category_id),'[]'::jsonb),'orders',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'customerId',o.customer_id,'productId',o.product_id,'productCode',o.product_code,'productName',o.product_name,'unitPrice',o.unit_price,'quantity',o.quantity,'total',o.total,'status',o.status,'createdAt',o.created_at) order by o.created_at desc,o.id) from public.product_orders o),'[]'::jsonb),'users','[]'::jsonb,'roles','[]'::jsonb,'notifications','[]'::jsonb,'followUps','[]'::jsonb
);
$$;
revoke all on function public.lending_workspace() from public,anon;
grant execute on function public.lending_workspace() to authenticated;
