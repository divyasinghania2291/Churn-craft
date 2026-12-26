do $$ begin
if exists(select from information_schema.columns where table_schema='coldfront_private' and table_name='products' and column_name='cents') then
 alter table coldfront_private.products rename column cents to price;
 alter table coldfront_private.products drop constraint products_cents_check;
 alter table coldfront_private.products alter column price type numeric(6,2) using price::numeric/100;
 alter table coldfront_private.products add constraint products_price_check check(price between 0.01 and 9999.99);
end if;
end $$;
comment on column coldfront_private.products.art is 'Cone image index 0 through 5, matching public/c0.webp through public/c5.webp';
