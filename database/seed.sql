-- Demo wholesaler: phone 9800000000, password demo12345 (remove before launch)
with w as (
  insert into users (name, phone, password_hash, role, area)
  values ('Demo Wholesaler','9800000000', crypt('demo12345', gen_salt('bf')),'wholesaler','Kalimati') returning id
), p as (
  insert into products (wholesaler_id, name, unit, retail_price, group_price)
  select id,'Jeera Masino rice','25 kg sack',2600,2350 from w returning id
)
insert into group_orders (product_id, target_qty, deadline) select id, 40, now() + interval '7 days' from p;
