-- RLS on with no policies: only the backend's service role key can reach data.
alter table users enable row level security;
alter table products enable row level security;
alter table group_orders enable row level security;
alter table order_participants enable row level security;
revoke execute on function join_group from public, anon, authenticated;
