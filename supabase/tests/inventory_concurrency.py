"""Two-session reservation race in a disposable LOCAL Docker database.
Usage: python3 supabase/tests/inventory_concurrency.py
Requires migrated container lendflow-inventory-test; destroys no production data.
"""
import json
import subprocess
import time

CONTAINER = 'lendflow-inventory-test'
def sql(statement):
    return subprocess.run(['docker', 'exec', '-i', CONTAINER, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-At'], input=statement, text=True, capture_output=True)

def checked(statement):
    r = sql(statement)
    if r.returncode: raise AssertionError(r.stderr)
    return r.stdout

checked("""
insert into auth.users(id) values('94000000-0000-4000-8000-000000000001');
insert into private.staff_members(user_id,role) values('94000000-0000-4000-8000-000000000001','owner');
insert into public.customers(id,first_name,last_name,account_status) values('race-a','Synthetic','A','Active'),('race-b','Synthetic','B','Active');
insert into public.brands(id,name) values('race-brand','Race brand');
insert into public.categories(id,name) values('race-category','Race category');
insert into public.products(id,code,name,brand_id,category_id,price) values('race-product','RACE','Race product','race-brand','race-category',100);
insert into public.inventory_balances(product_id,on_hand) values('race-product',1);
insert into public.product_orders(id,customer_id,product_id,product_code,product_name,unit_price,quantity,total) values
 ('race-order-a','race-a','race-product','RACE','Race product',100,1,100),('race-order-b','race-b','race-product','RACE','Race product',100,1,100);
""")
claims = json.dumps({'sub':'94000000-0000-4000-8000-000000000001','role':'authenticated'})
def command(order, pause):
    payload = json.dumps({'id':order,'version':1,'remarks':'Synthetic race test'})
    return f"""begin;set local role authenticated;select set_config('request.jwt.claims','{claims}',true);
    select public.execute_lending_command('order.confirm','{payload}',gen_random_uuid());
    select pg_sleep({pause});commit;"""
first = subprocess.Popen(['docker','exec','-i',CONTAINER,'psql','-U','postgres','-v','ON_ERROR_STOP=1'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
first.stdin.write(command('race-order-a',2));first.stdin.close();first.stdin=None
time.sleep(0.4)
second=sql(command('race-order-b',0))
a_out,a_error=first.communicate(timeout=15)
assert first.returncode==0,a_error
assert second.returncode!=0 and 'Not enough available stock' in second.stderr,second.stderr
result=checked("select on_hand||','||reserved from public.inventory_balances where product_id='race-product';")
assert result.strip()=='1,1',result
assert checked("select count(*) from public.product_orders where id like 'race-order-%' and status='Confirmed';").strip()=='1'
print('Two independent sessions competed for one unit: exactly one reservation committed; stock remained 1/1/0.')
