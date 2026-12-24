begin;
create schema if not exists wish_private;
revoke all on schema wish_private from public, anon, authenticated;
create table wish_private.book (
 singleton boolean primary key default true check(singleton),
 creator uuid not null references auth.users(id),
 recipient uuid not null references auth.users(id) check(creator<>recipient),
 greeting text not null default 'Para ti',
 letter text not null default 'Elige un plan cuando quieras. Yo me encargo del resto.',
 tickets jsonb not null default '[]',
 claims jsonb not null default '[]'
);
alter table wish_private.book enable row level security;
revoke all on wish_private.book from public,anon,authenticated;

-- Single private book. Serialize writes so two requests cannot consume the last ticket.
create function public.wish(op text,payload jsonb) returns jsonb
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
 select * into b from wish_private.book where actor in (creator,recipient) for update;
 if not found then raise exception 'Esta cuenta no tiene una cuponera asignada.'; end if;
 owner_mode:=actor=b.creator;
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
revoke all on function public.wish(text,jsonb) from public,anon;
grant execute on function public.wish(text,jsonb) to authenticated;
commit;
