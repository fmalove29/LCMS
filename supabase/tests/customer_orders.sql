-- Synthetic integration tests; all Auth, customer, loan, product and order rows roll back.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data) values
 ('92000000-0000-4000-8000-000000000001','authenticated','authenticated','orders-owner@integration.invalid','{}'),
 ('92000000-0000-4000-8000-000000000002','authenticated','authenticated','orders-a@integration.invalid','{"role":"owner"}'),
 ('92000000-0000-4000-8000-000000000003','authenticated','authenticated','orders-b@integration.invalid','{}'),
 ('92000000-0000-4000-8000-000000000004','authenticated','authenticated','orders-inactive@integration.invalid','{}'),
 ('92000000-0000-4000-8000-000000000005','authenticated','authenticated','orders-unlinked@integration.invalid','{"role":"owner"}');
insert into private.staff_members(user_id,role) values ('92000000-0000-4000-8000-000000000001','owner');
insert into public.customers(id,auth_user_id,first_name,last_name,account_status) values
 ('CUS-orders-a','92000000-0000-4000-8000-000000000002','Synthetic','A','Active'),
 ('CUS-orders-b','92000000-0000-4000-8000-000000000003','Synthetic','B','Active'),
 ('CUS-orders-inactive','92000000-0000-4000-8000-000000000004','Synthetic','Inactive','Disabled');
