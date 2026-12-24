begin;
alter table wish_private.book add column categories jsonb not null default '[
 {"id":"cine","name":"Cine","icon":"Cine","color":"#FFDFDA","active":true},
 {"id":"comida","name":"Comida","icon":"Comida","color":"#F8E7BA","active":true},
 {"id":"paseos","name":"Paseos","icon":"Paseos","color":"#D6E9E1","active":true},
 {"id":"especial","name":"Especial","icon":"Estrella","color":"#E8DFF6","active":true}]';
create table wish_private.letters(
 id uuid primary key,
 title text not null check(length(title) between 1 and 100),
 icon text not null check(length(icon) between 1 and 32),
 body text not null check(length(body) between 1 and 10000),
 created timestamptz not null default now(),
 photo text check(length(photo)<=800000 and photo like 'data:image/jpeg;base64,/9j/%')
);
alter table wish_private.letters enable row level security;
revoke all on wish_private.letters from public,anon,authenticated;

-- Fetch only the photo of the opened letter, with the same access checks.
create function public.letter_photo(letter_id uuid, token text) returns text
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from wish_private.book where auth.uid() in (creator,recipient))
 and not exists(select from wish_private.access where token_hash=extensions.digest(token,'sha256') and expires_at>clock_timestamp())
 then raise exception 'Acceso denegado'; end if;
 return (select photo from wish_private.letters where id=letter_id);
end $$;
revoke all on function public.letter_photo(uuid,text) from public,anon,authenticated;
grant execute on function public.letter_photo(uuid,text) to anon,authenticated;

create or replace function wish_private.apply_book_action(op text,payload jsonb,guest boolean) returns jsonb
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
 cats jsonb;
 item jsonb;
 letters jsonb;
begin
 select * into b from wish_private.book where guest or actor in (creator,recipient) for update;
 if not found then raise exception 'Esta cuenta no tiene una cuponera asignada.'; end if;
 owner_mode:=not guest and actor=b.creator;
 if payload is null or jsonb_typeof(payload)<>'object' or length(payload::text)>(case when op='send_letter' then 850000 else 32000 end) then raise exception 'Datos inválidos'; end if;
 select value into t from jsonb_array_elements(b.tickets) where value->>'id'=tid;
 select value into c from jsonb_array_elements(b.claims) where value->>'id'=tid;
 if op='send_letter' and owner_mode then
  insert into wish_private.letters(id,title,icon,body,photo)
  values(tid::uuid,trim(payload->>'title'),payload->>'icon',trim(payload->>'body'),nullif(payload->>'photo',''));
 elsif op='categories' and owner_mode then
  cats:=payload->'categories';
  if payload->'previous' is distinct from b.categories then raise exception 'Actualiza la cuponera antes de editar las categorías'; end if;
  if jsonb_typeof(cats) is distinct from 'array' then raise exception 'Categorías inválidas'; end if;
  for item in select value from jsonb_array_elements(cats) loop
   if coalesce(item->>'id','')='' or coalesce(trim(item->>'name'),'')='' or length(item->>'name')>35
    or lower(trim(item->>'name'))='todas' or jsonb_typeof(item->'active') is distinct from 'boolean'
    or coalesce(item->>'color','') !~ '^#[0-9A-Fa-f]{6}$' or coalesce(length(item->>'icon'),0) not between 1 and 32
    or (select count(*) from jsonb_array_elements(cats) k where k->>'id'=item->>'id' or lower(trim(k->>'name'))=lower(trim(item->>'name')))<>1 then
    raise exception 'Revisa los nombres, iconos y colores de las categorías';
   end if;
  end loop;
  if exists(select from jsonb_array_elements(b.tickets) x where not exists(
   select from jsonb_array_elements(b.categories) oldcat join jsonb_array_elements(cats) newcat on oldcat->>'id'=newcat->>'id'
   where oldcat->>'name'=x->>'category')) then raise exception 'Solo puedes eliminar categorías sin tickets'; end if;
  select coalesce(jsonb_agg(jsonb_set(x,'{category}',newcat->'name') order by pos),'[]') into b.tickets
  from jsonb_array_elements(b.tickets) with ordinality l(x,pos)
  join jsonb_array_elements(b.categories) oldcat on oldcat->>'name'=x->>'category'
  join jsonb_array_elements(cats) newcat on oldcat->>'id'=newcat->>'id';
  b.categories:=cats;
 elsif op='profile' and owner_mode then
 b.greeting:=left(payload->>'name',40);
 b.letter:=left(payload->>'letter',600);
 elsif op='save' and owner_mode then
 if tid is null or tid::uuid is null or coalesce(trim(payload->>'title'),'')='' or
 coalesce((payload->>'limit')::int,-1) not between 0 and 999 then raise exception 'Revisa los datos del ticket'; end if;
 if not exists(select from jsonb_array_elements(b.categories) k where k->>'name'=payload->>'category')
 or coalesce(payload->>'color','') !~ '^(#[0-9A-Fa-f]{6})?$' or length(coalesce(payload->>'icon',''))>32 then raise exception 'Revisa la categoría y el diseño'; end if;
 t:=jsonb_build_object('icon',coalesce(payload->>'icon',''),'color',coalesce(payload->>'color',''),'id',tid,'title',payload->>'title','body',payload->>'body',
 'category',payload->>'category','limit',(payload->>'limit')::int,
 'unlock',coalesce(nullif(payload->>'unlock','')::date::text,''),
 'secret',coalesce((payload->>'secret')::boolean,false),'active',coalesce((payload->>'active')::boolean,false));
 b.tickets:=jsonb_build_array(t)||(select coalesce(jsonb_agg(value),'[]') from jsonb_array_elements(b.tickets) where value->>'id'<>tid);
 elsif op='redeem' and not owner_mode then
 select count(*) into used_count from jsonb_array_elements(b.claims) where value->>'idTicket'=tid;
 if not exists(select from jsonb_array_elements(b.categories) k where k->>'name'=t->>'category' and (k->>'active')::boolean) or t is null or not (t->>'active')::boolean or nullif(t->>'unlock','')::date>day_local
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
 update wish_private.book set categories=b.categories,greeting=b.greeting,letter=b.letter,tickets=b.tickets,claims=b.claims where singleton;
 end if;
 select coalesce(jsonb_agg(case when not owner_mode and ((value->>'secret')::boolean or nullif(value->>'unlock','')::date>day_local)
 then (value-'icon'-'color')||'{"title":"Regalo secreto","body":"","category":"Especial"}'::jsonb else value end order by ord),'[]') into visible
 from jsonb_array_elements(b.tickets) with ordinality x(value,ord) where owner_mode or ((value->>'active')::boolean and exists(select from jsonb_array_elements(b.categories) k where k->>'name'=x.value->>'category' and (k->>'active')::boolean));
 select coalesce(jsonb_agg(value order by pos),'[]') into cats from jsonb_array_elements(b.categories) with ordinality x(value,pos) where owner_mode or (value->>'active')::boolean;
 select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'title',l.title,'icon',l.icon,'body',l.body,'created',l.created,'hasPhoto',l.photo is not null) order by l.created desc),'[]') into letters from wish_private.letters l;
 return jsonb_build_object('categories',cats,'letters',letters,'admin',owner_mode,'name',b.greeting,'letter',b.letter,'tickets',visible,'claims',b.claims);
end $$;
commit;
