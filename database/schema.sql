create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  password_hash text not null,
  role text not null check (role in ('shopkeeper','wholesaler','admin')),
  area text not null
);
create table products (
  id uuid primary key default gen_random_uuid(),
  wholesaler_id uuid not null references users,
  name text not null,
  unit text not null,
  retail_price numeric(10,2) not null check (retail_price > 0),
  group_price numeric(10,2) not null check (group_price > 0 and group_price < retail_price)
);
create table group_orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products,
  target_qty int not null check (target_qty > 0),
  joined_qty int not null default 0 check (joined_qty <= target_qty),
  deadline timestamptz not null
);
create table order_participants (
  group_id uuid references group_orders,
  user_id uuid references users,
  qty int not null check (qty > 0),
  primary key (group_id, user_id)
);
-- Row lock stops two shops from taking the same remaining units
create function join_group(p_group uuid, p_user uuid, p_qty int) returns void
language plpgsql as $$
declare g group_orders;
begin
  select * into g from group_orders where id = p_group for update;
  if not found or g.deadline < now() then raise exception 'This group is closed'; end if;
  if p_qty < 1 or g.joined_qty + p_qty > g.target_qty then
    raise exception 'Only % units are left', g.target_qty - g.joined_qty;
  end if;
  insert into order_participants values (p_group, p_user, p_qty)
    on conflict (group_id, user_id) do update set qty = order_participants.qty + p_qty;
  update group_orders set joined_qty = joined_qty + p_qty where id = p_group;
end $$;
