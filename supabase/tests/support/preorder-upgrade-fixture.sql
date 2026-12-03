-- Run on previous schema before the pre-order migration, only in a disposable local DB.
insert into public.customers(id,first_name,last_name) values('upgrade-customer','Synthetic','Upgrade');
insert into public.brands(id,name) values('upgrade-brand','Upgrade brand');
insert into public.categories(id,name) values('upgrade-category','Upgrade category');
insert into public.products(id,code,name,brand_id,category_id,price) values('upgrade-product','UPGRADE','Upgrade product','upgrade-brand','upgrade-category',50000);
insert into public.inventory_balances(product_id,on_hand,reserved) values('upgrade-product',10,3);
insert into public.product_orders(id,customer_id,product_id,product_code,product_name,unit_price,quantity,total,status) values('upgrade-order','upgrade-customer','upgrade-product','UPGRADE','Upgrade product',50000,3,150000,'Confirmed');
