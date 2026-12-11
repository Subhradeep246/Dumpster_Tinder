-- New Dumpster Tinder tables and access policies only. No existing application rows are updated or deleted.
create extension if not exists postgis with schema extensions;
create table public.dt_listings (
 id uuid primary key default gen_random_uuid(),
 is_demo boolean not null default false,
 owner_id uuid references auth.users(id) on delete cascade,
 name text not null check (char_length(name) between 1 and 60),
 description text not null check (char_length(description) between 15 and 1000),
 category text not null check(category in ('Furniture','Home & decor','Electronics','Plants','Books & more')),
 personality text not null check(personality in ('hopeless romantic','smooth talker','drama queen','gentle soul','chaotic flirt')),
 image_url text not null check(char_length(image_url)<2000),
 latitude double precision not null check(latitude between -90 and 90),
 longitude double precision not null check(longitude between -180 and 180),
 location extensions.geography(point,4326) generated always as (extensions.st_setsrid(extensions.st_makepoint(longitude,latitude),4326)::extensions.geography) stored,
 neighborhood text not null check(char_length(neighborhood) between 1 and 80),
 condition text not null,
 price numeric not null default 0 check(price=0),
 status text not null default 'available' check(status in ('available','reserved','rehomed')),
 created_at timestamptz not null default now(),
 pickup_by timestamptz
);
create index dt_listings_location_idx on public.dt_listings using gist(location);
create index dt_listings_owner_idx on public.dt_listings(owner_id);
create index dt_listings_status_idx on public.dt_listings(status);
create table public.dt_reservations (
 id uuid primary key default gen_random_uuid(), listing_id uuid not null references public.dt_listings(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'active' check(status in ('active','completed','cancelled','expired')),
 expires_at timestamptz not null default now()+interval '30 minutes',created_at timestamptz not null default now()
);
create unique index dt_one_active_hold_per_listing on public.dt_reservations(listing_id) where status='active';
create index dt_reservations_user_idx on public.dt_reservations(user_id);
create table public.dt_messages (
 id uuid primary key default gen_random_uuid(),reservation_id uuid not null references public.dt_reservations(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,body text not null check(char_length(body) between 1 and 1000),created_at timestamptz not null default now()
);
create index dt_messages_reservation_idx on public.dt_messages(reservation_id);
create table public.dt_voice_cache (
 listing_id uuid primary key references public.dt_listings(id) on delete cascade,
 fingerprint text not null,line text not null,audio text not null,created_at timestamptz not null default now()
);
create table public.dt_voice_usage (client_key text not null,window_start timestamptz not null default date_trunc('minute',now()),requests integer not null default 1,primary key(client_key,window_start));
alter table public.dt_listings enable row level security;
alter table public.dt_reservations enable row level security;
alter table public.dt_messages enable row level security;
alter table public.dt_voice_cache enable row level security;
alter table public.dt_voice_usage enable row level security;
grant select on public.dt_listings to anon,authenticated;
grant insert on public.dt_listings to authenticated;
grant select on public.dt_reservations to authenticated;
grant select,insert on public.dt_messages to authenticated;
revoke all on public.dt_voice_cache, public.dt_voice_usage from anon,authenticated;
create policy dt_read_listings on public.dt_listings for select to anon,authenticated using(true);
create policy dt_insert_own_listing on public.dt_listings for insert to authenticated with check(is_demo=false and owner_id=auth.uid() and status='available');
create policy dt_read_own_reservations on public.dt_reservations for select to authenticated using(user_id=auth.uid() or exists(select 1 from public.dt_listings l where l.id=listing_id and l.owner_id=auth.uid()));
create policy dt_read_messages on public.dt_messages for select to authenticated using(exists(select 1 from public.dt_reservations r join public.dt_listings l on l.id=r.listing_id where r.id=reservation_id and (r.user_id=auth.uid() or l.owner_id=auth.uid())));
create policy dt_send_messages on public.dt_messages for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.dt_reservations r join public.dt_listings l on l.id=r.listing_id where r.id=reservation_id and r.status='active' and (r.user_id=auth.uid() or l.owner_id=auth.uid())));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('dt-listing-photos','dt-listing-photos',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy dt_public_photos on storage.objects for select to anon,authenticated using(bucket_id='dt-listing-photos');
create policy dt_upload_own_photos on storage.objects for insert to authenticated with check(bucket_id='dt-listing-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy dt_delete_own_photos on storage.objects for delete to authenticated using(bucket_id='dt-listing-photos' and (storage.foldername(name))[1]=auth.uid()::text);
alter publication supabase_realtime add table public.dt_listings,public.dt_messages;


grant all on public.dt_listings,public.dt_reservations,public.dt_messages,public.dt_voice_cache,public.dt_voice_usage to service_role;
