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
