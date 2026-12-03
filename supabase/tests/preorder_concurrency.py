"""Run only against disposable local container lendflow-preorder-test.
After all migrations: python3 supabase/tests/preorder_concurrency.py
Fixtures commit across sessions and disappear when the disposable container stops.
"""
import json
import subprocess
import time

CONTAINER = 'lendflow-preorder-test'
def sql(statement):
    return subprocess.run(['docker','exec','-i',CONTAINER,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-At'], input=statement,text=True,capture_output=True)
def checked(statement):
    r=sql(statement)
    assert r.returncode==0,r.stderr
    return r.stdout.strip()
checked("""
insert into auth.users(id) values('96000000-0000-4000-8000-000000000001');
insert into private.staff_members(user_id,role) values('96000000-0000-4000-8000-000000000001','owner');
insert into public.customers(id,first_name,last_name,account_status) values('pre-race-a','Synthetic','A','Active'),('pre-race-b','Synthetic','B','Active');
insert into public.brands(id,name) values('pre-race-brand','Pre race brand');
insert into public.categories(id,name) values('pre-race-category','Pre race category');
insert into public.products(id,code,name,brand_id,category_id,price,allow_preorder) values('pre-race-product','PRE-RACE','Pre race product','pre-race-brand','pre-race-category',100,true);
insert into public.inventory_balances(product_id) values('pre-race-product');
insert into public.product_orders(id,customer_id,product_id,product_code,product_name,unit_price,quantity,total,preorder_consent,status,confirmed_at) values
 ('pre-race-a','pre-race-a','pre-race-product','PRE-RACE','Pre race product',100,3,300,true,'AwaitingStock','2026-12-01T00:00:00Z'),
 ('pre-race-b','pre-race-b','pre-race-product','PRE-RACE','Pre race product',100,2,200,true,'AwaitingStock','2026-12-02T00:00:00Z');
""")
claims=json.dumps({'sub':'96000000-0000-4000-8000-000000000001','role':'authenticated'})
def command(action,payload,pause=0,key='gen_random_uuid()'):
    return f"""begin;set local statement_timeout='10s';set local role authenticated;
    select set_config('request.jwt.claims','{claims}',true);
    select public.execute_lending_command('{action}','{json.dumps(payload)}',{key});
    select pg_sleep({pause});commit;"""
def start(statement):
    p=subprocess.Popen(['docker','exec','-i',CONTAINER,'psql','-U','postgres','-v','ON_ERROR_STOP=1'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    p.stdin.write(statement);p.stdin.close();p.stdin=None
    return p
receipt={'productId':'pre-race-product','quantity':5,'version':1,'remarks':'Race receipt'}
first=start(command('inventory.receive',receipt,2));time.sleep(.4)
second=sql(command('inventory.receive',receipt))
out,err=first.communicate(timeout=15)
assert first.returncode==0,err
assert second.returncode!=0 and 'Inventory changed' in second.stderr,second.stderr
assert checked("select on_hand||','||reserved from public.inventory_balances where product_id='pre-race-product';")=='5,5'
assert checked("select count(*) from public.inventory_events where product_id='pre-race-product' and kind='Receipt';")=='1'
# Hold receipt allocation locks while a cancellation attempts its reviewed version.
version=int(checked("select version from public.inventory_balances where product_id='pre-race-product';"))
order_version=int(checked("select version from public.product_orders where id='pre-race-a';"))
first=start(command('inventory.receive',{'productId':'pre-race-product','quantity':1,'version':version,'remarks':'Receipt versus cancellation'},2));time.sleep(.4)
second=sql(command('order.cancel',{'id':'pre-race-a','version':order_version,'remarks':'Race cancellation'}))
out,err=first.communicate(timeout=15)
assert first.returncode==0,err
assert second.returncode==0,second.stderr
assert checked("select on_hand||','||reserved from public.inventory_balances where product_id='pre-race-product';")=='6,2'
assert checked("select coalesce(sum(allocated_quantity),0) from public.product_orders where product_id='pre-race-product';")=='2'
print('Competing receipts posted once; receipt/cancellation serialized without deadlock; reservations reconcile to confirmed demand.')
