begin;
create or replace function public.wish(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 b wish_private.book;
 target text:=payload->>'id';
 idx int;
begin
 if op in ('remove_claim','delete_ticket') then
  -- Lock the same book as redeem, so the eligibility check cannot race a canje.
  select * into b from wish_private.book where creator=auth.uid() for update;
  if not found then raise exception 'Acceso denegado'; end if;
  if op='remove_claim' then
   select (n-1)::int into idx from jsonb_array_elements(b.claims) with ordinality x(v,n)
    where v->>'id'=target;
   if idx is null then raise exception 'El canje ya no existe. Actualiza la cuponera.'; end if;
   update wish_private.book set claims=b.claims-idx where singleton;
  else
   if exists(select from jsonb_array_elements(b.claims) c where c->>'idTicket'=target)
    then raise exception 'Primero quita todos los canjes de este ticket.'; end if;
   select (n-1)::int into idx from jsonb_array_elements(b.tickets) with ordinality x(v,n)
    where v->>'id'=target;
   if idx is null then raise exception 'El ticket ya no existe. Actualiza la cuponera.'; end if;
   update wish_private.book set tickets=b.tickets-idx,
    reminders=jsonb_set(b.reminders,'{buttons}',(
      select coalesce(jsonb_agg(v order by n),'[]')
      from jsonb_array_elements(b.reminders->'buttons') with ordinality x(v,n)
      where v->>'ticket' is distinct from target
    )) where singleton;
  end if;
  return wish_private.apply_action('read','{}',false);
 end if;
 return wish_private.apply_action(op,payload,false);
end $$;
revoke all on function public.wish(text,jsonb) from public,anon;
grant execute on function public.wish(text,jsonb) to authenticated;
commit;
