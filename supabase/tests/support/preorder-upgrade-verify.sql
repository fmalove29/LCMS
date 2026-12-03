do $$begin
 if not exists(select 1 from public.product_orders where id='upgrade-order' and status='Confirmed' and allocated_quantity=3 and not preorder_consent and confirmed_at is not null and version=1 and unit_price=50000 and total=150000) then raise exception 'Legacy confirmed order changed';end if;
 if not exists(select 1 from public.inventory_balances where product_id='upgrade-product' and on_hand=10 and reserved=3) then raise exception 'Upgrade changed physical stock';end if;
 if (select allow_preorder from public.products where id='upgrade-product') then raise exception 'Upgrade opted in existing products';end if;
end$$;
