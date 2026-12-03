-- Catalog integration and RLS checks use synthetic rows and always roll back.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data) values
 ('91000000-0000-4000-8000-000000000001','authenticated','authenticated','catalog-owner@integration.invalid','{}'),
 ('91000000-0000-4000-8000-000000000002','authenticated','authenticated','catalog-staff@integration.invalid','{}'),
 ('91000000-0000-4000-8000-000000000003','authenticated','authenticated','catalog-customer@integration.invalid','{"role":"owner"}');
insert into private.staff_members(user_id,role) values
 ('91000000-0000-4000-8000-000000000001','owner'),
 ('91000000-0000-4000-8000-000000000002','staff');
select set_config('request.jwt.claims','{"sub":"91000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$
declare b text; c text; p text; k uuid := gen_random_uuid(); payload jsonb; result jsonb; rejected boolean; product jsonb;
begin
 b:=(public.execute_lending_command('brand.save','{"name":"Integration Brand","description":"Synthetic brand","active":true}',gen_random_uuid()))->>'id';
 c:=(public.execute_lending_command('category.save','{"name":"Integration Category","active":true}',gen_random_uuid()))->>'id';
 payload:=jsonb_build_object('code','test-01','name','Integration Product','brandId',b,'categoryId',c,'price',12345,'active',true,'description','Synthetic product');
 result:=public.execute_lending_command('product.save',payload,k);p:=result->>'id';
 if public.execute_lending_command('product.save',payload,k)<>result or (select version from public.products where id=p)<>1 then raise exception 'Catalog idempotency failed';end if;
 if (select code from public.products where id=p)<>'TEST-01' or (select price from public.products where id=p)<>12345 then raise exception 'Product code normalization or centavo amount failed';end if;
 rejected:=false;
 begin perform public.execute_lending_command('product.save',payload||'{"name":"Changed"}',k);exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Request UUID accepted changed payload';end if;
 rejected:=false;
 begin perform public.execute_lending_command('brand.save','{"name":"integration brand"}',gen_random_uuid());exception when unique_violation then rejected:=true;end;
 if not rejected then raise exception 'Duplicate brand name accepted';end if;
 rejected:=false;
 begin perform public.execute_lending_command('category.save','{"name":"integration category"}',gen_random_uuid());exception when unique_violation then rejected:=true;end;
 if not rejected then raise exception 'Duplicate category name accepted';end if;
 rejected:=false;
 begin perform public.execute_lending_command('product.save',payload,gen_random_uuid());exception when unique_violation then rejected:=true;end;
 if not rejected then raise exception 'Duplicate product code accepted';end if;
 rejected:=false;
 begin perform public.execute_lending_command('product.save',payload||'{"code":"PRICE-TEST","price":123.45}',gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Fractional centavos accepted';end if;
 rejected:=false;
 begin perform public.execute_lending_command('product.save',payload||'{"code":"FK-TEST","brandId":"missing"}',gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Missing brand accepted';end if;
 rejected:=false;
 begin perform public.execute_lending_command('brand.save',jsonb_build_object('id',b,'version',1,'name','Integration Brand','active',false),gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Referenced active brand was deactivated';end if;
 rejected:=false;
 begin perform public.execute_lending_command('category.save',jsonb_build_object('id',c,'version',1,'name','Integration Category','active',false),gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Referenced active category was deactivated';end if;
 perform public.execute_lending_command('brand.save',jsonb_build_object('id',b,'version',1,'name','Renamed Integration Brand','active',true),gen_random_uuid());
 select item into product from jsonb_array_elements(public.lending_workspace()->'products') item where item->>'id'=p;
 if product is null or product->>'brand'<>'Renamed Integration Brand' or product->>'category'<>'Integration Category' or (product->>'price')::bigint<>12345 then raise exception 'Workspace catalog join is wrong';end if;
 rejected:=false;
 begin perform public.execute_lending_command('brand.save',jsonb_build_object('id',b,'version',1,'name','Stale update'),gen_random_uuid());exception when serialization_failure then rejected:=true;end;
 if not rejected then raise exception 'Stale brand version was accepted';end if;
 rejected:=false;
 begin perform public.execute_lending_command('product.save',payload||jsonb_build_object('id',p),gen_random_uuid());exception when serialization_failure then rejected:=true;end;
 if not rejected then raise exception 'Missing product version was accepted';end if;
 perform public.execute_lending_command('product.save',payload||jsonb_build_object('id',p,'version',1,'active',false),gen_random_uuid());
 rejected:=false;
 begin perform public.execute_lending_command('product.save',payload||jsonb_build_object('id',p,'version',1),gen_random_uuid());exception when serialization_failure then rejected:=true;end;
 if not rejected then raise exception 'Stale product version was accepted';end if;
 perform public.execute_lending_command('brand.save',jsonb_build_object('id',b,'version',2,'name','Renamed Integration Brand','active',false),gen_random_uuid());
 perform public.execute_lending_command('category.save',jsonb_build_object('id',c,'version',1,'name','Integration Category','active',false),gen_random_uuid());
 rejected:=false;
 begin perform public.execute_lending_command('product.save',payload||jsonb_build_object('id',p,'version',2),gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Active product used inactive references';end if;
 perform set_config('test.catalog_brand',b,true);perform set_config('test.catalog_category',c,true);perform set_config('test.catalog_product',p,true);
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"91000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$ declare rejected boolean;begin
 perform public.execute_lending_command('brand.save',jsonb_build_object('id',current_setting('test.catalog_brand'),'version',3,'name','Renamed Integration Brand','active',true),gen_random_uuid());
 perform public.execute_lending_command('category.save',jsonb_build_object('id',current_setting('test.catalog_category'),'version',2,'name','Integration Category','active',true),gen_random_uuid());
 perform public.execute_lending_command('product.save',jsonb_build_object('id',current_setting('test.catalog_product'),'version',2,'name','Staff Updated Product','code','TEST-01','brandId',current_setting('test.catalog_brand'),'categoryId',current_setting('test.catalog_category'),'price',54321,'active',true),gen_random_uuid());
 if (select price from public.products where id=current_setting('test.catalog_product'))<>54321 then raise exception 'Staff update did not commit';end if;
 rejected:=false;
 begin insert into public.brands(name) values('Direct write');exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Direct client brand write accepted';end if;
 rejected:=false;
 begin update public.products set price=1 where id=current_setting('test.catalog_product');exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Direct client product update accepted';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"91000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
do $$ declare rejected boolean:=false; s jsonb;begin
 if (select count(*) from public.brands)<>0 or (select count(*) from public.categories)<>0 or (select count(*) from public.products)<>0 then raise exception 'Customer read internal catalog records';end if;
 s:=public.lending_workspace();
 if s->'brands' is distinct from '[]'::jsonb or s->'categories' is distinct from '[]'::jsonb or s->'products' is distinct from '[]'::jsonb then raise exception 'Workspace leaked catalog records';end if;
 begin perform public.execute_lending_command('brand.save','{"name":"Bad Write"}',gen_random_uuid());exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Customer metadata granted catalog write access';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$ declare rejected boolean:=false;begin
 begin perform public.execute_lending_command('category.save','{"name":"Bad Write"}',gen_random_uuid());exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Anonymous catalog write accepted';end if;
end $$;
reset role;
rollback;
