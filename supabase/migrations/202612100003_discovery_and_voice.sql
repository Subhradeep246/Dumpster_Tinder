-- Geo search and service-only voice helpers. The counter update explicitly filters both key columns.
create function public.dt_nearby_listings(lat double precision,lng double precision,radius_km double precision) returns setof public.dt_listings language sql stable set search_path='' as $$
 select * from public.dt_listings where status='available' and extensions.st_dwithin(location,extensions.st_setsrid(extensions.st_makepoint(lng,lat),4326)::extensions.geography,least(greatest(radius_km,0.1),50)*1000) order by location operator(extensions.<->) extensions.st_setsrid(extensions.st_makepoint(lng,lat),4326)::extensions.geography limit 200;
$$;
create function public.dt_allow_voice_request(target_client text) returns boolean language plpgsql security definer set search_path='' as $$
declare count_now integer;
begin
 insert into public.dt_voice_usage as usage_counter (client_key,window_start)
 values(target_client,date_trunc('minute',now()))
 on conflict(client_key,window_start) do update
 set requests=usage_counter.requests+1
 where usage_counter.client_key=excluded.client_key
   and usage_counter.window_start=excluded.window_start
 returning requests into count_now;
 return count_now<=12;
end $$;
create function public.dt_voice_credentials() returns text language sql security definer set search_path='' as $$ select decrypted_secret from vault.decrypted_secrets where name='dt_elevenlabs_api_key' limit 1 $$;

revoke all on function public.dt_voice_credentials(),public.dt_allow_voice_request(text) from public,anon,authenticated;
grant execute on function public.dt_voice_credentials(),public.dt_allow_voice_request(text) to service_role;
revoke all on function public.dt_nearby_listings(double precision,double precision,double precision) from public;
grant execute on function public.dt_nearby_listings(double precision,double precision,double precision) to anon,authenticated;
