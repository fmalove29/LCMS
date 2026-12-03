-- Explicit consent, FIFO/partial allocation, cancellation and atomic receipt failure.
begin;
insert into auth.users(id,aud,role,email) values
 ('95000000-0000-4000-8000-000000000001','authenticated','authenticated','preorder-owner@integration.invalid'),
 ('95000000-0000-4000-8000-000000000002','authenticated','authenticated','preorder-a@integration.invalid'),
 ('95000000-0000-4000-8000-000000000003','authenticated','authenticated','preorder-b@integration.invalid');
insert into private.staff_members(user_id,role) values('95000000-0000-4000-8000-000000000001','owner');
insert into public.customers(id,auth_user_id,first_name,last_name,account_status) values
 ('preorder-a','95000000-0000-4000-8000-000000000002','Synthetic','A','Active'),
 ('preorder-b','95000000-0000-4000-8000-000000000003','Synthetic','B','Active');
select set_config('request.jwt.claims','{"sub":"95000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ declare b text;c text;p text;disabled text;begin
 b:=public.execute_lending_command('brand.save','{"name":"Preorder brand"}',gen_random_uuid())->>'id';
 c:=public.execute_lending_command('category.save','{"name":"Preorder category"}',gen_random_uuid())->>'id';
 p:=public.execute_lending_command('product.save',jsonb_build_object('code','PREORDER-TEST','name','Preorder Test','brandId',b,'categoryId',c,'price',50000,'allowPreorder',true),gen_random_uuid())->>'id';
 disabled:=public.execute_lending_command('product.save',jsonb_build_object('code','PREORDER-OFF','name','Preorder Off','brandId',b,'categoryId',c,'price',50000),gen_random_uuid())->>'id';
 perform set_config('test.preorder_product',p,true);perform set_config('test.preorder_disabled',disabled,true);
 -- Legacy product saves preserve configured preorder policy when field is omitted.
 perform public.execute_lending_command('product.save',jsonb_build_object('id',p,'version',1,'code','PREORDER-TEST','name','Preorder Test','brandId',b,'categoryId',c,'price',50000),gen_random_uuid());
 if not (select allow_preorder from public.products where id=p) then raise exception 'Legacy save erased preorder policy';end if;
end$$;
reset role;
select set_config('request.jwt.claims','{"sub":"95000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$ declare p text:=current_setting('test.preorder_product');payload jsonb; a text;k uuid:=gen_random_uuid(); begin
 payload:=jsonb_build_object('productId',p,'productVersion',2,'quantity',3);
 begin perform public.execute_lending_command('order.place',payload,gen_random_uuid());raise exception 'Missing consent accepted';exception when invalid_parameter_value then null;end;
 begin perform public.execute_lending_command('order.place',payload||'{"preorderConsent":"true"}',gen_random_uuid());raise exception 'String consent accepted';exception when invalid_parameter_value then null;end;
 begin perform public.execute_lending_command('order.place',payload||jsonb_build_object('productId',current_setting('test.preorder_disabled'),'productVersion',1,'preorderConsent',true),gen_random_uuid());raise exception 'Disabled preorder accepted';exception when invalid_parameter_value then null;end;
 payload:=payload||'{"preorderConsent":true}';
 a:=public.execute_lending_command('order.place',payload,k)->>'id';
 if public.execute_lending_command('order.place',payload,k)->>'id'<>a then raise exception 'Duplicate preorder';end if;
 perform set_config('test.preorder_a',a,true);
 if private.available_stock(p)<>0 then raise exception 'Preorder changed physical stock';end if;
 begin perform private.allocate_preorders(p,'Bad');raise exception 'Customer invoked internal allocator';exception when insufficient_privilege then null;end;
end$$;
reset role;
select set_config('request.jwt.claims','{"sub":"95000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
do $$ declare b text;begin
 if exists(select 1 from public.product_orders where id=current_setting('test.preorder_a')) then raise exception 'Other preorder leaked';end if;
 b:=public.execute_lending_command('order.place',jsonb_build_object('productId',current_setting('test.preorder_product'),'productVersion',2,'quantity',4,'preorderConsent',true),gen_random_uuid())->>'id';
 perform set_config('test.preorder_b',b,true);
end$$;
reset role;
-- Deliberately fail allocation after the physical stock-in update. Everything must roll back.
create function pg_temp.fail_preorder_allocation() returns trigger language plpgsql as $$begin
 if new.kind='Reservation' and new.remarks like '%FORCE-ROLLBACK%' then raise exception 'Injected allocation failure';end if;return new;end$$;
create trigger test_preorder_failure before insert on public.inventory_events for each row execute function pg_temp.fail_preorder_allocation();
select set_config('request.jwt.claims','{"sub":"95000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ declare p text:=current_setting('test.preorder_product');a text:=current_setting('test.preorder_a');b text:=current_setting('test.preorder_b');k uuid:=gen_random_uuid();payload jsonb;before_events integer;begin
 perform public.execute_lending_command('order.confirm',jsonb_build_object('id',a,'version',1,'remarks','First confirmation'),gen_random_uuid());
 perform public.execute_lending_command('order.confirm',jsonb_build_object('id',b,'version',1,'remarks','Second confirmation'),gen_random_uuid());
 if exists(select 1 from public.product_orders where id in(a,b) and (status<>'AwaitingStock' or allocated_quantity<>0)) then raise exception 'Zero stock confirmation wrong';end if;
 if private.available_stock(p)<>0 then raise exception 'Demand created negative inventory';end if;
 select count(*) into before_events from public.inventory_events;
 begin
  perform public.execute_lending_command('inventory.receive',jsonb_build_object('productId',p,'quantity',5,'version',(select version from public.inventory_balances where product_id=p),'remarks','FORCE-ROLLBACK'),gen_random_uuid());
  raise exception 'Failure injection did not run';
 exception when raise_exception then if sqlerrm<>'Injected allocation failure' then raise;end if;end;
 if (select on_hand from public.inventory_balances where product_id=p)<>0 or (select count(*) from public.inventory_events)<>before_events then raise exception 'Receipt allocation failure left partial stock or events';end if;
 if exists(select 1 from public.product_orders where id in(a,b) and allocated_quantity<>0) then raise exception 'Failed allocation persisted';end if;
 payload:=jsonb_build_object('productId',p,'quantity',5,'version',(select version from public.inventory_balances where product_id=p),'remarks','RECEIPT-001');
 perform public.execute_lending_command('inventory.receive',payload,k);
 perform public.execute_lending_command('inventory.receive',payload,k);
 if not exists(select 1 from public.inventory_balances where product_id=p and on_hand=5 and reserved=5) then raise exception 'Receipt not allocated exactly once';end if;
 if not exists(select 1 from public.product_orders where id=a and allocated_quantity=3 and status='Confirmed') or not exists(select 1 from public.product_orders where id=b and allocated_quantity=2 and status='PartiallyAllocated') then raise exception 'FIFO or partial allocation incorrect';end if;
 begin perform public.execute_lending_command('order.release',jsonb_build_object('id',b,'version',(select version from public.product_orders where id=b),'remarks','Too early'),gen_random_uuid());raise exception 'Partial allocation released';exception when invalid_parameter_value then null;end;
 perform public.execute_lending_command('order.cancel',jsonb_build_object('id',a,'version',(select version from public.product_orders where id=a),'remarks','Cancelled before pickup'),gen_random_uuid());
 if not exists(select 1 from public.inventory_balances where product_id=p and on_hand=5 and reserved=4) or not exists(select 1 from public.product_orders where id=b and allocated_quantity=4 and status='Confirmed') then raise exception 'Cancelled stock did not transfer to next demand';end if;
 perform public.execute_lending_command('order.release',jsonb_build_object('id',b,'version',(select version from public.product_orders where id=b),'remarks','Pickup'),gen_random_uuid());
 if not exists(select 1 from public.inventory_balances where product_id=p and on_hand=1 and reserved=0) then raise exception 'Release physical balance wrong';end if;
 if exists(select 1 from public.inventory_balances ib where ib.reserved<>(select coalesce(sum(o.allocated_quantity),0) from public.product_orders o where o.product_id=ib.product_id)) then raise exception 'Reservations do not reconcile';end if;
end$$;
reset role;
-- Partial stock at confirmation followed by replenishment.
select set_config('request.jwt.claims','{"sub":"95000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$ declare o text;begin
 o:=public.execute_lending_command('order.place',jsonb_build_object('productId',current_setting('test.preorder_product'),'productVersion',2,'quantity',5,'preorderConsent',true),gen_random_uuid())->>'id';
 perform set_config('test.preorder_split',o,true);
end$$;
reset role;
select set_config('request.jwt.claims','{"sub":"95000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ declare p text:=current_setting('test.preorder_product');o text:=current_setting('test.preorder_split');begin
 perform public.execute_lending_command('order.confirm',jsonb_build_object('id',o,'version',1,'remarks','Split confirmation'),gen_random_uuid());
 if not exists(select 1 from public.product_orders where id=o and allocated_quantity=1 and status='PartiallyAllocated') then raise exception 'Split confirmation wrong';end if;
 perform public.execute_lending_command('inventory.receive',jsonb_build_object('productId',p,'quantity',10,'version',(select version from public.inventory_balances where product_id=p),'remarks','RECEIPT-002'),gen_random_uuid());
 if not exists(select 1 from public.inventory_balances where product_id=p and on_hand=11 and reserved=5) then raise exception 'Replenishment wrong';end if;
 if not exists(select 1 from public.product_orders where id=o and allocated_quantity=5 and status='Confirmed') then raise exception 'Split allocation not completed';end if;
end$$;
reset role;
rollback;
