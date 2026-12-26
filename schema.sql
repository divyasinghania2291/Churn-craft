create schema if not exists coldfront_private;
revoke all on schema coldfront_private from public, anon, authenticated;
create table if not exists coldfront_private.users (
 id uuid primary key default gen_random_uuid(),
 email text unique not null,
 password_hash text not null,
 created_at timestamptz not null default now()
);
create table if not exists coldfront_private.sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references coldfront_private.users(id) on delete cascade,
 expires_at timestamptz not null default now()+interval '7 days'
);
alter table coldfront_private.users enable row level security;
alter table coldfront_private.sessions enable row level security;
do $$ begin
if to_regclass('public.coldfront') is not null then
 lock table public.coldfront in access exclusive mode;
 if exists(select from public.coldfront) then raise exception 'Existing submissions require review'; end if;
 drop table public.coldfront;
end if;
end $$;
alter table coldfront_private.users add column if not exists role text not null default 'user' check(role in ('user','staff','admin'));
create table if not exists coldfront_private.products(
 id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 1 and 80),
 description text not null check(length(description)<=240), price numeric(6,2) not null check(price between 0.01 and 9999.99),
 art int not null check(art between 0 and 5), active boolean not null default true, created_at timestamptz default now());
do $$ begin
if exists(select from information_schema.columns where table_schema='coldfront_private' and table_name='products' and column_name='cents') then
 alter table coldfront_private.products rename column cents to price;
 alter table coldfront_private.products drop constraint products_cents_check;
 alter table coldfront_private.products alter column price type numeric(6,2) using price::numeric/100;
 alter table coldfront_private.products add constraint products_price_check check(price between 0.01 and 9999.99);
end if;
end $$;
comment on column coldfront_private.products.art is 'Cone image index 0 through 5, matching public/c0.webp through public/c5.webp';
insert into coldfront_private.products(name,description,price,art)
select n,d,4.79,a from (values ('Heatwave','Black Cherry Ripple',0),('Golden Hour','Salted Caramel & Honeycomb',1),('Monsoon','Matcha & White Chocolate',2),('Sunbreak','Passionfruit & Yuzu Sorbet',3),('Thunderstorm','Ube & Blackberry',4),('Whiteout','Toasted Coconut & Vanilla',5)) as seed(n,d,a)
where not exists(select from coldfront_private.products);
create table if not exists coldfront_private.dining_tables(id int primary key,seats int not null check(seats>0));
insert into coldfront_private.dining_tables values(1,2),(2,2),(3,4),(4,4),(5,6),(6,6) on conflict do nothing;
create table if not exists coldfront_private.reservations(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references coldfront_private.users,
 table_id int not null references coldfront_private.dining_tables, starts_at timestamptz not null,
 guests int not null check(guests between 1 and 6), created_at timestamptz default now(),
 unique(table_id,starts_at),unique(user_id,starts_at));
create table if not exists coldfront_private.orders(
 id uuid primary key default gen_random_uuid(), reservation_id uuid unique not null references coldfront_private.reservations,
 created_at timestamptz not null default now(),completed_at timestamptz,paid_at timestamptz,
 completed_by uuid references coldfront_private.users,paid_by uuid references coldfront_private.users);
create table if not exists coldfront_private.order_items(
 order_id uuid references coldfront_private.orders, product_id uuid references coldfront_private.products,
 name text not null, cents int not null, quantity int not null check(quantity between 1 and 20), primary key(order_id,product_id));
alter table coldfront_private.products enable row level security;
alter table coldfront_private.dining_tables enable row level security;
alter table coldfront_private.reservations enable row level security;
alter table coldfront_private.orders enable row level security;
alter table coldfront_private.order_items enable row level security;
create index if not exists order_product_idx on coldfront_private.order_items(product_id);
alter table coldfront_private.dining_tables add column if not exists qr_token uuid not null default gen_random_uuid() unique;
alter table coldfront_private.orders
 alter column reservation_id drop not null,
 add column if not exists channel text not null default 'reservation' check(channel in ('reservation','table','takeaway','delivery')),
 add column if not exists table_id int references coldfront_private.dining_tables,
 add column if not exists customer_id uuid references coldfront_private.users,
 add column if not exists customer_name text,
 add column if not exists phone text,
 add column if not exists address text,
 add column if not exists payment_method text not null default 'COD' check(payment_method='COD'),
 add column if not exists status text not null default 'Pending' check(status in ('Pending','Accepted','Preparing','Ready','Out for delivery','Completed','Cancelled')),
 add column if not exists status_by uuid references coldfront_private.users,
 add column if not exists updated_at timestamptz default now(),
 add column if not exists request_id uuid unique;
update coldfront_private.orders set status='Completed' where completed_at is not null and status='Pending';
create index if not exists orders_customer_idx on coldfront_private.orders(customer_id);
create index if not exists orders_table_idx on coldfront_private.orders(table_id);
