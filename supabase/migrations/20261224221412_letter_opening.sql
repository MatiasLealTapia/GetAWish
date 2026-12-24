begin;
alter table wish_private.letters add column opened_at timestamptz;

-- Keep the original access checks and add first-open times to authorized responses.
alter function wish_private.apply_action(text,jsonb,boolean) rename to apply_before_receipts;
create function wish_private.apply_action(op text,payload jsonb,guest boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 result:=wish_private.apply_before_receipts(op,payload,guest);
 return jsonb_set(result,'{letters}',(
  select coalesce(jsonb_agg(item || jsonb_build_object('openedAt',l.opened_at) order by pos),'[]')
  from jsonb_array_elements(result->'letters') with ordinality rows_(item,pos)
  join wish_private.letters l on l.id=(item->>'id')::uuid
 ));
end $$;
revoke all on function wish_private.apply_action(text,jsonb,boolean) from public,anon,authenticated;

create or replace function public.guest_wish(token text,op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform 1 from wish_private.access where token_hash=extensions.digest(token,'sha256')
 and expires_at>clock_timestamp() for update;
 if not found then return '{"error":"expired"}'; end if;
 if op='logout' then
  update wish_private.access set token_hash=null,expires_at=null where singleton;
  return '{}';
 elsif op='letter_status' then
  return (select jsonb_build_object('total',count(*),'unread',count(*) filter(where opened_at is null)) from wish_private.letters);
 elsif op='open_letter' then
  update wish_private.letters set opened_at=clock_timestamp()
    where id=(payload->>'id')::uuid and opened_at is null;
  op:='read';
 end if;
 if op not in ('read','redeem','memory') then raise exception 'Acceso denegado'; end if;
 return wish_private.apply_action(op,payload,true);
end $$;
commit;
