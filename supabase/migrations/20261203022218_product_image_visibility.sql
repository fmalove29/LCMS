-- Qualify the outer object name; products also has a name column.
alter policy product_images_customer_read on storage.objects
using (bucket_id='product-images' and exists(select 1 from public.products p where p.image_path=storage.objects.name));
