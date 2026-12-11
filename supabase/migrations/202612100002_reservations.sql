-- Every reservation change names its table and filters the target listing.
create function public.dt_reserve_listing(target_listing_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare item public.dt_listings; hold_id uuid;
begin
 if auth.uid() is null then raise exception 'Please sign in to make a move.';end if;
 select * into item from public.dt_listings where id=target_listing_id for update;
 if not found then raise exception 'This listing is no longer here.';end if;
 if item.owner_id=auth.uid() then raise exception 'You cannot reserve your own listing.';end if;
 update public.dt_reservations set status='expired' where listing_id=target_listing_id and status='active' and expires_at<=now();
 if exists(select 1 from public.dt_reservations where listing_id=target_listing_id and status='active') then raise exception 'Someone already swept this one off its feet.';end if;
 if item.status='rehomed' then raise exception 'This item has found its new home.';end if;
 insert into public.dt_reservations(listing_id,user_id) values(target_listing_id,auth.uid()) returning id into hold_id;
 update public.dt_listings set status='reserved' where id=target_listing_id;
 return hold_id;
end $$;
create function public.dt_cancel_reservation(target_listing_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.dt_listings where id=target_listing_id for update;
 if not exists(select 1 from public.dt_reservations where listing_id=target_listing_id and user_id=auth.uid() and status='active') then raise exception 'This reservation is not yours.';end if;
 update public.dt_reservations set status='cancelled' where listing_id=target_listing_id and user_id=auth.uid() and status='active';
 update public.dt_listings set status='available' where id=target_listing_id and status='reserved';
end $$;
create function public.dt_complete_pickup(target_listing_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.dt_listings where id=target_listing_id and owner_id=auth.uid() for update;
 if not found then raise exception 'Only the owner can confirm a handoff.';end if;
 update public.dt_reservations set status='completed' where listing_id=target_listing_id and status='active';
 if not found then raise exception 'There is no active pickup to complete.';end if;
 update public.dt_listings set status='rehomed' where id=target_listing_id;
end $$;
create function public.dt_expire_holds() returns void language plpgsql security definer set search_path='' as $$
declare item record;
begin
 for item in select l.id from public.dt_listings l where l.status='reserved' and exists(select 1 from public.dt_reservations r where r.listing_id=l.id and r.status='active' and r.expires_at<=now()) for update of l skip locked loop
 update public.dt_reservations set status='expired' where listing_id=item.id and status='active' and expires_at<=now();
 if not exists(select 1 from public.dt_reservations where listing_id=item.id and status='active') then update public.dt_listings set status='available' where id=item.id;end if;
 end loop;
end $$;

revoke all on function public.dt_reserve_listing(uuid),public.dt_cancel_reservation(uuid),public.dt_complete_pickup(uuid),public.dt_expire_holds() from public,anon;
revoke all on function public.dt_expire_holds() from authenticated;
grant execute on function public.dt_reserve_listing(uuid),public.dt_cancel_reservation(uuid),public.dt_complete_pickup(uuid) to authenticated;
grant execute on function public.dt_expire_holds() to service_role;
