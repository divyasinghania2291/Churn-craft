create index if not exists sessions_user_idx on coldfront_private.sessions(user_id);
create or replace function public.coldfront_api(op text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; actor uuid; access_role text; slot timestamptz; party int; ticket uuid; num int;
begin
 if encode(sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-coldfront-key','UTF8')),'hex') is distinct from 'SERVER_KEY_SHA256' then
   raise insufficient_privilege;
 end if;
 if op in ('create_user','set_role') then perform pg_advisory_xact_lock(72641823);end if;
 if op in ('create_user','set_role','checkout','users','tables','status','dashboard','reserve','order','complete','pay','product','remove') then
 select u.id,u.role into actor,access_role from coldfront_private.users u join coldfront_private.sessions s on s.user_id=u.id where s.id=(payload->>'sid')::uuid and s.expires_at>now();
 if actor is null then raise insufficient_privilege; end if;
 end if;
 case op
 when 'register' then
 insert into coldfront_private.users(email,password_hash) values(payload->>'email',payload->>'hash') on conflict(email) do nothing returning jsonb_build_object('id',id) into result;
 when 'login' then
 select jsonb_build_object('id',id,'password_hash',password_hash) into result from coldfront_private.users where email=payload->>'email';
 when 'start' then
 insert into coldfront_private.sessions(user_id) values((payload->>'id')::uuid) returning jsonb_build_object('sid',id,'expires_at',expires_at) into result;
 when 'read' then
 select jsonb_build_object('id',u.id,'role',u.role,'email',u.email,'sid',s.id,'expires_at',s.expires_at) into result from coldfront_private.users u join coldfront_private.sessions s on s.user_id=u.id where u.id=(payload->>'sub')::uuid and s.id=(payload->>'jti')::uuid and s.expires_at>now();
 when 'logout' then
 delete from coldfront_private.sessions where id=(payload->>'sid')::uuid;
 when 'menu' then
 select jsonb_build_object('products',coalesce(jsonb_agg(p order by p.created_at,p.art),'[]')) into result from coldfront_private.products p where active;
 when 'create_user','set_role' then
 if access_role is distinct from 'admin' then raise insufficient_privilege;end if;
 if coalesce(payload->>'role','') not in ('user','staff','admin') then raise invalid_parameter_value; end if;
 if op='create_user' then
   insert into coldfront_private.users(email,password_hash,role)
   values(lower(trim(payload->>'email')),payload->>'hash',payload->>'role')
   on conflict(email) do nothing returning jsonb_build_object('id',id,'email',email,'joined',created_at,'role',role) into result;
   if result is null then return jsonb_build_object('error','This email is already registered.');end if;
 else
   if actor=(payload->>'id')::uuid then return jsonb_build_object('error','You cannot change your own role.');end if;
   update coldfront_private.users set role=payload->>'role'
   where id=(payload->>'id')::uuid and role=payload->>'previous' and role<>payload->>'role'
   returning jsonb_build_object('id',id,'email',email,'joined',created_at,'role',role) into result;
   if result is not null then delete from coldfront_private.sessions where user_id=(payload->>'id')::uuid;end if;
 end if;
 when 'users' then
 if access_role is distinct from 'admin' then raise insufficient_privilege;end if;
 select jsonb_build_object('users',coalesce(jsonb_agg(jsonb_build_object('id',id,'self',id=actor,'email',email,'role',role,'joined',created_at) order by created_at desc),'[]')) into result from coldfront_private.users;
 when 'tables' then
 if access_role is distinct from 'admin' then raise insufficient_privilege;end if;
 select jsonb_build_object('tables',jsonb_agg(jsonb_build_object('table',id,'token',qr_token,'seats',seats) order by id)) into result from coldfront_private.dining_tables;
 when 'lookup' then
 select jsonb_build_object('table',id) into result from coldfront_private.dining_tables where qr_token=(payload->>'token')::uuid;
 when 'status' then
 if access_role not in ('staff','admin') then raise insufficient_privilege;end if;
 update coldfront_private.orders set status=payload->>'status',updated_at=now(),status_by=actor,
 completed_at=case when payload->>'status'='Completed' then coalesce(completed_at,now()) end,
 completed_by=case when payload->>'status'='Completed' then coalesce(completed_by,actor) end
 where id=(payload->>'id')::uuid and (channel='delivery' or payload->>'status'<>'Out for delivery')
 and (paid_at is null or payload->>'status'<>'Cancelled')
 and status=payload->>'previous' returning jsonb_build_object('id',id) into result;
 when 'dashboard' then
 select jsonb_build_object('role',access_role,'bookings',coalesce(jsonb_agg(jsonb_build_object(
 'id',coalesce(r.id,o.id),'table',coalesce(r.table_id,o.table_id),'channel',coalesce(o.channel,'reservation'),'status',o.status,'placed',o.created_at,'name',o.customer_name,'phone',o.phone,'address',o.address,'guests',r.guests,'time',r.starts_at,'order',o.id,'completed',o.completed_at,'paid',o.paid_at,
 'items',(select jsonb_agg(jsonb_build_object('name',i.name,'quantity',i.quantity,'cents',i.cents)) from coldfront_private.order_items i where i.order_id=o.id)
 ) order by coalesce(o.created_at,r.starts_at) desc),'[]')) into result
 from coldfront_private.reservations r full join coldfront_private.orders o on o.reservation_id=r.id
 where r.user_id=actor or o.customer_id=actor or access_role in ('staff','admin');
 when 'product' then
 if access_role is distinct from 'admin' then raise insufficient_privilege; end if;
 if payload->>'id' is null then
 insert into coldfront_private.products(name,description,price,art) values(trim(payload->>'name'),payload->>'description',(payload->>'price')::numeric,(payload->>'art')::int) returning jsonb_build_object('id',id) into result;
 else
 update coldfront_private.products set name=trim(payload->>'name'),description=payload->>'description',price=(payload->>'price')::numeric,art=(payload->>'art')::int where id=(payload->>'id')::uuid and active returning jsonb_build_object('id',id) into result;
 end if;
 when 'remove' then
 if access_role is distinct from 'admin' then raise insufficient_privilege; end if;
 update coldfront_private.products set active=false where id=(payload->>'id')::uuid and active returning jsonb_build_object('id',id) into result;
 when 'reserve' then
 slot:=(payload->>'time')::timestamptz;
 party:=(payload->>'guests')::int;
 if slot<=now() or slot>now()+interval '90 days' or slot<>date_trunc('hour',slot) or extract(hour from slot at time zone 'UTC') not between 12 and 20 then return jsonb_build_object('error','Choose a future service hour within 90 days.'); end if;
 perform pg_advisory_xact_lock(extract(epoch from slot)::bigint);
 insert into coldfront_private.reservations(user_id,table_id,starts_at,guests)
 select actor,t.id,slot,party from coldfront_private.dining_tables t where seats>=party and not exists(select from coldfront_private.reservations r where r.starts_at=slot and r.table_id=t.id) order by seats,t.id limit 1 on conflict do nothing returning jsonb_build_object('id',id,'table',table_id) into result;
 if result is null then return jsonb_build_object('error','Already booked or no tables available. Try another hour.');end if;
 when 'checkout','guest','order' then
 if op='guest' then
 insert into coldfront_private.orders(channel,table_id,request_id)
 select 'table',id,(payload->>'request')::uuid from coldfront_private.dining_tables where qr_token=(payload->>'token')::uuid on conflict do nothing returning id into ticket;
 elsif op='checkout' then
 if coalesce(payload->>'channel','') not in ('delivery','takeaway') or length(trim(coalesce(payload->>'name',''))) not between 1 and 80 or coalesce(payload->>'phone','') !~ '^[0-9]{10}$' or (payload->>'channel'='delivery' and length(trim(coalesce(payload->>'address',''))) not between 8 and 400) then raise invalid_parameter_value;end if;
 insert into coldfront_private.orders(channel,customer_id,customer_name,phone,address,request_id)
 values(payload->>'channel',actor,trim(payload->>'name'),payload->>'phone',case when payload->>'channel'='delivery' then trim(payload->>'address') end,(payload->>'request')::uuid) on conflict do nothing returning id into ticket;
 else
 insert into coldfront_private.orders(reservation_id) select id from coldfront_private.reservations where id=(payload->>'id')::uuid and user_id=actor and starts_at+interval '1 hour'>now() on conflict do nothing returning id into ticket;
 end if;
 if ticket is null then return jsonb_build_object('error','Invalid table, expired reservation or duplicate order.');end if;
 insert into coldfront_private.order_items(order_id,product_id,name,cents,quantity)
 select ticket,p.id,p.name,(p.price*100)::int,(item->>'quantity')::int from jsonb_array_elements(payload->'items') item join coldfront_private.products p on p.id=(item->>'id')::uuid and p.active and (p.price*100)::int=(item->>'cents')::int;
 get diagnostics num=row_count;
 if num=0 or num<>jsonb_array_length(payload->'items') then raise invalid_parameter_value;end if;
 result:=jsonb_build_object('id',ticket);
 when 'complete','pay' then
 if access_role not in ('admin','staff') then raise insufficient_privilege;end if;
 if op='complete' then
 update coldfront_private.orders set status='Completed',completed_at=now(),completed_by=actor where id=(payload->>'id')::uuid and completed_at is null returning jsonb_build_object('id',id) into result;
 else
 update coldfront_private.orders set paid_at=now(),paid_by=actor where id=(payload->>'id')::uuid and paid_at is null and status<>'Cancelled' returning jsonb_build_object('id',id) into result;
 end if;
 else raise invalid_parameter_value;
 end case;
 return coalesce(result,'{}'::jsonb);
end $$;
revoke all on function public.coldfront_api(text,jsonb) from public,authenticated,anon;
grant execute on function public.coldfront_api(text,jsonb) to anon;
