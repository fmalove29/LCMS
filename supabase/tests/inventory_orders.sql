-- Synthetic stock/order transactions: run against local or staging and always roll back.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data) values
 ('93000000-0000-4000-8000-000000000001','authenticated','authenticated','stock-owner@integration.invalid','{}'),
 ('93000000-0000-4000-8000-000000000002','authenticated','authenticated','stock-customer@integration.invalid','{"role":"owner"}');
insert into private.staff_members(user_id,role) values('93000000-0000-4000-8000-000000000001','owner');
insert into public.customers(id,auth_user_id,first_name,last_name,account_status) values('CUS-stock','93000000-0000-4000-8000-000000000002','Synthetic','Stock','Active');
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ declare b text;c text;p text;k uuid:=gen_random_uuid();payload jsonb;r jsonb;begin
 b:=public.execute_lending_command('brand.save','{"name":"Stock test brand"}',gen_random_uuid())->>'id';
 c:=public.execute_lending_command('category.save','{"name":"Stock test category"}',gen_random_uuid())->>'id';
 p:=public.execute_lending_command('product.save',jsonb_build_object('code','STOCK-TEST','name','Stock Test','brandId',b,'categoryId',c,'price',50000),gen_random_uuid())->>'id';
 perform set_config('test.stock_product',p,true);
 payload:=jsonb_build_object('productId',p,'quantity',10,'version',1,'remarks','Opening count');
 r:=public.execute_lending_command('inventory.receive',payload,k);
 if public.execute_lending_command('inventory.receive',payload,k)<>r or private.available_stock(p)<>10 then raise exception 'Receipt duplicated';end if;
 begin perform public.execute_lending_command('inventory.receive',payload,gen_random_uuid());raise exception 'Stale receipt accepted';exception when serialization_failure then null;end;
 begin perform public.execute_lending_command('inventory.receive',payload||'{"quantity":11}',k);raise exception 'Changed retry accepted';exception when invalid_parameter_value then null;end;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$ declare p text:=current_setting('test.stock_product');a text;b text;begin
 if (select count(*) from public.inventory_balances)<>0 or (select count(*) from public.inventory_events)<>0 then raise exception 'Raw inventory leaked';end if;
 if private.available_stock(p)<>10 then raise exception 'Safe availability missing';end if;
 begin perform public.execute_lending_command('inventory.receive',jsonb_build_object('productId',p,'quantity',1,'version',2,'remarks','Bad'),gen_random_uuid());raise exception 'Customer wrote inventory';exception when insufficient_privilege then null;end;
 begin update public.inventory_balances set on_hand=100;raise exception 'Direct stock write allowed';exception when insufficient_privilege then null;end;
 begin perform public.execute_lending_command('order.place',jsonb_build_object('productId',p,'productVersion',1,'quantity',11),gen_random_uuid());raise exception 'Unavailable quantity accepted';exception when invalid_parameter_value then null;end;
 a:=public.execute_lending_command('order.place',jsonb_build_object('productId',p,'productVersion',1,'quantity',3),gen_random_uuid())->>'id';
 b:=public.execute_lending_command('order.place',jsonb_build_object('productId',p,'productVersion',1,'quantity',8),gen_random_uuid())->>'id';
 perform set_config('test.stock_a',a,true);perform set_config('test.stock_b',b,true);
 if private.available_stock(p)<>10 then raise exception 'Submission reserved stock';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ declare p text:=current_setting('test.stock_product');a text:=current_setting('test.stock_a');b text:=current_setting('test.stock_b'); k uuid:=gen_random_uuid();payload jsonb;n integer;begin
 payload:=jsonb_build_object('id',a,'version',1,'remarks','Reviewed');
 perform public.execute_lending_command('order.confirm',payload,k);
 perform public.execute_lending_command('order.confirm',payload,k);
 if not exists(select 1 from public.inventory_balances where product_id=p and on_hand=10 and reserved=3) or private.available_stock(p)<>7 then raise exception 'Reservation wrong';end if;
 begin perform public.execute_lending_command('order.confirm',jsonb_build_object('id',b,'version',1,'remarks','Competing order'),gen_random_uuid());raise exception 'Overselling allowed';exception when invalid_parameter_value then null;end;
 if (select status from public.product_orders where id=b)<>'Pending' then raise exception 'Failed command did not roll back';end if;
 select count(*) into n from public.inventory_events;
 begin perform public.execute_lending_command('inventory.adjust',jsonb_build_object('productId',p,'quantity',-8,'version',3,'remarks','Invalid correction'),gen_random_uuid());raise exception 'Consumed reserved units';exception when invalid_parameter_value then null;end;
 if (select count(*) from public.inventory_events)<>n then raise exception 'Failed adjustment left events';end if;
 perform public.execute_lending_command('order.cancel',jsonb_build_object('id',a,'version',2,'remarks','Customer cancelled'),gen_random_uuid());
 if private.available_stock(p)<>10 then raise exception 'Cancel did not free stock';end if;
 perform public.execute_lending_command('order.confirm',jsonb_build_object('id',b,'version',1,'remarks','Confirm remaining order'),gen_random_uuid());
 payload:=jsonb_build_object('id',b,'version',2,'remarks','Pickup reference TEST');k:=gen_random_uuid();
 perform public.execute_lending_command('order.release',payload,k);
 perform public.execute_lending_command('order.release',payload,k);
 if not exists(select 1 from public.inventory_balances where product_id=p and on_hand=2 and reserved=0) then raise exception 'Release not exact once';end if;
 begin perform public.execute_lending_command('order.release',payload,gen_random_uuid());raise exception 'Repeated release allowed';exception when serialization_failure then null;end;
 if (select count(*) from public.inventory_events where order_id=b and kind='Release')<>1 then raise exception 'Duplicate release ledger';end if;
 if (select status from public.product_orders where id=b)<>'Completed' then raise exception 'Fulfillment not completed';end if;
 if jsonb_array_length(public.lending_workspace()->'inventory')<1 then raise exception 'Staff inventory missing';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$ begin
 if jsonb_array_length(public.lending_workspace()->'inventory')<>0 or jsonb_array_length(public.lending_workspace()->'inventoryEvents')<>0 then raise exception 'Customer workspace leaked stock ledger';end if;
end $$;
rollback;
