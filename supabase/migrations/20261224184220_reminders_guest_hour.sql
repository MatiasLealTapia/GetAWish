begin;
update wish_private.access set token_hash=null, expires_at=null where singleton;
alter table wish_private.book add column reminders jsonb not null default '{"phone":"","buttons":[]}';

alter function wish_private.apply_action(text,jsonb,boolean) rename to apply_book_action;
create function wish_private.apply_action(op text,payload jsonb,guest boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 result jsonb;
 settings jsonb;
 item jsonb;
begin
 if op='reminders' then
  if guest or not exists(select from wish_private.book where creator=auth.uid()) then
   raise exception 'Acceso denegado';
  end if;
  if jsonb_typeof(payload->'buttons') is distinct from 'array' or
     jsonb_typeof(payload->'phone') is distinct from 'string' then raise exception 'Datos incompletos'; end if;
  if payload->>'phone' !~ '^[1-9][0-9]{6,14}$' and
     (payload->>'phone'<>'' or jsonb_array_length(payload->'buttons')>0) then
   raise exception 'Revisa el número de WhatsApp';
  end if;
  for item in select value from jsonb_array_elements(payload->'buttons') loop
   if jsonb_typeof(item->'label') is distinct from 'string' or jsonb_typeof(item->'text') is distinct from 'string'
    or length(trim(item->>'label')) not between 1 and 48 or length(trim(item->>'text')) not between 1 and 1000
    or (coalesce(item->>'ticket','')<>'' and not exists(
      select from wish_private.book b,jsonb_array_elements(b.tickets) t where t->>'id'=item->>'ticket'
    )) then raise exception 'Revisa el botón y su mensaje'; end if;
  end loop;
  update wish_private.book set reminders=jsonb_build_object('phone',payload->>'phone','buttons',payload->'buttons') where creator=auth.uid();
  op:='read'; payload:='{}';
 end if;
 result:=wish_private.apply_book_action(op,payload,guest);
 select reminders into settings from wish_private.book where singleton;
 if not (result->>'admin')::boolean then
  settings:=jsonb_set(settings,'{buttons}',(select coalesce(jsonb_agg(button order by pos),'[]')
    from jsonb_array_elements(settings->'buttons') with ordinality x(button,pos)
    where coalesce(button->>'ticket','')='' or exists(
      select from jsonb_array_elements(result->'claims') claim where claim->>'idTicket'=button->>'ticket')));
 end if;
 return result||jsonb_build_object('reminders',settings);
end $$;
revoke all on function wish_private.apply_action(text,jsonb,boolean) from public,anon,authenticated;
create or replace function public.open_gift(code text) returns jsonb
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
 expires_at=clock_timestamp()+interval '1 hour',failures=0,blocked_until=null where singleton;
 return jsonb_build_object('token',token);
end $$;


commit;
