begin;
alter table wish_private.book alter column recipient drop not null;
create table wish_private.access (
 singleton boolean primary key default true check(singleton) references wish_private.book(singleton) on delete cascade,
 pin_hash text not null, failures int not null default 0, blocked_until timestamptz,
 token_hash bytea, expires_at timestamptz
);
alter table wish_private.access enable row level security;
revoke all on wish_private.access from public,anon,authenticated;

-- Preserve the original transaction and permissions for both access paths.
create function wish_private.apply_action(op text,payload jsonb,guest boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 b wish_private.book;
 actor uuid:=auth.uid();
 owner_mode boolean;
 tid text:=payload->>'id';
 t jsonb;
 c jsonb;
 day_local date:=(now() at time zone 'America/Santiago')::date;
 used_count integer;
 visible jsonb;
begin
 select * into b from wish_private.book where guest or actor in (creator,recipient) for update;
 if not found then raise exception 'Esta cuenta no tiene una cuponera asignada.'; end if;
 owner_mode:=not guest and actor=b.creator;
 if payload is null or jsonb_typeof(payload)<>'object' or length(payload::text)>8000 then raise exception 'Datos inválidos'; end if;
 select value into t from jsonb_array_elements(b.tickets) where value->>'id'=tid;
 select value into c from jsonb_array_elements(b.claims) where value->>'id'=tid;
 if op='profile' and owner_mode then
 b.greeting:=left(payload->>'name',40);
 b.letter:=left(payload->>'letter',600);
 elsif op='save' and owner_mode then
 if tid is null or tid::uuid is null or coalesce(trim(payload->>'title'),'')='' or
 coalesce((payload->>'limit')::int,-1) not between 0 and 999 then raise exception 'Revisa los datos del ticket'; end if;
 t:=jsonb_build_object('id',tid,'title',payload->>'title','body',payload->>'body',
 'category',payload->>'category','limit',(payload->>'limit')::int,
 'unlock',coalesce(nullif(payload->>'unlock','')::date::text,''),
 'secret',coalesce((payload->>'secret')::boolean,false),'active',coalesce((payload->>'active')::boolean,false));
 b.tickets:=jsonb_build_array(t)||(select coalesce(jsonb_agg(value),'[]') from jsonb_array_elements(b.tickets) where value->>'id'<>tid);
 elsif op='redeem' and not owner_mode then
 select count(*) into used_count from jsonb_array_elements(b.claims) where value->>'idTicket'=tid;
 if t is null or not (t->>'active')::boolean or nullif(t->>'unlock','')::date>day_local
 or ((t->>'limit')::int>0 and used_count>=(t->>'limit')::int)
 or nullif(payload->>'date','')::date<day_local then raise exception 'Revisa la fecha y la disponibilidad.'; end if;
 b.claims:=jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'idTicket',tid,
 'title',t->>'title','body',t->>'body','date',coalesce(payload->>'date',''),'note',left(coalesce(payload->>'note',''),400),
 'status','Pendiente','created',day_local,'memory',''))||b.claims;
 elsif (op='status' and owner_mode and (c->>'status',payload->>'status') in (('Pendiente','Confirmado'),('Confirmado','Entregado')))
 or (op='memory' and c->>'status'='Entregado') then
 c:=c||case when op='status' then jsonb_build_object('status',payload->>'status') else jsonb_build_object('memory',left(payload->>'memory',800)) end;
 select jsonb_agg(case when value->>'id'=tid then c else value end order by ord) into b.claims from jsonb_array_elements(b.claims) with ordinality x(value,ord);
 elsif op is distinct from 'read' then raise exception 'Acción no permitida'; end if;
 if op<>'read' then
 update wish_private.book set greeting=b.greeting,letter=b.letter,tickets=b.tickets,claims=b.claims where singleton;
 end if;
 select coalesce(jsonb_agg(case when not owner_mode and ((value->>'secret')::boolean or nullif(value->>'unlock','')::date>day_local)
 then value||'{"title":"Regalo secreto","body":"","category":"Especial"}'::jsonb else value end order by ord),'[]') into visible
 from jsonb_array_elements(b.tickets) with ordinality x(value,ord) where owner_mode or (value->>'active')::boolean;
 return jsonb_build_object('admin',owner_mode,'name',b.greeting,'letter',b.letter,'tickets',visible,'claims',b.claims);
end $$;

revoke all on function wish_private.apply_action(text,jsonb,boolean) from public,anon,authenticated;

create or replace function public.wish(op text,payload jsonb) returns jsonb
language sql security definer set search_path='' as $$
 select wish_private.apply_action(op,payload,false)
$$;

create function public.set_gift_pin(code text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not exists (select from wish_private.book where creator=auth.uid()) then
  raise exception 'Acceso denegado';
 end if;
 if code is null or code !~ '^[0-9]{6}$' then raise exception 'Usa seis dígitos'; end if;
 insert into wish_private.access(pin_hash) values(extensions.crypt(code,extensions.gen_salt('bf',10)))
 on conflict(singleton) do update set pin_hash=excluded.pin_hash, failures=0,
 blocked_until=null, token_hash=null, expires_at=null;
end $$;

create function public.open_gift(code text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a wish_private.access; token text;
begin
 select * into a from wish_private.access where singleton for update;
 if not found or code is null or code !~ '^[0-9]{6}$' then return '{"error":"invalid"}'; end if;
 if a.blocked_until>clock_timestamp() then return '{"error":"blocked"}'; end if;
 -- Return errors as data so the failure counter commits.
 if extensions.crypt(code,a.pin_hash)<>a.pin_hash then
  update wish_private.access set failures=(failures+1)%5,
   blocked_until=case when failures=4 then clock_timestamp()+interval '15 minutes' end
   where singleton;
  return jsonb_build_object('error',case when a.failures=4 then 'blocked' else 'invalid' end);
 end if;
 token:=encode(extensions.gen_random_bytes(32),'hex');
 update wish_private.access set token_hash=extensions.digest(token,'sha256'),
 expires_at=clock_timestamp()+interval '30 days',failures=0,blocked_until=null where singleton;
 return jsonb_build_object('token',token);
end $$;

create function public.guest_wish(token text,op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform 1 from wish_private.access where token_hash=extensions.digest(token,'sha256')
 and expires_at>clock_timestamp() for update;
 if not found then return '{"error":"expired"}'; end if;
 if op='logout' then
  update wish_private.access set token_hash=null,expires_at=null where singleton;
  return '{}';
 end if;
 if op not in ('read','redeem','memory') then raise exception 'Acceso denegado'; end if;
 return wish_private.apply_action(op,payload,true);
end $$;
revoke all on function public.set_gift_pin(text), public.open_gift(text), public.guest_wish(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.set_gift_pin(text) to authenticated;
grant execute on function public.open_gift(text),public.guest_wish(text,text,jsonb) to anon,authenticated;
commit;