select set_config('request.jwt.claims','{"sub":"92000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ declare b text; c text; p text; plan text; a text; other text; begin
 b:=(public.execute_lending_command('brand.save','{"name":"Orders Integration Brand"}',gen_random_uuid()))->>'id';
 c:=(public.execute_lending_command('category.save','{"name":"Orders Integration Category"}',gen_random_uuid()))->>'id';
 p:=(public.execute_lending_command('product.save',jsonb_build_object('code','ORDERS-TEST','name','Synthetic Product','brandId',b,'categoryId',c,'price',12345),gen_random_uuid()))->>'id';
 perform public.execute_lending_command('inventory.receive',jsonb_build_object('productId',p,'quantity',10,'version',1,'remarks','Synthetic opening count'),gen_random_uuid());
 perform set_config('test.order_product',p,true);
 perform public.execute_lending_command('product.save',jsonb_build_object('code','ORDERS-HIDDEN','name','Hidden Product','brandId',b,'categoryId',c,'price',100,'active',false),gen_random_uuid());
 plan:=(public.execute_lending_command('plan.save','{"name":"Orders Test Plan","interestKind":"flat_percent","interestValue":10,"termDays":2,"active":true}',gen_random_uuid()))->>'id';
 a:=(public.execute_lending_command('loan.save',jsonb_build_object('customerId','CUS-orders-a','planId',plan,'planVersion',1,'principal',10000),gen_random_uuid()))->>'id';
 other:=(public.execute_lending_command('loan.save',jsonb_build_object('customerId','CUS-orders-b','planId',plan,'planVersion',1,'principal',10000),gen_random_uuid()))->>'id';
 perform set_config('test.own_loan',a,true); perform set_config('test.other_loan',other,true);
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"92000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$ declare p text:=current_setting('test.order_product'); k uuid:=gen_random_uuid(); payload jsonb; result jsonb; rejected boolean; s jsonb; begin
 if private.is_staff() then raise exception 'User metadata granted staff access';end if;
 if (select count(*) from public.customers)<>1 or exists(select 1 from public.loans where customer_id<>'CUS-orders-a') then raise exception 'Customer read another account';end if;
 if not exists(select 1 from public.loans where id=current_setting('test.own_loan')) or exists(select 1 from public.loans where id=current_setting('test.other_loan')) then raise exception 'Loan ownership RLS failed';end if;
 if exists(select 1 from public.loan_installments where loan_id=current_setting('test.other_loan')) or exists(select 1 from public.loan_events where loan_id=current_setting('test.other_loan')) then raise exception 'Related loan rows leaked';end if;
 if not exists(select 1 from public.products where id=p) or exists(select 1 from public.products where not active) then raise exception 'Active customer catalog visibility failed';end if;
 payload:=jsonb_build_object('productId',p,'productVersion',1,'quantity',2);
 result:=public.execute_lending_command('order.place',payload,k);
 if public.execute_lending_command('order.place',payload,k)<>result then raise exception 'Order retry was not idempotent';end if;
 if (select count(*) from public.product_orders)<>1 or not exists(select 1 from public.product_orders where id=result->>'id' and customer_id='CUS-orders-a' and unit_price=12345 and total=24690 and quantity=2 and status='Pending') then raise exception 'Order snapshot or total is incorrect';end if;
 perform set_config('test.order_id',result->>'id',true);
 rejected:=false;begin perform public.execute_lending_command('order.place',payload||'{"quantity":3}',k);exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Reused key accepted changed input';end if;
 rejected:=false;begin perform public.execute_lending_command('order.place',payload||'{"customerId":"CUS-orders-b"}',gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Caller supplied another customer';end if;
 rejected:=false;begin perform public.execute_lending_command('order.place',payload||'{"total":1}',gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Caller supplied price override';end if;
 rejected:=false;begin perform public.execute_lending_command('order.place',payload||'{"quantity":0}',gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Zero quantity accepted';end if;
 rejected:=false;begin perform public.execute_lending_command('order.place',payload||'{"quantity":1.5}',gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Fractional quantity accepted';end if;
 rejected:=false;begin perform public.execute_lending_command('order.place',payload||'{"productVersion":2}',gen_random_uuid());exception when serialization_failure then rejected:=true;end;
 if not rejected then raise exception 'Unreviewed version accepted';end if;
 rejected:=false;begin perform public.execute_lending_command('order.place',payload||'{"productId":"missing"}',gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Missing product accepted';end if;
 rejected:=false;begin update public.product_orders set total=1;exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Direct order write accepted';end if;
 rejected:=false;begin perform public.execute_lending_command('product.save','{"name":"Bad Write"}',gen_random_uuid());exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Customer maintained catalog';end if;
 s:=public.lending_workspace();
 if jsonb_array_length(s->'loans')<>1 or (s->'loans'->0->>'customerId')<>'CUS-orders-a' or jsonb_array_length(s->'orders')<>1 then raise exception 'Workspace ownership failed';end if;
 if (select count(*) from public.loans)<>1 or (select count(*) from public.payments)<>0 then raise exception 'Order changed loans or payments';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"92000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
do $$ begin
 if exists(select 1 from public.product_orders) or jsonb_array_length(public.lending_workspace()->'orders')<>0 then raise exception 'Another customer read the order';end if;
 if exists(select 1 from public.loans where id=current_setting('test.own_loan')) then raise exception 'Second customer read first customer loan';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"92000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ declare p public.products%rowtype; begin
 select * into strict p from public.products where id=current_setting('test.order_product');
 perform public.execute_lending_command('product.save',jsonb_build_object('id',p.id,'version',p.version,'code',p.code,'name','Updated Product','brandId',p.brand_id,'categoryId',p.category_id,'price',55555,'active',false),gen_random_uuid());
 if not exists(select 1 from public.product_orders where id=current_setting('test.order_id') and product_name='Synthetic Product' and unit_price=12345 and total=24690) then raise exception 'Catalog update rewrote existing order';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"92000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$ declare rejected boolean:=false;begin
 begin perform public.execute_lending_command('order.place',jsonb_build_object('productId',current_setting('test.order_product'),'productVersion',2,'quantity',1),gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Inactive product accepted';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"92000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
set local role authenticated;
do $$ declare rejected boolean:=false;begin
 if exists(select 1 from public.products) then raise exception 'Inactive customer browsed catalog';end if;
 begin perform public.execute_lending_command('order.place',jsonb_build_object('productId',current_setting('test.order_product'),'productVersion',2,'quantity',1),gen_random_uuid());exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Inactive customer ordered';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"92000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
set local role authenticated;
do $$ declare rejected boolean:=false;begin
 if exists(select 1 from public.products) or exists(select 1 from public.loans) or exists(select 1 from public.product_orders) then raise exception 'Unlinked account read business records';end if;
 begin perform public.execute_lending_command('order.place',jsonb_build_object('productId',current_setting('test.order_product'),'productVersion',2,'quantity',1),gen_random_uuid());exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Unlinked customer ordered';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$ declare rejected boolean:=false;begin
 begin perform public.execute_lending_command('order.place','{}',gen_random_uuid());exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Anonymous order accepted';end if;
end $$;
reset role;
rollback;
