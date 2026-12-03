-- Storage metadata and RLS tests; no physical files are uploaded and every row rolls back.
begin;
do $$ begin
 if not exists(select 1 from storage.buckets where id='product-images' and not public and file_size_limit=5242880 and allowed_mime_types=array['image/jpeg','image/png','image/webp']) then raise exception 'Private image bucket restrictions missing';end if;
end $$;
insert into auth.users(id,aud,role,email,raw_user_meta_data) values
 ('93000000-0000-4000-8000-000000000001','authenticated','authenticated','images-staff@integration.invalid','{}'),
 ('93000000-0000-4000-8000-000000000002','authenticated','authenticated','images-customer@integration.invalid','{"role":"owner"}'),
 ('93000000-0000-4000-8000-000000000003','authenticated','authenticated','images-unlinked@integration.invalid','{}');
insert into private.staff_members(user_id,role) values ('93000000-0000-4000-8000-000000000001','owner');
insert into public.customers(id,auth_user_id,first_name,last_name) values ('CUS-image-test','93000000-0000-4000-8000-000000000002','Synthetic','Image Customer');
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ declare b text; c text; p text; path text:='93000000-0000-4000-8000-000000000001/93000000-0000-4000-8000-000000000010.png'; hidden text:='93000000-0000-4000-8000-000000000001/93000000-0000-4000-8000-000000000011.png'; payload jsonb; k uuid:=gen_random_uuid(); result jsonb; rejected boolean; begin
 insert into storage.objects(bucket_id,name,owner_id,metadata) values('product-images',path,auth.uid()::text,'{"mimetype":"image/png","size":100}'),('product-images',hidden,auth.uid()::text,'{"mimetype":"image/png","size":100}');
 b:=(public.execute_lending_command('brand.save','{"name":"Images Integration Brand"}',gen_random_uuid()))->>'id';
 c:=(public.execute_lending_command('category.save','{"name":"Images Integration Category"}',gen_random_uuid()))->>'id';
 payload:=jsonb_build_object('code','IMAGE-TEST','name','Image Product','brandId',b,'categoryId',c,'price',12345,'imagePath',path);
 result:=public.execute_lending_command('product.save',payload,k);p:=result->>'id';
 if public.execute_lending_command('product.save',payload,k)<>result or not exists(select 1 from public.products where id=p and image_path=path) then raise exception 'Image save or replay failed';end if;
 if not exists(select 1 from jsonb_array_elements(public.lending_workspace()->'products') item where item->>'id'=p and item->>'imagePath'=path) then raise exception 'Workspace image path missing';end if;
 rejected:=false;begin perform public.execute_lending_command('product.save',payload||jsonb_build_object('code','IMAGE-MISSING','imagePath','93000000-0000-4000-8000-000000000001/93000000-0000-4000-8000-000000000099.png'),gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'Unsaved image reference accepted';end if;
 rejected:=false;begin perform public.execute_lending_command('product.save',payload||'{"code":"IMAGE-URL","imagePath":"https://outside.invalid/image.svg"}',gen_random_uuid());exception when invalid_parameter_value then rejected:=true;end;
 if not rejected then raise exception 'External image reference accepted';end if;
 rejected:=false;begin insert into storage.objects(bucket_id,name) values('product-images','93000000-0000-4000-8000-000000000002/93000000-0000-4000-8000-000000000012.png');exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Staff uploaded to another actor folder';end if;
 if exists(select 1 from storage.objects where bucket_id='product-images' and name=path and (metadata->>'size')::integer<>100) then raise exception 'Image metadata changed';end if;
 update storage.objects set metadata='{"mimetype":"image/png","size":1}' where bucket_id='product-images' and name=path;
 if not exists(select 1 from storage.objects where bucket_id='product-images' and name=path and metadata->>'size'='100') then raise exception 'Client overwrote saved image';end if;
 -- Old clients that omit imagePath preserve the existing image.
 perform public.execute_lending_command('product.save',(payload-'imagePath')||jsonb_build_object('id',p,'version',1),gen_random_uuid());
 if (select image_path from public.products where id=p) is distinct from path then raise exception 'Omitted imagePath removed image';end if;
 perform set_config('test.image_product',p,true);perform set_config('test.image_payload',payload::text,true);perform set_config('test.image_path',path,true);
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$ declare rejected boolean:=false;begin
 if (select count(*) from storage.objects where bucket_id='product-images' and name like '93000000-%')<>1 or not exists(select 1 from storage.objects where name=current_setting('test.image_path')) then raise exception 'Customer image reads did not follow active product RLS';end if;
 begin insert into storage.objects(bucket_id,name,owner_id) values('product-images','93000000-0000-4000-8000-000000000002/93000000-0000-4000-8000-000000000012.png',auth.uid()::text);exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Customer metadata allowed upload';end if;
 rejected:=false;begin perform public.execute_lending_command('product.save',current_setting('test.image_payload')::jsonb,gen_random_uuid());exception when insufficient_privilege then rejected:=true;end;
 if not rejected then raise exception 'Customer changed product photo';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ begin
 perform public.execute_lending_command('product.save',current_setting('test.image_payload')::jsonb||jsonb_build_object('id',current_setting('test.image_product'),'version',2,'active',false),gen_random_uuid());
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$ begin
 if exists(select 1 from storage.objects where bucket_id='product-images' and name like '93000000-%') then raise exception 'Customer read inactive/unreferenced image';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ begin
 perform public.execute_lending_command('product.save',current_setting('test.image_payload')::jsonb||jsonb_build_object('id',current_setting('test.image_product'),'version',3,'imagePath',null),gen_random_uuid());
 if (select image_path from public.products where id=current_setting('test.image_product')) is not null then raise exception 'Image removal was not committed';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"93000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
do $$ begin
 if exists(select 1 from storage.objects where bucket_id='product-images' and name like '93000000-%') then raise exception 'Unlinked user read images';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$ begin
 if exists(select 1 from storage.objects where bucket_id='product-images' and name like '93000000-%') then raise exception 'Anonymous image access accepted';end if;
end $$;
reset role;
rollback;
